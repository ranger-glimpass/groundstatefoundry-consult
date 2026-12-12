/**
 * Nearfield on a finished recording, in the browser: the same weights (v2.3.1 "fast") and the same clean-up
 * ("default": levelling, leftovers, pauses) the servers run before a model. Used by the live demo to let the
 * visitor hear what the model was given.
 */
import { BASE, H, MAXT, MODELS, N, NB, POSTS, analysis, loadOrt, makePost, synthesis } from "@/components/nearfield/NearfieldDemo";

type Sess = { run(f: Record<string, unknown>): Promise<Record<string, { data: Float32Array }>> };
let sessP: Promise<Sess> | null = null;

async function session(): Promise<Sess> {
  if (!sessP) sessP = (async () => {
    const ort = await loadOrt();
    ort.env.wasm.numThreads = 1; ort.env.wasm.simd = true; ort.env.wasm.wasmPaths = BASE;
    const r = await fetch(BASE + MODELS.fast.file);
    if (!r.ok) throw new Error("The Nearfield model did not download.");
    return (await ort.InferenceSession.create(new Uint8Array(await r.arrayBuffer()), { executionProviders: ["wasm"] })) as unknown as Sess;
  })().catch((e) => { sessP = null; throw e; });
  return sessP;
}

/** 16 kHz mono in, the same length out (time-aligned with the input). */
export async function nearfieldClip(x: Float32Array): Promise<Float32Array> {
  const ort = await loadOrt(), s = await session(), look = MODELS.fast.look, W = NB * 2;
  const post = makePost(POSTS.full);
  let state = new Float32Array(4 * 64 * 128);
  const win = new Float32Array(N), hist: Float32Array[] = [], ola = new Float64Array(N);
  const frames = Math.ceil(x.length / H) + look + 4, out = new Float32Array(frames * H);
  let o = 0;
  for (let f = 0; f < frames; f += MAXT) {
    const T = Math.min(MAXT, frames - f), X = new Float32Array(T * W), Xd = new Float32Array(T * W);
    for (let i = 0; i < T; i++) {
      const fr = new Float32Array(H), a = (f + i) * H; if (a < x.length) fr.set(x.subarray(a, Math.min(x.length, a + H)));
      win.copyWithin(0, H); win.set(fr, N - H);
      const sp = analysis(win); X.set(sp, i * W);
      hist.push(sp); if (hist.length > look) Xd.set(hist.shift()!, i * W);
    }
    const r = await s.run({
      x: new ort.Tensor("float32", X, [T, NB, 2]), xd: new ort.Tensor("float32", Xd, [T, NB, 2]),
      state: new ort.Tensor("float32", state, [4, 64, 128]),
    });
    state = Float32Array.from(r.new_state.data);
    for (let i = 0; i < T; i++) {
      const y = Float32Array.from(r.y.data.subarray(i * W, (i + 1) * W)), xd = Xd.subarray(i * W, (i + 1) * W);
      post?.spec(y, xd);
      const yh = synthesis(y, ola); post?.time(yh);
      out.set(yh, o); o += H;
    }
    if ((f / MAXT) % 40 === 39) await new Promise((res) => setTimeout(res));       // keep the page responsive
  }
  const d = (look + 3) * H;                                                     // the model's delay
  return out.slice(d, d + x.length);
}
