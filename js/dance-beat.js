// Finding the beat: a steady clock over a player that only reports its time now and then, the beat from taps, and the beat straight from a sound file.
export class Clock {
  constructor() { this.reset(); }
  reset() { this.l = []; this.on = false; this.at = 0; this.off = null; }
  // Reports arrive late, never early, so the furthest ahead of the recent ones is the truest.
  feed(t, now = performance.now()) { const o = t - now / 1000; if (this.l.length && Math.abs(o - this.off) > .6) this.l = []; this.l.push(o); if (this.l.length > 12) this.l.shift(); const to = Math.max(...this.l); this.off = this.off === null || Math.abs(to - this.off) > .12 ? to : this.off + (to - this.off) * .25; this.at = t; }
  play() { if (!this.on) { this.on = true; this.l = []; this.off = null; } }
  stop() { if (this.on) { this.at = this.now(); this.on = false; } }
  now(ms = performance.now()) { return this.on && this.off !== null ? this.off + ms / 1000 : this.at; }
}
export const wrap = (x, m) => ((x % m) + m) % m;
const med = l => [...l].sort((a, b) => a - b)[l.length >> 1];
// The beat from taps. With a known tempo only the moment is needed; otherwise the tempo is measured too. Returns null when the taps are too uneven.
export function fitTaps(taps, bpm = 0) {
  if (taps.length < 6) return null;
  const gaps = taps.slice(1).map((t, i) => t - taps[i]), g = med(gaps); if (!(g > .2 && g < 2.4)) return null;
  let P;
  if (bpm) P = 60 / bpm;
  else {
    let n = 0; const xs = [0]; for (const x of gaps) { n += Math.max(1, Math.round(x / g)); xs.push(n); }
    const mx = xs.reduce((a, b) => a + b, 0) / xs.length, mt = taps.reduce((a, b) => a + b, 0) / taps.length; P = xs.reduce((s, x, i) => s + (x - mx) * (taps[i] - mt), 0) / xs.reduce((s, x) => s + (x - mx) ** 2, 0);
    while (60 / P < 75) P /= 2; while (60 / P > 180) P *= 2;
    const b = 60 / P; if (Math.abs(b - Math.round(b)) < .35) P = 60 / Math.round(b);   // most dance music sits on a whole number
  }
  let c = 0, s = 0; for (const t of taps) { const a = 2 * Math.PI * t / P; c += Math.cos(a); s += Math.sin(a); }
  if (Math.hypot(c, s) / taps.length < .72) return null;
  const ph = wrap(Math.atan2(s, c) / (2 * Math.PI) * P, P); return { bpm: Math.round(600000 / P) / 10000, t0: ph + Math.round((taps[0] - ph) / P) * P };
}
// Taps given later in the same song correct a tempo that was a hair off.
export function refine(old, neu) {
  const gap = neu.t0 - old.t0; if (Math.abs(gap) < 25) return neu; const n = Math.round(gap * old.bpm / 60), b = n * 60 / gap; return n && Math.abs(b / old.bpm - 1) < .01 ? { bpm: b, t0: neu.t0 } : neu;
}
function fft(re, im) {
  const n = re.length; for (let i = 1, j = 0; i < n; i++) { let b = n >> 1; for (; j & b; b >>= 1) j ^= b; j ^= b; if (i < j) { [re[i], re[j]] = [re[j], re[i]]; [im[i], im[j]] = [im[j], im[i]]; } }
  for (let l = 2; l <= n; l <<= 1) { const w = -2 * Math.PI / l, h = l >> 1; for (let k = 0; k < h; k++) { const c = Math.cos(w * k), s = Math.sin(w * k); for (let i = k; i < n; i += l) { const j = i + h, x = re[j] * c - im[j] * s, y = re[j] * s + im[j] * c; re[j] = re[i] - x; im[j] = im[i] - y; re[i] += x; im[i] += y; } } }
}
// The beat of a recording (one channel). Listens for sudden rises in the sound, then looks for the steady tempo that best explains them.
export async function detect(pcm, sr, rest = () => new Promise(r => setTimeout(r))) {
  const N = 1024, hop = Math.round(sr / 100), F = Math.floor((pcm.length - N) / hop); if (F < 600) return null;
  const fps = sr / hop, on = new Float32Array(F), win = Float32Array.from({ length: N }, (_, i) => .5 - .5 * Math.cos(2 * Math.PI * i / N)), re = new Float32Array(N), im = new Float32Array(N), H = N >> 1; let last = new Float32Array(H);
  for (let f = 0; f < F; f++) {
    for (let i = 0; i < N; i++) { re[i] = pcm[f * hop + i] * win[i]; im[i] = 0; } fft(re, im);
    const mag = new Float32Array(H); let s = 0, lo = 0; for (let k = 1; k < H; k++) { mag[k] = Math.log1p(40 * Math.hypot(re[k], im[k])); const d = mag[k] - last[k]; if (d > 0) { s += d; if (k * sr / N < 170) lo += d; } } on[f] = f ? s / H + lo / 8 : 0; last = mag;
    if (f % 1500 === 1499) await rest();
  }
  // Only what stands out from its surroundings counts.
  const W = Math.round(fps * .4), pre = new Float64Array(F + 1); for (let i = 0; i < F; i++) pre[i + 1] = pre[i] + on[i];
  const x = on.map((v, i) => { const a = Math.max(0, i - W), b = Math.min(F, i + W); return Math.max(0, v - (pre[b] - pre[a]) / (b - a)); }); const mean = x.reduce((a, b) => a + b, 0) / F || 1;
  const BINS = 48, test = bpm => { const P = 60 / bpm * fps, h = new Float64Array(BINS); for (let i = 0; i < F; i++) h[Math.floor((i / P) % 1 * BINS)] += x[i]; let best = 0, at = 0; for (let b = 0; b < BINS; b++) { const v = h[b] * 2 + h[(b + 1) % BINS] + h[(b + BINS - 1) % BINS]; if (v > best) { best = v; at = b; } } const v0 = h[(at + BINS - 1) % BINS], v1 = h[at], v2 = h[(at + 1) % BINS], d = (v2 - v0) / (v0 + v1 + v2 || 1); return [best * BINS / 4 / F / mean, (at + .5 + d) / BINS * P / fps]; };
  const prior = b => Math.exp(-.5 * (Math.log2(b / 118) / .5) ** 2); let top = [0, 0]; const step = Math.max(.01, 12 / (F / fps));
  for (let b = 72; b < 180; b += step) { const v = test(b)[0] * prior(b); if (v > top[0]) top = [v, b]; if (Math.round((b - 72) / step) % 200 === 0) await rest(); }
  let b = top[1], best = [0]; for (let c = b - step * 1.5; c <= b + step * 1.5; c += step / 12) { const r = test(c); if (r[0] > best[0]) best = [...r, c]; }
  // Whole numbers win when they explain the sound just as well.
  const w = Math.round(best[2]); if (Math.abs(w - best[2]) < .12) { const r = test(w); if (r[0] > best[0] * .97) best = [...r, w]; }
  return { bpm: best[2], t0: best[1] + N / 2 / sr, sure: best[0] };
}
