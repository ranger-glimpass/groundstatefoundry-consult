"""Ground State Foundry v2 session test client: stream a WAV into a product, record what each leg hears.

  pip install "websockets>=14" numpy
  export GSF_API_KEY=gsf_...
  python gsf_call_test.py --product echo in.wav out.wav                       # plumbing check: you get in.wav back
  python gsf_call_test.py --product nearfield in.wav out.wav
  python gsf_call_test.py --product translate --legs agent:en,customer:es --leg agent in.wav out.wav
  python gsf_call_test.py --product echo --encoding ulaw --rate 8000 in8k.wav out.wav       # phone format, G.711 u-law

Input: 16-bit PCM WAV, mono, at --rate (default 16000). Sent in 20 ms binary frames, in real time, as --encoding
(pcm16 default, or ulaw / alaw: the script converts both ways). Output: one 16-bit WAV per leg that hears something
(out.wav, or out.<leg>.wav when several legs hear audio).
GSF_EDGE overrides the service address (default wss://edge.groundstatefoundry.com). GSF_TOKEN (a gst_ token from
POST /v2/tokens) is used instead of the key when set: it goes in ?token= and no Authorization header is sent.
translate: 4 s of silence follow the WAV, then the script waits up to 6 s for the last final transcript before it
stops (other products: 1 s).
Docs: https://groundstatefoundry.com/skills.md"""
import argparse, asyncio, json, os, sys, time, urllib.parse, urllib.request, wave

import numpy as np
import websockets
from websockets.exceptions import ConnectionClosed, InvalidHandshake, InvalidStatus, InvalidURI

DOCS = "https://groundstatefoundry.com/skills.md"
EMAIL = "hello@groundstatefoundry.com"


def edge_url():
    e = os.environ.get("GSF_EDGE", "wss://edge.groundstatefoundry.com").strip().rstrip("/")
    if e.startswith("https://"): e = "wss://" + e[8:]
    elif e.startswith("http://"): e = "ws://" + e[7:]
    elif "://" not in e: e = "wss://" + e
    return e if e.endswith("/v2/stream") else e + "/v2/stream"


p = argparse.ArgumentParser()
p.add_argument("inp"); p.add_argument("out")
p.add_argument("--product", default="echo")
p.add_argument("--legs", default="", help='e.g. "agent:en,customer:es" (id[:lang]); default: the product\'s legs')
p.add_argument("--leg", default="", help="which leg the WAV is spoken on (default: the first)")
p.add_argument("--options", default="{}", help='JSON, e.g. {"nf":true,"voice":"us"}')
p.add_argument("--rate", type=int, default=16000, help="8000 | 16000 | 24000 | 48000; the WAV must be at this rate")
p.add_argument("--encoding", default="pcm16", choices=("pcm16", "ulaw", "alaw"))
p.add_argument("--url", default=edge_url(), help="default: GSF_EDGE, or wss://edge.groundstatefoundry.com")
a = p.parse_args()

legs = [dict(zip(("id", "lang"), x.split(":", 1))) for x in a.legs.split(",") if x] or None


# G.711 (ITU-T), for --encoding ulaw / alaw
def ulaw_enc(x):
    v = x.astype(np.int32) >> 2; mask = np.where(v < 0, 0x7F, 0xFF)
    v = np.minimum(np.abs(v), 8159) + 0x21; seg = np.searchsorted([0x3F, 0x7F, 0xFF, 0x1FF, 0x3FF, 0x7FF, 0xFFF, 0x1FFF], v)
    return (np.where(seg >= 8, 0x7F, (seg << 4) | ((v >> (seg + 1)) & 0x0F)) ^ mask).astype(np.uint8)


def ulaw_dec(b):
    u = ~np.frombuffer(b, np.uint8).astype(np.int32) & 0xFF; exp = (u >> 4) & 7
    y = (((u & 0x0F) << 3) + 0x84) << exp
    return np.where(u & 0x80, 0x84 - y, y - 0x84).astype("<i2")


def alaw_enc(x):
    v = x.astype(np.int32) >> 3; mask = np.where(v >= 0, 0xD5, 0x55); v = np.where(v >= 0, v, -v - 1)
    seg = np.searchsorted([0x1F, 0x3F, 0x7F, 0xFF, 0x1FF, 0x3FF, 0x7FF, 0xFFF], v)
    man = np.where(seg < 2, v >> 1, v >> np.maximum(seg, 1)) & 0x0F
    return (np.where(seg >= 8, 0x7F, (seg << 4) | man) ^ mask).astype(np.uint8)


def alaw_dec(b):
    a = np.frombuffer(b, np.uint8).astype(np.int32) ^ 0x55; exp = (a >> 4) & 7; man = a & 0x0F
    y = np.where(exp == 0, (man << 4) + 8, ((man << 4) + 0x108) << np.maximum(exp - 1, 0))
    return np.where(a & 0x80, y, -y).astype("<i2")


