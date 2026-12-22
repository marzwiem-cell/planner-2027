// The reading room. One book fills the screen; its place and the time spent are kept while it is open.
import * as U from './util.js';
import { icon } from './icons.js';
import { A, on, sheet, toast, closeSheet } from './ui.js';
import * as D from './lib-db.js';
import { openPdf, openEpub, pdfLib, FileError } from './lib-files.js';
import { noteForm, blankNote, setStatus } from './lib-acts.js';
const { esc } = U, { L, book } = D, $ = id => document.getElementById(id);
let R = null, jump = null;                       // R: what is open now. jump: a place asked for from the journal.
const PAINT = { light: ['#FFFDF8', '#38352F', '#456652'], paper: ['#F3E9D2', '#3F382C', '#5B4A22'], dark: ['#1F1A16', '#D9CDBB', '#DCC48F'] };
export const isReader = id => !!id?.startsWith('open-');
export const holds = id => !!R && R.key === id && !!$('rstage');
const parse = id => { const [, b, f] = id.split('-'), bk = book(b); return { bk, file: bk?.files.find(x => x.id === f) || bk?.files.find(x => x.id === bk.lastFile) || bk?.files[0] }; };
const btn = (name, ic, label, p = '') => `<button class="ib" ${A(name, p)} aria-label="${label}">${icon(ic)}</button>`;
export function readerPage(id) {
  const { bk, file } = parse(id); if (!file) return `<div class="rdr"><div class="rmsg"><p>This file is no longer in your library.</p><a class="btn" href="#library">Back to the library</a></div></div>`;
  return `<div class="rdr" id="rdr" data-th="${L.prefs.theme}"><header class="rt"><button class="ib" ${A('l-r-close')} aria-label="Close the book">${icon('close')}</button><button class="rn" ${A('l-r-toc')} aria-label="Contents"><b dir="auto">${esc(bk.title)}</b><span id="rch" dir="auto">Contents</span></button>${btn('l-r-note', 'quote', 'Write a note or keep the selected words')}${btn('l-r-look', 'aa', 'Appearance and size')}</header>
  <div class="rp" id="rpan" hidden><div class="seg" role="group" aria-label="Theme">${[['light', 'Light'], ['paper', 'Warm paper'], ['dark', 'Dark']].map(([k, l]) => `<button class="chip" aria-pressed="${L.prefs.theme === k}" ${A('l-r-theme', k)}>${l}</button>`).join('')}</div><div class="row sp"><span>${file.type === 'pdf' ? 'Zoom' : 'Text size'}</span><span class="row gap8">${btn('l-r-size', 'minus', 'Smaller', -1)}<output id="rsz"></output>${btn('l-r-size', 'plus', 'Larger', 1)}</span></div><div class="row sp">${file.type === 'pdf' ? `<button class="lk" ${A('l-r-fit')}>Fit the width</button>` : '<span></span>'}<button class="lk" ${A('l-r-full')}>${icon('full')}Full screen</button></div></div>
  <div class="rs" id="rstage" tabindex="-1"><div class="rmsg"><span class="spin"></span><p>Opening your book…</p></div></div>
  <footer class="rb"><i id="rln"></i>${btn('l-r-turn', 'left', 'Previous page', -1)}<div class="rw" id="rwh"></div>${btn('l-r-turn', 'right', 'Next page', 1)}</footer></div>`;
}
export function mount(id) {
  if (holds(id) && R.on) return; const { bk, file } = parse(id); if (!file) return;
  const r = R = { key: id, id: bk.id, file, on: true, started: Date.now(), secs: 0, act: Date.now(), turned: new Set(), since: Date.now(), sel: '', selLoc: null, rec: null, fromPct: null, page: 0, pct: 0, dir: 1 };
  r.timer = setInterval(() => { if (document.visibilityState === 'visible' && Date.now() - r.act < 3e5) { r.secs++; if (r.secs % 15 === 0) keepSession(r); } lock(true); }, 1000);
  $('rsz').textContent = sizeText();
  (async () => {
    const blob = await D.getFile(file.id); if (!blob) throw new FileError('The file is no longer on this device. The browser may have cleared it. You can upload it again from the book\'s page.');
    if (R !== r) return; await (file.type === 'pdf' ? pdf : epub)(r, blob); if (R !== r) return; D.put('books', { ...book(r.id), lastFile: file.id, touched: Date.now() }, true);
  })().catch(e => { console.warn(e); if (R !== r) return; r.dead = true; const s = $('rstage'); if (s) s.innerHTML = `<div class="rmsg"><p>${esc(e instanceof FileError ? e.message : navigator.onLine ? 'This book could not be opened.' : 'The reading tools are not on this device yet. Open a book once with a connection, and it will work offline afterwards.')}</p><button class="btn" ${A('l-r-close')}>Close</button></div>`; });
}
export function leave() {
  const r = R; if (!r) return; R = null; clearInterval(r.timer); clearTimeout(r.saveT); savePlace(r); keepSession(r); lock(false); try { r.stop?.(); } catch { /* already closed */ } if (document.fullscreenElement) document.exitFullscreen().catch(() => {}); D.tellOthers();
}
let wake = null; const lock = async want => { try { if (want && !wake && document.visibilityState === 'visible') { wake = 1; wake = await navigator.wakeLock?.request('screen') || 1; wake.addEventListener?.('release', () => { wake = null; }); } else if (!want && wake) { const w = wake; wake = null; await w.release?.(); } } catch { wake = 1; } };
document.addEventListener('visibilitychange', () => { if (R && document.visibilityState === 'hidden') { savePlace(R); keepSession(R); } });

