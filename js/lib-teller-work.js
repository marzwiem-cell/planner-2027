// Makes the storyteller's speech, away from the page so that nothing on screen waits for it. The model files are read from this device.
import * as ort from '../vendor/ort/ort.wasm.min.mjs';
ort.env.wasm.numThreads = 1; ort.env.logLevel = 'error';
const S = {}, V = {}, T = (t, d, s) => new ort.Tensor(t, d, s); let C, X, file;
const flat = v => T('float32', Float32Array.from(v.data.flat(9)), v.dims);
// The text in the form the model was taught: plain quotes, and a dash becomes the pause it stands for.
const clean = (t, l) => { t = t.normalize('NFKD').replace(/^\s*[–—-]\s*/, '').replace(/\s*[–—]\s*|\s+-\s+/g, ', ').replace(/‑/g, '-').replace(/[“”„«»]\s*/g, '"').replace(/[‘’´`]/g, "'").replace(/[_[\]|/#→←*~]/g, ' ').replace(/[♥☆♡©\\\u00ad\u200b-\u200f\ufeff]/g, '').replace(/\s+([,.!?;:])/g, '$1').replace(/,\s*,/g, ',').replace(/\s+/g, ' ').trim(); if (!/[.!?;:,'")\]}…؟،]$/.test(t)) t += '.'; return `<${l}>${t}</${l}>`; };
// A very long sentence is said in parts, cut where a reader would breathe.
const parts = t => { if (t.length <= 260) return [t]; const cuts = [...t.matchAll(/[;:،,)»”]\s|\s[–—]\s/g)].map(m => m.index + 1), mid = t.length / 2, near = l => l.sort((a, b) => Math.abs(a - mid) - Math.abs(b - mid))[0], c = near(cuts.filter(i => i > 60 && i < t.length - 60)) ?? near([...t.matchAll(/\s/g)].map(m => m.index)); return c ? [...parts(t.slice(0, c)), ...parts(t.slice(c))] : [t]; };
async function speak(text, { lang, voice, speed, steps }) {
  const s = clean(text, lang), ids = BigInt64Array.from({ length: s.length }, (_, i) => BigInt(X[s.charCodeAt(i)] ?? -1)), n = ids.length, st = V[voice] ??= await file(voice + '.json', 'json').then(j => ({ ttl: flat(j.style_ttl), dp: flat(j.style_dp) }));
  const ti = T('int64', ids, [1, n]), tm = T('float32', new Float32Array(n).fill(1), [1, 1, n]), d = (await S.dp.run({ text_ids: ti, style_dp: st.dp, text_mask: tm })).duration.data[0] / speed, emb = (await S.te.run({ text_ids: ti, style_ttl: st.ttl, text_mask: tm })).text_emb;
  const chunk = C.ae.base_chunk_size * C.ttl.chunk_compress_factor, dim = C.ttl.latent_dim * C.ttl.chunk_compress_factor, len = Math.max(1, Math.ceil(d * C.ae.sample_rate / chunk)), lm = T('float32', new Float32Array(len).fill(1), [1, 1, len]), all = T('float32', [steps], [1]);
  let x = Float32Array.from({ length: dim * len }, () => Math.sqrt(-2 * Math.log(Math.max(1e-4, Math.random()))) * Math.cos(2 * Math.PI * Math.random()));
  for (let i = 0; i < steps; i++) x = (await S.ve.run({ noisy_latent: T('float32', x, [1, dim, len]), text_emb: emb, style_ttl: st.ttl, latent_mask: lm, text_mask: tm, current_step: T('float32', [i], [1]), total_step: all })).denoised_latent.data;
  const w = (await S.vo.run({ latent: T('float32', x, [1, dim, len]) })).wav_tts.data; let a = 0, z = Math.min(w.length, Math.floor(d * C.ae.sample_rate)); while (a < z && Math.abs(w[a]) < .006) a++; while (z > a && Math.abs(w[z - 1]) < .006) z--;
  const m = Math.floor(C.ae.sample_rate * .03); return w.slice(Math.max(0, a - m), Math.min(w.length, z + 2 * m));
}
// One sound file: the words, then the silence that belongs after them.
function wav(list, rest) {
  const r = C.ae.sample_rate, gap = Math.floor(r * .16), n = list.reduce((s, x) => s + x.length + gap, -gap) + Math.floor(r * rest / 1000), v = new DataView(new ArrayBuffer(44 + n * 2)), o = new Int16Array(v.buffer, 44), put = (i, s) => [...s].forEach((c, k) => v.setUint8(i + k, c.charCodeAt(0)));
  put(0, 'RIFF'); v.setUint32(4, 36 + n * 2, true); put(8, 'WAVEfmt '); v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true); v.setUint32(24, r, true); v.setUint32(28, r * 2, true); v.setUint16(32, 2, true); v.setUint16(34, 16, true); put(36, 'data'); v.setUint32(40, n * 2, true);
  let at = 0; for (const x of list) { for (let i = 0; i < x.length; i++) o[at + i] = Math.max(-1, Math.min(1, x[i])) * 32767; at += x.length + gap; } return { b: new Blob([v.buffer], { type: 'audio/wav' }), secs: n / r, said: (n - Math.floor(r * rest / 1000)) / r };
}
onmessage = async ({ data: m }) => {
  try {
    if (m.open) {
      const c = await caches.open(m.open); file = async (n, as) => { const r = await c.match(m.base + n); if (!r) throw new Error('missing ' + n); return r[as](); };
      C = await file('tts.json', 'json'); X = await file('unicode_indexer.json', 'json'); for (const k of ['dp', 'te', 've', 'vo']) S[k] = await ort.InferenceSession.create(new Uint8Array(await file(k + '.onnx', 'arrayBuffer')), { executionProviders: ['wasm'], enableCpuMemArena: false });
      postMessage({ ready: true });
    } else { const t = performance.now(), l = []; for (const p of parts(m.text)) l.push(await speak(p, m)); const w = wav(l, m.rest); postMessage({ ...w, took: (performance.now() - t) / 1000 }); }
  } catch (e) { postMessage({ err: String(e?.message || e) }); }
};
