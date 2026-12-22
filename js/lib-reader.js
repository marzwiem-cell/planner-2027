// The reading room. One book fills the screen; its place and the time spent are kept while it is open.
import * as U from './util.js';
import { icon } from './icons.js';
import { A, on, sheet, ask, toast, closeSheet } from './ui.js';
import * as D from './lib-db.js';
import { openPdf, openEpub, pdfLib, FileError } from './lib-files.js';
import { noteForm, blankNote, setStatus } from './lib-acts.js';
import * as M from './lib-marks.js';
import { textOf } from './lib-audio.js';
import { still } from './alive.js';
import { leaf, under } from './lib-turn.js';
import * as Vo from './lib-voice.js';
const { esc } = U, { L, book } = D, $ = id => document.getElementById(id);
let R = null, jump = null;                       // R: what is open now. jump: a place asked for from the journal.
const PAINT = { light: ['#FFFDF8', '#38352F', '#456652'], paper: ['#F3E9D2', '#3F382C', '#5B4A22'], sage: ['#E4E9DA', '#2F3A31', '#3F5F49'], dark: ['#1F1A16', '#D9CDBB', '#DCC48F'] };
export const isReader = id => !!id?.startsWith('open-');
export const holds = id => !!R && R.key === id && !!$('rstage');
const parse = id => { const [, b, f] = id.split('-'), bk = book(b); const l = bk ? textOf(bk) : []; return { bk, file: l.find(x => x.id === f) || l.find(x => x.id === bk.lastFile) || l[0] }; };
const btn = (name, ic, label, p = '') => `<button class="ib" ${A(name, p)} aria-label="${label}">${icon(ic)}</button>`;
export function readerPage(id) {
  const { bk, file } = parse(id); if (!file) return `<div class="rdr"><div class="rmsg"><p>This file is no longer in your library.</p><a class="btn" href="#library">Back to the library</a></div></div>`;
  const P = L.prefs, epub = file.type === 'epub', seg = (name, act, list, on) => `<div class="rpr" role="group" aria-label="${name}"><span>${name}</span><div class="seg2">${list.map(([k, l, st]) => `<button aria-pressed="${on === k}" ${A(act, k)} ${st ? `style="${st}"` : ''}>${l}</button>`).join('')}</div></div>`;
  return `<div class="rdr" id="rdr" data-th="${P.theme}" data-side="${P.side}"><header class="rt"><button class="ib" ${A('l-r-close')} aria-label="Close the book">${icon('close')}</button><button class="rn" ${A('l-r-toc')} aria-label="Contents, bookmarks and highlights"><b dir="auto">${esc(bk.title)}</b><span id="rch" dir="auto">Contents</span></button>${btn('l-r-find', 'search', 'Search in this book')}${btn('l-r-note', 'edit', 'Write a note')}${btn('l-r-mark', 'bookmark', 'Bookmark')}${btn('l-r-look', 'aa', 'Page style')}</header><div class="rh" aria-hidden="true"><span id="rhd" dir="auto"></span></div>
  <div class="rp" id="rpan" hidden><div class="ths" role="group" aria-label="Paper">${[['light', 'Ivory'], ['paper', 'Warm'], ['sage', 'Sage'], ['dark', 'Night']].map(([k, l]) => `<button aria-pressed="${P.theme === k}" ${A('l-r-theme', k)}><i style="background:${PAINT[k][0]};color:${PAINT[k][1]}">Aa</i>${l}</button>`).join('')}</div>${epub ? `<div id="rfonts"></div>` : ''}<div class="rpr"><span>${epub ? 'Text size' : 'Zoom'}</span><span class="row gap8">${btn('l-r-size', 'minus', 'Smaller', -1)}<output id="rsz"></output>${btn('l-r-size', 'plus', 'Larger', 1)}</span></div>${epub ? seg('Lines', 'l-r-lead', Object.entries(M.LEADS).map(([k, x]) => [k, x[0]]), P.lead) + seg('Margins', 'l-r-side', Object.entries(M.SIDES), P.side) : ''}${seg('Page turn', 'l-r-turning', [['paper', 'Paper'], ['slide', 'Slide'], ['none', 'Still']], P.turn)}<div class="row sp">${epub ? `<button class="lk" ${A('l-r-aloud')}>${icon('listen')}Read aloud</button>` : `<button class="lk" ${A('l-r-fit')}>Fit the width</button>`}<button class="lk" ${A('l-r-full')}>${icon('full')}Full screen</button></div></div>
  <div class="rs" id="rstage" tabindex="-1"><div class="rmsg"><span class="spin"></span><p>Opening your book…</p></div></div><div id="rmk"></div><button id="rbk" hidden ${A('l-r-back')}></button><div class="rsel" id="rsel" hidden></div>
  <footer class="rb"><i id="rln"></i>${btn('l-r-turn', 'left', 'Previous page', -1)}<div class="rwb"><div class="rw" id="rwh"></div><small id="rleft"></small></div>${btn('l-r-turn', 'right', 'Next page', 1)}</footer><div class="rsay" id="rsay" role="group" aria-label="Reading aloud" hidden></div><div class="rf" aria-hidden="true"><span id="rf1"></span><span id="rf2"></span></div></div>`;
}
const fontsRow = r => { const k = L.prefs.font, l = r.arabic ? [['literata', 'Amiri', 'Amiri'], ['own', 'The book\'s own', '']] : Object.entries(M.FONTS).map(([k, x]) => [k, ...x]), on = r.arabic && k !== 'own' ? 'literata' : k; const e = $('rfonts'); if (e) e.innerHTML = `<div class="fts" role="group" aria-label="Letters">${l.map(([k, n, f]) => `<button aria-pressed="${on === k}" ${A('l-r-font', k)} ${f ? `style="font-family:${f},serif"` : ''}>${n}</button>`).join('')}</div>`; };
export function mount(id) {
  if (holds(id) && R.on) return; const { bk, file } = parse(id); if (!file) return;
  const r = R = { key: id, id: bk.id, file, on: true, started: Date.now(), secs: 0, act: Date.now(), turned: new Set(), since: Date.now(), sel: '', selLoc: null, new: { c: 0, s: 0 }, vis: [], rec: null, fromPct: null, page: 0, pct: 0, dir: 1 };
  r.timer = setInterval(() => { if (document.visibilityState === 'visible' && Date.now() - r.act < 3e5) { r.secs++; if (r.secs % 15 === 0) keepSession(r); } lock(true); }, 1000);
  $('rsz').textContent = sizeText();
  (async () => {
    const blob = await D.getFile(file.id); if (!blob) throw new FileError('The file is no longer on this device. The browser may have cleared it. You can upload it again from the book\'s page.');
    if (R !== r) return; await (file.type === 'pdf' ? pdf : epub)(r, blob); if (R !== r) return; D.put('books', { ...book(r.id), lastFile: file.id, touched: Date.now() }, true);
  })().catch(e => { console.warn(e); if (R !== r) return; r.dead = true; const s = $('rstage'); if (s) s.innerHTML = `<div class="rmsg"><p>${esc(e instanceof FileError ? e.message : navigator.onLine ? 'This book could not be opened.' : 'The reading tools are not on this device yet. Open a book once with a connection, and it will work offline afterwards.')}</p><button class="btn" ${A('l-r-close')}>Close</button></div>`; });
}
export function leave() {
  const r = R; if (!r) return; Vo.stop(); R = null; clearInterval(r.timer); clearTimeout(r.saveT); savePlace(r); keepSession(r); lock(false); try { r.stop?.(); } catch { /* already closed */ } if (document.fullscreenElement) document.exitFullscreen().catch(() => {}); D.tellOthers();
}
let wake = null; const lock = async want => { try { if (want && !wake && document.visibilityState === 'visible') { wake = 1; wake = await navigator.wakeLock?.request('screen') || 1; wake.addEventListener?.('release', () => { wake = null; }); } else if (!want && wake) { const w = wake; wake = null; await w.release?.(); } } catch { wake = 1; } };
document.addEventListener('visibilitychange', () => { if (R && document.visibilityState === 'hidden') { savePlace(R); keepSession(R); } });

