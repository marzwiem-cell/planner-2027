// Listening. One sound for the whole planner, so a book goes on from page to page and with the screen off; its place is kept while it plays.
import * as U from './util.js';
import { icon } from './icons.js';
import { A, on, head, sheet, toast } from './ui.js';
import * as D from './lib-db.js';
import * as K from './lib-core.js';
import { cover, by } from './lib-parts.js';
const { esc } = U, { L, book } = D, $ = id => document.getElementById(id);
const SPEEDS = [.75, 1, 1.25, 1.5, 1.75, 2], el = new Audio(); el.preload = 'auto';
let P = null, run = 0;                           // P: the book that is loaded now.

/* What there is to hear */
export const isText = f => f.type !== 'audio';
export const textOf = b => b.files.filter(isText);
export const online = (item, name) => `https://archive.org/download/${encodeURIComponent(item)}/${name.split('/').map(encodeURIComponent).join('/')}`;
// The recording as a list of tracks: files on this phone, or a LibriVox recording of which some tracks may be kept here too.
export const tracks = b => b.audio?.item ? b.audio.tracks.map(t => { const f = b.files.find(x => x.src === t.n); return { k: t.n, title: t.t, secs: t.s, size: t.z, file: f, url: online(b.audio.item, t.n) }; }) : b.files.filter(f => !isText(f)).sort((a, c) => (a.n || 0) - (c.n || 0)).map(f => ({ k: f.id, title: f.title || f.name.replace(/\.\w+$/, ''), secs: f.secs || 0, size: f.size, chapters: f.chapters, file: f }));
export const hasAudio = b => !!b.audio?.item || b.files.some(f => !isText(f));
// Chapters inside one long file count as parts of their own.
const parts = l => l.flatMap((t, i) => t.chapters?.length ? t.chapters.map(([a, n], j) => ({ i, k: t.k, a: j ? a : 0, z: t.chapters[j + 1]?.[0] ?? t.secs, title: n || `Part ${j + 1}` })) : [{ i, k: t.k, a: 0, z: t.secs, title: t.title }]);
const partAt = (l, i, at) => { let n = 0; l.forEach((p, j) => { if (p.i < i || p.i === i && p.a <= at + .4) n = j; }); return n; };
const long = l => U.sum(l.map(t => t.secs));
export const heard = b => { const l = tracks(b), i = l.findIndex(t => t.k === b.audio?.k), all = long(l); return i < 0 || !all ? 0 : U.clamp(100 * (U.sum(l.slice(0, i).map(t => t.secs)) + (b.audio.at || 0)) / all, 0, 100); };
export const clock = s => { s = Math.max(0, Math.floor(s)); const h = Math.floor(s / 3600), m = Math.floor(s % 3600 / 60); return `${h ? h + ':' + String(m).padStart(2, '0') : m}:${String(s % 60).padStart(2, '0')}`; };
export const span = l => long(l) ? U.hm(Math.max(1, long(l) / 60)) : '';
// A book that is only listened to moves forward with the listening. One that is also read keeps its page.
const only = b => !textOf(b).length && !(b.by === 'page' && b.page);

