// Reading aloud, sentence by sentence, with the storyteller (lib-teller.js) or the voice of the phone. Only voices that live on the device are used, so the book is not sent anywhere.
import * as U from './util.js';
import { icon } from './icons.js';
import { A, on, sheet, field, opts, toast, closeSheet } from './ui.js';
import { L, pref, book, coverUrls } from './lib-db.js';
import { langName } from './lib-core.js';
import { pause } from './lib-audio.js';
import * as St from './lib-teller.js';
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
  const flush = () => { const from = out.length, title = /^H[1-6]$/.test(host?.tagName || '');
    const text = nodes.map(n => n.data).join(''); let held = null; if (text.trim()) for (const p of seg.segment(text)) { const s = held ? { index: held.index, segment: held.segment + p.segment } : p; held = null; if (/^[\s\p{N}.)]{1,8}$/u.test(s.segment) && s.index + s.segment.length < text.trimEnd().length) { held = s; continue; }   // the number of a chapter is said with its title
      const lead = s.segment.length - s.segment.trimStart().length, body = s.segment.trim(); if (!/[\p{L}\p{N}]/u.test(body)) continue; const a = spot(nodes, s.index + lead), z = spot(nodes, s.index + lead + body.length); const g = doc.createRange(); g.setStart(...a); g.setEnd(...z); out.push({ t: body.replace(/\s/g, ' '), g, nodes, at: s.index + lead, title, talk: /^[“«"‘—–]/.test(body), rest: 160, breath: 280 }); } if (out.length > from) Object.assign(out.at(-1), title ? { rest: 800, breath: 1200 } : { rest: 480, breath: 650 }); nodes = [];
  };
  for (let n = w.nextNode(); n; n = w.nextNode()) { const h = n.parentElement.closest(BLOCK); if (h !== host) { flush(); host = h; } nodes.push(n); } flush(); return out;
}
const spot = (nodes, i) => { for (const n of nodes) { if (i <= n.data.length) return [n, i]; i -= n.data.length; } const n = nodes.at(-1); return [n, n.data.length]; };

export async function start(r) {
  if (!r?.voice) return; const doc = r.voice.doc(); if (!doc || !Intl.Segmenter) { if (doc) sheet('Read aloud', '<p>This browser cannot read aloud.</p>'); return; } const lang = tongue(r, doc), v = T && window.SpeechSynthesisUtterance ? await fit(lang) : { near: [], here: [] }, name = langName(base(lang)) || 'this language', able = St.can(base(lang)), got = able && await St.has(); if (!$('rdr')) return;
  if (able && !got && !St.loading() && (L.prefs.teller === undefined || L.prefs.teller && !v.here.length)) { offer(r, v.here.length); return; } const tell = got && L.prefs.teller !== '' ? L.prefs.teller || St.TELLERS[0][0] : got && !v.here.length ? St.TELLERS[0][0] : '';
  if (!tell && !v.here.length) { sheet('No voice for this book yet', `<p>This phone has no ${esc(name)} voice of its own. ${v.near.length ? 'The one it offers would send the text of your book to another company, so it is not used.' : ''}</p>${able ? `<p>The storyteller can read this book. ${St.loading() ? 'It is still being downloaded.' : `It is a download of ${mb(St.TOTAL)}, done once.`}</p>` : ''}<p>On Android you can add one for free: open the phone's Settings, search for “text-to-speech”, choose the speech engine's settings, then “Install voice data” and ${esc(name)}. Close the planner fully and open it again afterwards.</p>`, null, { extra: able && !St.loading() ? `<button type="button" class="btn" ${A('l-r-teller', 'get')}>Download the storyteller</button>` : '' }); asked = r; return; }
  pause(); stop(); const w = W = { r, lang, tell, got, able, list: v.here, i: 0, go: true, run: 0, still: 0 }; w.voice = pick(w); if (tell) ready(w); load(w); w.i = first(w); $('rdr').classList.add('saying'); draw(); say(w); w.watch = setInterval(() => watch(w), 1000);
}
/* The storyteller: offered once, downloaded only when asked for */
const mb = n => `about ${Math.round(n / 1e7) * 10} MB`; let asked = null;
const offer = (r, phone) => { asked = r; sheet('A storyteller for your books', `<p>A calm, warm voice can read this book to you, with pauses that follow the story. It reads English, French, Arabic and many other languages.</p><p>It has to be downloaded once, ${mb(St.TOTAL)}, so Wi-Fi is best. After that it works without internet, and your book never leaves this phone.</p><p class="soft sm">The files come from Hugging Face, a public library of voice models. It sees that a phone downloads a voice, not what you read. Voice: Supertonic 3 by Supertone, <a href="https://huggingface.co/Supertone/supertonic-3/blob/main/LICENSE" target="_blank" rel="noopener noreferrer">OpenRAIL-M licence</a>.</p>`, null, { extra: `<button type="button" class="btn" ${A('l-r-teller', 'get')}>Download the storyteller</button>${phone ? `<button type="button" class="btn q" ${A('l-r-teller', 'phone')}>Use the phone's voice</button>` : ''}` }); };
const bring = async r => {
  const id = L.prefs.teller || St.TELLERS[0][0], d = sheet('Bringing the storyteller', `<p id="tln" role="status">Starting</p><div class="bar"><i id="tlb" style="width:0%"></i></div><p class="soft sm">You can close this and go on reading. Keep the planner open until it is done. If the connection drops, it goes on later from the last finished part.</p>`, null, { extra: `<button type="button" class="btn q" ${A('l-r-teller', 'cancel')}>Stop the download</button>` }), seen = () => d.open && $('tln');
  try { await St.fetchAll(n => { if (!seen()) return; $('tlb').style.width = Math.round(n * 100) + '%'; $('tln').textContent = `${Math.round(n * St.TOTAL / 1e6)} of ${Math.round(St.TOTAL / 1e6)} MB`; }); pref('teller', id); if (seen()) closeSheet(); toast('The storyteller is ready'); if (r && document.contains($('rdr')) && r.voice?.doc() && !document.querySelector('dialog[open]')) start(r); }
  catch (e) { const why = e.name === 'AbortError' ? '' : e.name === 'QuotaExceededError' ? `There is not enough room on this phone. The storyteller needs ${mb(St.TOTAL)}.` : navigator.onLine ? 'The download stopped before the end. Try again, and it goes on from the last finished part.' : 'You are offline. The download goes on from the last finished part when you try again.'; if (seen()) { if (why) sheet('The storyteller is not here yet', `<p>${why}</p>`, null, { extra: `<button type="button" class="btn" ${A('l-r-teller', 'get')}>Try again</button>` }); else closeSheet(); } else if (why) toast(why); }
};
on('l-r-teller', k => { if (k === 'get') bring(asked); else if (k === 'cancel') St.cancel(); else if (k === 'phone') { pref('teller', ''); closeSheet(); start(asked); } else if (k === 'forget') { const r = W?.r; stop(); St.forget().then(() => { pref('teller', ''); closeSheet(); toast('The storyteller was removed from this phone'); if (r) asked = r; }); } return false; });
// The next sentences are prepared while one is spoken, about a minute and a half ahead.
const clip = (w, s) => { s.clip ??= new Promise(ok => { s.make = ok; }); return s.clip; };
const want = w => { let far = 0; for (let i = w.i; i < w.s.length && i < w.i + 24 && far < 1300; i++) { const s = w.s[i]; far += s.t.length; if (s.taken) continue; s.taken = true; clip(w, s); return { text: s.t, lang: base(w.lang), voice: w.tell, speed: s.title ? .86 : .92, rest: s.breath, done: m => { if (m && W === w && !s.gone) { s.url = URL.createObjectURL(m.b); s.said = m.said; } s.make(s.url ? s : null); } }; } return null; };
const drop = s => { if (s.url) URL.revokeObjectURL(s.url); if (s.taken && !s.url) s.gone = true; s.url = s.clip = s.make = null; s.taken = false; };
function ready(w) { w.el ??= new Audio(); w.el.preservesPitch = true; St.open(() => W === w ? want(w) : null, () => { if (W !== w) return; toast(w.list.length ? 'The storyteller could not start here, so the phone\'s voice reads' : 'The storyteller could not start on this phone'); if (!w.list.length) { stop(); return; } w.tell = ''; w.el.pause(); draw(); if (w.go) say(w); }); session(w); }
function session(w) {
  const m = navigator.mediaSession; if (!m) return; const b = book(w.r.id), pic = b && (coverUrls.get(b.id) || b.coverUrl); try { m.metadata = new MediaMetadata({ title: b?.title || 'Your book', artist: b?.authors?.join(', ') || '', artwork: pic ? [{ src: pic, sizes: '480x480' }] : [] }); } catch { /* without a picture */ }
  const set = (k, f) => { try { m.setActionHandler(k, f); } catch { /* not on this phone */ } }; for (const [k, f] of [['play', () => W === w && !w.go && act('go')], ['pause', () => W === w && w.go && act('go')], ['stop', () => W === w && w.go && act('go')], ['previoustrack', () => W === w && act('back')], ['nexttrack', () => W === w && act('next')], ['seekbackward', null], ['seekforward', null], ['seekto', null]]) set(k, f);
}
const hush = w => { T?.cancel(); if (w.el) { w.el.onpause = w.el.onended = w.el.ontimeupdate = w.el.onerror = null; w.el.pause(); } };
async function tellIt(w, s, mine) {
  const live = () => W === w && mine === w.run, wait = s.url ? 0 : setTimeout(() => live() && making(true), 250); clip(w, s); St.work(); const c = await s.clip; clearTimeout(wait); if (!live()) return; making(false);
  if (!c) { drop(s); if ((w.fails = (w.fails || 0) + 1) > 2) { w.fails = 0; w.i++; } if (w.tell) say(w); return; } w.fails = 0; for (const [i, x] of w.s.entries()) if (x.taken && (i < w.i - 2 || i > w.i + 40)) drop(x);
  const el = w.el; el.src = s.url; el.playbackRate = L.prefs.rate || 1; let turned = false;
  // A sentence that runs over the page: the page turns about when the voice arrives there.
  el.ontimeupdate = () => { if (!live() || turned || document.hidden || !s.said) return; const at = Math.floor(s.t.length * el.currentTime / s.said) + 1; if (at < 3 || at >= s.t.length) return; const g = w.doc.createRange(), a = spot(s.nodes, s.at + at); g.setStart(a[0], Math.max(0, a[1] - 1)); g.setEnd(...a); if (w.r.voice.after(g)) { turned = true; w.r.voice.follow(g); } };
  el.onended = () => { if (!live()) return; w.i++; say(w); }; el.onerror = () => { if (!live()) return; drop(s); w.i++; say(w); };
  try { await el.play(); if (!live()) return; if (navigator.mediaSession) navigator.mediaSession.playbackState = 'playing'; el.onpause = () => { if (live() && !el.ended && w.go) hold(w); }; if (St.slow() && !w.warned) { w.warned = true; toast('This phone prepares the storyteller slowly, so there may be short waits'); } }
  catch (e) { if (live() && e.name !== 'AbortError') { hold(w); toast('Press play to go on'); } }
}
const making = on => { const b = $('rsay'); if (b && b.classList.toggle('making', on)) b.setAttribute('aria-busy', 'true'); else b?.removeAttribute('aria-busy'); };
const pick = w => w.list.find(v => v.voiceURI === L.prefs.voices?.[base(w.lang)]) || w.list.find(v => v.lang.toLowerCase() === w.lang.toLowerCase()) || w.list.find(v => v.default) || w.list[0];
const load = w => { w.s?.forEach(drop); w.doc = w.r.voice.doc(); w.s = sentences(w.doc, w.lang); };
const first = w => { const i = w.s.findIndex(x => w.r.voice.shows(x.g)); if (i >= 0) return i; const n = w.s.findIndex(x => w.r.voice.after(x.g)); return n >= 0 ? n : Math.max(0, w.s.length - 1); };
export function stop() { const w = W; if (!w) return; W = null; w.run++; clearInterval(w.watch); hush(w); if (w.el) { St.close(); w.s.forEach(drop); w.el.removeAttribute('src'); if (navigator.mediaSession) { navigator.mediaSession.metadata = null; navigator.mediaSession.playbackState = 'none'; } } w.r.voice.mark(null); $('rdr')?.classList.remove('saying'); const e = $('rsay'); if (e) { e.hidden = true; e.classList.remove('making'); e.innerHTML = ''; } }
// Speaks the current sentence, then goes on. Stopping and starting again always begins at a sentence.
async function say(w) {
  const mine = ++w.run; hush(w); if (W !== w || !w.go) return; const s = w.s[w.i]; if (!s) { await onward(w, mine); return; }
  if (!s.g.startContainer.isConnected || w.doc !== w.r.voice.doc()) { load(w); w.i = first(w); say(w); return; }
  if (!document.hidden && !w.r.voice.shows(s.g)) await w.r.voice.follow(s.g); if (W !== w || mine !== w.run) return; w.r.voice.mark(s.g); w.r.alive(); w.still = 0; if (w.tell) { await tellIt(w, s, mine); return; }
  const u = w.u = new SpeechSynthesisUtterance(s.t); u.voice = w.voice; u.lang = w.voice.lang; u.rate = (L.prefs.rate || 1) * (s.title ? .88 : .94); u.pitch = s.talk ? 1.05 : .97;   // told rather than recited: a little slower and lower, livelier where someone speaks
  let turned = false;
  // A sentence that runs over the page: the page turns when the voice arrives there, on phones that say which word is spoken.
  u.onboundary = e => { if (W !== w || mine !== w.run || turned || !(e.charIndex > 0)) return; const g = w.doc.createRange(), a = spot(s.nodes, s.at + e.charIndex + 1); g.setStart(a[0], Math.max(0, a[1] - 1)); g.setEnd(...a); if (w.r.voice.after(g)) { turned = true; w.r.voice.follow(g); } };
  const next = () => { if (W !== w || mine !== w.run) return; w.fails = 0; w.i++; setTimeout(() => W === w && mine === w.run && say(w), s.rest / (L.prefs.rate || 1)); };   // a breath after a sentence, a longer one after a paragraph or a title
  u.onend = next;
  u.onerror = e => { if (W !== w || mine !== w.run || ['interrupted', 'canceled'].includes(e.error)) return; if ((w.fails = (w.fails || 0) + 1) > 2 || e.error === 'not-allowed') { hold(w); toast('The voice stopped. Press play to go on.'); } else setTimeout(() => W === w && mine === w.run && say(w), 400); }; T.speak(u);
}
async function onward(w, mine) { w.r.voice.mark(null); const more = await w.r.voice.next(); if (W !== w || mine !== w.run) return; if (!more) { stop(); toast('The end of the book'); return; } load(w); w.i = 0; w.empty = w.s.length ? 0 : (w.empty || 0) + 1; if (w.empty > 40) { stop(); return; } say(w); }
// Some phones fall silent when the screen sleeps, without saying so. The sentence starts again when the page is seen.
const watch = w => { if (W !== w || w.tell || !w.go || document.visibilityState !== 'visible' || w.r.busy) return; if (T.speaking || T.pending) { w.still = 0; return; } if (++w.still >= 3) { w.still = 0; say(w); } };
const hold = w => { w.go = false; w.run++; hush(w); making(false); if (w.tell && navigator.mediaSession) navigator.mediaSession.playbackState = 'paused'; draw(); };
// The reader moved: the voice follows to the page that is open now.
export const moved = r => { const w = W; if (!w || w.r !== r || r.voice.busy) return; if (w.doc !== r.voice.doc()) load(w); else { const s = w.s[Math.min(w.i, w.s.length - 1)]; if (s && r.voice.shows(s.g)) return; } const n = first(w), same = n === w.i && w.s[n]; w.i = n; if (w.go) { if (!same) say(w); } else r.voice.mark(w.s[n]?.g); };
function draw() { const e = $('rsay'), w = W; if (!e || !w) return; e.hidden = false; const b = (a, p, i, l) => `<button class="ib" ${A('l-r-say', a)} aria-label="${l}">${icon(i)}</button>`; e.innerHTML = b('close', '', 'close', 'Stop reading aloud') + b('back', '', 'prev', 'Sentence before') + `<button class="ib sg" ${A('l-r-say', 'go')} aria-label="${w.go ? 'Pause' : 'Go on reading'}">${icon(w.go ? 'pause' : 'play')}</button>` + b('next', '', 'next', 'Next sentence') + `<button class="lk" ${A('l-r-say', 'voice')} aria-label="Voice and speed">${L.prefs.rate || 1}×</button>`; }
const act = k => {
  const w = W; if (!w) return false; w.r.alive(); if (k === 'close') { w.r.voice.save?.(); stop(); }
  else if (k === 'go') { if (w.go) hold(w); else { w.go = true; draw(); pause(); say(w); } }
  else if (k === 'back' || k === 'next') { w.i = U.clamp(w.i + (k === 'next' ? 1 : -1), 0, Math.max(0, w.s.length - 1)); if (w.go) say(w); else { const s = w.s[w.i]; if (s) (w.r.voice.shows(s.g) ? Promise.resolve() : w.r.voice.follow(s.g)).then(() => W === w && w.r.voice.mark(s.g)); } }
  else sheet('Voice and speed', `<div class="chips" role="group" aria-label="Speed">${[.75, .9, 1, 1.15, 1.3, 1.5].map(x => `<button type="button" class="chip" aria-pressed="${(L.prefs.rate || 1) === x}" ${A('l-r-rate', x)}>${x}×</button>`).join('')}</div>${field('Voice', `<select id="rvo" data-i="l-r-voice">${opts([...(w.able ? St.TELLERS.map(([v, n]) => ['teller:' + v, n + (w.got ? '' : ' (download)')]) : []), ...w.list.map(v => [v.voiceURI, `${v.name}${w.list.some(y => y !== v && y.name === v.name) ? ` (${v.lang})` : ''}`])], w.tell ? 'teller:' + w.tell : w.voice?.voiceURI)}</select>`)}${w.tell ? `<p class="soft sm">The storyteller is on this phone and the words of your book are not sent anywhere. It should go on when the screen is locked. Voice: Supertonic 3 by Supertone, <a href="https://huggingface.co/Supertone/supertonic-3/blob/main/LICENSE" target="_blank" rel="noopener noreferrer">OpenRAIL-M licence</a>.</p>` : '<p class="soft sm">These voices are on your phone. The words of your book are not sent anywhere. Keep the screen on while the phone\'s own voice reads: most phones silence it when they are locked.</p>'}${w.got ? `<button type="button" class="lk" ${A('l-r-teller', 'forget')}>Remove the storyteller from this phone, ${mb(St.TOTAL).replace('about ', '')}</button>` : ''}`);
  return false;
};
on('l-r-say', act);
// Back on the page after a locked screen: it opens where the voice is.
document.addEventListener('visibilitychange', () => { const w = W, s = w?.s[w.i]; if (!document.hidden && w?.tell && s && w.doc === w.r.voice.doc()) (w.r.voice.shows(s.g) ? Promise.resolve() : w.r.voice.follow(s.g)).then(() => W === w && w.r.voice.mark(w.s[w.i]?.g)); });
on('l-r-rate', x => { pref('rate', +x); closeSheet(); draw(); if (W?.tell) W.el.playbackRate = +x; else if (W?.go) say(W); return false; });
export const inputs = { 'l-r-voice': (p, uri) => {
  const w = W; if (!w) return false; const id = uri.startsWith('teller:') ? uri.slice(7) : ''; if (id && !w.got) { asked = w.r; stop(); offer(asked, w.list.length); L.prefs.teller = id; return false; }
  if (id) { pref('teller', id); w.tell = id; w.s.forEach(drop); ready(w); } else { pref('teller', ''); pref('voices', { ...L.prefs.voices, [base(w.lang)]: uri }); w.voice = pick(w); if (w.tell) { w.tell = ''; St.close(); w.s.forEach(drop); } } if (w.go) say(w); return false; } };
addEventListener('planner:listen', () => { if (W?.go) hold(W); }); addEventListener('pagehide', () => T?.cancel());
