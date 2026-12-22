// Nature sounds, made on the device from filtered noise and small tones. There is no recording to download and nothing to license.
// Every maker takes any audio context, so the same code can also be written to a file and checked.
import { S, save } from './store.js';
import { lightNow } from './sun.js';
export const KINDS = { auto: ['With the day', 'Birds and breeze by day, crickets after dusk'], garden: ['Garden breeze', 'Soft wind, leaves and a few birds'], night: ['Calm night', 'Crickets and quiet air'], sea: ['Slow sea', 'Long, even waves'], rain: ['Gentle rain', 'Steady rain and small drops'], fire: ['Fireside', 'A low fire and its crackle'], noise: ['Soft white noise', 'Even and quiet, for concentration'] };
export const real = k => k === 'auto' ? lightNow() === 'night' ? 'night' : 'garden' : k;
const rnd = (a, b) => a + Math.random() * (b - a);
// Pink noise in a seamless loop: its end melts into its beginning.
const noises = new WeakMap();
function pink(ctx) {
  if (noises.has(ctx)) return noises.get(ctx);
  const n = Math.round(ctx.sampleRate * 14), x = Math.round(ctx.sampleRate * 1.5), b = ctx.createBuffer(2, n, ctx.sampleRate);
  for (let c = 0; c < 2; c++) { const o = new Float32Array(n + x); let a = 0, d = 0, e = 0; for (let i = 0; i < n + x; i++) { const w = Math.random() * 2 - 1; a = .99765 * a + w * .099046; d = .963 * d + w * .2965164; e = .57 * e + w * 1.0526913; o[i] = (a + d + e + w * .1848) * .16; }
    const out = b.getChannelData(c); out.set(o.subarray(0, n)); for (let i = 0; i < x; i++) { const q = i / x * Math.PI / 2; out[i] = o[i] * Math.sin(q) + o[n + i] * Math.cos(q); } }
  noises.set(ctx, b); return b;
}
// A loop filled with small events, written by hand into a buffer.
function loop(ctx, secs, fill) { const b = ctx.createBuffer(2, Math.round(ctx.sampleRate * secs), ctx.sampleRate); fill(b.getChannelData(0), b.getChannelData(1), ctx.sampleRate, b.length); return b; }
const drop = (L, R, sr, n, at, len, pan, f) => { const s = Math.floor(at * sr), m = Math.floor(len * sr); for (let i = 0; i < m; i++) { const v = f(i / sr, i / m); L[(s + i) % n] += v * Math.cos(pan * Math.PI / 2); R[(s + i) % n] += v * Math.sin(pan * Math.PI / 2); } };
export function make(ctx, kind, out) {
  const live = [], node = (n, to) => { n.connect(to); return n; };
  const gain = (v, to = out) => { const g = ctx.createGain(); g.gain.value = v; return node(g, to); };
  const filt = (type, f, q, to) => { const x = ctx.createBiquadFilter(); x.type = type; x.frequency.value = f; x.Q.value = q; return node(x, to); };
  const play = (b, to, rate = 1) => { const s = ctx.createBufferSource(); s.buffer = b; s.loop = true; s.playbackRate.value = rate; s.connect(to); s.start(0, rnd(0, b.duration)); live.push(s); };
  // Slow swells. Two that never meet again at the same point sound like weather, not like a machine.
  const swell = (param, depth, ...hz) => hz.forEach((f, i) => { const o = ctx.createOscillator(), g = ctx.createGain(); o.frequency.value = f; g.gain.value = depth / (i + 1); o.connect(g).connect(param); o.start(); live.push(o); });
  const P = pink(ctx); let each = null;
  if (kind === 'garden' || kind === 'night') {
    const day = kind === 'garden', w = gain(day ? .42 : .17), f = filt('lowpass', day ? 760 : 520, .3, w); play(P, f, .8); swell(w.gain, day ? .2 : .08, .061, .103); swell(f.frequency, day ? 260 : 90, .047, .083);
    if (day) { const l = gain(.05), r = filt('bandpass', 3600, .5, l); play(P, r); swell(l.gain, .028, .061, .127); }
  }
  if (kind === 'garden') {
    // Birds, near and far: short whistles that glide, a few at a time, with silences between them.
    const far = gain(1), song = t => { const base = rnd(2300, 3900), n = Math.floor(rnd(2, 6)), vol = rnd(.02, .07), pan = ctx.createStereoPanner(); pan.pan.value = rnd(-.8, .8); node(pan, far); let at = t; const up = Math.random() < .5 ? 1 : -1, len = rnd(.07, .16);
      for (let i = 0; i < n; i++) { const o = ctx.createOscillator(), g = ctx.createGain(), k = base * rnd(.94, 1.06); o.frequency.setValueAtTime(k, at); o.frequency.exponentialRampToValueAtTime(k * (1 + up * rnd(.12, .3)), at + len * .6); o.frequency.exponentialRampToValueAtTime(k * rnd(.95, 1.08), at + len); g.gain.setValueAtTime(0, at); g.gain.linearRampToValueAtTime(vol, at + len * .3); g.gain.linearRampToValueAtTime(0, at + len); o.connect(g).connect(pan); o.start(at); o.stop(at + len + .02); at += len + rnd(.05, .16); } };
    let next = ctx.currentTime + 1.5; each = until => { while (next < until) { song(next); if (Math.random() < .3) song(next + rnd(.5, 1.1)); next += rnd(1.8, 6.5); } };
  }
  if (kind === 'night') {
    // Crickets: four of them, each with its own pitch, pace and place.
    [[4350, 1.15, .22, .042], [4720, 1.42, .8, .03], [3980, .93, .55, .025], [5100, 1.7, .4, .013]].forEach(([hz, gap, pan, v]) => { const turns = 9, b = loop(ctx, turns * gap, (L, R, sr, n) => { for (let k = 0; k < turns; k++) { const pulses = 3 + (k % 3 === 0), t0 = k * gap + rnd(0, .05); for (let j = 0; j < pulses; j++) drop(L, R, sr, n, t0 + j * .034, .024, pan, (t, q) => Math.sin(2 * Math.PI * hz * t) * Math.sin(Math.PI * q) ** 2 * v); } }); const g = gain(1); swell(g.gain, .25, rnd(.02, .05)); play(b, g); });
  }
  if (kind === 'sea') { const g = gain(.42), f = filt('lowpass', 620, .2, g); play(P, f, .9); swell(g.gain, .2, .095, .067); swell(f.frequency, 330, .095, .067); const h = gain(.03), r = filt('highpass', 2200, .2, h); play(P, r); swell(h.gain, .025, .095, .067); play(P, filt('lowpass', 120, .3, gain(.4)), .6); }
  if (kind === 'rain') { play(P, filt('highpass', 900, .2, filt('lowpass', 7000, .2, gain(.42)))); play(P, filt('lowpass', 400, .2, gain(.16)), .7); play(loop(ctx, 11, (L, R, sr, n) => { for (let i = 0; i < 260; i++) { const hz = rnd(1100, 3400), v = rnd(.004, .03); drop(L, R, sr, n, rnd(0, 11), .03, Math.random(), (t, q) => Math.sin(2 * Math.PI * (hz + 900 * q) * t) * Math.min(1, q * 12) * Math.exp(-q * 6) * v); } }), gain(1)); }
  if (kind === 'fire') { const g = gain(.34), f = filt('lowpass', 420, .3, g); play(P, f, .7); swell(g.gain, .15, .11, .29); play(P, filt('bandpass', 900, .4, gain(.09))); play(loop(ctx, 17, (L, R, sr, n) => { for (let i = 0; i < 150; i++) { const big = Math.random() < .12, v = big ? rnd(.16, .34) : rnd(.02, .1); let y = 0; const k = rnd(.25, .8); drop(L, R, sr, n, rnd(0, 17), big ? rnd(.012, .035) : rnd(.003, .01), rnd(.25, .75), (t, q) => { y += k * (Math.random() * 2 - 1 - y); return y * Math.min(1, q * 20) * Math.exp(-q * 5) * v * 2; }); } }), gain(1)); }
  if (kind === 'noise') play(P, filt('lowpass', 5200, .1, gain(.4)));
  return { each, stop: t => live.forEach(s => { try { s.stop(t); } catch { /* already over */ } }) };
}