/* The sound itself */
const now = () => P && { t: P.l[P.i], at: P.want ?? el.currentTime };
export const playing = () => !!P && !el.paused;
function save() {
  if (!P) return; const b = book(P.id); if (!b) return; const { t, at } = now(), n = { ...b, touched: Date.now(), audio: { ...b.audio, k: t.k, at: Math.floor(at * 10) / 10 } };
  if (b.status !== 'finished' && only(b) && P.moved) { n.by = 'pct'; n.pct = heard(n); n.chapter = P.p[partAt(P.p, P.i, at)]?.title || ''; } D.put('books', n, true);
}
// Listening counts as time with a book after its first minute, unless a book is open on the screen and already counting.
function count() {
  if (!P) return; const t = Date.now(), d = (t - P.tick) / 1000; P.tick = t; if (el.paused || el.seeking || d <= 0 || document.getElementById('rdr')) return; P.secs += Math.min(d, 3); P.quiet = t;
  if (P.secs < 60 || P.secs - P.kept < 15) return; keep();
}
function keep() {
  if (!P || P.secs < 60 || P.secs === P.kept) return; const b = book(P.id); if (!b) return; const pct = heard({ ...b, audio: { ...b.audio, k: now().t.k, at: now().at } }), first = !P.rec; P.kept = P.secs;
  P.rec = { ...(L.sessions.find(s => s.id === P.rec?.id) || P.rec || { id: U.uid(), book: P.id, kind: 'session', auto: true, listen: true, date: U.today(), at: Date.now(), from: 0, to: 0, pages: 0, note: '' }), secs: Math.round(P.secs), fromPct: P.from, toPct: pct }; D.put('sessions', P.rec, true);
  if (first && ['want', 'hold'].includes(b.status)) { D.put('books', { ...book(P.id), status: 'reading', started: b.started || U.today() }, true); toast('Now in Currently Reading'); }
}
const fresh = () => { if (P) Object.assign(P, { secs: 0, kept: 0, rec: null, from: heard(book(P.id) || { files: [] }), day: U.today() }); };
// The next track is fetched from storage ahead, so that one flows into the other even with the screen off.
const urlOf = async t => t.file ? await D.getFile(t.file.id).then(x => x ? URL.createObjectURL(x) : t.url || '') : t.url;
const free = u => u?.startsWith('blob:') && URL.revokeObjectURL(u);
async function cue(i, at, go) {
  const p = P, mine = ++run, t = p.l[i]; if (!t) return; p.i = i; p.want = at; p.err = ''; p.end = false; p.wait = go; tell();
  let u = p.next?.i === i ? p.next.u : ''; if (u) p.next = null; else u = await urlOf(t).catch(() => ''); if (P !== p || mine !== run) { free(u); return; }
  if (!u) { p.err = 'This file is no longer on this device. You can add it again from the book\'s page.'; p.wait = false; tell(); return; }
  const old = p.u; p.u = u; el.src = u; el.defaultPlaybackRate = el.playbackRate = book(p.id)?.audio?.rate || 1; if (at) el.currentTime = at; free(old);
  if (go) await el.play().catch(e => { if (P === p && mine === run && e.name === 'NotAllowedError') p.wait = false; }); session(); tell();
}
export async function play(id, k, at) {
  const b = book(id); if (!b || !hasAudio(b)) return; dispatchEvent(new Event('planner:listen'));
  if (P?.id !== id) { stop(); const l = tracks(b); P = { id, l, p: parts(l), i: 0, secs: 0, kept: 0, tick: Date.now(), quiet: Date.now() }; fresh(); k ??= b.audio?.k; at ??= b.audio?.at; }
  else if (k === undefined) { if (P.err || P.end) { const e = P.end; await cue(e ? 0 : P.i, e ? 0 : now().at, true); return; } if (Date.now() - P.quiet > 12e5 || P.day !== U.today()) fresh(); P.tick = Date.now(); P.wait = true; tell(); await el.play().catch(() => { if (P) P.wait = false; }); tell(); return; }
  const i = P.l.findIndex(t => t.k === k); await cue(Math.max(0, i), i < 0 ? 0 : at || 0, true);
}
export const pause = () => { if (P) { P.wait = false; el.pause(); tell(); } };
export function stop() { if (!P) return; count(); keep(); save(); run++; const p = P; P = null; el.pause(); el.removeAttribute('src'); el.load(); free(p.u); free(p.next?.u); if ('mediaSession' in navigator) { navigator.mediaSession.metadata = null; navigator.mediaSession.playbackState = 'none'; } D.tellOthers(); tell(); }
const lengthNow = () => Number.isFinite(el.duration) && !P.want ? el.duration : P.l[P.i].secs;
function seek(at) { if (!P) return; P.moved = true; P.end = false; const d = lengthNow(); if (P.want !== undefined || !el.src) { P.want = U.clamp(at, 0, Math.max(0, d - 1)); } else el.currentTime = U.clamp(at, 0, Math.max(0, d - .2)); paint(); saveSoon(); position(); }
// A jump may cross into the track before or after.
function skip(s) { if (!P) return; const at = now().at + s, d = lengthNow(); if (at < 0 && P.i) cue(P.i - 1, Math.max(0, P.l[P.i - 1].secs + at), !el.paused); else if (d && at > d && P.l[P.i + 1]) cue(P.i + 1, Math.min(at - d, P.l[P.i + 1].secs), !el.paused); else seek(at); }
function toPart(n, go = playing()) { const p = P?.p[n]; if (!p) return; P.moved = true; if (p.i === P.i && !P.err) { seek(p.a); if (go && el.paused) play(P.id); } else cue(p.i, p.a, go); }
const step = d => { if (!P) return; const { at } = now(), n = partAt(P.p, P.i, at); toPart(d < 0 && at - P.p[n].a > 4 ? n : U.clamp(n + d, 0, P.p.length - 1)); };
let soonT; const saveSoon = () => { clearTimeout(soonT); soonT = setTimeout(save, 700); };

