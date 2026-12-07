/**
 * Proof-of-work for the sign-up confirmation page (self-hosted; ALTCHA-compatible challenge format).
 * The server sends {algorithm: "SHA-256", challenge, salt, maxnumber, signature}; we find `number` with
 * sha256(salt + number) == challenge, splitting the range over a few Web Workers. Pure-JS SHA-256 on one
 * 64-byte block (salt + number is always shorter than 56 bytes), compared as words: no allocations per try.
 */
export type Challenge = { algorithm: string; challenge: string; salt: string; maxnumber: number; signature: string };
export type Solution = { algorithm: string; challenge: string; salt: string; signature: string; number: number };

const WORKER = `
const K = new Uint32Array([0x428a2f98,0x71374491,0xb5c0fbcf,0xe9b5dba5,0x3956c25b,0x59f111f1,0x923f82a4,0xab1c5ed5,
0xd807aa98,0x12835b01,0x243185be,0x550c7dc3,0x72be5d74,0x80deb1fe,0x9bdc06a7,0xc19bf174,0xe49b69c1,0xefbe4786,0x0fc19dc6,
0x240ca1cc,0x2de92c6f,0x4a7484aa,0x5cb0a9dc,0x76f988da,0x983e5152,0xa831c66d,0xb00327c8,0xbf597fc7,0xc6e00bf3,0xd5a79147,
0x06ca6351,0x14292967,0x27b70a85,0x2e1b2138,0x4d2c6dfc,0x53380d13,0x650a7354,0x766a0abb,0x81c2c92e,0x92722c85,0xa2bfe8a1,
0xa81a664b,0xc24b8b70,0xc76c51a3,0xd192e819,0xd6990624,0xf40e3585,0x106aa070,0x19a4c116,0x1e376c08,0x2748774c,0x34b0bcb5,
0x391c0cb3,0x4ed8aa4a,0x5b9cca4f,0x682e6ff3,0x748f82ee,0x78a5636f,0x84c87814,0x8cc70208,0x90befffa,0xa4506ceb,0xbef9a3f7,0xc67178f2]);
const W = new Uint32Array(64);
function first(s) {            // sha256(s)[0..3] as a word, plus the full state in H
  W.fill(0, 0, 16); const L = s.length;
  for (let i = 0; i < L; i++) W[i >> 2] |= s.charCodeAt(i) << (24 - (i & 3) * 8);
  W[L >> 2] |= 0x80 << (24 - (L & 3) * 8); W[15] = L * 8;
  for (let i = 16; i < 64; i++) {
    const a = W[i - 15], b = W[i - 2];
    const s0 = ((a >>> 7) | (a << 25)) ^ ((a >>> 18) | (a << 14)) ^ (a >>> 3);
    const s1 = ((b >>> 17) | (b << 15)) ^ ((b >>> 19) | (b << 13)) ^ (b >>> 10);
    W[i] = (W[i - 16] + s0 + W[i - 7] + s1) | 0;
  }
  let a = 0x6a09e667, b = 0xbb67ae85, c = 0x3c6ef372, d = 0xa54ff53a, e = 0x510e527f, f = 0x9b05688c, g = 0x1f83d9ab, h = 0x5be0cd19;
  for (let i = 0; i < 64; i++) {
    const S1 = ((e >>> 6) | (e << 26)) ^ ((e >>> 11) | (e << 21)) ^ ((e >>> 25) | (e << 7));
    const t1 = (h + S1 + ((e & f) ^ (~e & g)) + K[i] + W[i]) | 0;
    const S0 = ((a >>> 2) | (a << 30)) ^ ((a >>> 13) | (a << 19)) ^ ((a >>> 22) | (a << 10));
    const t2 = (S0 + ((a & b) ^ (a & c) ^ (b & c))) | 0;
    h = g; g = f; f = e; e = (d + t1) | 0; d = c; c = b; b = a; a = (t1 + t2) | 0;
  }
  H[0] = (0x6a09e667 + a) >>> 0; H[1] = (0xbb67ae85 + b) >>> 0; H[2] = (0x3c6ef372 + c) >>> 0; H[3] = (0xa54ff53a + d) >>> 0;
  H[4] = (0x510e527f + e) >>> 0; H[5] = (0x9b05688c + f) >>> 0; H[6] = (0x1f83d9ab + g) >>> 0; H[7] = (0x5be0cd19 + h) >>> 0;
}
const H = new Uint32Array(8);
onmessage = (ev) => {
  const { salt, target, start, end } = ev.data; const T = new Uint32Array(8);
  for (let i = 0; i < 8; i++) T[i] = parseInt(target.slice(i * 8, i * 8 + 8), 16) >>> 0;
  for (let n = start; n < end; n++) {
    first(salt + n);
    if (H[0] === T[0] && H[1] === T[1] && H[2] === T[2] && H[3] === T[3] && H[4] === T[4] && H[5] === T[5] && H[6] === T[6] && H[7] === T[7]) {
      postMessage({ n }); return;
    }
  }
  postMessage({ n: null });
};`;

export async function solve(ch: Challenge): Promise<Solution> {
  if (ch.algorithm !== "SHA-256") throw new Error("unsupported check");
  const url = URL.createObjectURL(new Blob([WORKER], { type: "text/javascript" }));
  const n = Math.max(1, Math.min(4, (typeof navigator !== "undefined" && navigator.hardwareConcurrency) || 2));
  const span = Math.ceil((ch.maxnumber + 1) / n);
  const workers = Array.from({ length: n }, () => new Worker(url));
  try {
    const found = await new Promise<number>((resolve, reject) => {
      let done = 0;
      workers.forEach((w, i) => {
        w.onmessage = (e: MessageEvent<{ n: number | null }>) => {
          if (e.data.n !== null) resolve(e.data.n);
          else if (++done === n) reject(new Error("no solution"));
        };
        w.onerror = () => reject(new Error("worker failed"));
        w.postMessage({ salt: ch.salt, target: ch.challenge, start: i * span, end: Math.min(ch.maxnumber + 1, (i + 1) * span) });
      });
    });
    return { algorithm: ch.algorithm, challenge: ch.challenge, salt: ch.salt, signature: ch.signature, number: found };
  } finally {
    workers.forEach((w) => w.terminate());
    URL.revokeObjectURL(url);
  }
}
