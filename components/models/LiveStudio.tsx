"use client";
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { LIVE_WS } from "@/lib/products";
import { nearfieldClip } from "./nearfieldClip";

/** Live, streaming demo of the voice models. Audio goes to a model over a WebSocket in 100 ms pieces
 *  and comes back as it is made. Two spectrogram lanes share one clock: the top one shows what went in
 *  when it was captured, the bottom one what came out when it is heard. The gap is the delay. */

type ModelId = "antflash-us" | "antflash-ar" | "upscaler" | "nearfield";
const MODELS: { id: ModelId; name: string; sub: string; sample: string; sampleLabel: string; fmax: number; tip: string }[] = [
  { id: "antflash-us", name: "Ant Flash", sub: "Indian → American English", sample: "/live/accent.mp3", sampleLabel: "an Indian English speaker", fmax: 8000,
    tip: "It learns the voice from the first 3 seconds of speech, then converts the accent and keeps the voice." },
  { id: "antflash-ar", name: "Ant Flash Arabic", sub: "Indian → Arabic-accented English", sample: "/live/accent.mp3", sampleLabel: "an Indian English speaker", fmax: 8000,
    tip: "It learns the voice from the first 3 seconds of speech, then converts the accent and keeps the voice." },
  { id: "upscaler", name: "Audio Upscaler", sub: "Phone line → 48 kHz", sample: "/live/accent.mp3", sampleLabel: "a speaker on a phone line", fmax: 24000,
    tip: "The input is cut to phone quality (8 kHz) first. Watch the upper band fill back in on the output." },
  { id: "nearfield", name: "Nearfield", sub: "Keeps only the voice at the mic", sample: "/live/nearfield.mp3", sampleLabel: "a caller with someone talking behind them", fmax: 8000,
    tip: "Background voices and noise are removed; the voice closest to the microphone stays." },
];

/** What to tell a visitor when the demo server refuses a start (relay `why`, falling back to `code`/`msg`). */
function demoError(why?: string, code?: string, msg?: string): string {
  if (why === "per_ip") return "You already have 2 live demos running from this network. Stop one, or close the other tab, and try again.";
  if (why === "demo_full" || (code === "busy" && msg === "busy")) return "All live demo slots are in use right now. Try again in a few minutes.";
  if (why === "model_full") return "This model is at full capacity right now. Try again in a minute, or pick another model.";
  return "The demo server had a problem starting the model. Try again.";
}

type Phase = "idle" | "connecting" | "waking" | "live" | "ended" | "error";
type Hear = "live" | "after";
type Rec = { inUrl: string; outUrl: string; secs: number; name: string; inRaw?: Float32Array; nfUrl?: string; nf?: "working" | "ready" | "failed" };

function wavUrl(parts: Float32Array[], sr: number): string {
  const n = parts.reduce((a, p) => a + p.length, 0), buf = new ArrayBuffer(44 + n * 2), v = new DataView(buf);
  const w = (o: number, t: string) => [...t].forEach((c, i) => v.setUint8(o + i, c.charCodeAt(0)));
  w(0, "RIFF"); v.setUint32(4, 36 + n * 2, true); w(8, "WAVE"); w(12, "fmt "); v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true);
  v.setUint32(24, sr, true); v.setUint32(28, sr * 2, true); v.setUint16(32, 2, true); v.setUint16(34, 16, true); w(36, "data"); v.setUint32(40, n * 2, true);
  let o = 44;
  for (const p of parts) for (let i = 0; i < p.length; i++, o += 2) v.setInt16(o, Math.max(-32768, Math.min(32767, Math.round(p[i] * 32767))), true);
  return URL.createObjectURL(new Blob([buf], { type: "audio/wav" }));
}

// ---------- spectrogram ----------
const ROWS = 128;
function fft(re: Float32Array, im: Float32Array) {
  const n = re.length;
  for (let i = 1, j = 0; i < n; i++) {
    let bit = n >> 1;
    for (; j & bit; bit >>= 1) j ^= bit;
    j ^= bit;
    if (i < j) { [re[i], re[j]] = [re[j], re[i]]; [im[i], im[j]] = [im[j], im[i]]; }
  }
  for (let len = 2; len <= n; len <<= 1) {
    const a = (-2 * Math.PI) / len, wr = Math.cos(a), wi = Math.sin(a);
    for (let i = 0; i < n; i += len) {
      let cr = 1, ci = 0;
      for (let k = 0; k < len / 2; k++) {
        const p = i + k, q = p + len / 2;
        const tr = re[q] * cr - im[q] * ci, ti = re[q] * ci + im[q] * cr;
        re[q] = re[p] - tr; im[q] = im[p] - ti; re[p] += tr; im[p] += ti;
        const nr = cr * wr - ci * wi; ci = cr * wi + ci * wr; cr = nr;
      }
    }
  }
}

type Col = { t: number; v: Uint8Array };
class Spec {
  sr: number; N: number; hop: number; fmax: number; buf: number[] = []; bufT = 0; win: Float32Array; cols: Col[] = [];
  constructor(sr: number, fmax: number) {
    this.sr = sr; this.fmax = fmax; this.hop = Math.round(sr / 100);
    this.N = 1 << Math.ceil(Math.log2(sr * 0.032));
    this.win = Float32Array.from({ length: this.N }, (_, i) => 0.5 - 0.5 * Math.cos((2 * Math.PI * i) / this.N));
  }
  push(x: Float32Array, t0: number) {
    const end = this.bufT + this.buf.length / this.sr;
    if (!this.buf.length || Math.abs(t0 - end) > 0.03) { this.buf = []; this.bufT = t0; }
    for (let i = 0; i < x.length; i++) this.buf.push(x[i]);
    const { N, hop, sr } = this;
    const re = new Float32Array(N), im = new Float32Array(N);
    let off = 0;
    while (this.buf.length - off >= N) {
      re.fill(0); im.fill(0);
      for (let i = 0; i < N; i++) re[i] = this.buf[off + i] * this.win[i];
      fft(re, im);
      const v = new Uint8Array(ROWS);
      for (let r = 0; r < ROWS; r++) {
        const f0 = (this.fmax * r) / ROWS, f1 = (this.fmax * (r + 1)) / ROWS;
        const b0 = Math.floor((f0 / sr) * N), b1 = Math.max(b0 + 1, Math.floor((f1 / sr) * N));
        let m = 0;
        for (let b = b0; b < b1 && b < N / 2; b++) m = Math.max(m, re[b] * re[b] + im[b] * im[b]);
        const db = 10 * Math.log10(m / (N * N) + 1e-12);
        v[r] = Math.max(0, Math.min(255, Math.round(((db + 95) / 75) * 255)));
      }
      this.cols.push({ t: this.bufT + (off + N / 2) / sr, v });
      off += hop;
    }
    this.buf = this.buf.slice(off); this.bufT += off / sr;
  }
}