/* Place and time */
const label = r => r.file.type === 'pdf' ? `page ${r.page} of ${r.total}` : `${r.pct ? Math.floor(r.pct) + '%' : ''}${r.pct && r.chapter ? ', ' : ''}${r.chapter || ''}`;
function savePlace(r) {
  if (!r.pos || r.dead) return; const b = book(r.id); if (!b || !b.files.some(f => f.id === r.file.id)) return;
  const n = { ...b, touched: Date.now(), files: b.files.map(f => f.id === r.file.id ? { ...f, pos: r.pos, at: label(r) } : f) };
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
  const c = $('rch'); if (c) c.textContent = r.chapter || 'Contents';
  clearTimeout(r.saveT); r.saveT = setTimeout(() => savePlace(r), 350);
}
const stageTap = (x, w, rtl) => { if ($('rpan') && !$('rpan').hidden) { $('rpan').hidden = true; return; } if (x < w * .27) turn(rtl ? 1 : -1); else if (x > w * .73) turn(rtl ? -1 : 1); else $('rdr').classList.toggle('bare'); };
const turn = n => { if (!R || R.dead) return; alive(); R.sel = ''; R.turn?.(n); };
const sizeText = () => R?.file.type === 'pdf' ? Math.round(L.prefs.zoom * 100) + '%' : L.prefs.size + '%';

