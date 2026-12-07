"""Ground State Foundry v2 session test client: stream a WAV into a product, record what each leg hears.

  pip install "websockets>=14" numpy
  export GSF_API_KEY=gsf_...
  python gsf_call_test.py --product echo in.wav out.wav                       # plumbing check: you get in.wav back
  python gsf_call_test.py --product nearfield in.wav out.wav
  python gsf_call_test.py --product translate --legs agent:en,customer:es --leg agent in.wav out.wav

Input: 16-bit PCM WAV, mono, at --rate (default 16000). Sent in 20 ms binary frames, in real time.
Output: one WAV per leg that hears something (out.wav, or out.<leg>.wav when several legs hear audio).
GSF_EDGE overrides the service address (default wss://edge.groundstatefoundry.com).
Docs: https://groundstatefoundry.com/skills.md"""
import argparse, asyncio, json, os, sys, time, wave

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
p.add_argument("--rate", type=int, default=16000)
p.add_argument("--url", default=edge_url(), help="default: GSF_EDGE, or wss://edge.groundstatefoundry.com")
a = p.parse_args()

legs = [dict(zip(("id", "lang"), x.split(":", 1))) for x in a.legs.split(",") if x] or None


def hint(code="", msg="", status=None):
    """A plain-language reason and what to do, instead of a traceback."""
    code = str(code or ""); msg = str(msg or "")
    if status == 401 or code in ("auth", "unauthorized", "bad_key"):
        return "the API key was refused: check GSF_API_KEY (keys start with gsf_; a token gst_ lasts 5 minutes)."
    if status == 403 or code in ("early_access_required", "forbidden", "disabled"):
        if code == "disabled": return f"this account is switched off: write to {EMAIL}."
        return (f"product '{a.product}' needs early access on this account: write to {EMAIL} with the account's email. "
                f"The models (nearfield, upscaler, antflash-us, antflash-ar) and echo work without it; meanwhile, "
                f"prototype with the v1 stream API (section 3 of the docs).")
    if status in (502, 503, 504) or code in ("starting", "unavailable") or "starting" in msg:
        return "the service is starting: retry in a minute."
    if status == 402 or code == "out_of_credit": return "no credit left: POST /v1/credits/request (see the docs)."
    if code == "stream_limit": return "the account's streams-at-once cap is reached: end another stream, or ask us to raise it."
    if code == "bad_request": return f"the start message was refused: {msg}"
    if code == "busy": return "the service is busy: retry in a minute."
    return ""


def fail(text):
    sys.exit(f"error: {text}\ndocs: {DOCS}")


async def main():
    try: w = wave.open(a.inp)
    except (OSError, wave.Error) as e: fail(f"can't read {a.inp}: {e}")
    if not (w.getsampwidth() == 2 and w.getnchannels() == 1 and w.getframerate() == a.rate):
        fail(f"{a.inp} must be mono 16-bit PCM at {a.rate} Hz (or pass --rate)")
    pcm = np.frombuffer(w.readframes(w.getnframes()), "<i2")
    pcm = np.concatenate([pcm, np.zeros(a.rate, "<i2")])            # 1 s of silence so the last words come out
    try: options = json.loads(a.options)
    except ValueError: fail("--options must be JSON, e.g. '{\"nf\":true}'")
    start = {"type": "start", "product": a.product, "format": {"encoding": "pcm16", "rate": a.rate}, "options": options}
    if legs: start["legs"] = legs
    key = os.environ.get("GSF_API_KEY", "").strip()
    if not key: fail("set GSF_API_KEY to your API key (sign up: see the docs, section 1).")
    hdr = {"Authorization": "Bearer " + key}
    heard, ids = {}, []
    try:
        async with websockets.connect(a.url, additional_headers=hdr, max_size=None, open_timeout=20) as ws:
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
                        if ev.get("type") == "transcript" and ev.get("final"): print("transcript:", ev)
                        elif ev.get("type") == "error": print("error:", hint(ev.get("code"), ev.get("msg")) or ev)
                        elif ev.get("type") == "end": print("end:", ev.get("reason")); return

            rx = asyncio.create_task(recv())
            n, t0 = a.rate // 50, time.monotonic()                    # 20 ms frames, real-time pace
            for k, i in enumerate(range(0, len(pcm), n)):
                if rx.done(): break                                   # the session ended early
                await ws.send(bytes([li]) + pcm[i:i + n].tobytes())
                await asyncio.sleep(max(0, t0 + (k + 1) * 0.02 - time.monotonic()))
            if not rx.done():
                await asyncio.sleep(1.0)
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
            fail(f"the connection closed ({e.rcvd.code if e.rcvd else 'no close frame'}"
                 f"{': ' + e.rcvd.reason if e.rcvd and e.rcvd.reason else ''}). If the service is starting, retry in a minute.")
        print("the connection closed early; saving what came back")

    got = {i: b"".join(v) for i, v in heard.items() if v}
    for i, data in got.items():
        path = a.out if len(got) == 1 else a.out.replace(".wav", f".{ids[i]}.wav")
        with wave.open(path, "wb") as o:
            o.setnchannels(1); o.setsampwidth(2); o.setframerate(a.rate); o.writeframes(data)
        print(f"leg '{ids[i]}' heard {len(data) / 2 / a.rate:.1f} s -> {path}")
    if not got: fail("nothing came back")


try: asyncio.run(main())
except KeyboardInterrupt: sys.exit("stopped")