const LUT = (() => {
  // black -> deep green -> neon lime -> white
  const stops: [number, number, number, number][] = [[0, 8, 8, 10], [0.35, 18, 60, 40], [0.7, 190, 242, 60], [1, 250, 255, 235]];
  const out = new Uint8ClampedArray(256 * 3);
  for (let i = 0; i < 256; i++) {
    const x = i / 255; let k = 0;
    while (k < stops.length - 2 && x > stops[k + 1][0]) k++;
    const [a, b] = [stops[k], stops[k + 1]], u = (x - a[0]) / (b[0] - a[0]);
    for (let c = 0; c < 3; c++) out[i * 3 + c] = a[c + 1] + (b[c + 1] - a[c + 1]) * u;
  }
  return out;
})();

class Lane {
  cv: HTMLCanvasElement; g: CanvasRenderingContext2D; last = -1; frac = 0; pending: Col[] = [];
  constructor(cv: HTMLCanvasElement) { this.cv = cv; this.g = cv.getContext("2d")!; }
  fit() {
    const w = Math.max(200, Math.round(this.cv.clientWidth * Math.min(2, window.devicePixelRatio || 1)));
    if (this.cv.width !== w) { this.cv.width = w; this.cv.height = ROWS; this.clear(); }
  }
  clear() { this.g.fillStyle = "rgb(8,8,10)"; this.g.fillRect(0, 0, this.cv.width, this.cv.height); this.last = -1; this.pending = []; }
  draw(now: number, windowS: number, add: Col[]) {
    const W = this.cv.width, pps = W / windowS, g = this.g;
    this.pending.push(...add.splice(0));
    if (this.last >= 0) {
      const dx = (now - this.last) * pps + this.frac, n = Math.floor(dx); this.frac = dx - n;
      if (n > 0) { g.drawImage(this.cv, -n, 0); g.fillStyle = "rgb(8,8,10)"; g.fillRect(W - n, 0, n, ROWS); }
    }
    this.last = now;
    const cw = Math.max(1, Math.ceil(pps * 0.01) + 1), keep: Col[] = [];
    for (const c of this.pending) {
      if (c.t > now) { keep.push(c); continue; }
      const x = Math.round(W - (now - c.t) * pps);
      if (x + cw < 0) continue;
      const img = g.createImageData(cw, ROWS);
      for (let r = 0; r < ROWS; r++) {
        const k = c.v[r] * 3, y = ROWS - 1 - r;
        for (let i = 0; i < cw; i++) { const p = (y * cw + i) * 4; img.data[p] = LUT[k]; img.data[p + 1] = LUT[k + 1]; img.data[p + 2] = LUT[k + 2]; img.data[p + 3] = 255; }
      }
      g.putImageData(img, x - cw + 1, 0);
    }
    this.pending = keep;
  }
}

// ---------- audio + socket session ----------
const TAP = `class Tap extends AudioWorkletProcessor{process(i){const c=i[0]&&i[0][0];if(c)this.port.postMessage({t:currentTime,x:c.slice(0)});return true}}registerProcessor("gsf-tap",Tap)`;

function b64(i16: Int16Array) {
  const u = new Uint8Array(i16.buffer); let s = "";
  for (let i = 0; i < u.length; i += 0x8000) s += String.fromCharCode(...u.subarray(i, i + 0x8000));
  return btoa(s);
}

type Readout = { lag: number; algo: number; rtt: number; enrolled: boolean | null; secs: number; parts: [string, number][]; tm: Record<string, number>; play: number; src: "none" | "asking" | "on" };

class Session {
  ctx!: AudioContext; ws!: WebSocket; stream: MediaStream | null = null; srcNode: AudioNode | null = null;
  inGain!: GainNode; outGain!: GainNode; worker = ""; ready: { sr: number; algo_ms: number } | null = null;
  level = 0; inSpec: Spec; outSpec: Spec | null = null; inCols: Col[] = []; outCols: Col[] = [];
  // 16 kHz resampling of the captured audio
  pos = 0; pend: number[] = []; pendT = 0; n = 0; caps: [number, number][] = [];
  inRec: Float32Array[] = []; outRec: Float32Array[] = []; source: "mic" | "sample" = "sample";
  parts: [string, number][] = []; tm: Record<string, number> = {}; playQ = NaN;
  nextPlay = 0; lagS = NaN; rtt = NaN; pinger = 0; algo = 0; enrolled: boolean | null = null; t0 = 0; closed = false;
  // Ant Flash learns the voice from the first seconds of speech and passes them through meanwhile. That reference is
  // never played or kept: output (and the saved input) start where the converted speech starts.
  accent = false; hear: Hear = "live"; got = 0; keepIn = 0; keepOut = Infinity;
  sampleBuf: AudioBuffer | null = null; head: AudioNode | null = null;
  onPhase: (p: Phase, msg?: string) => void; fmax: number;
  constructor(fmax: number, onPhase: (p: Phase, msg?: string) => void) { this.fmax = fmax; this.inSpec = new Spec(16000, fmax); this.onPhase = onPhase; }

  // the microphone or the sample opens only once the model is ready: nothing is captured or drawn while it loads
  model: ModelId = "nearfield"; sampleUrl = ""; replay = false; srcState: "none" | "asking" | "on" = "none";

  async start(model: ModelId, source: "mic" | "sample", sampleUrl: string, hear: Hear, nf: boolean, up: boolean) {
    this.ctx = new AudioContext({ latencyHint: "interactive" });
    await this.ctx.resume();
    await this.ctx.audioWorklet.addModule(URL.createObjectURL(new Blob([TAP], { type: "application/javascript" })));
    this.source = source; this.accent = model.startsWith("antflash"); this.keepOut = this.accent ? Infinity : 0;
    this.model = model; this.sampleUrl = sampleUrl; this.hear = hear;

    this.onPhase("connecting");
    this.t0 = performance.now();
    this.ws = new WebSocket(LIVE_WS);
    this.ws.onopen = () => {
      // replay: the server learns the voice, then converts those first seconds too, so the whole take comes out converted
      this.replay = this.accent && hear === "after";
      this.ws.send(JSON.stringify({ action: "start", model, nf: nf ? 1 : 0, up: up ? 1 : 0, replay: this.replay ? 1 : 0 })); this.onPhase("waking");
      const ping = () => { if (this.ws.readyState === 1) this.ws.send(JSON.stringify({ action: "ping", ts: performance.now() })); };
      ping(); this.pinger = window.setInterval(ping, 2000);
    };
    this.ws.onmessage = (e) => this.onMsg(JSON.parse(e.data));
    this.ws.onerror = () => { if (!this.closed) this.onPhase("error", "Could not reach the demo server. Check your connection, or if you have started many demos in the last hour, wait a while and try again."); };
    this.ws.onclose = () => { if (!this.closed && this.ready) this.onPhase("ended"); };
  }