/* Place and time */
const label = r => r.file.type === 'pdf' ? `page ${r.page} of ${r.total}` : `${r.pct ? Math.floor(r.pct) + '%' : ''}${r.pct && r.chapter ? ', ' : ''}${r.chapter || ''}`;
function savePlace(r) {
  if (!r.pos || r.dead) return; const b = book(r.id); if (!b || !b.files.some(f => f.id === r.file.id)) return;
  const n = { ...b, touched: Date.now(), files: b.files.map(f => f.id === r.file.id ? { ...f, pos: r.pos, at: label(r) } : f) };
  if (r.new.s) { n.pace = { c: (b.pace?.c || 0) + r.new.c, s: (b.pace?.s || 0) + r.new.s }; r.new = { c: 0, s: 0 }; }
  if (b.status !== 'finished' && r.moved) { if (r.file.type === 'pdf' && b.pages === r.total) { n.by = 'page'; n.page = r.page; } else if (r.file.type === 'pdf') { n.by = 'pct'; n.pct = 100 * r.page / r.total; n.chapter = ''; } else if (r.known) { n.by = 'pct'; n.pct = r.pct; n.chapter = r.chapter || ''; } }
  D.put('books', n, true);
}
// A session exists after one minute. Pages count only when they stayed open long enough to be read, not when leafed past.
function keepSession(r) {
  if (r.secs < 60) return; const b = book(r.id); if (!b) return; const first = !r.rec, pg = r.file.type === 'pdf' && b.pages === r.total;
  r.rec = { ...(L.sessions.find(s => s.id === r.rec?.id) || r.rec || { id: U.uid(), book: r.id, kind: 'session', auto: true, date: new Date(r.started).toLocaleDateString('en-CA', { timeZone: U.TZ }), at: r.started, note: '' }), secs: r.secs, from: pg ? r.first : 0, to: pg ? r.page : 0, pages: pg ? r.turned.size : 0, fromPct: pg ? 0 : r.fromPct || 0, toPct: pg ? 0 : r.pct || 0 };
  D.put('sessions', r.rec, true);
  if (first && ['want', 'hold'].includes(b.status)) { D.put('books', { ...book(r.id), status: 'reading', started: b.started || U.today() }, true); toast('Now in Currently Reading'); }
}
const alive = () => { if (R) R.act = Date.now(); };
function shown(r) {
  const p = r.file.type === 'pdf' ? 100 * r.page / r.total : r.pct, w = $('rwh'); if (!w) return; $('rln').style.width = p + '%';
  const end = r.file.type === 'pdf' ? r.page === r.total : r.atEnd, fin = end && book(r.id)?.status !== 'finished' ? `<button class="lk" ${A('l-r-done')}>${icon('check')}Finished</button>` : '';
  if (r.file.type === 'pdf') w.innerHTML = `<label>Page <input id="rgo" type="number" inputmode="numeric" min="1" max="${r.total}" value="${r.page}" aria-label="Go to page"> of ${r.total}</label>${fin || `<span>${Math.floor(p)}%</span>`}`;
  else w.innerHTML = r.known ? `<input id="rsl" type="range" min="0" max="100" step="0.5" value="${r.pct}" aria-label="Place in the book">${fin || `<span>${Math.floor(r.pct)}%</span>`}` : `<span>${r.inCh ? `Page ${r.inCh[0]} of ${r.inCh[1]} in this chapter` : ''}</span>${fin}`;
  const c = $('rch'); if (c) c.textContent = r.chapter || 'Contents'; $('rhd').textContent = r.chapter || book(r.id)?.title || '';
  const left = r.left?.() || ''; $('rleft').textContent = left; $('rf1').textContent = left; $('rf2').textContent = r.file.type === 'pdf' ? `${r.page} of ${r.total}` : r.known ? Math.floor(r.pct) + '%' : ''; pins(r); hung(r); if (r.back && ++r.back.n > 4) { r.back = null; } backChip(r);
  clearTimeout(r.saveT); r.saveT = setTimeout(() => savePlace(r), 350);
}
const bars = off => $('rdr')?.classList.toggle('bare', off);
const stageTap = (x, w, rtl) => { if (!$('rpan').hidden) { $('rpan').hidden = true; return; } if (!$('rsel').hidden) { selBar(null); return; } if (x < w * .27) { bars(true); turn(rtl ? 1 : -1); } else if (x > w * .73) { bars(true); turn(rtl ? -1 : 1); } else bars(); };
/* Turning: the paper follows the finger, or turns by itself after a tap. Without movement, or with two pages side by side, the page simply changes. */
const go1 = (r, n) => { alive(); r.sel = ''; selBar(null); r.step = n; r.styled = false; return r.turn?.(n); };
const paper = r => L.prefs.turn === 'paper' && !still() && r.near && r.can?.(1) !== undefined;
const lift = (r, n, low) => { const x = r.near(n); r.leaf = leaf($('rdr'), { dir: n, rtl: r.rtl, low, fill: x, head: x ? r.chapter : '' }); r.leaf.n = n; return r.leaf; };
const land = async (r, f, over) => { await f.glide(over, over ? 620 : 380); if (over && R === r) { r.quick = true; try { await go1(r, f.n); await r.settled?.(); } catch { /* the page stays */ } r.quick = false; } f.gone(); if (r.leaf === f) r.leaf = null; };
const turn = async n => {
  const r = R; if (!r || r.dead) return; while (r.busy) { r.leaf?.finish(); await r.busy; if (R !== r) return; }
  if (!paper(r) || !r.can(n)) { go1(r, n); return; } alive(); selBar(null); r.busy = land(r, lift(r, n, true), true); await r.busy; r.busy = null;
};
// One finger on the page: a short quick move sideways lifts the corner, and letting go decides where it falls.
const finger = r => { let a = null; return {
  down: (x, y) => { a = r.busy ? null : { x, y, t: Date.now(), px: x, pt: Date.now(), v: 0 }; },
  move: (x, y, free) => { if (!a) return false; const dx = x - a.x, dy = y - a.y, now = Date.now(); if (now > a.pt) { a.v = .6 * (x - a.px) / (now - a.pt) + .4 * a.v; a.px = x; a.pt = now; }
    if (!a.f) { if (a.no || Math.abs(dx) < 9 || !free) return false; if (Math.abs(dx) < 1.3 * Math.abs(dy) || now - a.t > 450) { a.no = true; return false; } const n = (dx < 0 ? 1 : -1) * (r.rtl ? -1 : 1); if (!paper(r) || !r.can(n)) { a.no = true; return false; } bars(true); selBar(null); a.sy = a.y; a.f = lift(r, n, a.y > innerHeight * .4); a.x0 = x; }
    a.f.drag(x - a.x0, dy); return true; },
  up: (x, y, free) => { const b = a; a = null; if (!b) return false; const dx = x - b.x, dy = y - b.y; if (b.f) { const s = (b.f.n > 0 ? -1 : 1) * (r.rtl ? -1 : 1), over = b.v * s > .25 || dx * s > innerWidth * .3 && b.v * s > -.2; r.busy = land(r, b.f, over).then(() => { r.busy = null; }); return true; }
    if (free && Date.now() - b.t < 600 && Math.abs(dx) > 55 && Math.abs(dx) > 2 * Math.abs(dy)) { bars(true); turn((dx < 0 ? 1 : -1) * (r.rtl ? -1 : 1)); return true; } return false; },
  stop: () => { const b = a; a = null; if (b?.f) r.busy = land(r, b.f, false).then(() => { r.busy = null; }); } }; };
const slide = (e, n) => { if (e && !still() && !R?.quick && L.prefs.turn !== 'none') e.animate([{ opacity: .25, transform: `translateX(${n * 16}px)` }, { opacity: 1, transform: 'none' }], { duration: 200, easing: 'ease-out' }); };

/* Leaving the page for another place keeps the way back open for a few pages. */
const backChip = r => { const e = $('rbk'); if (!e) return; e.hidden = !r.back; if (r.back) e.innerHTML = `${icon('undo')}<span>Back to ${esc(r.back.at)}</span>`; };
const leap = (r, go) => { if (r.pos) r.back = { pos: r.pos, n: -1, at: r.file.type === 'pdf' ? 'page ' + r.page : r.known ? Math.floor(r.pct) + '%' : 'where I was' }; r.moved = true; r.step = 0; r.styled = false; $('rpan').hidden = true; return go(); };
const seek = (r, p) => p.page ? r.go(p.page) : r.show(p.cfi);
on('l-r-back', () => { const r = R, b = r?.back; if (b) { r.back = null; r.step = 0; r.styled = false; seek(r, b.pos); backChip(r); } return false; });