el.addEventListener('loadedmetadata', () => { if (P) { if (P.want !== undefined && Math.abs(el.currentTime - P.want) > 1) el.currentTime = P.want; P.want = undefined; position(); paint(); } });
el.addEventListener('play', () => { if (P) { P.tick = Date.now(); P.moved = true; P.wait = false; tell(); } });
el.addEventListener('playing', () => { if (P) { P.slow = false; tell(); } }); el.addEventListener('waiting', () => { if (P) { P.slow = true; paint(); } });
el.addEventListener('pause', () => { if (!P) return; count(); keep(); if (P.want === undefined && !el.ended) save(); tell(); });
let saved = 0; el.addEventListener('timeupdate', () => {
  if (!P || P.want !== undefined) return; count(); if (Date.now() - saved > 8000 && !el.paused) { saved = Date.now(); save(); position(); }
  if (P.sleep) { const left = P.sleep.z ? (P.sleep.i === P.i ? P.sleep.z - el.currentTime : 0) / el.playbackRate : (P.sleep.t - Date.now()) / 1000; el.volume = U.clamp(P.sleep.z ? left / 2 : left / 12, .02, 1); if (left <= .15) { P.sleep = null; el.pause(); el.volume = 1; toast('Paused, as you asked. Sleep well.'); } }
  const n = P.i + 1, t = P.l[n]; if (t && t.file && !P.next && !P.asks && el.duration - el.currentTime < 60) { const p = P; p.asks = true; urlOf(t).then(u => { p.asks = false; if (P === p && p.i + 1 === n && u) p.next = { i: n, u }; else free(u); }).catch(() => { p.asks = false; }); }
  paint();
});
el.addEventListener('ended', () => {
  if (!P) return; const rest = P.sleep?.z && P.sleep.i === P.i; if (rest) { P.sleep = null; el.volume = 1; }
  if (P.l[P.i + 1]) { cue(P.i + 1, 0, !rest).then(save); return; } P.end = true; count(); keep(); save(); tell(); D.redraw();
});
el.addEventListener('error', () => { if (!P || !el.getAttribute('src')) return; P.want ??= 0; if (!P.want) P.want = book(P.id)?.audio?.k === P.l[P.i].k ? book(P.id).audio.at || 0 : 0; P.wait = false; P.err = P.u?.startsWith('blob:') ? 'This track could not be played. The file may be damaged.' : navigator.onLine ? 'The Internet Archive did not answer. Try again in a moment.' : 'You are offline. Tracks that you keep on this phone play without a connection.'; tell(); });
addEventListener('pagehide', () => { if (P) { count(); keep(); save(); } }); document.addEventListener('visibilitychange', () => { if (P && document.visibilityState === 'hidden') { count(); keep(); save(); } });

/* The lock screen and the headphones */
function session() {
  const m = navigator.mediaSession; if (!m || !P) return; const b = book(P.id), { t, at } = now(), pic = D.coverUrls.get(b.id) || b.coverUrl;
  try { m.metadata = new MediaMetadata({ title: P.p[partAt(P.p, P.i, at)]?.title || t.title, artist: b.authors.join(', '), album: b.title, artwork: pic ? [{ src: pic, sizes: '480x480' }] : [] }); } catch { /* without a picture */ }
  const set = (k, f) => { try { m.setActionHandler(k, f); } catch { /* not on this phone */ } }; set('play', () => P && play(P.id)); set('pause', pause); set('seekbackward', () => skip(-15)); set('seekforward', () => skip(30)); set('previoustrack', () => step(-1)); set('nexttrack', () => step(1)); set('seekto', e => seek(e.seekTime)); set('stop', pause);
}
const position = () => { if (P && Number.isFinite(el.duration)) try { navigator.mediaSession?.setPositionState?.({ duration: el.duration, position: Math.min(el.currentTime, el.duration), playbackRate: el.playbackRate }); } catch { /* only a convenience */ } };