  /** The model is ready and the stream routed: now open the microphone or start the sample. */
  maybeOpen() {
    if (!this.ready || !this.worker || this.srcState !== "none" || this.closed) return;
    this.srcState = "asking";
    this.openSource().then(() => { this.srcState = "on"; }).catch((e) => {
      if (this.closed) return;
      this.onPhase("error", this.source === "mic" ? "The microphone is blocked. Allow it in the browser, or play the sample instead." : `Could not start audio: ${(e as Error).message}`);
      this.stop();
    });
  }

  async openSource() {
    const ctx = this.ctx, model = this.model, source = this.source;
    let src: AudioNode;
    if (source === "mic") {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: { channelCount: 1, echoCancellation: true, noiseSuppression: false, autoGainControl: true } });
      if (this.closed) { stream.getTracks().forEach((t) => t.stop()); return; }      // stopped while the browser asked
      this.stream = stream; src = ctx.createMediaStreamSource(stream);
    } else {
      const buf = await ctx.decodeAudioData(await (await fetch(this.sampleUrl)).arrayBuffer());
      if (this.closed) return;
      const b = ctx.createBufferSource(); b.buffer = buf; b.loop = true; b.start(); src = b; this.sampleBuf = buf;
    }
    this.srcNode = src;
    // anti-alias before 16 kHz; phone band for the upscaler so what you see and hear is what the model gets
    let tail: AudioNode = src;
    const cuts = model === "upscaler" ? [3600, 3600] : [7600];
    for (const f of cuts) { const q = ctx.createBiquadFilter(); q.type = "lowpass"; q.frequency.value = f; q.Q.value = 0.7; tail.connect(q); tail = q; this.head ??= q; }
    const tap = new AudioWorkletNode(ctx, "gsf-tap");
    const mute = ctx.createGain(); mute.gain.value = 0;
    tail.connect(tap); tap.connect(mute); mute.connect(ctx.destination);
    this.inGain = ctx.createGain(); this.outGain = ctx.createGain();
    tail.connect(this.inGain); this.inGain.connect(ctx.destination); this.outGain.connect(ctx.destination);
    this.setHear(this.hear);
    tap.port.onmessage = (e) => this.onFrame(e.data.x as Float32Array, e.data.t as number);
  }

  get learning() { return this.accent && this.enrolled !== true; }

  setHear(h: Hear) {
    this.hear = h; if (!this.inGain) return;
    // live: hear the model as it comes back. after: stay quiet (a sample is heard as it plays, once the voice is learned), play back after Stop
    this.outGain.gain.value = h === "live" ? 1 : 0; this.inGain.gain.value = h === "after" && this.source === "sample" && !this.learning ? 1 : 0;
  }

  /** The voice is learned (`inN`: 16 kHz input samples it was learned from). A sample starts again from the top, so the
   *  whole of it is heard converted; with the microphone, output starts with the speech after the reference. */
  onEnrolled(inN: number) {
    this.enrolled = true;
    if (this.replay) { this.keepIn = 0; this.keepOut = 0; this.setHear(this.hear); return; }   // all of it comes back converted
    let from = inN;
    if (this.source === "sample" && this.sampleBuf && this.head && !this.closed) {
      try { (this.srcNode as AudioBufferSourceNode).stop(); } catch {}
      const b = this.ctx.createBufferSource(); b.buffer = this.sampleBuf; b.loop = true; b.connect(this.head); b.start(); this.srcNode = b;
      from = this.n + this.pend.length + 800;      // everything already captured belongs to the reference take (+50 ms in flight)
    }
    this.keepIn = from; this.keepOut = from + Math.round(this.algo * 16000);      // output k is input k minus the look-ahead
    this.setHear(this.hear);
  }

  onFrame(x: Float32Array, t: number) {
    // linear resample from the context rate to 16 kHz; the 7.6 kHz low-pass upstream does the anti-aliasing
    const step = this.ctx.sampleRate / 16000, out: number[] = [];
    let p = this.pos;
    const firstT = t + p / this.ctx.sampleRate;
    while (p < x.length) {
      const i = Math.floor(p), u = p - i, b = i + 1 < x.length ? x[i + 1] : x[i];
      out.push(x[i] + (b - x[i]) * u);
      p += step;
    }
    this.pos = p - x.length;
    const y = Float32Array.from(out);
    { let e = 0; for (const v of y) e += v * v; const db = 10 * Math.log10(e / Math.max(1, y.length) + 1e-10);
      this.level = this.level * 0.5 + Math.max(0, Math.min(1, (db + 62) / 52)) * 0.5; }      // 0..1, drives the "speak now" meter
    this.inSpec.push(y, firstT);
    const cols = this.inSpec.cols.splice(0); if (!this.learning) this.inCols.push(...cols);   // no waveform until it is all ready
    if (!this.ready || !this.worker) return;
    if (!this.pend.length) this.pendT = firstT;
    for (const v of y) this.pend.push(v);
    while (this.pend.length >= 1600) {
      const piece = this.pend.splice(0, 1600), i16 = new Int16Array(1600);
      for (let i = 0; i < 1600; i++) i16[i] = Math.max(-32768, Math.min(32767, Math.round(piece[i] * 32767)));
      this.inRec.push(Float32Array.from(piece)); this.caps.push([this.n, this.pendT]); if (this.caps.length > 400) this.caps.shift();
      if (this.ws.readyState === 1) this.ws.send(JSON.stringify({ action: "audio", to: this.worker, n: this.n, pcm: b64(i16) }));
      this.n += 1600; this.pendT += 0.1;
    }
  }

  capTime(n16: number) {
    const c = this.caps; if (!c.length) return NaN;
    for (let i = c.length - 1; i >= 0; i--) if (c[i][0] <= n16) return c[i][1] + (n16 - c[i][0]) / 16000;
    return c[0][1] + (n16 - c[0][0]) / 16000;
  }

  onMsg(m: { t: string; [k: string]: unknown }) {
    if (m.t === "pong") { const r = (performance.now() - (m.ts as number)) / 1000; this.rtt = isFinite(this.rtt) ? Math.min(this.rtt * 0.7 + r * 0.3, r * 1.5) : r; }
    else if (m.t === "route") { this.worker = m.worker as string; this.maybeOpen(); }
    else if (m.t === "ready") {
      this.ready = { sr: m.sr as number, algo_ms: m.algo_ms as number }; this.algo = (m.algo_ms as number) / 1000;
      if (this.accent && this.enrolled === null) this.enrolled = false;
      this.parts = (m.parts as [string, number][]) || [];
      this.outSpec = new Spec(this.ready.sr, this.fmax);
      this.maybeOpen();
    } else if (m.t === "status") this.onPhase("waking", m.msg as string);
    else if (m.t === "error") this.onPhase("error", demoError(m.why as string | undefined, m.code as string | undefined, m.msg as string | undefined));
    else if (m.t === "end") { if (!this.closed) this.onPhase("ended"); }
    else if (m.t === "enrolled") this.onEnrolled(m.in as number);
    else if (m.t === "out" && this.ready) {
      const raw = Uint8Array.from(atob(m.pcm as string), (c) => c.charCodeAt(0));
      const i16 = new Int16Array(raw.buffer), sr = this.ready.sr; let y = new Float32Array(i16.length);
      for (let i = 0; i < y.length; i++) y[i] = i16[i] / 32768;
      if (!y.length) return;
      const st = m.stats as { enrolled?: boolean; tm?: Record<string, number> } | undefined;
      if (st?.tm) this.tm = st.tm;
      this.got = m.end as number;
      // drop the reference take: pieces passed through while the voice is learned, and output from before the restart
      const a16 = ((this.got - y.length) * 16000) / sr;
      if (m.ref || this.got * 16000 / sr <= this.keepOut) return;
      if (a16 < this.keepOut) y = y.subarray(Math.round(((this.keepOut - a16) * sr) / 16000));
      if (!y.length) return;
      this.outRec.push(y);
      const ctx = this.ctx, now = ctx.currentTime;
      // jitter buffer: keep a steady ~150 ms lead so one late piece doesn't leave a gap. If the queue ran dry, re-buffer
      // to the full lead (not 40 ms, which made every later hiccup audible); if it grew past 500 ms, drop back to 150 ms.
      if (this.nextPlay < now + 0.02 || this.nextPlay > now + 0.5) this.nextPlay = now + 0.15;
      const q = this.nextPlay - now + (ctx.outputLatency || 0) + (ctx.baseLatency || 0);   // waits before this piece is heard
      this.playQ = isFinite(this.playQ) ? this.playQ * 0.8 + q * 0.2 : q;
      const ab = ctx.createBuffer(1, y.length, sr); ab.copyToChannel(y, 0);
      const s = ctx.createBufferSource(); s.buffer = ab; s.connect(this.outGain); s.start(this.nextPlay);
      const startT = this.nextPlay; this.nextPlay += y.length / sr;
      this.outSpec!.push(y, startT); this.outCols.push(...this.outSpec!.cols.splice(0));
      const lag = this.nextPlay - this.capTime(((m.end as number) * 16000) / sr);
      if (isFinite(lag)) this.lagS = isFinite(this.lagS) ? this.lagS * 0.8 + lag * 0.2 : lag;
    }
  }

  /** Stop the input, push the model's last half second out with a little silence, wait for it, then close. */
  async finish(): Promise<Rec | null> {
    if (!this.ready || !this.worker || this.ws.readyState !== 1) { this.stop(); return null; }
    this.closed = true;
    this.stream?.getTracks().forEach((t) => t.stop());
    try { (this.srcNode as AudioBufferSourceNode | null)?.stop?.(); } catch {}
    const z = b64(new Int16Array(1600)), real = this.n;     // wait for the real audio's output; the silence only flushes it
    for (let i = 0; i < 10; i++) { this.ws.send(JSON.stringify({ action: "audio", to: this.worker, n: this.n, pcm: z })); this.n += 1600; }
    const want = real * (this.ready.sr / 16000), t = performance.now();
    // replay: the first seconds were converted after the voice was learned, so the server may still be catching up
    const maxWait = this.replay ? 25000 : 4000;
    while (performance.now() - t < maxWait && this.got < want - this.ready.sr * 0.05) await new Promise((r) => setTimeout(r, 100));
    this.stop();
    if (!this.inRec.length || !this.outRec.length) return null;
    // the original, from where the converted speech starts (the reference take is not kept)
    const all = new Float32Array(this.inRec.length * 1600); this.inRec.forEach((p, i) => all.set(p, i * 1600));
    const inKept = all.subarray(Math.min(all.length, this.keepIn));
    return { inUrl: wavUrl([inKept], 16000), outUrl: wavUrl(this.outRec, this.ready.sr), secs: Math.round(inKept.length / 16000), name: "", inRaw: Float32Array.from(inKept) };
  }

  stop() {
    this.closed = true; clearInterval(this.pinger);
    try { if (this.worker && this.ws.readyState === 1) this.ws.send(JSON.stringify({ action: "stop", to: this.worker })); } catch {}
    try { this.ws?.close(); } catch {}
    this.stream?.getTracks().forEach((t) => t.stop());
    try { (this.srcNode as AudioBufferSourceNode | null)?.stop?.(); } catch {}
    this.ctx?.close().catch(() => {});
  }
}

