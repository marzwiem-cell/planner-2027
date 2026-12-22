// The storyteller: a warmer reading voice that lives on this device. It is downloaded once, on request, and the words of a book never leave the phone.
// Model: Supertonic 3 by Supertone, OpenRAIL-M licence, in the lighter form made for sherpa-onnx. Fixed versions, so the files can never change underneath.
const FULL = 'https://huggingface.co/Supertone/supertonic-3/resolve/3cadd1ee6394adea1bd021217a0e650ede09a323/', LIGHT = 'https://huggingface.co/csukuangfj2/sherpa-onnx-supertonic-3-tts-int8-2026-05-11/resolve/cca5a0e6c96e1d2c720986bf7e75fcc81dee3ae4/';
export const TELLERS = [['F5', 'Storyteller 1, a woman, low and steady'], ['F3', 'Storyteller 2, a woman, more lively'], ['M5', 'Storyteller 3, a man, deep and calm'], ['M1', 'Storyteller 4, a man, lighter']];
const STORE = 'voice-1', BASE = 'https://voice.invalid/', FILES = [['tts.json', FULL + 'onnx/tts.json', 8253], ['unicode_indexer.json', FULL + 'onnx/unicode_indexer.json', 277676], ...[['F5', 291479], ['F3', 290794], ['M5', 291469], ['M1', 291748]].map(([v, n]) => [v + '.json', `${FULL}voice_styles/${v}.json`, n]), ['dp.onnx', LIGHT + 'duration_predictor.int8.onnx', 3700147], ['te.onnx', LIGHT + 'text_encoder.int8.onnx', 36416150], ['vo.onnx', LIGHT + 'vocoder.int8.onnx', 25991073], ['ve.onnx', LIGHT + 'vector_estimator.int8.onnx', 78400833]], ENGINE = ['ort.wasm.min.mjs', 'ort-wasm-simd-threaded.mjs', 'ort-wasm-simd-threaded.wasm'].map(f => 'vendor/ort/' + f), ENGSIZE = 14848852;
const LANGS = 'en ko ja ar bg cs da de el es et fi fr hi hr hu id it lt lv nl pl pt ro ru sk sl sv tr uk vi'.split(' ');
export const TOTAL = FILES.reduce((s, f) => s + f[2], ENGSIZE), can = lang => LANGS.includes(lang) && !!(window.Worker && window.WebAssembly && window.caches);
export const has = async () => { try { const c = await caches.open(STORE), k = (await c.keys()).map(r => r.url); return [...FILES.map(f => f[0]), 'engine'].every(n => k.includes(BASE + n)); } catch { return false; } };
export const forget = async () => { close(); await caches.delete(STORE); };
let load = null; export const loading = () => load;
// Each file is checked against its size and kept as soon as it is complete, so a broken download goes on where it stopped.
export function fetchAll(tell) {
  if (load) { load.tell = tell; return load.done; } const me = load = { tell, n: 0, cut: new AbortController() }; let at = 0; const say = () => { me.n = at / TOTAL; me.tell?.(me.n); };
  me.done = (async () => {
    navigator.storage?.persist?.().catch(() => {}); const c = await caches.open(STORE), kept = (await c.keys()).map(r => r.url), e = await navigator.storage?.estimate?.().catch(() => null), need = FILES.filter(f => !kept.includes(BASE + f[0])).reduce((s, f) => s + f[2], 0); if (e?.quota && e.quota - e.usage < need * 1.1) throw Object.assign(new Error('full'), { name: 'QuotaExceededError' });
    if (!kept.includes(BASE + 'engine')) { for (const u of ENGINE) { const r = await fetch(u, { signal: me.cut.signal }); if (!r.ok) throw new Error(u); await r.arrayBuffer(); } await c.put(BASE + 'engine', new Response('1')); } at += ENGSIZE; say();
    for (const [n, u, size] of FILES) { if (kept.includes(BASE + n)) { at += size; say(); continue; } const r = await fetch(u, { credentials: 'omit', referrerPolicy: 'no-referrer', signal: me.cut.signal }); if (!r.ok) throw new Error(n); const got = [], rd = r.body.getReader(); let l = 0; for (;;) { const { done, value } = await rd.read(); if (done) break; got.push(value); l += value.length; at += value.length; say(); } if (l !== size) throw new Error(n + ' is not complete'); await c.put(BASE + n, new Response(new Blob(got))); }
  })().finally(() => { load = null; }); return me.done;
}
export const cancel = () => load?.cut.abort();

/* Several helpers work on different sentences at the same time. */
let crew = [], next = null, fail = null, pace = 0, seen = 0;
// Each helper takes about 300 MB of working memory, so a third joins only when the voice would otherwise fall behind.
const size = () => { const c = navigator.hardwareConcurrency || 4, m = navigator.deviceMemory || 4, most = m >= 8 && c >= 8 ? 3 : m >= 4 && c >= 4 ? 2 : 1; return crew.length < most && (crew.length < 2 || pace / crew.length > .75) ? crew.length + 1 : crew.length; };
// Finer speech where the phone has time for it, quicker speech where it does not.
const steps = () => pace && pace * 1.6 / crew.length < .6 ? 8 : 5;
export const slow = () => seen > 5 && pace / Math.max(1, crew.length) > .9;
// ask() gives the next sentence to prepare, or nothing. oops() hears when the voice cannot work here.
export function open(ask, oops) { next = ask; fail = oops; if (crew.length) work(); else hire(); }
function hire() {
  const w = new Worker(new URL('lib-teller-work.js', import.meta.url), { type: 'module' }), h = { w, free: false }; crew.push(h); const lost = e => { if (!crew.includes(h)) return; w.terminate(); crew = crew.filter(x => x !== h); h.job?.done(null); if (!crew.length) fail?.(e); };
  w.onerror = e => lost(e.message || 'the voice could not start'); w.onmessage = ({ data: m }) => {
    if (m.err && !h.job) { lost(m.err); return; } const j = h.job; h.job = null; h.free = true; if (j) { if (m.b) { const p = m.took / m.said * (5 / j.steps); pace = pace ? pace * .7 + p * .3 : p; seen++; } j.done(m.b ? m : null); }
    if (crew.every(x => x.free || x.job) && crew.length < size()) hire(); work();
  }; w.postMessage({ open: STORE, base: BASE });
}
export function work() { for (const h of crew) if (h.free) { const j = next?.(); if (!j) return; h.free = false; j.steps = steps(); h.job = j; const { done, ...m } = j; h.w.postMessage(m); } }
export function close() { next = fail = null; for (const h of crew) { h.w.terminate(); h.job?.done(null); } crew = []; }