/* PDF: one page at a time, drawn at the sharpness of the screen, with its text above it so words can be selected */
async function pdf(r, blob) {
  const [P, doc] = [await pdfLib(), await openPdf(blob)]; if (R !== r) { doc.loadingTask.destroy(); return; }
  r.total = doc.numPages; const st = $('rstage'); st.innerHTML = '<div class="pgw"><div class="pg"><canvas></canvas><div class="textLayer"></div></div></div>'; const box = st.querySelector('.pg'); let task = null, tl = null, run = 0;
  const go = async (n, keep) => {
    n = U.clamp(Math.round(n) || 1, 1, r.total); const mine = ++run, old = r.page;
    if (old && !keep) { if (n === old + 1 && Date.now() - r.since > 2500) r.turned.add(old); if (n !== old) r.moved = true; } if (n !== old) r.since = Date.now(); r.page = n; r.first ||= n; r.pos = { page: n }; shown(r);
    const page = await doc.getPage(n); if (mine !== run || R !== r) return; const base = page.getViewport({ scale: 1 }), fit = Math.min((st.clientWidth - 2) / base.width, st.clientWidth > 860 ? 900 / base.width : 9), scale = fit * L.prefs.zoom, vp = page.getViewport({ scale });
    let q = Math.min(devicePixelRatio || 1, 3); const area = vp.width * vp.height; if (area * q * q > 12e6) q = Math.sqrt(12e6 / area);
    task?.cancel(); tl?.cancel(); const c = document.createElement('canvas'), dv = page.getViewport({ scale: scale * q }); c.width = Math.floor(dv.width); c.height = Math.floor(dv.height); task = page.render({ canvas: c, viewport: dv });
    try { await task.promise; } catch (e) { if (e?.name === 'RenderingCancelledException') return; throw e; } if (mine !== run || R !== r) return;
    c.setAttribute('role', 'img'); c.setAttribute('aria-label', `Page ${n}`); box.style.cssText = `width:${vp.width}px;height:${vp.height}px;--total-scale-factor:${scale};--scale-round-x:1px;--scale-round-y:1px`; box.querySelector('canvas').replaceWith(c);
    const t = document.createElement('div'); t.className = 'textLayer'; box.querySelector('.textLayer').replaceWith(t); if (!keep) st.scrollTo(0, 0);
    tl = new P.TextLayer({ textContentSource: page.streamTextContent(), container: t, viewport: vp }); tl.render().catch(() => {});
  };
  const safe = (n, k) => go(n, k).catch(e => { if (R === r) { console.warn(e); toast('This page could not be drawn'); } });
  r.turn = n => { const t = r.page + n; if (t >= 1 && t <= r.total) safe(t); }; r.go = n => safe(n);
  r.zoom = z => { const k = U.clamp(z, .5, 5), was = L.prefs.zoom, mx = (st.scrollLeft + st.clientWidth / 2) / was, my = (st.scrollTop + st.clientHeight / 2) / was; D.pref('zoom', +k.toFixed(2)); $('rsz').textContent = sizeText(); return safe(r.page, true).then(() => st.scrollTo(mx * k - st.clientWidth / 2, my * k - st.clientHeight / 2)); };
  r.toc = async () => { const o = await doc.getOutline().catch(() => null), out = []; const walk = async (l, d) => { for (const x of l) { if (out.length > 400) return; let n = 0; try { const t = typeof x.dest === 'string' ? await doc.getDestination(x.dest) : x.dest; if (t) n = (typeof t[0] === 'object' ? await doc.getPageIndex(t[0]) : t[0]) + 1; } catch { /* an entry that leads nowhere */ } if (n) out.push([x.title, n, d]); if (x.items?.length) await walk(x.items, d + 1); } }; if (o) await walk(o, 0); return out; };
  r.loc = () => ({ file: r.file.id, page: r.page });
  // Swipe, tap and pinch
  let a = null, pinch = 0, ratio = 1; const dist = t => Math.hypot(t[0].clientX - t[1].clientX, t[0].clientY - t[1].clientY);
  st.addEventListener('touchstart', e => { alive(); if (e.touches.length === 2) { pinch = dist(e.touches); ratio = 1; a = null; } else a = { x: e.touches[0].clientX, y: e.touches[0].clientY, l: st.scrollLeft, t: Date.now() }; }, { passive: true });
  st.addEventListener('touchmove', e => { if (pinch && e.touches.length === 2) { ratio = dist(e.touches) / pinch; box.style.transform = `scale(${U.clamp(ratio * L.prefs.zoom, .5, 5) / L.prefs.zoom})`; } }, { passive: true });
  st.addEventListener('touchend', e => { if (pinch) { if (e.touches.length) return; pinch = 0; const k = ratio; if (Math.abs(k - 1) > .04) r.zoom(L.prefs.zoom * k); else box.style.transform = ''; return; } if (!a) return; const t = e.changedTouches[0], dx = t.clientX - a.x, dy = t.clientY - a.y, held = !getSelection().isCollapsed; if (!held && Date.now() - a.t < 600 && Math.abs(dx) > 55 && Math.abs(dx) > 2 * Math.abs(dy) && st.scrollLeft === a.l) turn(dx < 0 ? 1 : -1); a = null; });
  st.addEventListener('click', e => { alive(); if (e.target.closest('button')) return; if (!getSelection().isCollapsed) return; const b = st.getBoundingClientRect(); stageTap(e.clientX - b.left, b.width); });
  st.addEventListener('scroll', alive, { passive: true });
  const picked = () => { const s = getSelection(); if (!s.isCollapsed && st.contains(s.anchorNode)) { r.sel = s.toString().replace(/-\n/g, '').replace(/\s+/g, ' ').trim(); alive(); } }; document.addEventListener('selectionchange', picked);
  let rt; const re = () => { clearTimeout(rt); rt = setTimeout(() => R === r && safe(r.page, true), 200); }; addEventListener('resize', re);
  r.stop = () => { document.removeEventListener('selectionchange', picked); removeEventListener('resize', re); task?.cancel(); doc.loadingTask.destroy(); };
  const to = jump?.file === r.file.id ? jump.page : 0; jump = null; await go(to || r.file.pos?.page || 1);
}