// ---------- UI ----------
function Pills<T extends string>({ value, onChange, items, disabled }: { value: T; onChange: (v: T) => void; items: { v: T; label: string }[]; disabled?: boolean }) {
  return (
    <div className="flex flex-wrap gap-2">
      {items.map((it) => (
        <button
          key={it.v}
          type="button"
          disabled={disabled}
          onClick={() => onChange(it.v)}
          className={`rounded-full border px-3.5 py-2 text-sm transition-colors disabled:opacity-50 ${
            value === it.v ? "border-[var(--color-neon)] text-[var(--color-fg)]" : "border-[var(--color-border-bright)] text-[var(--color-muted)] hover:text-[var(--color-fg)]"
          }`}
        >
          {it.label}
        </button>
      ))}
    </div>
  );
}

export default function LiveStudio() {
  const [model, setModel] = useState<ModelId>("antflash-us");
  const [source, setSource] = useState<"mic" | "sample">("mic");
  const [iso, setIso] = useState<"off" | "on">("on");
  const [ups, setUps] = useState<"off" | "on">("off");
  const [hear, setHear] = useState<Hear>("after");
  const [rec, setRec] = useState<Rec | null>(null);
  const [finishing, setFinishing] = useState(false);
  const outPlayer = useRef<HTMLAudioElement>(null);
  const [phase, setPhase] = useState<Phase>("idle");
  const [msg, setMsg] = useState("");
  const [read, setRead] = useState<Readout>({ lag: NaN, algo: 0, rtt: NaN, enrolled: null, secs: 0, parts: [], tm: {}, play: NaN, src: "none" });
  const [windowS, setWindowS] = useState(6);
  const [hasRun, setHasRun] = useState(false);
  const sess = useRef<Session | null>(null);
  const inCv = useRef<HTMLCanvasElement>(null), outCv = useRef<HTMLCanvasElement>(null);
  const M = MODELS.find((m) => m.id === model)!;
  const nfOn = iso === "on" && model !== "nearfield";
  const upOn = ups === "on" && model.startsWith("antflash");
  const fmax = upOn ? 24000 : M.fmax;
  const running = phase === "connecting" || phase === "waking" || phase === "live";

  useEffect(() => {
    const f = () => setWindowS(window.innerWidth < 640 ? 4 : 6);
    f(); window.addEventListener("resize", f); return () => window.removeEventListener("resize", f);
  }, []);

  useEffect(() => {
    const lanes = [new Lane(inCv.current!), new Lane(outCv.current!)];
    let raf = 0, lastRead = 0;
    const loop = () => {
      raf = requestAnimationFrame(loop);
      const s = sess.current;
      lanes.forEach((l) => l.fit());
      if (!s || !s.ctx || s.ctx.state === "closed") return;
      const now = s.ctx.currentTime;
      lanes[0].draw(now, windowS, s.inCols); lanes[1].draw(now, windowS, s.outCols);
      const t = performance.now();
      if (t - lastRead > 250) {
        lastRead = t;
        setRead({ lag: s.lagS, algo: s.algo, rtt: s.rtt, enrolled: s.enrolled, secs: Math.round((t - s.t0) / 1000), parts: s.parts, tm: s.tm, play: s.playQ, src: s.srcState });
        if (s.ready && s.worker) setPhase((p) => (p === "waking" || p === "connecting" ? "live" : p));
      }
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [windowS]);

  useEffect(() => () => sess.current?.stop(), []);
  useEffect(() => { sess.current?.setHear(hear); }, [hear]);
  useEffect(() => {
    if (phase !== "waking") return;
    const id = setTimeout(() => { if (sess.current && !sess.current.ready) { stop(); setPhase("error"); setMsg("The model did not start in time. All demo slots may be busy. Try again in a minute."); } }, 100000);
    return () => clearTimeout(id);
  }, [phase]);

  async function start() {
    stop(); setRec(null);
    [inCv, outCv].forEach((r) => { const g = r.current?.getContext("2d"); if (g && r.current) { g.fillStyle = "rgb(8,8,10)"; g.fillRect(0, 0, r.current.width, r.current.height); } });
    setMsg(""); setRead({ lag: NaN, algo: 0, rtt: NaN, enrolled: null, secs: 0, parts: [], tm: {}, play: NaN, src: "none" });
    const s = new Session(fmax, (p, m) => { setPhase(p); if (m !== undefined) setMsg(m); });
    sess.current = s; setHasRun(true);
    try {
      await s.start(model, source, nfOn ? M.sample.replace(".mp3", "_noisy.mp3") : M.sample, hear, nfOn, upOn);
    } catch (e) {
      s.stop(); setPhase("error");
      setMsg(source === "mic" ? "The microphone is blocked. Allow it in the browser, or play the sample instead." : `Could not start audio: ${(e as Error).message}`);
    }
  }
  function stop() {
    sess.current?.stop(); sess.current = null;
    setPhase((p) => (p === "error" ? p : "idle"));
  }
  async function stopAndKeep() {
    const s = sess.current; if (!s) return;
    setFinishing(true);
    const r = await s.finish();
    if (sess.current === s) sess.current = null;
    setFinishing(false); setPhase("idle"); setRec(r && { ...r, name: M.name, nf: nfOn ? "working" : undefined });
    if (r?.inRaw && nfOn) {
      // what the model was given: the same Nearfield and clean-up the server runs, here on the recording
      nearfieldClip(r.inRaw).then((y) => setRec((c) => (c && c.inUrl === r.inUrl ? { ...c, nf: "ready", nfUrl: wavUrl([y], 16000) } : c)))
        .catch(() => setRec((c) => (c && c.inUrl === r.inUrl ? { ...c, nf: "failed" } : c)));
    }
    if (!r && s.learning) { setPhase("error"); setMsg(source === "mic" ? "Stopped before your voice was learned. Press Start and talk for about 10 seconds." : "Stopped before the voice was identified. Press Start and let the sample play."); }
    if (r && hear === "after") setTimeout(() => outPlayer.current?.play().catch(() => {}), 50);
  }

  const isAccent = model.startsWith("antflash");
  const learning = isAccent && phase === "live" && read.enrolled === false && read.src === "on";
  const liveTiming = !(isAccent && hear === "after");      // replay runs behind on purpose: the delay is a Live-mode number
  const lagTxt = isFinite(read.lag) && !learning && liveTiming ? `${read.lag.toFixed(2)} s` : "—";
  const statusTxt =
    phase === "connecting" ? "Connecting…" :
    phase === "waking" ? (msg === "loading" || read.secs > 4 ? `Starting the model… ${read.secs} s (the first start takes up to 40 s)` : "Starting the model…") :
    finishing ? "Collecting the last of the output…" :
    phase === "live" ? (learning
      ? (source === "mic" ? "Speak now: the model is learning your voice." : !liveTiming ? "Learning the speaker's voice from the first seconds of the sample." : "Identifying the speaker's voice from the first seconds… the sample then starts again from the beginning.")
      : hear === "after" ? "Recording. Press Stop to hear the result." : "Live") :
    phase === "ended" ? "Session ended. Press Start to go again." :
    phase === "error" ? msg : "";

  return (
    <div className="space-y-6">
      <div className="card p-5 sm:p-7">
        <p className="mono-label mb-3">model</p>
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
          {MODELS.map((m) => (
            <button
              key={m.id}
              type="button"
              disabled={running}
              onClick={() => setModel(m.id)}
              className={`rounded-xl border p-3 text-left transition-colors disabled:opacity-60 ${
                model === m.id ? "border-[var(--color-neon)] bg-[var(--color-panel)]" : "border-[var(--color-border-bright)] hover:border-[var(--color-muted)]"
              }`}
            >
              <span className="block text-sm font-semibold text-[var(--color-fg)]">{m.name}</span>
              <span className="mt-1 block text-xs leading-snug text-[var(--color-muted)]">{m.sub}</span>
            </button>
          ))}
        </div>

        {model !== "nearfield" && (
          <div className="mt-6 grid gap-5 sm:grid-cols-2">
            <div>
              <p className="mono-label mb-2">first · voice isolation (nearfield)</p>
              <Pills value={iso} onChange={setIso} disabled={running} items={[{ v: "off", label: "Off" }, { v: "on", label: "On" }]} />
              <p className="mt-2 text-xs text-[var(--color-dim)]">
                {iso === "on" ? "Nearfield removes background voices and noise before the model hears the audio." : "The model hears the audio as it is."}
              </p>
            </div>
            {model.startsWith("antflash") && (
              <div>
                <p className="mono-label mb-2">last · upscale the output</p>
                <Pills value={ups} onChange={setUps} disabled={running} items={[{ v: "off", label: "Off, 24 kHz" }, { v: "on", label: "On, 48 kHz" }]} />
                <p className="mt-2 text-xs text-[var(--color-dim)]">
                  {ups === "on" ? "The Audio Upscaler takes Ant Flash's output to full-band 48 kHz." : "Ant Flash's own 24 kHz output."}
                </p>
              </div>
            )}
          </div>
        )}

        <div className="mt-6 grid gap-5 sm:grid-cols-2">
          <div>
            <p className="mono-label mb-2">input</p>
            <Pills value={source} onChange={setSource} disabled={running}
              items={[{ v: "sample", label: "Play a sample" }, { v: "mic", label: "Microphone" }]} />
            <p className="mt-2 text-xs text-[var(--color-dim)]">
              {source === "sample"
                ? `A recording of ${M.sampleLabel}${nfOn ? ", with someone talking in the background" : ""}, streamed in real time.`
                : "Use headphones, so the output does not feed back into the mic."}
            </p>
          </div>
          <div>
            <p className="mono-label mb-2">hear the output</p>
            <Pills value={hear} onChange={setHear} disabled={running}
              items={[{ v: "live", label: "Live" }, { v: "after", label: "After I stop" }]} />
            <p className="mt-2 text-xs text-[var(--color-dim)]">
              {hear === "live" ? "The model's output plays as it comes back." : "Nothing plays while you speak. Press Stop to play back the result."}
            </p>
          </div>
        </div>

        <div className="mt-7 flex flex-wrap items-center gap-4">
          {running ? (
            <button type="button" onClick={stopAndKeep} disabled={finishing} className="btn btn-ghost min-w-32">■ Stop</button>
          ) : (
            <button type="button" onClick={start} className="btn btn-primary min-w-32">▶ Start</button>
          )}
          <p className="sr-only" aria-live="polite">{statusTxt}</p>
          {running && <p className="text-sm text-[var(--color-muted)]">The progress shows on the waveform below.</p>}
        </div>
        <p className="mt-4 text-xs leading-relaxed text-[var(--color-dim)]">
          Demo sessions are recorded to improve our models and kept up to 12 months. We never sell them.{" "}
          <Link href="/data-policy" className="underline underline-offset-4 hover:text-[var(--color-fg)]">Data policy</Link>
        </p>
      </div>

      {rec && !running && (
        <div className="card p-5 sm:p-7">
          <p className="mono-label">your last run · {rec.secs} s</p>
          <div className={`mt-4 grid gap-4 ${rec.nf ? "sm:grid-cols-3" : "sm:grid-cols-2"}`}>
            <div>
              <p className="text-sm text-[var(--color-muted)]">1 · Original</p>
              <audio controls src={rec.inUrl} className="mt-2 w-full" />
            </div>
            {rec.nf && (
              <div>
                <p className="text-sm text-[var(--color-muted)]">2 · After Nearfield <span className="text-[var(--color-dim)]">(what the model hears)</span></p>
                {rec.nf === "ready" && rec.nfUrl ? <audio controls src={rec.nfUrl} className="mt-2 w-full" />
                  : <p className="mt-3 text-xs text-[var(--color-dim)]">{rec.nf === "working" ? "Preparing…" : "Could not prepare this clip."}</p>}
              </div>
            )}
            <div>
              <p className="text-sm font-semibold text-[var(--color-fg)]">{rec.nf ? "3 · " : ""}{rec.name} output</p>
              <audio ref={outPlayer} controls src={rec.outUrl} className="mt-2 w-full" />
            </div>
          </div>
        </div>
      )}

      <div className="card p-4 sm:p-7">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="mono-label">behind the speaker</p>
            <p className="mt-1 text-4xl font-semibold tabular-nums tracking-tight text-[var(--color-fg)] sm:text-5xl">{lagTxt}</p>
          </div>
          {phase === "live" && !learning && read.src === "on" && !finishing && (
            <span className="flex items-center gap-2 rounded-full border border-[var(--color-border-bright)] px-3 py-1.5 text-xs text-[var(--color-fg)] sm:text-sm">
              <span className="h-2 w-2 animate-pulse rounded-full bg-red-500" />
              {hear === "after" ? "Recording · press Stop to hear the result" : "Live"}
            </span>
          )}
        </div>

        <div className="relative mt-6 space-y-3">
          <PhaseOverlay phase={phase} learning={learning} finishing={finishing} hasRun={hasRun} isAccent={isAccent}
            source={source} secs={read.secs} src={read.src} msg={msg} replay={isAccent && hear === "after"} level={() => sess.current?.level ?? 0} />
          <LaneView label={model === "upscaler" ? "In: phone quality (8 kHz)" : "In"} cv={inCv} fmax={fmax} lag={phase === "live" && liveTiming ? read.lag : NaN} windowS={windowS} />
          <LaneView label="Out: as you hear it" cv={outCv} fmax={fmax} lag={NaN} windowS={windowS} />
        </div>
        <div className="mt-2 flex justify-between text-[10px] text-[var(--color-dim)] sm:text-xs">
          <span>{windowS} s ago</span><span>now</span>
        </div>
        <p className="mt-5 text-sm leading-relaxed text-[var(--color-muted)]">{M.tip} Both lanes share one clock, so the gap between a word on the top and the same word on the bottom is the delay.</p>
      </div>

      {liveTiming ? <Breakdown read={read} model={model} nf={nfOn} up={upOn} /> : (
        <p className="card p-5 text-sm leading-relaxed text-[var(--color-muted)] sm:p-7">
          In <span className="text-[var(--color-fg)]">After I stop</span> mode the first seconds are converted once your voice is learned, so the
          output deliberately runs behind while it catches up. To see the real-time delay and where it goes, set{" "}
          <span className="text-[var(--color-fg)]">Hear the output</span> to <span className="text-[var(--color-fg)]">Live</span>.
        </p>
      )}

      <p className="text-xs leading-relaxed text-[var(--color-dim)]">
        The models run on ordinary CPUs and start on demand, so the first start can take up to 40 seconds while the model loads. After that it starts in about a second. Sessions are recorded to improve our models (see the data policy).
      </p>
    </div>
  );
}

/** What is happening right now, shown over the waveforms until the audio is live. Steps: load the model, (Ant Flash:
 *  learn the voice), live. The waveforms start only after the last step. */
function PhaseOverlay({ phase, learning, finishing, hasRun, isAccent, source, secs, src, msg, replay, level }: {
  level: () => number; replay: boolean; phase: Phase; learning: boolean; finishing: boolean; hasRun: boolean; isAccent: boolean; source: "mic" | "sample"; secs: number; src: "none" | "asking" | "on"; msg: string;
}) {
  const loading = phase === "connecting" || phase === "waking" || (phase === "live" && src !== "on");
  let step = -1, title = "", sub = "", tone: "info" | "error" = "info";
  if (finishing) { title = "Finishing the conversion…"; sub = "A few more seconds: the first seconds you spoke are being converted too."; }
  else if (phase === "error") { tone = "error"; title = "Could not run the demo"; sub = msg; }
  else if (phase === "connecting") { step = 0; title = "Connecting…"; }
  else if (phase === "waking") { step = 0; title = "Loading the model"; sub = secs > 4 ? `${secs} s · the first start can take up to 40 s, after that about a second` : "Usually about a second."; }
  else if (phase === "live" && src === "asking" && source === "mic") { step = 0; title = "Allow the microphone"; sub = "The model is ready. Your browser is asking for permission."; }
  else if (loading) { step = 0; title = "Starting the audio…"; }
  else if (learning) {
    step = 1; title = source === "mic" ? "Start speaking now" : "Learning the speaker's voice";
    sub = replay
      ? (source === "mic" ? "Talk normally, about anything, for around 8 seconds while the model learns your voice. Everything you say is converted, these first seconds too. Press Stop when you're done." : "From the first seconds of the sample. All of it is converted, these seconds too.")
      : (source === "mic" ? "Talk normally, about anything, for a few seconds while the model learns your voice. Then you hear only the converted speech." : "From the first seconds of the sample. It then plays again from the start, converted.");
  }
  else if (phase === "ended") { title = "Session ended"; sub = "Press Start to go again."; }
  else if (phase === "idle" && !hasRun) { title = "Press Start"; sub = "The waveforms appear here once the model is ready."; }
  if (!title) return null;
  const steps = isAccent ? ["Load the model", "Learn the voice", "Live"] : ["Load the model", "Live"];
  return (
    <div className="absolute inset-0 z-10 flex items-center justify-center rounded-lg bg-[rgb(8,8,10)]/85 p-4 backdrop-blur-[2px]" aria-hidden="true">
      <div className="max-w-md text-center">
        {step >= 0 && (
          <ol className="mb-4 flex items-center justify-center gap-2 text-[10px] uppercase tracking-wider sm:text-xs">
            {steps.map((t, i) => (
              <li key={t} className="flex items-center gap-2">
                <span className={`flex items-center gap-1.5 rounded-full px-2.5 py-1 ${i === step ? "bg-[var(--color-neon)]/15 text-[var(--color-neon)]" : i < step ? "text-[var(--color-muted)]" : "text-[var(--color-dim)]"}`}>
                  {i < step ? "✓" : i === step ? <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-[var(--color-neon)]" /> : <span>{i + 1}</span>}
                  {t}
                </span>
                {i < steps.length - 1 && <span className="text-[var(--color-dim)]">→</span>}
              </li>
            ))}
          </ol>
        )}
        {step === 1 && <VoiceMeter level={level} mic={source === "mic"} />}
        <p className={`text-lg font-semibold sm:text-xl ${tone === "error" ? "text-red-400" : "text-white"}`}>{title}</p>
        {sub && <p className="mt-2 text-sm leading-relaxed text-white/70">{sub}</p>}
      </div>
    </div>
  );
}

// "speak now" animation while the voice is learned: a pulsing mic with bars that follow the input level
function VoiceMeter({ level, mic }: { level: () => number; mic: boolean }) {
  const bars = useRef<(HTMLSpanElement | null)[]>([]), ring = useRef<HTMLSpanElement | null>(null);
  useEffect(() => {
    let raf = 0;
    const tick = (t: number) => {
      const l = level();
      bars.current.forEach((b, i) => {
        if (!b) return;
        const wob = 0.55 + 0.45 * Math.sin(t / 140 + i * 1.3);                  // idle shimmer so it moves before you speak
        const h = Math.max(0.12, Math.min(1, 0.1 + l * (0.35 + 0.55 * Math.sin(t / 110 + i * 2.1) ** 2) + 0.08 * wob));
        b.style.transform = `scaleY(${h})`;
      });
      if (ring.current) ring.current.style.transform = `scale(${1 + l * 0.35})`;
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [level]);
  const n = 9;
  return (
    <div className="mb-4 flex items-center justify-center gap-4" aria-hidden="true">
      <span className="relative flex h-14 w-14 items-center justify-center">
        <span className="absolute inset-0 animate-ping rounded-full bg-[var(--color-neon)]/20" />
        <span ref={ring} className="absolute inset-0 rounded-full bg-[var(--color-neon)]/15 transition-transform duration-75" />
        <svg viewBox="0 0 24 24" className="relative h-7 w-7 text-[var(--color-neon)]" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          {mic ? (<><rect x="9" y="3" width="6" height="11" rx="3" /><path d="M5 11a7 7 0 0 0 14 0M12 18v3" /></>)
               : (<><path d="M11 5 6 9H3v6h3l5 4V5z" /><path d="M15.5 8.5a5 5 0 0 1 0 7M18.5 5.5a9 9 0 0 1 0 13" /></>)}
        </svg>
      </span>
      <span className="flex h-12 items-center gap-1">
        {Array.from({ length: n }, (_, i) => (
          <span key={i} ref={(el) => { bars.current[i] = el; }} className="block h-full w-1.5 origin-center rounded-full bg-[var(--color-neon)]" style={{ transform: "scaleY(0.15)" }} />
        ))}
      </span>
    </div>
  );
}

function LaneView({ label, cv, fmax, lag, windowS, note = "" }: { label: string; cv: React.RefObject<HTMLCanvasElement | null>; fmax: number; lag: number; windowS: number; note?: string }) {
  const pct = isFinite(lag) ? Math.min(100, (lag / windowS) * 100) : NaN;
  return (
    <div>
      <div className="mb-1 flex justify-between text-[11px] text-[var(--color-dim)] sm:text-xs">
        <span className="text-[var(--color-muted)]">{label}</span>
        <span>0–{fmax / 1000} kHz</span>
      </div>
      <div className="relative">
        <canvas ref={cv} className="block h-24 w-full rounded-lg border border-[var(--color-border)] sm:h-32" style={{ imageRendering: "auto" }} />
        <div className="pointer-events-none absolute inset-y-0 right-0 w-px bg-[var(--color-neon)] opacity-70" />
        {note && (
          <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
            <span className="flex items-center gap-2 rounded-full bg-black/70 px-3 py-1.5 text-xs text-white sm:text-sm">
              <span className="h-2 w-2 animate-pulse rounded-full bg-[var(--color-neon)]" />{note}
            </span>
          </div>
        )}
        {isFinite(pct) && (
          <div className="pointer-events-none absolute inset-y-0 border-l border-dashed border-white/60" style={{ right: `${pct}%` }}>
            <span className="absolute -top-0.5 left-1 whitespace-nowrap rounded bg-black/70 px-1 text-[10px] text-white">playing now</span>
          </div>
        )}
      </div>
    </div>
  );
}

/** Where the delay goes: fixed waits built into the models, then the time each stage spends computing on
 *  the latest piece of audio, then the network and the browser. "Other" is whatever the parts do not explain. */
function Breakdown({ read, model, nf, up }: { read: Readout; model: ModelId; nf: boolean; up: boolean }) {
  const tm = read.tm, ms = (k: string) => (typeof tm[k] === "number" ? tm[k] / 1000 : NaN);
  type Row = [string, number, string?];
  const add = (...k: string[]) => { const v = k.map(ms).filter(isFinite); return v.length ? v.reduce((x, y) => x + y, 0) : NaN; };
  const comp: Row[] = [];
  if (nf) comp.push(["Nearfield", ms("iso")]);
  if (model.startsWith("antflash")) {
    comp.push(["Ant Flash", add("ear", "speaker", "mouth", "post")]);
    if (up) comp.push(["Audio Upscaler", ms("up")]);
  } else if (model === "upscaler") comp.push(["Audio Upscaler", add("up1", "up2")]);
  else comp.push(["Nearfield", ms("nf")]);

  // fixed waits, one line per model
  const fixed: Row[] = [];
  for (const [l, v] of read.parts) {
    const name = /nearfield/i.test(l) ? "Nearfield" : /upscaler/i.test(l) ? "Audio Upscaler" : "Ant Flash";
    const r = fixed.find((x) => x[0] === name);
    if (r) r[1] += v / 1000; else fixed.push([name, v / 1000]);
  }
  const net: Row[] = [["Network, there and back", read.rtt], ["Playback in the browser", read.play]];
  const sum = (rows: Row[]) => rows.map((r) => r[1]).filter(isFinite).reduce((a, b) => a + b, 0);
  const known = sum(fixed) + sum(comp) + sum(net);
  const other = isFinite(read.lag) && isFinite(read.rtt) ? Math.max(0, read.lag - known) : NaN;
  const groups: { title: string; color: string; rows: Row[] }[] = [
    { title: "Look-ahead built into the models", color: "#64748b", rows: fixed },
    { title: "Computing on the server", color: "var(--color-neon)", rows: comp },
    { title: "Getting there and back", color: "#8b7cf6", rows: net },
    { title: "Other", color: "#3f3f46", rows: [["Hops inside our servers and timing jitter", other]] },
  ];
  const f = (v: number) => (isFinite(v) && v > 0 ? `${Math.round(v * 1000)} ms` : "—");
  const barT = Math.max(isFinite(read.lag) ? read.lag : 0, groups.reduce((a, g) => a + sum(g.rows), 0)) || 1;

  return (
    <div className="card p-4 sm:p-7">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <p className="mono-label">where the time goes</p>
        <p className="text-sm tabular-nums text-[var(--color-muted)]">
          total <span className="text-[var(--color-fg)]">{f(read.lag)}</span>
        </p>
      </div>
      <div className="mt-4 flex h-3 w-full overflow-hidden rounded-full bg-[var(--color-border)]">
        {groups.map((g) => {
          const w = (sum(g.rows) / barT) * 100;
          return w > 0 ? <div key={g.title} style={{ width: `${w}%`, background: g.color }} title={g.title} /> : null;
        })}
      </div>
      <div className="mt-6 space-y-5">
        {groups.map((g) => (
          <div key={g.title}>
            <div className="flex items-center justify-between gap-3">
              <p className="flex items-center gap-2 text-sm font-semibold text-[var(--color-fg)]">
                <span className="inline-block h-2.5 w-2.5 shrink-0 rounded-full" style={{ background: g.color }} />
                {g.title}
              </p>
              <p className="shrink-0 text-sm tabular-nums text-[var(--color-fg)]">{f(sum(g.rows))}</p>
            </div>
            <dl className="mt-2 space-y-1 border-l border-[var(--color-border)] pl-4">
              {g.rows.map(([l, v, u]) => (
                <div key={l} className="flex items-baseline justify-between gap-3 text-xs sm:text-sm">
                  <dt className="text-[var(--color-muted)]">
                    {l}
                    {u && <span className="ml-1 text-[var(--color-dim)]">({u})</span>}
                  </dt>
                  <dd className="shrink-0 tabular-nums text-[var(--color-fg)]">{f(v)}</dd>
                </div>
              ))}
            </dl>
          </div>
        ))}
      </div>
      <p className="mt-5 text-xs leading-relaxed text-[var(--color-dim)]">
        Computing times are per piece of audio: 200 ms for Ant Flash and its upscaler, 100 ms for the others. Each model
        runs on its own processor thread, so the next piece starts while the last one finishes. The network share depends on where you are: the models run in Mumbai.
      </p>
    </div>
  );
}