/* Bookmarks: hung from the top of the page they were left on */
const here = r => M.marksOf(book(r.id), r.file.id).filter(m => r.file.type === 'pdf' ? m.page === r.page : r.holdsCfi?.(m.cfi));
function hung(r, fresh) {
  const e = $('rmk'); if (!e) return; const l = here(r).slice(0, 3), k = l.map(m => m.id + m.look).join(); $('rdr').querySelector('[data-a=l-r-mark]')?.setAttribute('aria-pressed', l.length > 0); e.classList.toggle('left', !!r.rtl); if (e.dataset.k === k && !fresh) return; e.dataset.k = k;
  e.innerHTML = l.map((m, i) => `<button class="hm ${m.look === 'corner' ? 'dog' : ''} ${fresh === m.id && !still() ? 'in' : ''}" style="--n:${i}" ${A('l-r-hand', m.id)} aria-label="${M.LOOKS[m.look][0]}. Open this bookmark">${m.look === 'corner' ? '' : M.drawn(m.look, m)}</button>`).join('');
}
function pins(r) { const w = $('rwh'), s = $('rsl'); if (!w || !s) return; let e = w.querySelector('.pins'); if (!e) { e = document.createElement('i'); e.className = 'pins'; s.before(e); const box = document.createElement('span'); box.className = 'slw'; s.replaceWith(box); box.append(e, s); } e.innerHTML = M.marksOf(book(r.id), r.file.id).map(m => `<b style="left:${m.pct}%;background:${M.LOOKS[m.look][1]}"></b>`).join(''); }
const setMarks = (r, fn) => { const b = book(r.id); return b ? D.put('books', { ...b, marks: fn(b.marks || []) }, true) : false; };
on('l-r-mark', async () => { const r = R; if (!r || r.dead || !r.pos) return false; const m = here(r)[0]; if (m) return hand(r, m); tray(r); return false; });
const tray = (r, m) => sheet(m ? 'Choose another' : 'Leave a bookmark', `<p class="soft">${m ? 'The page and what you wrote stay as they are.' : 'Choose what to slip into this page.'}</p><div class="tray">${Object.entries(M.LOOKS).map(([k, x]) => `<button type="button" aria-pressed="${(m?.look || L.prefs.look) === k}" ${A('l-r-put', k + ',' + (m?.id || ''))}>${M.drawn(k, m)}<span>${x[0]}</span></button>`).join('')}</div>`);
on('l-r-put', async a => { const r = R, [look, id] = a.split(','); closeSheet(); if (!r) return false; D.pref('look', look); let n = id;
  if (id) await setMarks(r, l => l.map(m => m.id === id ? { ...m, look } : m)); else { const m = { id: U.uid(), look, file: r.file.id, size: r.file.size || 0, page: r.page || 0, cfi: r.pos.cfi || '', pct: r.file.type === 'pdf' ? 100 * r.page / r.total : r.pct, chapter: r.chapter || '', words: await r.words?.() || '', note: '', created: Date.now() }; n = m.id; if (!await setMarks(r, l => [...l, m])) return false; if (U.sum(L.books.map(b => b.marks?.length || 0)) < 4) toast('Left on this page. Tap it to write on its back.'); }
  if (R === r) { bars(true); hung(r, n); pins(r); } return false; });
function hand(r, m) {
  sheet(M.LOOKS[m.look][0], `<div class="hand">${m.look === 'corner' ? '' : `<span class="hb">${M.drawn(m.look, m)}</span>`}<div class="bk1"><p class="pl0" dir="auto">${esc(M.placeOf(m))}</p>${m.words ? `<p class="m" dir="auto">${esc(m.words)}…</p>` : ''}<label class="sr" for="mknote">Written on the back</label><textarea id="mknote" name="note" maxlength="600" dir="auto" placeholder="Write on the back…">${esc(m.note)}</textarea></div></div>`, f => { if (f.note.trim() !== m.note) setMarks(r, l => l.map(x => x.id === m.id ? { ...x, note: f.note.trim() } : x)).then(ok => ok && toast('Written on the back')); }, { save: 'Keep', extra: `<button type="button" class="btn o" ${A('l-r-swap', m.id)}>Choose another</button><button type="button" class="btn q" ${A('l-r-pull', m.id)}>Take it out</button>` }); return false;
}
const mark = id => R && (book(R.id)?.marks || []).find(m => m.id === id);
on('l-r-hand', id => { const m = mark(id); if (m) hand(R, m); return false; });
on('l-r-swap', id => { const m = mark(id), v = $('mknote')?.value.trim(); if (m) { if (v !== undefined && v !== m.note) setMarks(R, l => l.map(x => x.id === id ? { ...x, note: v } : x)); tray(R, { ...m }); } return false; });
on('l-r-pull', id => { const r = R, m = mark(id); closeSheet(); if (!m) return false; const back = () => { if (R === r) { hung(r, m.id); pins(r); } }; setMarks(r, l => l.filter(x => x.id !== id)).then(() => { if (R === r) { hung(r); pins(r); } }); toast('Bookmark taken out', () => setMarks(r, l => [...l, m]).then(back)); return false; });

/* Highlights: chosen words keep a soft colour, and appear in the journal */
function selBar(k, n) {
  const e = $('rsel'), r = R; if (!e || !r) return; if (!k) { e.hidden = true; r.at = null; return; } r.at = n || null; const t = n && M.tintOf(n);
  e.innerHTML = `${n?.about ? `<p dir="auto">${esc(n.about)}</p>` : ''}<div>${Object.entries(M.TINTS).map(([k, x]) => `<button class="dot" style="--t:rgb(${x[1]})" aria-pressed="${t === k}" ${A('l-r-tint', k)} aria-label="${x[0]}"></button>`).join('')}<span></span>${btn('l-r-write', 'edit', 'Write a thought about it')}${n ? btn('l-r-unlit', 'trash', 'Remove the highlight') : btn('l-r-copy', 'copy', 'Copy')}</div>`; e.hidden = false;
}
const quote = r => blankNote({ book: r.id, fixed: true, kind: 'passage', text: r.sel, page: r.file.type === 'pdf' ? String(r.page) : '', chapter: r.chapter || '', loc: r.loc?.() || null, tint: L.prefs.tint });
const unpick = r => { r.sel = ''; r.selLoc = null; r.clear?.(); };
on('l-r-tint', async k => { const r = R; if (!r) return false; const n = r.at && L.notes.find(x => x.id === r.at.id); D.pref('tint', k); if (n) { await D.put('notes', { ...n, tint: k }, true); } else if (r.sel) { const { fixed, ...x } = quote(r); await D.put('notes', { ...x, tint: k }, true); unpick(r); } selBar(null); r.light?.(); return false; });
on('l-r-write', () => { const r = R; if (!r) return false; const n = r.at && L.notes.find(x => x.id === r.at.id); if (!n && !r.sel) return false; const isNew = !n; noteForm(n || quote(r), isNew, () => { if (isNew) unpick(r); r.light?.(); }); selBar(null); return false; });
on('l-r-unlit', () => { const r = R, n = r?.at && L.notes.find(x => x.id === r.at.id); selBar(null); if (!n) return false; const go = () => { D.del('notes', n.id).then(() => r.light?.()); toast('Highlight removed', () => D.put('notes', n).then(() => r.light?.())); }; if (n.about || n.kind !== 'passage') ask('Remove this highlight?', 'What you wrote about it goes from your journal too.', 'Remove', () => { setTimeout(go); }); else go(); return false; });
on('l-r-copy', () => { const r = R; if (r?.sel) navigator.clipboard?.writeText(r.sel).then(() => toast('Copied'), () => toast('This browser did not allow copying')); if (r) unpick(r); selBar(null); return false; });
const sizeText = () => R?.file.type === 'pdf' ? Math.round(L.prefs.zoom * 100) + '%' : L.prefs.size + '%';

