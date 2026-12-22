// Reading aloud with the voice of the phone, sentence by sentence. Only voices that live on the device are used, so the book is not sent anywhere.
import * as U from './util.js';
import { icon } from './icons.js';
import { A, on, sheet, field, opts, toast, closeSheet } from './ui.js';
import { L, pref } from './lib-db.js';
import { langName } from './lib-core.js';
import { pause } from './lib-audio.js';
const { esc } = U, $ = id => document.getElementById(id), T = window.speechSynthesis, BLOCK = 'p,li,h1,h2,h3,h4,h5,h6,blockquote,dd,dt,figcaption,pre,td,th,div,section,article,body';
let W = null;                                    // W: the reading going on now.
export const speaking = () => !!W;
// Voices arrive late on some phones.
const voices = async () => { if (!T) return []; let l = T.getVoices(); for (let i = 0; !l.length && i < 20; i++) { await new Promise(x => setTimeout(x, 100)); l = T.getVoices(); } return l; };
const base = s => (s || '').toLowerCase().split(/[-_]/)[0];
const fit = async lang => { const all = await voices(), near = all.filter(v => base(v.lang) === base(lang)); return { all, near, here: near.filter(v => v.localService) }; };
// The language the book gives, or a guess from its letters.
const tongue = (r, doc) => { const l = r.lang || doc.documentElement.lang || ''; if (l) return l; const t = (doc.body.textContent || '').slice(0, 4000); return /[\u0600-\u06ff]{3}/.test(t) ? 'ar' : (t.match(/\b(les?|des|une?|est|dans|que|pour)\b/gi) || []).length > (t.match(/\b(the|and|of|is|that|was|with)\b/gi) || []).length ? 'fr' : 'en'; };
// The sentences of a chapter, each with its place in the text.
function sentences(doc, lang) {
  const out = [], seg = (() => { try { return new Intl.Segmenter(lang, { granularity: 'sentence' }); } catch { return new Intl.Segmenter('en', { granularity: 'sentence' }); } })(), w = doc.createTreeWalker(doc.body, 4, n => n.parentElement?.closest('script,style,rt,[hidden]') ? 2 : 1); let host = null, nodes = [];
  const flush = () => {
    const text = nodes.map(n => n.data).join(''); let held = null; if (text.trim()) for (const p of seg.segment(text)) { const s = held ? { index: held.index, segment: held.segment + p.segment } : p; held = null; if (/^[\s\p{N}.)]{1,8}$/u.test(s.segment) && s.index + s.segment.length < text.trimEnd().length) { held = s; continue; }   // the number of a chapter is said with its title
      const lead = s.segment.length - s.segment.trimStart().length, body = s.segment.trim(); if (!/[\p{L}\p{N}]/u.test(body)) continue; const a = spot(nodes, s.index + lead), z = spot(nodes, s.index + lead + body.length); const g = doc.createRange(); g.setStart(...a); g.setEnd(...z); out.push({ t: body.replace(/\s/g, ' '), g, nodes, at: s.index + lead }); } nodes = [];
  };
  for (let n = w.nextNode(); n; n = w.nextNode()) { const h = n.parentElement.closest(BLOCK); if (h !== host) { flush(); host = h; } nodes.push(n); } flush(); return out;
}
const spot = (nodes, i) => { for (const n of nodes) { if (i <= n.data.length) return [n, i]; i -= n.data.length; } const n = nodes.at(-1); return [n, n.data.length]; };