ENC = {"pcm16": lambda x: x.astype("<i2").tobytes(), "ulaw": lambda x: ulaw_enc(x).tobytes(), "alaw": lambda x: alaw_enc(x).tobytes()}
DEC = {"pcm16": lambda b: b, "ulaw": lambda b: ulaw_dec(b).tobytes(), "alaw": lambda b: alaw_dec(b).tobytes()}


def hint(code="", msg="", status=None):
    """A plain-language reason and what to do, instead of a traceback."""
    code = str(code or ""); msg = str(msg or "")
    if status in (401, 4401) or code in ("auth", "unauthorized", "bad_key"):
        return ("the token was refused: GSF_TOKEN (gst_) tokens last 5 minutes, mint a new one." if os.environ.get("GSF_TOKEN")
                else "the API key was refused: check GSF_API_KEY (keys start with gsf_).")
    if status in (403, 4403) or code in ("early_access_required", "forbidden", "disabled"):
        if code == "disabled": return f"this account is switched off: write to {EMAIL}."
        return (f"product '{a.product}' needs early access on this account: write to {EMAIL} with the account's email. "
                f"The models (nearfield, upscaler, antflash-us, antflash-ar), translate and echo work without it: prototype with "
                f"those meanwhile.")
    if status in (502, 503, 504) or code in ("starting", "unavailable") or "starting" in msg:
        return "the service is starting: retry in a minute."
    if status == 402 or code == "out_of_credit": return "no credit left: POST /v1/credits/request (see the docs)."
    if code == "stream_limit": return "the account's streams-at-once cap is reached: end another stream, or ask us to raise it."
    if code == "bad_request": return f"the start message was refused: {msg}"
    if code == "busy": return "the service is busy: retry in a minute."
    return ""


def wake_and_wait(key, limit_s=180):
    """The v2 host scales to zero: POST /v2/tokens wakes it (usually under a minute, up to 2), GET /v2/edge says when
    it is up. Without a key (GSF_TOKEN only) it can only wait: the token request that made the token woke it."""
    base = "https://" + a.url.split("://", 1)[1].split("/", 1)[0] if a.url.startswith("wss://") else None
    if not base: return                                            # ws:// (a local test server): nothing to wake

    def get(path, method="GET"):
        h = {"Authorization": "Bearer " + key} if method == "POST" else {}
        try:
            with urllib.request.urlopen(urllib.request.Request(base + path, method=method, headers=h, data=b"" if method == "POST" else None), timeout=15) as r:
                return json.loads(r.read() or b"{}")
        except Exception: return {}
    st = get("/v2/edge").get("edge")
    if st in (None, "up", "unknown"): return                       # up, or no status endpoint: just connect
    t0 = time.time()
    if key:
        w = get("/v2/tokens", "POST")
        if w.get("edge") == "down" and w.get("msg"): fail(w["msg"])  # not allowed to start it (credit, wakes per hour)
    print(f"the service is {st}: {'waking it' if key else 'waiting'} (usually under a minute, up to 2)...", flush=True)
    while time.time() - t0 < limit_s:
        time.sleep(5)
        if get("/v2/edge").get("edge") == "up": print(f"up after {time.time() - t0:.0f} s"); return
    fail("the service is still starting after 3 minutes: retry in a minute.")


def fail(text):
    sys.exit(f"error: {text}\ndocs: {DOCS}")