/* PDF: one page at a time, drawn at the sharpness of the screen, with its text above it so words can be selected */
async function pdf(r, blob) {
  const [P, doc] = [await pdfLib(), await openPdf(blob)]; if (R !== r) { doc.loadingTask.destroy(); return; }
  r.total = doc.numPages; const st = $('rstage'); st.innerHTML = '<div class="pgw"><div class="pg"><canvas></canvas><div class="textLayer"></div></div></div>'; const box = st.querySelector('.pg'); let task = null, tl = null, run = 0;
  const go = async (n, keep) => {
    n = U.clamp(Math.round(n) || 1, 1, r.total); const mine = ++run, old = r.page;
    if (old && !keep) { if (n === old + 1 && Date.now() - r.since > 2500) r.turned.add(old); if (n !== old) r.moved = true; } if (n !== old) r.since = Date.now(); r.page = n; r.first ||= n; r.pos = { page: n }; selBar(null); shown(r);
    const page = await doc.getPage(n); if (mine !== run || R !== r) return; const base = page.getViewport({ scale: 1 }), fit = Math.min((st.clientWidth - 2) / base.width, st.clientWidth > 860 ? 900 / base.width : 9), scale = fit * L.prefs.zoom, vp = page.getViewport({ scale });
    let q = Math.min(devicePixelRatio || 1, 3); const area = vp.width * vp.height; if (area * q * q > 12e6) q = Math.sqrt(12e6 / area);
    task?.cancel(); tl?.cancel(); const c = document.createElement('canvas'), dv = page.getViewport({ scale: scale * q }); c.width = Math.floor(dv.width); c.height = Math.floor(dv.height); task = page.render({ canvas: c, viewport: dv });
    try { await task.promise; } catch (e) { if (e?.name === 'RenderingCancelledException') return; throw e; } if (mine !== run || R !== r) return;
    c.setAttribute('role', 'img'); c.setAttribute('aria-label', `Page ${n}`); box.style.cssText = `width:${vp.width}px;height:${vp.height}px;--total-scale-factor:${scale};--scale-round-x:1px;--scale-round-y:1px`; box.querySelector('canvas').replaceWith(c);
    const t = document.createElement('div'); t.className = 'textLayer'; box.querySelector('.textLayer').replaceWith(t); if (!keep) st.scrollTo(0, 0);
    tl = new P.TextLayer({ textContentSource: page.streamTextContent(), container: t, viewport: vp }); tl.render().then(() => { if (r.look && R === r) for (const x of t.children) if (M.fold(x.textContent).t.includes(r.look)) x.classList.add('fnd'); }).catch(() => {}); r.light(); if (keep) ready.clear(); if (n !== old && old && !keep) slide(box, n > old ? 1 : -1); clearTimeout(r.aheadT); r.aheadT = setTimeout(() => R === r && ahead().catch(() => {}), 160);
  };
  r.light = () => { let h = box.querySelector('.hls'); if (!h) { h = document.createElement('div'); h.className = 'hls'; box.append(h); } r.vis = tinted(r.page); h.innerHTML = rects(r.vis); };
  const tinted = k => M.lit(r.id, r.file.id).filter(n => n.loc.page === k && n.loc.rects), rects = l => l.map(n => n.loc.rects.map(q => `<i style="left:${+q[0]}%;top:${+q[1]}%;width:${+q[2]}%;height:${+q[3]}%;--t:${M.TINTS[M.tintOf(n)][1]}"></i>`).join('')).join('');
  r.clear = () => getSelection().removeAllRanges(); r.words = async () => (await (await doc.getPage(r.page)).getTextContent()).items.map(x => x.str).join(' ').replace(/\s+/g, ' ').trim().slice(0, 110);
  r.find = (q, on, going) => M.findPdf(doc, q, on, going); r.found = (h, q) => { r.look = M.fold(q).t.trim(); return safe(h.page, h.page === r.page); };
  r.left = () => { const l = L.sessions.filter(s => s.book === r.id && s.auto && s.pages), pg = U.sum(l.map(s => s.pages)), sec = U.sum(l.map(s => s.secs)); return pg >= 5 && r.page < r.total ? `${M.about((r.total - r.page + 1) * sec / pg)} left in this book` : ''; };
  const safe = (n, k) => go(n, k).catch(e => { if (R === r) { console.warn(e); toast('This page could not be drawn'); } });
  r.turn = n => { const t = r.page + n; r.look = ''; if (t >= 1 && t <= r.total) return safe(t); };
  // The neighbouring pages are drawn ahead, so they are there when the corner lifts.
  const ready = new Map(); r.can = n => L.prefs.zoom <= 1.02 && r.page + n >= 1 && r.page + n <= r.total; r.near = n => { const x = ready.get(r.page + n); if (!x) return null; const w = document.createElement('div'); w.className = 'pgw'; x.insertAdjacentHTML('beforeend', `<div class="hls">${rects(tinted(r.page + n))}</div>`); w.append(x); ready.delete(r.page + n); return e => { e.append(w); return () => w.remove(); }; };
  const ahead = async () => { if (L.prefs.turn !== 'paper' || L.prefs.zoom > 1.02) return; const at = r.page; for (const k of [...ready.keys()]) if (Math.abs(k - at) > 1) ready.delete(k); for (const k of [at + 1, at - 1]) { if (R !== r || r.page !== at || k < 1 || k > r.total || ready.has(k)) continue; const p = await doc.getPage(k), b = p.getViewport({ scale: 1 }), sc = Math.min((st.clientWidth - 2) / b.width, st.clientWidth > 860 ? 900 / b.width : 9) * L.prefs.zoom, q = Math.min(devicePixelRatio || 1, 2), v = p.getViewport({ scale: sc * q }), c = document.createElement('canvas'); c.width = Math.floor(v.width); c.height = Math.floor(v.height); await p.render({ canvas: c, viewport: v }).promise; const e = document.createElement('div'); e.className = 'pg'; e.style.cssText = `width:${v.width / q}px;height:${v.height / q}px`; e.append(c); if (R === r) ready.set(k, e); } }; r.go = n => safe(n);
  r.zoom = z => { const k = U.clamp(z, .5, 5), was = L.prefs.zoom, mx = (st.scrollLeft + st.clientWidth / 2) / was, my = (st.scrollTop + st.clientHeight / 2) / was; D.pref('zoom', +k.toFixed(2)); $('rsz').textContent = sizeText(); return safe(r.page, true).then(() => st.scrollTo(mx * k - st.clientWidth / 2, my * k - st.clientHeight / 2)); };
  r.toc = async () => { const o = await doc.getOutline().catch(() => null), out = []; const walk = async (l, d) => { for (const x of l) { if (out.length > 400) return; let n = 0; try { const t = typeof x.dest === 'string' ? await doc.getDestination(x.dest) : x.dest; if (t) n = (typeof t[0] === 'object' ? await doc.getPageIndex(t[0]) : t[0]) + 1; } catch { /* an entry that leads nowhere */ } if (n) out.push([x.title, n, d]); if (x.items?.length) await walk(x.items, d + 1); } }; if (o) await walk(o, 0); return out; };

  r.loc = () => ({ file: r.file.id, size: r.file.size || 0, page: r.page, ...(r.sel && r.rects ? { rects: r.rects } : {}) });
  // Swipe, tap and pinch
  let pinch = 0, ratio = 1; const F = finger(r), free = () => getSelection().isCollapsed && L.prefs.zoom <= 1.02, dist = t => Math.hypot(t[0].clientX - t[1].clientX, t[0].clientY - t[1].clientY);
  st.addEventListener('touchstart', e => { alive(); if (e.touches.length === 2) { F.stop(); pinch = dist(e.touches); ratio = 1; } else F.down(e.touches[0].clientX, e.touches[0].clientY); r.edge = st.scrollLeft; }, { passive: true });
  st.addEventListener('touchmove', e => { if (pinch && e.touches.length === 2) { ratio = dist(e.touches) / pinch; box.style.transform = `scale(${U.clamp(ratio * L.prefs.zoom, .5, 5) / L.prefs.zoom})`; } else if (e.touches.length === 1 && F.move(e.touches[0].clientX, e.touches[0].clientY, free()) && e.cancelable) e.preventDefault(); }, { passive: false });
  st.addEventListener('touchend', e => { if (pinch) { if (e.touches.length) return; pinch = 0; const k = ratio; if (Math.abs(k - 1) > .04) r.zoom(L.prefs.zoom * k); else box.style.transform = ''; return; } const t = e.changedTouches[0]; F.up(t.clientX, t.clientY, getSelection().isCollapsed && st.scrollLeft === r.edge); });
  st.addEventListener('touchcancel', () => F.stop());
  st.addEventListener('click', e => { alive(); if (e.target.closest('button')) return; if (!getSelection().isCollapsed) return; const b = st.getBoundingClientRect(), g = box.getBoundingClientRect(), x = 100 * (e.clientX - g.left) / g.width, y = 100 * (e.clientY - g.top) / g.height, h = r.vis.find(n => n.loc.rects.some(q => x >= q[0] && x <= q[0] + q[2] && y >= q[1] && y <= q[1] + q[3])); if (h) { selBar('mark', h); return; } stageTap(e.clientX - b.left, b.width); });
  st.addEventListener('scroll', alive, { passive: true });
  const picked = () => { const s = getSelection(); if (!s.isCollapsed && st.contains(s.anchorNode)) { r.sel = s.toString().replace(/-\n/g, '').replace(/\s+/g, ' ').trim(); alive(); const g = box.getBoundingClientRect(); r.rects = M.lines([...s.getRangeAt(0).getClientRects()]).map(q => [100 * (q.left - g.left) / g.width, 100 * (q.top - g.top) / g.height, 100 * (q.right - q.left) / g.width, 100 * (q.bottom - q.top) / g.height].map(x => +x.toFixed(2))); if (r.sel) selBar('sel'); } else if (!r.at && !$('rsel').hidden) setTimeout(() => { if (R === r && !r.at && getSelection().isCollapsed) selBar(null); }, 250); }; document.addEventListener('selectionchange', picked);
  let rt; const re = () => { clearTimeout(rt); rt = setTimeout(() => R === r && safe(r.page, true), 200); }; addEventListener('resize', re);
  r.stop = () => { document.removeEventListener('selectionchange', picked); removeEventListener('resize', re); task?.cancel(); doc.loadingTask.destroy(); };
  const to = jump?.file === r.file.id ? jump.page : 0; jump = null; await go(to || r.file.pos?.page || 1);
}