export async function start(r) {
  if (!r?.voice) return; if (!T || !window.SpeechSynthesisUtterance || !Intl.Segmenter) { sheet('Read aloud', '<p>This browser has no reading voice.</p>'); return; }
  const doc = r.voice.doc(); if (!doc) return; const lang = tongue(r, doc), v = await fit(lang), name = langName(base(lang)) || 'this language';
  if (!v.here.length) { sheet('No voice for this book yet', `<p>This phone has no ${esc(name)} voice of its own. ${v.near.length ? 'The one it offers would send the text of your book to another company, so it is not used.' : ''}</p><p>On Android you can add one for free: open the phone's Settings, search for “text-to-speech”, choose the speech engine's settings, then “Install voice data” and ${esc(name)}. Close the planner fully and open it again afterwards.</p>`); return; }
  pause(); stop(); const w = W = { r, lang, list: v.here, i: 0, go: true, run: 0, still: 0 }; w.voice = pick(w); load(w); w.i = first(w); $('rdr').classList.add('saying'); draw(); say(w); w.watch = setInterval(() => watch(w), 1000);
}
const pick = w => w.list.find(v => v.voiceURI === L.prefs.voices?.[base(w.lang)]) || w.list.find(v => v.lang.toLowerCase() === w.lang.toLowerCase()) || w.list.find(v => v.default) || w.list[0];
const load = w => { w.doc = w.r.voice.doc(); w.s = sentences(w.doc, w.lang); };
const first = w => { const i = w.s.findIndex(x => w.r.voice.shows(x.g)); if (i >= 0) return i; const n = w.s.findIndex(x => w.r.voice.after(x.g)); return n >= 0 ? n : Math.max(0, w.s.length - 1); };
export function stop() { const w = W; if (!w) return; W = null; w.run++; clearInterval(w.watch); T.cancel(); w.r.voice.mark(null); $('rdr')?.classList.remove('saying'); const e = $('rsay'); if (e) { e.hidden = true; e.innerHTML = ''; } }
// Speaks the current sentence, then goes on. Stopping and starting again always begins at a sentence.
async function say(w) {
  const mine = ++w.run; T.cancel(); if (W !== w || !w.go) return; const s = w.s[w.i]; if (!s) { await onward(w, mine); return; }
  if (!s.g.startContainer.isConnected || w.doc !== w.r.voice.doc()) { load(w); w.i = first(w); say(w); return; }
  if (!w.r.voice.shows(s.g)) await w.r.voice.follow(s.g); if (W !== w || mine !== w.run) return; w.r.voice.mark(s.g); w.r.alive(); w.still = 0;
  const u = w.u = new SpeechSynthesisUtterance(s.t); u.voice = w.voice; u.lang = w.voice.lang; u.rate = L.prefs.rate || 1; let turned = false;
  // A sentence that runs over the page: the page turns when the voice arrives there, on phones that say which word is spoken.
  u.onboundary = e => { if (W !== w || mine !== w.run || turned || !(e.charIndex > 0)) return; const g = w.doc.createRange(), a = spot(s.nodes, s.at + e.charIndex + 1); g.setStart(a[0], Math.max(0, a[1] - 1)); g.setEnd(...a); if (w.r.voice.after(g)) { turned = true; w.r.voice.follow(g); } };
  const next = () => { if (W !== w || mine !== w.run) return; w.fails = 0; w.i++; say(w); }; u.onend = next;
  u.onerror = e => { if (W !== w || mine !== w.run || ['interrupted', 'canceled'].includes(e.error)) return; if ((w.fails = (w.fails || 0) + 1) > 2 || e.error === 'not-allowed') { hold(w); toast('The voice stopped. Press play to go on.'); } else setTimeout(() => W === w && mine === w.run && say(w), 400); }; T.speak(u);
}
async function onward(w, mine) { w.r.voice.mark(null); const more = await w.r.voice.next(); if (W !== w || mine !== w.run) return; if (!more) { stop(); toast('The end of the book'); return; } load(w); w.i = 0; w.empty = w.s.length ? 0 : (w.empty || 0) + 1; if (w.empty > 40) { stop(); return; } say(w); }
// Some phones fall silent when the screen sleeps, without saying so. The sentence starts again when the page is seen.
const watch = w => { if (W !== w || !w.go || document.visibilityState !== 'visible' || w.r.busy) return; if (T.speaking || T.pending) { w.still = 0; return; } if (++w.still >= 3) { w.still = 0; say(w); } };
const hold = w => { w.go = false; w.run++; T.cancel(); draw(); };
// The reader moved: the voice follows to the page that is open now.
export const moved = r => { const w = W; if (!w || w.r !== r || r.voice.busy) return; if (w.doc !== r.voice.doc()) load(w); else if (w.s[w.i] && r.voice.shows(w.s[w.i].g)) return; const n = first(w); w.i = n; if (w.go) say(w); else r.voice.mark(w.s[n]?.g); };
function draw() { const e = $('rsay'), w = W; if (!e || !w) return; e.hidden = false; const b = (a, p, i, l) => `<button class="ib" ${A('l-r-say', a)} aria-label="${l}">${icon(i)}</button>`; e.innerHTML = b('close', '', 'close', 'Stop reading aloud') + b('back', '', 'prev', 'Sentence before') + `<button class="ib sg" ${A('l-r-say', 'go')} aria-label="${w.go ? 'Pause' : 'Go on reading'}">${icon(w.go ? 'pause' : 'play')}</button>` + b('next', '', 'next', 'Next sentence') + `<button class="lk" ${A('l-r-say', 'voice')} aria-label="Voice and speed">${L.prefs.rate || 1}×</button>`; }
on('l-r-say', k => {
  const w = W; if (!w) return false; w.r.alive(); if (k === 'close') { w.r.voice.save?.(); stop(); }
  else if (k === 'go') { if (w.go) hold(w); else { w.go = true; draw(); pause(); say(w); } }
  else if (k === 'back' || k === 'next') { w.i = U.clamp(w.i + (k === 'next' ? 1 : -1), 0, Math.max(0, w.s.length - 1)); if (w.go) say(w); else { const s = w.s[w.i]; if (s) (w.r.voice.shows(s.g) ? Promise.resolve() : w.r.voice.follow(s.g)).then(() => W === w && w.r.voice.mark(s.g)); } }
  else sheet('Voice and speed', `<div class="chips" role="group" aria-label="Speed">${[.75, .9, 1, 1.15, 1.3, 1.5].map(x => `<button type="button" class="chip" aria-pressed="${(L.prefs.rate || 1) === x}" ${A('l-r-rate', x)}>${x}×</button>`).join('')}</div>${field('Voice', `<select id="rvo" data-i="l-r-voice">${opts(w.list.map(v => [v.voiceURI, `${v.name}${w.list.some(y => y !== v && y.name === v.name) ? ` (${v.lang})` : ''}`]), w.voice.voiceURI)}</select>`)}<p class="soft sm">These voices are on your phone. The words of your book are not sent anywhere. Keep the screen on while it reads: most phones silence this voice when they are locked.</p>`);
  return false;
});
on('l-r-rate', x => { pref('rate', +x); closeSheet(); draw(); if (W?.go) say(W); return false; });
export const inputs = { 'l-r-voice': (p, uri) => { if (!W) return false; pref('voices', { ...L.prefs.voices, [base(W.lang)]: uri }); W.voice = pick(W); if (W.go) say(W); return false; } };
addEventListener('planner:listen', () => { if (W?.go) hold(W); }); addEventListener('pagehide', () => T?.cancel());