/* The page */
const here = b => { if (P?.id === b.id) { const { at } = now(), n = partAt(P.p, P.i, at); return { l: P.l, p: P.p, i: P.i, at, n }; } const l = tracks(b), p = parts(l), i = Math.max(0, l.findIndex(t => t.k === b.audio?.k)), at = b.audio?.at || 0; return { l, p, i, at, n: partAt(p, i, at) }; };
const facts = b => { const { l, p, i, at, n } = here(b), x = p[n] || { a: 0, z: 0, title: '' }, rate = b.audio?.rate || 1, z = x.z || (P?.id === b.id && Number.isFinite(el.duration) ? el.duration : 0), left = Math.max(0, long(l) - U.sum(l.slice(0, i).map(t => t.secs)) - at) / rate; return { n, of: p.length, title: x.title, at: Math.max(0, at - x.a), len: Math.max(0, z - x.a), left: long(l) ? left < 60 ? 'The last minute' : `${U.hm(left / 60)} left${rate === 1 ? '' : ` at ${rate}×`}` : '' }; };
const sleepSay = () => { const s = P?.sleep; return !s ? 'Sleep timer' : s.z ? 'Stops after this part' : `Stops in ${Math.max(1, Math.ceil((s.t - Date.now()) / 6e4))} min`; };
const player = b => {
  const f = facts(b), mine = P?.id === b.id, go = mine && !P.err && (!el.paused || P.wait), rate = b.audio?.rate || 1;
  return `<p class="apn">${f.of > 1 ? `Part ${f.n + 1} of ${f.of}` : ''}</p><h2 id="au-t" dir="auto">${esc(f.title)}</h2><input type="range" id="au-r" min="0" max="${Math.max(1, Math.floor(f.len))}" value="${Math.floor(f.at)}" style="--v:${f.len ? 100 * f.at / f.len : 0}%" aria-label="Place in this part"><p class="apt"><span id="au-a">${clock(f.at)}</span><span id="au-l">${f.left}</span><span id="au-b">${f.len ? clock(f.len) : ''}</span></p>
  <div class="apc"><button class="ib" ${A('l-au-step', -1)} aria-label="Previous part">${icon('prev')}</button><button class="ib" ${A('l-au-skip', -15)} aria-label="Back 15 seconds">${icon('back15')}</button><button class="apg" ${A('l-au-go', b.id)} aria-label="${go ? 'Pause' : 'Play'}">${icon(go ? 'pause' : 'play')}</button><button class="ib" ${A('l-au-skip', 30)} aria-label="Forward 30 seconds">${icon('fwd30')}</button><button class="ib" ${A('l-au-step', 1)} aria-label="Next part">${icon('next')}</button></div>
  ${mine && P.err ? `<div class="note"><p>${esc(P.err)}</p></div>` : ''}${(mine && P.end || heard(b) > 99) && b.status !== 'finished' ? `<button class="btn o s" ${A('l-au-done', b.id)}>${icon('check')}I have finished this book</button>` : ''}
  <div class="aps"><button class="chip" ${A('l-au-speed', b.id)}>Speed ${rate}×</button><button class="chip" aria-pressed="${!!(mine && P.sleep)}" ${A('l-au-sleep', b.id)}><span id="au-s">${sleepSay()}</span></button></div>`;
};
const list = b => { const { p, n } = here(b); return p.map((x, i) => `<button class="apl" ${A('l-au-part', b.id + ',' + i)} ${i === n ? 'aria-current="true"' : ''}><span class="num">${i + 1}</span><span dir="auto">${esc(x.title)}</span><small>${x.z ? clock(x.z - x.a) : ''}</small></button>`).join(''); };
export function listenPage(id) {
  const b = book(id); if (!b || !hasAudio(b)) return head('Listen', 'This recording is no longer here.') + `<a class="btn o" href="#library${b ? '-book-' + id : ''}">Back to the library</a>`; const l = tracks(b), away = l.filter(t => !t.file);
  return `<a class="lk" href="#library-book-${id}">${icon('left')}${'The book\'s page'}</a><div class="aud"><section class="aup0"><a class="auc" href="#library-book-${id}" tabindex="-1" aria-hidden="true">${cover(b, 'l')}</a><h1 dir="auto">${esc(b.title)}</h1><p class="soft" dir="auto">${by(b)}</p><div id="aup" data-id="${id}">${player(b)}</div></section>
  <section class="card"><div class="ch"><h2>Parts</h2><span class="soft">${span(l)}</span></div><div id="aul">${list(b)}</div></section>
  ${b.audio?.item ? `<section class="card stack"><h2>Where it comes from</h2><p>Read by volunteers for LibriVox, and free for everyone. The sound comes from the Internet Archive, which sees your network address and the track you play.</p>${away.length ? `<div id="aukeep"><button class="btn o" ${A('l-au-keep', id)}>${icon('download')}Keep it on this phone${U.sum(away.map(t => t.size)) ? `, ${D.size(U.sum(away.map(t => t.size)))}` : ''}</button></div><p class="soft sm">${away.length < l.length ? `${l.length - away.length} of ${l.length} tracks are already here. ` : ''}Kept tracks play without a connection.</p>` : `<p class="soft">${icon('check')} All of it is on this phone and plays without a connection.</p>`}</section>` : ''}</div>`;
}
// The small player that follows on the other pages.
const bar = document.createElement('div'); bar.id = 'aum'; bar.hidden = true; document.body.append(bar);
let shape = '';
function paint() {
  if (!P) return; const b = book(P.id); if (!b) return; const f = facts(b), box = $('aup');
  if (box?.dataset.id === P.id) { const r = $('au-r'), set = (i, t) => { const e = $(i); if (e && e.textContent !== t) e.textContent = t; }; if (r && !r.dataset.held) { r.max = Math.max(1, Math.floor(f.len)); r.value = Math.floor(f.at); r.style.setProperty('--v', (f.len ? 100 * f.at / f.len : 0) + '%'); set('au-a', clock(f.at)); } set('au-l', P.slow && !el.paused ? 'Loading…' : f.left); set('au-b', f.len ? clock(f.len) : ''); set('au-s', sleepSay()); }
  const i = bar.querySelector('i'); if (i) i.style.width = heard({ ...b, audio: { ...b.audio, k: P.l[P.i].k, at: now().at } }) + '%';
  const s = P.id + f.n; if (s !== shape) { shape = s; tell(); session(); }
}
function tell() {
  const box = $('aup'), b = box && book(box.dataset.id), full = document.body.classList.contains('full'); if (b) { const a = document.activeElement?.dataset; box.innerHTML = player(b); if (a?.a) box.querySelector(`[data-a="${a.a}"]${a.p ? `[data-p="${a.p}"]` : ''}`)?.focus({ preventScroll: true }); const l = $('aul'), n = here(b).n; [...l.children].forEach((x, i) => i === n ? x.setAttribute('aria-current', 'true') : x.removeAttribute('aria-current')); }
  const m = P && book(P.id), show = !!m && !full && box?.dataset.id !== P.id; bar.hidden = !show; document.body.classList.toggle('aum', show); if ('mediaSession' in navigator && P) navigator.mediaSession.playbackState = el.paused ? 'paused' : 'playing'; if (!show) return;
  const go = !P.err && (!el.paused || P.wait); bar.innerHTML = `<i style="width:${heard(m)}%"></i><a href="#library-listen-${m.id}" aria-label="Open the player">${cover(m, 's')}<span><b dir="auto">${esc(m.title)}</b><small dir="auto">${esc(P.err ? 'Stopped' : facts(m).title)}</small></span></a><button class="ib" ${A('l-au-skip', -15)} aria-label="Back 15 seconds">${icon('back15')}</button><button class="ib" ${A('l-au-go', m.id)} aria-label="${go ? 'Pause' : 'Play'}">${icon(go ? 'pause' : 'play')}</button><button class="ib" ${A('l-au-stop')} aria-label="Close the player">${icon('close')}</button>`;
}
export function afterDraw() { if (P && !book(P.id)) { run++; const p = P; P = null; el.pause(); el.removeAttribute('src'); free(p.u); } else if (P) { const l = tracks(book(P.id)); if (l.length !== P.l.length || l.some((t, i) => t.k !== P.l[i].k)) { const k = P.l[P.i].k; if (l.some(t => t.k === k)) { P.i = l.findIndex(t => t.k === k); P.l = l; P.p = parts(l); } else stop(); } else P.l = l; } tell(); }
// Silence for the Quran, the adhkar and the mesbaha, and while an answer is recorded.
export const quiet = id => { if (playing() && ['quran', 'adhkar-sabah', 'adhkar-masaa', 'mesbaha', 'train-oral'].includes(id)) { pause(); toast('Your audiobook is paused, for your quiet'); } };