/* EPUB: the text flows into pages of the screen's size. Scripts inside a book are never run. */
async function epub(r, blob) {
  const bk = await openEpub(blob); if (R !== r) { bk.destroy(); return; } const st = $('rstage'); st.innerHTML = '<div class="ep" id="rep"></div>'; const rtl = r.rtl = bk.package.metadata.direction === 'rtl', CFI = window.ePub.CFI, cmp = r.order = (a, b) => { try { return new CFI().compare(a, b); } catch { return 0; } };
  r.arabic = rtl || /^(ar|fa|ur)/i.test(bk.package.metadata.language || ''); $('rdr').classList.toggle('rtl', rtl); fontsRow(r); let faces = await M.letters(L.prefs.font, r.arabic); if (R !== r) { bk.destroy(); return; }
  // With the screen locked nothing is drawn, yet the storyteller still needs the next chapter to be laid out.
  const frame = f => document.hidden ? setTimeout(f, 16) : requestAnimationFrame(f);
  const v = bk.renderTo('rep', { width: '100%', height: '100%', flow: 'paginated', spread: st.clientWidth > 1000 ? 'auto' : 'none', allowScriptedContent: false }); r.v = v; v.q.tick = f => frame(f);
  const css = () => { const [, fg, a] = PAINT[L.prefs.theme], P = L.prefs, dark = P.theme === 'dark', f = P.font === 'own' ? '' : r.arabic ? 'Amiri' : M.FONTS[P.font]?.[1] || 'Literata', lh = (M.LEADS[P.lead] || M.LEADS.calm)[1] + (r.arabic ? .2 : 0);
    return `html,body{touch-action:none}html{background:transparent!important}body{background:transparent!important;color:${fg}!important;line-height:${lh}!important;-webkit-text-size-adjust:none;text-size-adjust:none;font-variant-ligatures:common-ligatures;text-rendering:optimizeLegibility}p,li,dd,blockquote{line-height:${lh}!important;hyphens:auto;-webkit-hyphens:auto;widows:2;orphans:2}h1,h2,h3,h4{line-height:1.25!important;hyphens:manual}p,li,span,div,h1,h2,h3,h4,h5,h6,blockquote,td,th,em,strong,i,b,dd,dt,cite{color:${fg}!important;background-color:transparent!important}a,a span{color:${a}!important}img,svg{max-width:100%!important}${f ? `body,p,li,div,span,blockquote,h1,h2,h3,h4,h5,h6,td,th,dd,dt,a,em,i,b,strong,cite,q,small{font-family:${f},Amiri,"Noto Naskh Arabic",Georgia,serif!important}` : ''}::selection{background:rgba(194,166,107,.4)}${Object.entries(M.TINTS).map(([k, x]) => `::highlight(hl-${k}){background-color:rgba(${x[1]},${dark ? .38 : .42})}`).join('')}::highlight(hl-find){background-color:rgba(194,166,107,.7)}::highlight(hl-say){background-color:rgba(194,166,107,${dark ? .3 : .34})}`; };
  const worn = new WeakSet(), dress = c => { const F = c.window.FontFace; for (const [n, buf, o] of faces) if (![...c.document.fonts].some(x => x.family.replace(/"/g, '') === n && x.style === o.style)) try { c.document.fonts.add(new F(n, buf, o)); } catch { /* the next font in line is used */ } c.addStylesheetCss(css(), 'room'); worn.add(c); };
  v.hooks.content.register(c => { dress(c); c.document.addEventListener('touchcancel', () => F.stop()); c.document.addEventListener('selectionchange', () => { if (!$('rsel') || r.at || $('rsel').hidden) return; setTimeout(() => { if (R === r && !r.at && c.window?.getSelection()?.isCollapsed) { r.sel = ''; selBar(null); } }, 300); }); });
  // A chapter is measured once before it wears the page style, so a place is looked up again when it does. Without this, a book could open some pages away.
  const calm = async () => { for (let i = 0; i < 60 && R === r && !(v.getContents().length && v.getContents().every(c => worn.has(c))); i++) await new Promise(x => setTimeout(x, 25)); await new Promise(x => frame(() => frame(x))); await new Promise(x => setTimeout(x, 30)); };
  let seeks = 0; const place = async t => { const mine = ++seeks; r.quiet = true; try { await v.display(t); await calm(); } catch (e) { if (mine === seeks) r.quiet = false; throw e; } if (R !== r || mine !== seeks) return; r.quiet = false; await v.display(t); };
  r.paint = () => { v.getContents().forEach(dress); st.style.background = PAINT[L.prefs.theme][0]; }; st.style.background = PAINT[L.prefs.theme][0]; v.themes.fontSize(L.prefs.size + '%');
  // A new page style lays the text out again, and the same words stay in view.
  let styling = 0; r.restyle = async wide => { const mine = ++styling, at = r.pos?.cfi; r.styled = true; faces = await M.letters(L.prefs.font, r.arabic); if (R !== r || mine !== styling) return; r.paint(); v.themes.fontSize(L.prefs.size + '%'); if (wide) { const e = $('rep'); v.resize(e.clientWidth, e.clientHeight); } await new Promise(x => setTimeout(x, 90)); if (R === r && mine === styling && at) { r.step = 0; await place(at).catch(() => {}); } };
  const flat = []; (function walk(l, d) { for (const x of l) { flat.push([x.label.trim(), x.href, d]); if (x.subitems?.length) walk(x.subitems, d + 1); } })(bk.navigation?.toc || [], 0);
  const base = h => decodeURI(h.split('#')[0]).replace(/^(\.\.?\/)+/, ''), spots = flat.map(([l, h]) => { const s = bk.spine.get(h.split('#')[0]) || bk.spine.spineItems.find(x => x.href.endsWith(base(h))); return { l, idx: s ? s.index : -1, id: h.split('#')[1] || '' }; }).filter(x => x.idx >= 0);
  const share = cfi => bk.locations.length() ? 100 * bk.locations.percentageFromCfi(cfi) : 0, view = () => v.getContents()[0];
  // Which page of its file an entry starts on, for books that keep several chapters in one file.
  const pageOf = x => { const c = view(), e = x.id && c?.document.getElementById(decodeURIComponent(x.id)); if (!e) return 1; const q = e.getBoundingClientRect(), w = v.manager.layout.pageWidth || 1; return Math.max(1, Math.floor((rtl ? c.document.documentElement.clientWidth - q.right : q.left) / w + .02) + 1); };
  const chapter = l => { let best = '', next = null; for (const x of spots) { const p = x.idx === l.start.index ? pageOf(x) : 0; if (x.idx < l.start.index || x.idx === l.start.index && p <= l.end.displayed.page) best = x.l; else { next = { ...x, p }; break; } } return [best, next]; };
  r.chapterAt = i => spots.filter(x => x.idx <= i).at(-1)?.l || '';
  let per; const sizes = () => { if (per || !bk.locations.length()) return per || {}; per = {}; for (const c of bk.locations._locations) { const m = String(c).match(/^epubcfi\(\/\d+\/(\d+)/); if (m) { const i = m[1] / 2 - 1; per[i] = (per[i] || 0) + 1200; } } return per; };
  const chars = c => c.glyphs ??= (c.document.body?.textContent || '').replace(/\s+/g, ' ').length;
  // Only a page left by turning to the next one, after a plausible time, counts towards the pace.
  const measure = l => { const p = r.last; if (r.step === 1 && p && p.start.displayed.page < p.start.displayed.total && r.cpp) { const s = r.secs - (r.pageAt || 0), k = r.cpp / s; if (s >= 3 && s < 240 && k > 3 && k < 70) { r.new.c += Math.round(r.cpp); r.new.s += s; } } r.pageAt = r.secs; const c = view(), t = l.start.displayed.total, sp = l.end.displayed.page - l.start.displayed.page + 1; r.cpp = c && t ? chars(c) / t * sp : 0; r.one = c && t ? chars(c) / t : 0; };
  r.left = () => { const p = M.pace(book(r.id), r.new), l = r.last; if (!p || !r.known || !l) return ''; const nx = r.next, same = nx && nx.idx === l.start.index, end = same ? nx.p - 1 : l.start.displayed.total; let n = Math.max(1, end - l.start.displayed.page + 1) * r.one; if (!same) for (let i = l.start.index + 1; i < (nx ? nx.idx : bk.spine.spineItems.length); i++) n += sizes()[i] || 0; return `${M.about(n / p)} left in this ${spots.length ? 'chapter' : 'book'}`; };
  r.leftBook = () => { const p = M.pace(book(r.id), r.new); if (!r.known || r.atEnd) return ''; return p ? `${Math.floor(r.pct)}% read. ${M.about((1 - r.pct / 100) * bk.locations.length() * 1200 / p)} left in the book, at your own pace.` : `${Math.floor(r.pct)}% read. The time left appears after a few minutes of reading.`; };
  v.on('relocated', l => { if (R !== r || r.quiet) return; if (!r.styled && r.pos && r.pos.cfi !== l.start.cfi) r.moved = true; measure(l); if (r.step && r.last && r.pos?.cfi !== l.start.cfi) slide($('rep'), r.step * (rtl ? -1 : 1)); r.step = 0; r.last = l; setTimeout(() => R === r && Vo.moved(r), 60); r.atEnd = !!l.atEnd; [r.chapter, r.next] = chapter(l); r.inCh = [l.start.displayed.page, l.start.displayed.total]; r.known = bk.locations.length() > 0; r.pct = l.atEnd ? 100 : r.known ? U.clamp(share(l.start.cfi), 0, 100) : 0; if (r.known) r.fromPct ??= r.pct; if (!r.styled || !r.pos) r.pos = { cfi: l.start.cfi }; shown(r); clearTimeout(r.aheadT); r.aheadT = setTimeout(() => R === r && ahead().catch(e => console.warn(e)), 140); });
  r.holdsCfi = c => { const l = r.last; return !!l && !!c && (c === l.start.cfi || cmp(c, l.start.cfi) >= 0 && cmp(c, l.end.cfi) < 0); };
  r.words = async () => { try { const c = view(), a = c.range(r.pos.cfi), w = c.document.createTreeWalker(c.document.body, 4); let t = a.startContainer.nodeType === 3 ? a.startContainer.data.slice(a.startOffset) : ''; w.currentNode = a.startContainer; for (let n = w.nextNode(), p = a.startContainer.parentNode; n && t.length < 160; p = n.parentNode, n = w.nextNode()) t += (n.parentNode.closest('p,div,li,h1,h2,h3,h4') === p.closest?.('p,div,li,h1,h2,h3,h4') ? '' : ' ') + n.data; return t.replace(/\s+/g, ' ').trim().slice(0, 110); } catch { return ''; } };
  // Colours are painted by the browser over the text, so the book itself is never changed.
  const spine = c => { try { return new CFI(c).spinePos; } catch { return -1; } };
  const paint = (idx, d, win) => { const reg = win.CSS?.highlights; if (!reg || !win.Highlight) return; const by = {}; for (const n of M.lit(r.id, r.file.id)) if (spine(n.loc.cfi) === idx) try { const g = new CFI(n.loc.cfi).toRange(d); if (g) (by[M.tintOf(n)] ??= []).push(g); } catch { /* not here */ } for (const k in M.TINTS) by[k] ? reg.set('hl-' + k, new win.Highlight(...by[k])) : reg.delete('hl-' + k); };
  r.light = () => { for (const [i, x] of copies) if (x.ok && x.f.contentDocument) paint(i, x.f.contentDocument, x.f.contentWindow); r.vis = []; for (const c of v.getContents()) { const H = c.window.Highlight, reg = c.window.CSS?.highlights; if (!H || !reg) continue; const by = {}; for (const n of M.lit(r.id, r.file.id)) if (spine(n.loc.cfi) === c.sectionIndex) try { const g = c.range(n.loc.cfi); if (g && !g.collapsed) { (by[M.tintOf(n)] ??= []).push(g); r.vis.push({ n, g, c }); } } catch { /* a place this edition does not have */ } for (const k in M.TINTS) by[k] ? reg.set('hl-' + k, new H(...by[k])) : reg.delete('hl-' + k); } };
  const flash = cfi => { for (const c of v.getContents()) { const reg = c.window.CSS?.highlights; if (!reg) continue; reg.delete('hl-find'); if (cfi && spine(cfi) === c.sectionIndex) try { const h = new c.window.Highlight(c.range(cfi)); h.priority = 2; reg.set('hl-find', h); } catch { /* shown without its colour */ } } };
  v.on('rendered', () => { if (R === r) r.light(); });
  r.turn = n => { flash(); return Promise.resolve(n > 0 ? v.next() : v.prev()).catch(() => {}); }; r.settled = calm;
  // Still copies of this part of the book and of its neighbours, laid out like the open one, wait under the page for the turn.
  const copies = new Map(), alike = () => { const c = view(), e = $('rep'); return c && [L.prefs.font, L.prefs.lead, L.prefs.size, L.prefs.theme, e.clientWidth, e.clientHeight].join(); };
  const copy = async sec => { if (!sec) return; const k = alike(), old = copies.get(sec.index); if (old?.k === k) return; old?.f.remove(); const live = view(); if (!live) return; const f = document.createElement('iframe'), x = { k, f, n: 0 }; copies.set(sec.index, x); f.setAttribute('sandbox', 'allow-same-origin'); f.setAttribute('scrolling', 'no'); f.tabIndex = -1; f.srcdoc = await sec.render(bk.load.bind(bk));
    const box = under($('rdr')).querySelector('.fill'); let den = box.querySelector('.epc'); if (!den) { den = document.createElement('div'); den.className = 'epc'; box.append(den); } const w = v.manager.layout.pageWidth, h = $('rep').clientHeight; f.style.cssText = `width:${w}px;height:${h}px`; const up = new Promise(ok => { f.onload = ok; }); den.append(f); await up; const d = f.contentDocument, win = f.contentWindow; if (R !== r || !d?.body) return;
    for (const [a, b] of [[live.document.documentElement, d.documentElement], [live.document.body, d.body]]) for (const n of ['style', 'dir']) a.hasAttribute(n) && b.setAttribute(n, a.getAttribute(n)); for (const [n, buf, o] of faces) try { d.fonts.add(new win.FontFace(n, buf, o)); } catch { /* the next font in line */ } const st = d.createElement('style'); st.textContent = css(); d.head.append(st); await new Promise(ok => setTimeout(ok, 30)); if (R !== r || !d.body) return;
    x.n = Math.max(1, Math.ceil((d.body.scrollWidth - 4) / w)); f.style.width = x.n * w + 'px'; paint(sec.index, d, win); x.ok = true; };
  const beside = n => { const l = r.last; if (!l) return null; const p = (n > 0 ? l.end : l.start).displayed.page + n, t = l.start.displayed.total, s = bk.spine.get(l.start.index); return p >= 1 && p <= t ? { s, p } : { s: n > 0 ? s.next() : s.prev(), p: n > 0 ? 1 : -1 }; };
  r.can = n => v.manager?.layout?.divisor > 1 ? undefined : !!beside(n)?.s;
  r.near = n => { const b = beside(n), x = b?.s && copies.get(b.s.index), w = v.manager.layout.pageWidth; if (!x?.ok || x.k !== alike()) return null; const p = (b.p < 0 ? x.n : b.p) - 1; return box => { const m = box.querySelector('.epc'), e = $('rep').getBoundingClientRect(), q = $('rdr').getBoundingClientRect(), f = x.f; m.style.cssText = `left:${e.left - q.left}px;top:${e.top - q.top}px;width:${e.width}px;height:${e.height}px`; f.style.transform = `translateX(${(rtl ? 1 : -1) * p * w}px)`; f.classList.add('on'); return () => f.classList.remove('on'); }; };
  const ahead = async () => { if (L.prefs.turn !== 'paper' || still() || v.manager.layout.divisor > 1) return; const l = r.last, s = bk.spine.get(l.start.index); const want = [s, ...(l.end.displayed.page >= l.start.displayed.total - 1 ? [s.next()] : []), ...(l.start.displayed.page <= 2 ? [s.prev()] : [])].filter(Boolean); for (const [i, x] of copies) if (!want.some(y => y.index === i)) { x.f.remove(); copies.delete(i); } for (const x of want) if (R === r) await copy(x); }; r.loc = () => ({ file: r.file.id, size: r.file.size || 0, cfi: r.selLoc || r.pos?.cfi }); r.clear = () => v.getContents().forEach(c => c.window.getSelection().removeAllRanges());
  r.go = p => { if (bk.locations.length()) place(bk.locations.cfiFromPercentage(U.clamp(p, 0, 100) / 100)).catch(() => {}); };
  r.show = cfi => place(cfi).catch(() => toast('This place could not be found')); r.find = (q, on, going) => M.findEpub(bk, q, on, going); r.found = async h => { await r.show(h.cfi); flash(h.cfi); };
  r.toc = async () => flat; r.open = h => place(h).catch(() => { const s = bk.spine.spineItems.find(x => x.href.endsWith(base(h))); if (s) return place(s.href); toast('This chapter could not be opened'); });
  // What the reading voice needs to know: the text, what is on the page, and how to follow.
  const side = g => { const c = view(), q = [...g.getClientRects()].find(x => x.width > 0) || g.getBoundingClientRect(), f = c.window.frameElement.getBoundingClientRect().left, b = $('rep').getBoundingClientRect(), x = q.left + f + Math.min(q.width, 8) / 2, d = x < b.left ? -1 : x >= b.right ? 1 : 0; return rtl ? -d : d; }, quietly = async fn => { V.busy = true; try { await fn(); await calm(); } catch { /* the page stays */ } finally { V.busy = false; } };
  r.lang = bk.package.metadata.language || ''; r.alive = alive;
  const V = r.voice = { busy: false, doc: () => view()?.document, shows: g => side(g) === 0, after: g => side(g) > 0,
    follow: g => quietly(async () => { const c = view(); if (side(g) > 0) { await turn(1); if (R !== r || view() !== c || side(g) === 0) return; } await place(c.cfiFromRange(g)); }),
    next: async () => { const s = bk.spine.get(r.last.start.index).next(); if (!s) return false; const i = r.last.start.index; await quietly(async () => { if (!document.hidden && r.last.end.displayed.page >= r.last.start.displayed.total) await turn(1); if (R === r && r.last.start.index === i) await place(s.href); if (R === r && document.hidden) { const l = v.currentLocation(); if (l?.start) v.emit('relocated', l); } }); return R === r && r.last.start.index !== i; },
    mark: g => { for (const c of v.getContents()) { const reg = c.window.CSS?.highlights; if (!reg) continue; reg.delete('hl-say'); if (g && g.startContainer.ownerDocument === c.document) { const h = new c.window.Highlight(g); h.priority = -1; reg.set('hl-say', h); } } } };
  const px = e => (e.view?.frameElement || e.target?.ownerDocument?.defaultView?.frameElement)?.getBoundingClientRect().left || 0;
  const F = finger(r), free = e => !e.view || e.view.getSelection().isCollapsed;
  v.on('touchstart', e => { alive(); const t = e.changedTouches[0]; if (e.touches.length > 1) F.stop(); else F.down(t.screenX, t.screenY); }); v.on('touchmove', e => { if (e.touches.length === 1) F.move(e.touches[0].screenX, e.touches[0].screenY, free(e)); });
  v.on('touchend', e => { const t = e.changedTouches[0]; F.up(t.screenX, t.screenY, free(e)); });
  v.on('click', e => { alive(); if (e.target.closest?.('a[href]')) { if (r.pos) leap(r, () => {}); return; } if (e.view && !e.view.getSelection().isCollapsed) return; const h = $('rpan').hidden && r.vis.find(x => x.c.document === e.target.ownerDocument && [...x.g.getClientRects()].some(q => e.clientX >= q.left - 2 && e.clientX <= q.right + 2 && e.clientY >= q.top - 3 && e.clientY <= q.bottom + 3)); if (h) { selBar('mark', L.notes.find(n => n.id === h.n.id)); return; } const b = st.getBoundingClientRect(); stageTap(px(e) + e.clientX - b.left, b.width, rtl); });
  v.on('selected', (cfi, c) => { alive(); r.sel = c.window.getSelection().toString().replace(/\s+/g, ' ').trim(); r.selLoc = cfi; if (r.sel) { $('rpan').hidden = true; selBar('sel'); } }); v.on('keydown', keys);
  r.stop = () => { r.gone = true; try { bk.destroy(); } catch { /* half open */ } };
  const to = jump?.file === r.file.id ? jump.cfi : ''; jump = null; const at = to || r.file.pos?.cfi; if (at) { r.pos = { cfi: at }; r.styled = true; } await place(at || undefined).catch(() => place()); if (R !== r) return; if (v.manager?.q) v.manager.q.tick = f => frame(f);
  // The share read needs one pass through the whole text. It is done once for each book and kept.
  const kept = await D.cached('loc:' + r.file.id); if (R !== r) return;
  if (kept) bk.locations.load(kept); else { await bk.locations.generate(1200); if (R !== r) return; D.remember('loc:' + r.file.id, bk.locations.save()); } if (r.last) { r.step = 0; v.emit('relocated', v.currentLocation()?.start ? v.currentLocation() : r.last); }
}

/* The toolbar */
on('l-r-close', () => { const id = R?.id; location.replace('#library-book-' + (id || '')); return false; });
on('l-r-turn', n => { turn(+n); return false; });
on('l-r-look', () => { const p = $('rpan'); p.hidden = !p.hidden; selBar(null); alive(); return false; });
on('l-r-theme', k => { D.pref('theme', k); $('rdr').dataset.th = k; press('l-r-theme', k); R?.paint?.(); return false; });
const press = (a, k) => $('rpan').querySelectorAll(`[data-a=${a}]`).forEach(x => x.setAttribute('aria-pressed', x.dataset.p === k));
on('l-r-font', async k => { const r = R; if (!r?.restyle) return false; D.pref('font', k); press('l-r-font', k); await r.restyle(); return false; });
on('l-r-lead', async k => { D.pref('lead', k); press('l-r-lead', k); await R?.restyle?.(); return false; });
on('l-r-turning', k => { D.pref('turn', k); press('l-r-turning', k); return false; });
on('l-r-side', async k => { D.pref('side', k); press('l-r-side', k); $('rdr').dataset.side = k; await R?.restyle?.(true); return false; });
on('l-r-size', n => { if (!R || R.dead) return false; alive(); if (R.file.type === 'pdf') R.zoom?.(L.prefs.zoom * (+n > 0 ? 1.2 : 1 / 1.2)); else { D.pref('size', U.clamp(L.prefs.size + 10 * n, 70, 220)); $('rsz').textContent = sizeText(); R.restyle?.(); } return false; });
on('l-r-aloud', () => { $('rpan').hidden = true; if (R?.voice) { bars(true); Vo.start(R); } return false; });
on('l-r-fit', () => { R?.zoom?.(1); return false; });
on('l-r-full', () => { if (document.fullscreenElement) document.exitFullscreen(); else document.documentElement.requestFullscreen?.({ navigationUI: 'hide' }).catch(() => toast('Full screen is not available here')); $('rpan').hidden = true; return false; });
const TAB = { toc: 'Contents', marks: 'Bookmarks', lit: 'Highlights' };
on('l-r-toc', async () => { if (!R?.toc) return false; const r = R; r.list = await r.toc(); if (R === r) inside(r, 'toc'); return false; });
on('l-r-tab', k => { if (R) inside(R, k); return false; });
function inside(r, k) {
  const ms = M.marksOf(book(r.id), r.file.id), ls = M.lit(r.id, r.file.id).sort((a, b) => a.loc.page ? a.loc.page - b.loc.page : r.order(a.loc.cfi, b.loc.cfi)), n = { marks: ms.length, lit: ls.length }, l = r.list || [], left = r.leftBook?.();
  sheet('Inside this book', `<div class="seg" role="group" aria-label="Show">${Object.entries(TAB).map(([t, x]) => `<button type="button" class="chip" aria-pressed="${t === k}" ${A('l-r-tab', t)}>${x}${n[t] ? ` ${n[t]}` : ''}</button>`).join('')}</div>${k === 'toc' && left ? `<p class="soft sm">${left}</p>` : ''}${k === 'toc' ? l.length ? `<div class="tocl">${l.map(([t, p, d], i) => `<button type="button" style="padding-left:${d * 16}px" ${t === r.chapter ? 'aria-current="true"' : ''} ${A('l-r-to', i)}><span dir="auto">${esc(t)}</span>${r.file.type === 'pdf' ? `<small>${p}</small>` : ''}</button>`).join('')}</div>` : '<p class="soft">This file has no table of contents. You can go anywhere from the bar below.</p>'
    : k === 'marks' ? ms.length ? `<div class="tocl">${ms.map(m => M.markRow(m, A('l-r-seek', 'm,' + m.id))).join('')}</div>` : '<p class="soft">No bookmark yet. Tap the bookmark at the top of a page to leave one there.</p>'
    : ls.length ? `<div class="tocl">${ls.map(x => `<button type="button" class="lit" style="--t:rgb(${M.TINTS[M.tintOf(x)][1]})" ${A('l-r-seek', 'n,' + x.id)}><span><span class="lx" dir="auto">${esc(x.text)}</span>${x.about ? `<em dir="auto">${esc(x.about)}</em>` : ''}<span class="m" dir="auto">${esc(x.page ? 'page ' + x.page : x.chapter)}</span></span></button>`).join('')}</div>` : '<p class="soft">Nothing highlighted yet. Hold a finger on a word, stretch the selection, then choose a colour.</p>'}`);
}
on('l-r-to', i => { const x = R?.list?.[+i], r = R; closeSheet(); if (x) leap(r, () => r.file.type === 'pdf' ? r.go(x[1]) : r.open(x[1])); return false; });
on('l-r-seek', a => { const r = R, [k, id] = a.split(','), x = k === 'm' ? mark(id) : L.notes.find(n => n.id === id)?.loc; closeSheet(); if (x) leap(r, () => seek(r, x)); return false; });
on('l-mark-open', a => { const [id, m] = a.split(','), x = book(id)?.marks?.find(y => y.id === m); if (x) { jump = { file: x.file, page: x.page, cfi: x.cfi }; location.hash = `library-open-${id}-${x.file}`; } return false; });
on('l-r-find', () => {
  const r = R; if (!r?.find) return false; const w = r.asked || { q: '', html: '', list: [] }, d = sheet('Search in this book', `<div class="lfind" style="margin:0"><input id="rq" type="search" enterkeyhint="search" autocomplete="off" dir="auto" maxlength="80" aria-label="Words to find" placeholder="A word or a few" value="${esc(w.q)}"><button class="btn">Search</button></div><p class="soft sm" id="rqs" role="status">${w.said || ''}</p><div class="tocl fnl" id="rql">${w.html}</div>`), f = d.querySelector('form'); if (!w.q) $('rq').focus();
  f.addEventListener('submit', async () => { const q = $('rq').value.trim(); if (M.fold(q).t.trim().length < 2) { $('rqs').textContent = 'Write at least two letters.'; return; } $('rq').blur(); const t = r.asked = { q, list: [], html: '', said: '' }, mine = () => R === r && r.asked === t; let was = null; $('rql').innerHTML = '';
    const say = x => { t.said = x; if ($('rqs')) $('rqs').textContent = x; };
    const n = await r.find(q, (l, p) => { if (!mine()) return; let h = ''; for (const x of l) { const c = x.page ? 'Page ' + x.page : r.chapterAt(x.idx); h += `${c && c !== was ? `<h3 dir="auto">${esc(c)}</h3>` : ''}<button type="button" ${A('l-r-hit', t.list.length)}><span dir="auto">${x.html}</span></button>`; was = c; t.list.push(x); } t.html += h; if (h) $('rql')?.insertAdjacentHTML('beforeend', h); say(`Looking… ${Math.round(p * 100)}%`); }, mine).catch(e => { console.warn(e); return -1; });
    if (mine()) say(n < 0 ? 'This book could not be searched to its end.' : !n ? r.file.type === 'pdf' ? 'Not found. A scanned PDF is only pictures, so its words cannot be searched.' : 'Not found in this book.' : n >= 200 ? 'The first 200 places. Add a word to narrow it down.' : `${n} place${n > 1 ? 's' : ''}`); });
  return false;
});
on('l-r-hit', i => { const r = R, h = r?.asked?.list[+i]; closeSheet(); if (h) leap(r, () => r.found(h, r.asked.q)); return false; });
on('l-r-note', () => { if (!R || R.dead) return false; const s = R.sel, r = R; noteForm(blankNote({ book: r.id, fixed: true, kind: s ? 'quote' : 'note', text: s, ...(s ? { tint: L.prefs.tint } : {}), page: r.file.type === 'pdf' ? String(r.page) : '', chapter: r.chapter || '', loc: r.loc?.() || null }), true, () => { unpick(r); r.light?.(); }); return false; });
on('l-r-done', () => { const id = R?.id; if (R) { savePlace(R); keepSession(R); } if (id) setStatus(id, 'finished'); return false; });
on('l-goto', id => { const n = L.notes.find(x => x.id === id); if (n?.loc) { jump = n.loc; location.hash = `library-open-${n.book}-${n.loc.file}`; } return false; });
document.addEventListener('change', e => { if (!R) return; if (e.target.id === 'rgo') { alive(); const v = +e.target.value; leap(R, () => R.go?.(v)); e.target.blur(); } else if (e.target.id === 'rsl') { alive(); const v = +e.target.value; leap(R, () => R.go?.(v)); } });
document.addEventListener('keydown', e => { if (e.target.id === 'rgo' && e.key === 'Enter') e.target.blur(); });
function keys(e) { if (!R || $('dlg').open || e.target.matches?.('input,textarea,select')) return; const rtl = R.v?.settings?.defaultDirection === 'rtl' || R.v?.book?.package?.metadata.direction === 'rtl', k = { ArrowRight: rtl ? -1 : 1, ArrowLeft: rtl ? 1 : -1, PageDown: 1, PageUp: -1 }[e.key]; if (k) { e.preventDefault(); turn(k); } }
document.addEventListener('keydown', keys);