/* The player. It only ever starts from a tap. */
const P = () => S.settings.sound;
let ctx, master, now = null, tick = 0, ends = 0;
const tell = () => dispatchEvent(new Event('planner:sound'));
export const playing = () => !!now;
export const left = () => ends ? Math.max(0, Math.ceil((ends - Date.now()) / 6e4)) : 0;
const level = () => P().vol ** 2 * 1.6;
function swap(kind, fade) {
  const t = ctx.currentTime, g = ctx.createGain(); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(1, t + fade); g.connect(master);
  hush(fade); now = { kind, g, m: make(ctx, kind, g) }; now.m.each?.(t + 20);
}
function hush(fade) { if (!now) return; const { g, m } = now, t = ctx.currentTime; g.gain.cancelScheduledValues(t); g.gain.setValueAtTime(g.gain.value, t); g.gain.linearRampToValueAtTime(0, t + fade); m.stop(t + fade + .1); setTimeout(() => g.disconnect(), (fade + 1) * 1000); now = null; }
const beat = () => { if (!now) return; if (ends && Date.now() >= ends) return stop(8); const k = real(P().kind); if (k !== now.kind) swap(k, 6); now.m.each?.(ctx.currentTime + 20); };
export function start() {
  if (!ctx) { ctx = new AudioContext(); const c = ctx.createDynamicsCompressor(); master = ctx.createGain(); master.connect(c).connect(ctx.destination); }
  ctx.resume(); master.gain.setTargetAtTime(level(), ctx.currentTime, .05);
  if (now?.kind !== real(P().kind)) swap(real(P().kind), 2);
  ends = P().mins ? Date.now() + P().mins * 6e4 : 0; clearInterval(tick); tick = setInterval(beat, 5000); tell();
}
export function stop(fade = 1.2) { if (!now) return; hush(fade); ends = 0; clearInterval(tick); setTimeout(() => { if (!now) ctx.suspend(); }, (fade + .5) * 1000); tell(); }
export const setKind = k => { P().kind = k; save(); start(); };
export const setMins = n => { P().mins = +n; save(); if (now) ends = +n ? Date.now() + n * 6e4 : 0; tell(); };
export const setVol = v => { P().vol = Math.max(0, Math.min(1, +v)); save(); if (ctx) master.gain.setTargetAtTime(level(), ctx.currentTime, .08); };