async def main():
    try: w = wave.open(a.inp)
    except (OSError, wave.Error) as e: fail(f"can't read {a.inp}: {e}")
    if not (w.getsampwidth() == 2 and w.getnchannels() == 1 and w.getframerate() == a.rate):
        fail(f"{a.inp} must be mono 16-bit PCM at {a.rate} Hz (or pass --rate)")
    pcm = np.frombuffer(w.readframes(w.getnframes()), "<i2")
    speech_s = len(pcm) / a.rate
    tail_s = 4 if a.product == "translate" else 1                     # silence so the last words come out
    pcm = np.concatenate([pcm, np.zeros(tail_s * a.rate, "<i2")])
    try: options = json.loads(a.options)
    except ValueError: fail("--options must be JSON, e.g. '{\"nf\":true}'")
    start = {"type": "start", "product": a.product, "format": {"encoding": a.encoding, "rate": a.rate}, "options": options}
    if legs: start["legs"] = legs
    key = os.environ.get("GSF_API_KEY", "").strip(); token = os.environ.get("GSF_TOKEN", "").strip()
    if not key and not token: fail("set GSF_API_KEY to your API key (sign up: see the docs, section 1), or GSF_TOKEN.")
    url, hdr = a.url, {"Authorization": "Bearer " + key}
    if token:                                                         # a token: in the URL, no Authorization header
        url, hdr = a.url + ("&" if "?" in a.url else "?") + "token=" + urllib.parse.quote(token), {}
        key = ""
    heard, ids, finals = {}, [], {}
    await asyncio.to_thread(wake_and_wait, key)
    try:
        for attempt in range(36):                                     # HTTP 503 while the host starts: retry for 3 min
            try:
                ws = await websockets.connect(url, additional_headers=hdr, max_size=None, open_timeout=20); break
            except InvalidStatus as e:
                if e.response.status_code != 503 or attempt == 35: raise
                if attempt == 0: print("the service is starting: retrying for up to 3 minutes...", flush=True)
                await asyncio.sleep(5)
        async with ws:
            await ws.send(json.dumps(start))
            while True:                                               # wait for ready
                m = json.loads(await asyncio.wait_for(ws.recv(), 60))
                if m.get("type") == "ready": break
                if m.get("type") == "status": print("status:", m.get("msg") or m); continue
                if m.get("type") in ("error", "end"):
                    fail(hint(m.get("code"), m.get("msg")) or f"refused: {m}")
            ids = [x["id"] for x in m["legs"]]
            if a.leg and a.leg not in ids: fail(f"--leg {a.leg}: this session's legs are {ids}")
            li = ids.index(a.leg) if a.leg else 0
            print(f"ready: session {m['session']}, legs {ids}, model delay {m.get('algo_ms')} ms; speaking on '{ids[li]}'")
            heard = {i: [] for i in range(len(ids))}

            async def recv():
                async for msg in ws:
                    if isinstance(msg, bytes):
                        if msg and msg[0] in heard: heard[msg[0]].append(msg[1:])
                    else:
                        ev = json.loads(msg)
                        if ev.get("type") == "transcript" and ev.get("final"):
                            print("transcript:", ev); finals[ev.get("leg")] = time.monotonic()
                        elif ev.get("type") == "error": print("error:", hint(ev.get("code"), ev.get("msg")) or ev)
                        elif ev.get("type") == "end": print("end:", ev.get("reason")); return

            rx = asyncio.create_task(recv())
            n, t0 = a.rate // 50, time.monotonic()                    # 20 ms frames, real-time pace
            for k, i in enumerate(range(0, len(pcm), n)):
                if rx.done(): break                                   # the session ended early
                await ws.send(bytes([li]) + ENC[a.encoding](pcm[i:i + n]))
                await asyncio.sleep(max(0, t0 + (k + 1) * 0.02 - time.monotonic()))
            if not rx.done() and a.product == "translate":                # the last sentence's final transcript
                spoke_end = t0 + speech_s; t_wait = time.monotonic()
                while not rx.done() and time.monotonic() - t_wait < 6 and finals.get(ids[li], 0) < spoke_end:
                    await asyncio.sleep(0.1)
                if finals.get(ids[li], 0) < spoke_end: print(f"no final transcript from '{ids[li]}' after the audio (waited 6 s)")
            if not rx.done():
                await asyncio.sleep(1.0 if a.product != "translate" else 0.2)
                await ws.send(json.dumps({"type": "stop"}))
            try: await asyncio.wait_for(rx, 10)
            except asyncio.TimeoutError: pass
    except InvalidStatus as e:
        st = e.response.status_code
        try: body = json.loads(e.response.body or b"{}")
        except ValueError: body = {}
        body = body if isinstance(body, dict) else {}
        fail(hint(body.get("error") or body.get("code"), body.get("message") or body.get("msg"), st)
             or f"the service answered HTTP {st} {e.response.reason_phrase}")
    except InvalidURI: fail(f"bad service address {a.url!r} (GSF_EDGE)")
    except (OSError, asyncio.TimeoutError, InvalidHandshake) as e:
        fail(f"can't reach {a.url} ({type(e).__name__}: {e}). Check the network and the address (GSF_EDGE); "
             f"if the service is starting, retry in a minute.")
    except ConnectionClosed as e:
        if not any(heard.values()):
            h = hint(status=e.rcvd.code) if e.rcvd else ""
            if h: fail(h)
            fail(f"the connection closed ({e.rcvd.code if e.rcvd else 'no close frame'}"
                 f"{': ' + e.rcvd.reason if e.rcvd and e.rcvd.reason else ''}). If the service is starting, retry in a minute.")
        print("the connection closed early; saving what came back")

    got = {i: DEC[a.encoding](b"".join(v)) for i, v in heard.items() if v}
    for i, data in got.items():
        path = a.out if len(got) == 1 else a.out.replace(".wav", f".{ids[i]}.wav")
        with wave.open(path, "wb") as o:
            o.setnchannels(1); o.setsampwidth(2); o.setframerate(a.rate); o.writeframes(data)
        quiet = not np.frombuffer(data[:len(data) // 2 * 2], "<i2").any()
        print(f"leg '{ids[i]}' heard {len(data) / 2 / a.rate:.1f} s{' (silence only)' if quiet else ''} -> {path}")
    if not got: fail("nothing came back")


try: asyncio.run(main())
except KeyboardInterrupt: sys.exit("stopped")