/* EPUB: the text flows into pages of the screen's size. Scripts inside a book are never run. */
async function epub(r, blob) {
  const bk = await openEpub(blob); if (R !== r) { bk.destroy(); return; } const st = $('rstage'); st.innerHTML = '<div class="ep" id="rep"></div>'; const rtl = bk.package.metadata.direction === 'rtl';
  const v = bk.renderTo('rep', { width: '100%', height: '100%', flow: 'paginated', spread: st.clientWidth > 1000 ? 'auto' : 'none', allowScriptedContent: false }); r.v = v;
  r.paint = () => { const [bg, fg, a] = PAINT[L.prefs.theme]; v.themes.registerRules('room', { html: { background: 'transparent !important' }, body: { background: 'transparent !important', color: `${fg} !important`, 'line-height': '1.65 !important', '-webkit-text-size-adjust': 'none' }, 'p, li, span, div, h1, h2, h3, h4, h5, h6, blockquote, td, th, em, strong, i, b': { color: `${fg} !important`, 'background-color': 'transparent !important' }, 'a, a span': { color: `${a} !important` }, img: { 'max-width': '100% !important' }, '::selection': { background: 'rgba(194,166,107,.4)' } }); v.themes.select('room'); v.themes.update?.('room'); st.style.background = bg; };
  r.paint(); v.themes.fontSize(L.prefs.size + '%');
  const flat = []; (function walk(l, d) { for (const x of l) { flat.push([x.label.trim(), x.href, d]); if (x.subitems?.length) walk(x.subitems, d + 1); } })(bk.navigation?.toc || [], 0);
  const base = h => decodeURI(h.split('#')[0]).replace(/^(\.\.?\/)+/, ''), chapter = h => { const idx = bk.spine.get(h)?.index ?? 0; let best = ''; for (const [l, t] of flat) { const s = bk.spine.get(t.split('#')[0]) || bk.spine.spineItems.find(x => x.href.endsWith(base(t))); if (s && s.index <= idx) best = l; } return best; };
  const share = cfi => bk.locations.length() ? 100 * bk.locations.percentageFromCfi(cfi) : 0;
  v.on('relocated', l => { if (R !== r) return; if (r.pos && r.pos.cfi !== l.start.cfi) r.moved = true; r.last = l; r.atEnd = !!l.atEnd; r.chapter = chapter(l.start.href); r.inCh = [l.start.displayed.page, l.start.displayed.total]; r.known = bk.locations.length() > 0; r.pct = l.atEnd ? 100 : r.known ? U.clamp(share(l.start.cfi), 0, 100) : 0; if (r.known) r.fromPct ??= r.pct; r.pos = { cfi: l.start.cfi }; shown(r); });
  r.turn = n => (n > 0 ? v.next() : v.prev()).catch?.(() => {}); r.loc = () => ({ file: r.file.id, cfi: r.selLoc || r.pos?.cfi });
  r.go = p => { if (bk.locations.length()) v.display(bk.locations.cfiFromPercentage(U.clamp(p, 0, 100) / 100)).catch(() => {}); };
  r.toc = async () => flat; r.open = h => v.display(h).catch(() => { const s = bk.spine.spineItems.find(x => x.href.endsWith(base(h))); if (s) return v.display(s.href); toast('This chapter could not be opened'); });
  const px = e => (e.view?.frameElement || e.target?.ownerDocument?.defaultView?.frameElement)?.getBoundingClientRect().left || 0; let a = null;
  v.on('touchstart', e => { alive(); const t = e.changedTouches[0]; a = { x: t.screenX, y: t.screenY, t: Date.now() }; });
  v.on('touchend', e => { if (!a) return; const t = e.changedTouches[0], dx = t.screenX - a.x, dy = t.screenY - a.y; if (e.view && !e.view.getSelection().isCollapsed) { a = null; return; } if (Date.now() - a.t < 600 && Math.abs(dx) > 55 && Math.abs(dx) > 2 * Math.abs(dy)) turn((dx < 0 ? 1 : -1) * (rtl ? -1 : 1)); a = null; });
  v.on('click', e => { alive(); if (e.target.closest?.('a[href]')) return; if (e.view && !e.view.getSelection().isCollapsed) return; const b = st.getBoundingClientRect(); stageTap(px(e) + e.clientX - b.left, b.width, rtl); });
  v.on('selected', (cfi, c) => { alive(); r.sel = c.window.getSelection().toString().replace(/\s+/g, ' ').trim(); r.selLoc = cfi; }); v.on('keydown', keys);
  r.stop = () => { r.gone = true; try { bk.destroy(); } catch { /* half open */ } };
  const to = jump?.file === r.file.id ? jump.cfi : ''; jump = null; await v.display(to || r.file.pos?.cfi || undefined).catch(() => v.display());
  // The share read needs one pass through the whole text. It is done once for each book and kept.
  const kept = await D.cached('loc:' + r.file.id); if (R !== r) return;
  if (kept) bk.locations.load(kept); else { await bk.locations.generate(1200); if (R !== r) return; D.remember('loc:' + r.file.id, bk.locations.save()); } if (r.last) v.emit('relocated', v.currentLocation()?.start ? v.currentLocation() : r.last);
}