document.addEventListener('input', e => { if (e.target.id !== 'au-r') return; const r = e.target; r.dataset.held = 1; r.style.setProperty('--v', 100 * r.value / r.max + '%'); $('au-a').textContent = clock(+r.value); });
document.addEventListener('change', e => { if (e.target.id !== 'au-r') return; const r = e.target, id = $('aup').dataset.id, to = +r.value; delete r.dataset.held; r.blur(); const b = book(id), h = here(b); if (P?.id === id) seek(h.p[h.n].a + to); else D.put('books', { ...b, audio: { ...b.audio, k: h.l[h.i].k, at: h.p[h.n].a + to } }, true).then(tell); });
on('l-au-go', id => { if (P?.id === id && !P.err && (!el.paused || P.wait)) pause(); else play(id); return false; });
on('l-au-stop', () => { stop(); return false; });
const with0 = fn => { const id = $('aup')?.dataset.id; if (id && P?.id !== id) { const b = book(id), h = here(b); fn(h, (k, at) => D.put('books', { ...book(id), audio: { ...b.audio, k, at } }, true).then(tell)); return true; } return false; };
on('l-au-skip', s => { if (!with0((h, put) => put(h.l[h.i].k, U.clamp(h.at + +s, 0, Math.max(0, (h.l[h.i].secs || 1e6) - 1))))) skip(+s); return false; });
on('l-au-step', d => { if (!with0((h, put) => { const p = h.p[U.clamp(h.n + +d, 0, h.p.length - 1)]; put(p.k, p.a); })) step(+d); return false; });
on('l-au-part', a => { const [id, n] = a.split(','), b = book(id), p = parts(tracks(b))[+n]; if (!p) return false; if (P?.id === id) toPart(+n, true); else play(id, p.k, p.a); return false; });
on('l-au-speed', id => { const b = book(id), r = b.audio?.rate || 1; sheet('Speed', `<div class="chips">${SPEEDS.map(x => `<button type="button" class="chip" aria-pressed="${x === r}" ${A('l-au-rate', id + ',' + x)}>${x}×</button>`).join('')}</div>`); return false; });
on('l-au-rate', a => { const [id, x] = a.split(','), b = book(id); D.put('books', { ...b, audio: { ...b.audio, rate: +x } }, true); if (P?.id === id) { el.defaultPlaybackRate = el.playbackRate = +x; position(); } $('dlg').close(); tell(); return false; });
on('l-au-sleep', id => { sheet('Sleep timer', `<p class="soft">The voice grows quiet, then your place is kept.</p><div class="chips">${[[0, 'Off'], ['end', 'After this part'], [10, '10 min'], [20, '20 min'], [30, '30 min'], [45, '45 min'], [60, '1 h']].map(([k, l]) => `<button type="button" class="chip" ${A('l-au-doze', id + ',' + k)}>${l}</button>`).join('')}</div>`); return false; });
on('l-au-doze', a => { const [id, k] = a.split(','); $('dlg').close(); (async () => { if (k !== '0' && (P?.id !== id || el.paused)) await play(id); if (!P) return; el.volume = 1; const x = P.p[partAt(P.p, P.i, now().at)]; P.sleep = k === '0' ? null : k === 'end' ? { i: P.i, z: x.z || Infinity } : { t: Date.now() + k * 6e4 }; tell(); })(); return false; });
