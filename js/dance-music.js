// The studio's own tunes, played by the phone itself, so there is always music without a connection. Written for the planner, except the melody of the Can-can (Jacques Offenbach, 1858), which belongs to everyone.
const hz = n => 440 * 2 ** ((n - 69) / 12);
export const TUNES = { cancan: { bpm: 128, bars: 16 }, jasmine: { bpm: 104, bars: 16 }, rooftop: { bpm: 118, bars: 16 } };
function kit(c, out, seed = 7) {
  let r = seed; const rnd = () => (r = (r * 16807) % 2147483647) / 1073741823.5 - 1, noise = c.createBuffer(1, c.sampleRate, c.sampleRate); { const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = rnd(); }
  const env = (t, a, d, v) => { const g = c.createGain(); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + a); g.gain.exponentialRampToValueAtTime(.0008, t + a + d); g.connect(out); return g; };
  const osc = (type, f, t, len, g) => { const o = c.createOscillator(); o.type = type; o.frequency.setValueAtTime(f, t); o.connect(g); o.start(t); o.stop(t + len); return o; };
  const hiss = (t, d, v, type, f, q = .8) => { const s = c.createBufferSource(), b = c.createBiquadFilter(); s.buffer = noise; b.type = type; b.frequency.value = f; b.Q.value = q; s.connect(b); b.connect(env(t, .001, d, v)); s.start(t, (t * 7.3) % .6); s.stop(t + d + .05); };
  return {
    kick: (t, v = .8) => { const o = osc('sine', 150, t, .3, env(t, .002, .24, v)); o.frequency.exponentialRampToValueAtTime(46, t + .09); hiss(t, .012, v * .35, 'highpass', 1800); },
    clap: (t, v = .3) => { for (const d of [0, .011, .022]) hiss(t + d, .02, v * .6, 'bandpass', 1500, 1.2); hiss(t + .03, .14, v, 'bandpass', 1400, .9); },
    hat: (t, v = .09, d = .035) => hiss(t, d, v, 'highpass', 7500), shake: (t, v = .06) => hiss(t, .06, v, 'bandpass', 5200, 1.5),
    tom: (t, f, v = .3) => { const o = osc('sine', f, t, .25, env(t, .002, .18, v)); o.frequency.exponentialRampToValueAtTime(f * .7, t + .15); },
    bass: (t, n, d, v = .3) => { const f = c.createBiquadFilter(); f.type = 'lowpass'; f.frequency.setValueAtTime(900, t); f.frequency.exponentialRampToValueAtTime(200, t + d); f.connect(env(t, .006, d, v)); osc('sawtooth', hz(n), t, d + .1, f); osc('sine', hz(n), t, d + .1, f); },
    chord: (t, ns, d, v = .07) => { const f = c.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 2400; f.connect(env(t, .008, d, v)); for (const n of ns) { const a = osc('sawtooth', hz(n), t, d + .1, f); a.detune.value = 6; const b = osc('sawtooth', hz(n), t, d + .1, f); b.detune.value = -6; } },
    pluck: (t, n, d, v = .14) => { osc('triangle', hz(n), t, d + .1, env(t, .004, d, v)); osc('sine', hz(n) * 2, t, d * .6 + .1, env(t, .003, d * .5, v * .4)); },
  };
}
const PARTS = {
  // Eight bars of the galop in D, twice: the second time with chords and an octave above.
  cancan(k, B) {
    const D = 74, E = 76, F = 78, G = 79, A = 81, b = 83, C = 85, D2 = 86, _ = 0;
    const a = [D, _, _, _, E, G, F, E, A, _, A, _, A, b, F, G, E, _, E, _, E, G, F, E], tune = [...a, D2, C, b, A, G, F, E, _, ...a, D, A, E, F, D, _, D, _];   // eighth notes; four to each bar of the original, eight to a bar here
    const ch = [[50, 57, 62, 66], [45, 57, 61, 64], [50, 57, 62, 66], [45, 57, 61, 64], [50, 57, 62, 66], [45, 57, 61, 64], [50, 57, 62, 66], [45, 57, 62, 66]];
    for (let rep = 0; rep < 2; rep++) for (let bar = 0; bar < 8; bar++) { const t = (rep * 8 + bar) * 4 * B, c = ch[bar];
      for (let q = 0; q < 4; q++) { k.kick(t + q * B); if (q % 2) k.clap(t + q * B); k.hat(t + (q + .5) * B, .12, .06); k.bass(t + (q + .5) * B, c[0] - 12 + (q % 2 ? 7 : 0), B * .4, .3); if (rep) k.chord(t + (q + .5) * B, c.slice(1), B * .3, .06); }
      for (let e = 0; e < 8; e++) { const n = tune[bar * 8 + e]; if (n) { const hold = !tune[bar * 8 + e + 1] && e < 7 ? 1.7 : .8; k.pluck(t + e * B / 2, n, B / 2 * hold, .2); if (rep) k.pluck(t + e * B / 2, n + 12, B / 2 * hold * .7, .06); } } }
  },
  // A slow, swaying Latin beat in A minor.
  jasmine(k, B) {
    const ch = [[45, 57, 60, 64], [41, 57, 60, 65], [43, 55, 59, 62], [40, 56, 59, 64]], mel = [[76, 0, 0, 72, 0, 0, 69, 0, 71, 0, 72, 0, 74, 0, 72, 0], [69, 0, 0, 72, 0, 0, 77, 0, 76, 0, 0, 0, 74, 0, 72, 0], [74, 0, 0, 71, 0, 0, 67, 0, 69, 0, 71, 0, 74, 0, 72, 0], [71, 0, 0, 0, 68, 0, 71, 0, 76, 0, 0, 0, 0, 0, 0, 0]], end = [71, 0, 0, 0, 72, 0, 71, 0, 69, 0, 0, 0, 0, 0, 0, 0];
    for (let bar = 0; bar < 16; bar++) { const t = bar * 4 * B, c = ch[bar % 4], s = B / 4, m = bar === 15 ? end : mel[bar % 4];
      for (let q = 0; q < 4; q++) k.kick(t + q * B, .75); for (const h of [3, 6, 11, 14]) k.clap(t + h * s, .2); for (let i = 0; i < 16; i++) k.shake(t + i * s, i % 4 === 0 ? .09 : .045); if (bar % 4 === 3) { k.tom(t + 13 * s, 220); k.tom(t + 15 * s, 170); }
      for (const [i, d] of [[0, 3], [3, 3], [6, 2], [8, 3], [11, 3], [14, 2]]) k.bass(t + i * s, c[0] - 0 + (i === 14 ? 12 : 0), d * s * .8, .32);
      for (const i of [0, 3, 6, 10, 12]) k.chord(t + i * s, c.slice(1), s * 1.3, .055);
      if (bar >= 4) m.forEach((n, i) => n && k.pluck(t + i * s, n, s * 2.6, .17)); }
  },
  // Four on the floor, with a disco bass.
  rooftop(k, B) {
    const ch = [[40, 59, 62, 67], [45, 57, 61, 67], [38, 57, 61, 66], [47, 57, 62, 66]], mel = [[71, 0, 74, 0, 0, 76, 0, 74], [73, 0, 0, 71, 0, 69, 0, 0], [69, 0, 73, 0, 0, 74, 0, 78], [76, 0, 74, 0, 73, 0, 71, 0]];
    for (let bar = 0; bar < 16; bar++) { const t = bar * 4 * B, c = ch[bar % 4], h = B / 2;
      for (let q = 0; q < 4; q++) { k.kick(t + q * B); if (q % 2) k.clap(t + q * B, .28); k.hat(t + q * B + h, .14, .09); k.hat(t + q * B + h / 2, .05); k.hat(t + q * B + h * 1.5, .05); k.bass(t + q * B, c[0], h * .8, .32); k.bass(t + q * B + h, c[0] + 12, h * .7, .24); }
      k.chord(t + h, c.slice(1), h * .7, .06); k.chord(t + B * 1.75, c.slice(1), h * .5, .05); k.chord(t + B * 2.5, c.slice(1), h * .7, .06); k.chord(t + B * 3.5, c.slice(1), h * .5, .05);
      if (bar >= 4) mel[bar % 4].forEach((n, i) => n && k.pluck(t + i * h, n + (bar >= 12 ? 12 : 0), h * 1.3, bar >= 12 ? .11 : .15)); }
  },
};
const made = {};
// Written in short pieces that are then laid over each other, which a phone does several times faster than one long piece. What rings past the end is carried to the start, so the loop has no seam.
export function loop(id, sr = 32000) {
  return made[id] ??= (async () => {
    const { bpm, bars } = TUNES[id], B = 60 / bpm, n = Math.round(bars * 4 * B * sr), sum = new Float32Array(n), two = 8 * B;
    for (let b = 0; b < bars / 2; b++) {
      const from = Math.round(b * two * sr), c = new OfflineAudioContext(1, Math.ceil((two + 1.2) * sr), sr), k = kit(c, c.destination, 7 + b), part = {};
      for (const f in k) part[f] = (t, ...a) => { const x = t - b * two; if (x > -.0005 && x < two - .0005) k[f](Math.max(0, x), ...a); };
      PARTS[id](part, B); const d = (await c.startRendering()).getChannelData(0); for (let i = 0; i < d.length; i++) sum[(from + i) % n] += d[i];
    }
    const buf = new AudioBuffer({ length: n, sampleRate: sr, numberOfChannels: 1 }), o = buf.getChannelData(0); for (let i = 0; i < n; i++) o[i] = Math.tanh(sum[i] * .8) * .85; return buf;
  })().catch(e => { delete made[id]; throw e; });
}