/* The toolbar */
on('l-r-close', () => { const id = R?.id; location.replace('#library-book-' + (id || '')); return false; });
on('l-r-turn', n => { turn(+n); return false; });
on('l-r-look', () => { const p = $('rpan'); p.hidden = !p.hidden; alive(); return false; });
on('l-r-theme', k => { D.pref('theme', k); $('rdr').dataset.th = k; $('rpan').querySelectorAll('.seg .chip').forEach(x => x.setAttribute('aria-pressed', x.dataset.p === k)); R?.paint?.(); return false; });
on('l-r-size', n => { if (!R || R.dead) return false; alive(); if (R.file.type === 'pdf') R.zoom?.(L.prefs.zoom * (+n > 0 ? 1.2 : 1 / 1.2)); else { D.pref('size', U.clamp(L.prefs.size + 10 * n, 70, 220)); const at = R.pos?.cfi; R.v?.themes.fontSize(L.prefs.size + '%'); $('rsz').textContent = sizeText(); if (at) setTimeout(() => R?.v?.display(at).catch(() => {}), 60); } return false; });
on('l-r-fit', () => { R?.zoom?.(1); return false; });
on('l-r-full', () => { if (document.fullscreenElement) document.exitFullscreen(); else document.documentElement.requestFullscreen?.({ navigationUI: 'hide' }).catch(() => toast('Full screen is not available here')); $('rpan').hidden = true; return false; });
on('l-r-toc', async () => { if (!R?.toc) return false; const r = R, l = await r.toc(); if (R !== r) return false; sheet('Contents', l.length ? `<div class="tocl">${l.map(([t, p, d], i) => `<button type="button" style="padding-left:${d * 16}px" ${A('l-r-to', i)}><span dir="auto">${esc(t)}</span>${r.file.type === 'pdf' ? `<small>${p}</small>` : ''}</button>`).join('')}</div>` : '<p class="soft">This file has no table of contents. You can go to any page from the bar below.</p>'); r.list = l; return false; });
on('l-r-to', i => { const x = R?.list?.[+i]; closeSheet(); if (x) { R.moved = true; R.file.type === 'pdf' ? R.go(x[1]) : R.open(x[1]); } return false; });
on('l-r-note', () => { if (!R || R.dead) return false; const s = R.sel, r = R; noteForm(blankNote({ book: r.id, fixed: true, kind: s ? 'quote' : 'note', text: s, page: r.file.type === 'pdf' ? String(r.page) : '', chapter: r.chapter || '', loc: r.loc?.() || null }), true, () => { r.sel = ''; r.selLoc = null; }); return false; });
on('l-r-done', () => { const id = R?.id; if (R) { savePlace(R); keepSession(R); } if (id) setStatus(id, 'finished'); return false; });
on('l-goto', id => { const n = L.notes.find(x => x.id === id); if (n?.loc) { jump = n.loc; location.hash = `library-open-${n.book}-${n.loc.file}`; } return false; });
document.addEventListener('change', e => { if (!R) return; if (e.target.id === 'rgo') { alive(); R.go?.(+e.target.value); e.target.blur(); } else if (e.target.id === 'rsl') { alive(); R.moved = true; R.go?.(+e.target.value); } });
document.addEventListener('keydown', e => { if (e.target.id === 'rgo' && e.key === 'Enter') e.target.blur(); });
function keys(e) { if (!R || $('dlg').open || e.target.matches?.('input,textarea,select')) return; const rtl = R.v?.settings?.defaultDirection === 'rtl' || R.v?.book?.package?.metadata.direction === 'rtl', k = { ArrowRight: rtl ? -1 : 1, ArrowLeft: rtl ? 1 : -1, PageDown: 1, PageUp: -1 }[e.key]; if (k) { e.preventDefault(); turn(k); } }
document.addEventListener('keydown', keys);
