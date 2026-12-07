"""Ground State Foundry v2 session test client: stream a WAV into a product, record what each leg hears.

  pip install "websockets>=14" numpy
  export GSF_API_KEY=gsf_...
  python gsf_call_test.py --product echo in.wav out.wav                       # plumbing check: you get in.wav back
  python gsf_call_test.py --product nearfield in.wav out.wav
  python gsf_call_test.py --product translate --legs agent:en,customer:es --leg agent in.wav out.wav

Input: 16-bit PCM WAV, mono, at --rate (default 16000). Sent in 20 ms binary frames, in real time.
Output: one WAV per leg that hears something (out.wav, or out.<leg>.wav when several legs hear audio)."""
import argparse, asyncio, json, os, sys, time, wave

import numpy as np
import websockets

p = argparse.ArgumentParser()
p.add_argument("inp"); p.add_argument("out")
p.add_argument("--product", default="echo")
p.add_argument("--legs", default="", help='e.g. "agent:en,customer:es" (id[:lang]); default: the product\'s legs')
p.add_argument("--leg", default="", help="which leg the WAV is spoken on (default: the first)")
p.add_argument("--options", default="{}", help='JSON, e.g. {"nf":true,"voice":"us"}')
p.add_argument("--rate", type=int, default=16000)
p.add_argument("--url", default=os.environ.get("GSF_EDGE", "wss://edge.groundstatefoundry.com") + "/v2/stream")
a = p.parse_args()

legs = [dict(zip(("id", "lang"), x.split(":", 1))) for x in a.legs.split(",") if x] or None


async def main():
    w = wave.open(a.inp)
    assert w.getsampwidth() == 2 and w.getnchannels() == 1 and w.getframerate() == a.rate, "need mono 16-bit at --rate"
    pcm = np.frombuffer(w.readframes(w.getnframes()), "<i2")
    pcm = np.concatenate([pcm, np.zeros(a.rate, "<i2")])            # 1 s of silence so the last words come out
    start = {"type": "start", "product": a.product, "format": {"encoding": "pcm16", "rate": a.rate},
             "options": json.loads(a.options)}
    if legs: start["legs"] = legs
    hdr = {"Authorization": "Bearer " + os.environ["GSF_API_KEY"]}
    async with websockets.connect(a.url, additional_headers=hdr, max_size=None) as ws:
        await ws.send(json.dumps(start))
        while True:                                                   # wait for ready
            m = json.loads(await ws.recv())
            if m.get("type") == "ready": break
            if m.get("type") in ("error", "end"): sys.exit(f"refused: {m}")
        ids = [x["id"] for x in m["legs"]]
        li = ids.index(a.leg) if a.leg else 0
        print(f"ready: session {m['session']}, legs {ids}, model delay {m.get('algo_ms')} ms; speaking on '{ids[li]}'")
        heard = {i: [] for i in range(len(ids))}

        async def recv():
            async for msg in ws:
                if isinstance(msg, bytes): heard[msg[0]].append(msg[1:])
                else:
                    ev = json.loads(msg)
                    if ev.get("type") == "transcript" and ev.get("final"): print("transcript:", ev)
                    elif ev.get("type") in ("error", "end"): print(ev); return

        rx = asyncio.create_task(recv())
        n, t0 = a.rate // 50, time.monotonic()                        # 20 ms frames, real-time pace
        for k, i in enumerate(range(0, len(pcm), n)):
            await ws.send(bytes([li]) + pcm[i:i + n].tobytes())
            await asyncio.sleep(max(0, t0 + (k + 1) * 0.02 - time.monotonic()))
        await asyncio.sleep(1.0)
        await ws.send(json.dumps({"type": "stop"}))
        try: await asyncio.wait_for(rx, 10)
        except asyncio.TimeoutError: pass

    got = {i: b"".join(v) for i, v in heard.items() if v}
    for i, data in got.items():
        path = a.out if len(got) == 1 else a.out.replace(".wav", f".{ids[i]}.wav")
        with wave.open(path, "wb") as o:
            o.setnchannels(1); o.setsampwidth(2); o.setframerate(a.rate); o.writeframes(data)
        print(f"leg '{ids[i]}' heard {len(data) / 2 / a.rate:.1f} s -> {path}")
    if not got: sys.exit("nothing came back")


asyncio.run(main())
