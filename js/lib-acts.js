// Everything that can be done in the library, outside the reading room.
import * as U from './util.js';
import { S } from './store.js';
import { icon } from './icons.js';
import { A, on, field, opts, sheet, toast, ask, download, closeSheet } from './ui.js';
import * as D from './lib-db.js';
import * as K from './lib-core.js';
import * as X from './lib-api.js';
import { peek, FileError } from './lib-files.js';
import { takeAudio, tidyTrack, tidyAudio } from './lib-audio-in.js';
import { textOf } from './lib-audio.js';
import { soundKind } from './lib-tags.js';
import { pack, unpack } from './lib-zip.js';
import { V, booksOut, journalOut, resultsOut } from './lib-views.js';
import { cover, by, NOTE, stars, facts } from './lib-parts.js';
import { TINTS, isMarked, tidyMarks, tidyLoc, tidyPace, adopt } from './lib-marks.js';
const { esc } = U, { L, book, put, redraw } = D, $ = id => document.getElementById(id), go = h => { location.hash = h; };
const num = v => Math.max(0, Math.round(+v) || 0), day = v => U.isDate(v) ? v : '';
const save = b => put('books', b);

/* Adding a book */
on('l-add', () => { sheet('Add a book', `<div class="stack gap8"><a class="opt" href="#library-find">${icon('search')}<span><b>Search for it</b><small>Books in Open Library and Google Books, free audiobooks from LibriVox</small></span></a><button type="button" class="opt" ${A('l-upload')}>${icon('upload')}<span><b>Upload my own book</b><small>PDF or EPUB, kept on this device</small></span></button><button type="button" class="opt" ${A('l-au-add')}>${icon('listen')}<span><b>Upload my own audiobook</b><small>MP3 or M4B, one file or many, or a .zip</small></span></button><button type="button" class="opt" ${A('l-manual')}>${icon('edit')}<span><b>Write it in</b><small>For any book the catalogues do not know</small></span></button></div>`); return false; });
const people = s => s.split(/[,;\n]/).map(x => x.trim()).filter(Boolean);
const shelfChecks = l => `<fieldset class="ck"><legend>Collections</legend>${[...L.shelves].sort((a, b) => a.n - b.n).map(s => `<label class="chk"><input type="checkbox" name="shelf" value="${s.id}" ${l.includes(s.id) ? 'checked' : ''}><span dir="auto">${esc(s.name)}</span></label>`).join('')}</fieldset>`;
const chosen = f => [...f.querySelectorAll('[name=shelf]:checked')].map(x => x.value);
function bookForm(b, title, done, pic) {
  const langs = [['', 'Not recorded'], ...[...new Set([...K.LANGS, b.lang].filter(Boolean))].map(c => [c, K.langName(c)])];
  sheet(title, `${field('Title', `<input name="title" required maxlength="300" dir="auto" value="${esc(b.title)}">`)}${field('Author, or authors separated by commas', `<input name="authors" maxlength="300" dir="auto" value="${esc(b.authors.join(', '))}">`)}<div class="row">${field('Total pages', `<input name="pages" type="number" inputmode="numeric" min="0" max="50000" value="${b.pages || ''}">`)}${field('Year', `<input name="year" inputmode="numeric" maxlength="12" value="${esc(b.year)}">`)}</div>${field('Publisher', `<input name="publisher" maxlength="200" dir="auto" value="${esc(b.publisher)}">`)}<div class="row">${field('Language', `<select name="lang">${opts(langs, b.lang)}</select>`)}${field('ISBN', `<input name="isbn" maxlength="20" value="${esc(b.isbn)}">`)}</div>${field('Category', `<input name="cat" maxlength="80" dir="auto" list="lcats" value="${esc(b.cat)}"><datalist id="lcats">${[...new Set([...D.SUGGESTED, ...L.books.map(x => x.cat)])].filter(Boolean).map(c => `<option value="${esc(c)}">`).join('')}</datalist>`)}${field('Description', `<textarea name="desc" dir="auto">${esc(b.desc)}</textarea>`)}${field('Status', `<select name="status">${opts(Object.entries(K.STATUS), b.status)}</select>`)}${shelfChecks(b.shelves)}${field(pic || D.coverUrls.has(b.id) ? 'Replace the cover picture' : 'Cover picture', '<input name="pic" type="file" accept="image/*">')}`, (f, el) => {
    if (!f.title.trim()) return 'A title is needed.'; if (f.isbn.trim() && !X.cleanIsbn(f.isbn)) return 'An ISBN has 10 or 13 digits. Leave it empty if you do not have it.'; if (num(f.pages) && b.page > num(f.pages)) return `You are on page ${b.page}, so the total cannot be smaller.`;
    const was = b.status, n = { ...b, title: f.title.trim(), authors: people(f.authors), pages: num(f.pages), year: f.year.trim(), publisher: f.publisher.trim(), lang: f.lang, isbn: X.cleanIsbn(f.isbn), cat: f.cat.trim(), desc: f.desc.trim(), shelves: chosen(el) }, file = el.querySelector('[name=pic]').files[0]; if (b.pages !== n.pages && b.by === 'pct' && b.page) n.page = 0;
    (async () => { let img = pic; if (file) img = await X.shrink(file).catch(() => { toast('That picture could not be used'); return pic; }); await done(n, img); if (f.status !== was) setStatus(n.id, f.status); redraw(); })();
  });
}
on('l-manual', q => { const b = K.newBook({ title: typeof q === 'string' && !X.cleanIsbn(q) ? q : '', isbn: X.cleanIsbn(q) }); bookForm(b, 'Write in a book', async (n, img) => { if (!await save(n)) return; if (img) await D.setCover(n.id, img); toast('Added to your library'); go('library-book-' + n.id); }); return false; });
on('l-edit', id => { const b = book(id); if (b) bookForm(b, 'Edit the details', async (n, img) => { await save(n); if (img) await D.setCover(id, img); toast('Saved'); }); return false; });

/* Discover */
async function look(next) {
  const F = V.find; if (F.busy) return; const q = F.q.trim(); if (!q && F.what === 'book') { toast('Write a few words to look for.'); return; } if (F.what === 'book' && F.mode === 'isbn' && !X.cleanIsbn(q)) { toast('An ISBN has 10 or 13 digits.'); return; }
  F.busy = true; if (!next) { F.list = null; F.page = 1; } F.errs = {}; redraw(); const mine = F.run = {};
  try { const r = await (F.what === 'audio' ? X.searchAudio : X.search)({ q, mode: F.mode, f: { ...F.f } }, next ? F.page + 1 : 1); if (F.run !== mine) return; const failed = Object.keys(r.errs).length && !r.list.length; if (next) { if (!failed) F.page++; const have = new Set(F.list.map(x => x.src + x.key)); F.list.push(...r.list.filter(x => !have.has(x.src + x.key))); } else F.list = r.list; F.errs = r.errs; F.more = r.more || next && failed; } finally { if (F.run === mine) { F.busy = false; redraw(); } }
}
on('l-more', () => { look(true); return false; }); on('l-mode', k => { V.find.mode = k; }); on('l-what', k => { const F = V.find; if (F.what === k) return false; F.run = null; Object.assign(F, { what: k, list: null, errs: {}, busy: false, mode: k === 'audio' && F.mode === 'isbn' ? 'all' : F.mode }); if (F.q.trim()) look(); }); on('l-filters', () => { V.find.open = !V.find.open; }); on('l-ff-clear', () => { V.find.f = { lang: '', author: '', y1: '', y2: '', cat: '' }; });
on('l-au-find', q => { Object.assign(V.find, { what: 'audio', q, mode: 'all', list: null, busy: false }); go('library-find'); look(); return false; });
on('l-find-this', q => { V.find.what = 'book'; V.find.q = q; go('library-find'); look(); return false; });
document.addEventListener('submit', e => { const k = e.target.dataset?.lf; if (!k) return; e.preventDefault(); const i = e.target.querySelector('input[type=search]'); i?.blur(); if (k === 'find') { V.find.q = i.value; V.find.open = false; look(); } else { V.q = i.value; go('library-books'); } });
const KIND = { free: 'You can read this one online, free and legally.', borrow: 'You can borrow it online with a free Internet Archive account.', preview: 'A few pages can be previewed online.' };
on('l-res', async i => {
  const r = V.find.list?.[+i]; if (!r) return false; const st = { eds: r.src === 'gb' ? [r] : null, pick: r.src === 'gb' ? 0 : -1, desc: r.desc, total: 0, lang: V.find.f.lang, all: false, err: '' };
  const mine = L.books.find(b => K.same(b, r)), ours = {};
  const body = () => {
    const l = (st.eds || []).map((e, n) => [e, n]).filter(([e]) => !st.lang || e.lang === st.lang), show = st.all ? l : l.slice(0, 12), langs = [...new Set((st.eds || []).map(e => e.lang).filter(Boolean))];
    return `<div class="rs0">${cover(r)}<div><h2 dir="auto">${esc(r.title)}</h2>${r.subtitle ? `<p class="soft" dir="auto">${esc(r.subtitle)}</p>` : ''}<p dir="auto">${by(r)}</p><p class="soft sm">${r.year ? (r.first ? 'First published ' : '') + r.year : 'Year not recorded'}</p>${mine ? `<a class="lk" href="#library-book-${mine.id}">${icon('check')}Already in my library</a>` : ''}</div></div>
    ${st.desc ? `<details class="dsc" ${st.desc.length < 300 ? 'open' : ''}><summary><b>Description</b></summary><p dir="auto">${esc(st.desc)}</p></details>` : st.desc === '' && r.src === 'gb' ? '<p class="soft sm">No description is recorded for this book.</p>' : ''}
    ${r.src === 'gb' ? `<dl class="fx">${facts({ ...r, cat: r.cats[0] || '' }).map(([k, v]) => `<div><dt>${k}</dt><dd dir="auto">${esc(v)}</dd></div>`).join('')}</dl>` : `<h3>Choose the edition</h3>${!st.eds && !st.err ? '<div class="lbusy"><span class="spin"></span><p class="soft">Fetching the editions…</p></div>' : ''}${st.err ? `<p class="soft">The editions could not be loaded. You can still add the book and complete it later.</p>` : ''}${langs.length > 1 ? field('Language of the edition', `<select id="edlang">${opts([['', 'Any'], ...langs.map(c => [c, K.langName(c)]).sort((a, b) => a[1].localeCompare(b[1]))], st.lang)}</select>`) : ''}<div class="eds" role="radiogroup" aria-label="Edition"><label class="ed"><input type="radio" name="ed" value="-1" ${st.pick < 0 ? 'checked' : ''}><span><b>No particular edition</b><small>Publisher and pages stay empty. You can fill them in later</small></span></label>${show.map(([e, n]) => `<label class="ed"><input type="radio" name="ed" value="${n}" ${st.pick === n ? 'checked' : ''}>${cover(e.cover ? e : { ...e, cover: '', authors: [] }, 's')}<span><b dir="auto">${esc(e.title)}</b><small>${[e.publisher, e.year, e.pages ? e.pages + ' pages' : 'pages not recorded', K.langName(e.lang), e.form, e.isbn && 'ISBN ' + e.isbn].filter(Boolean).map(esc).join(' · ')}</small></span></label>`).join('')}${st.eds && !l.length ? '<p class="soft">No edition recorded in that language.</p>' : ''}</div>${l.length > show.length || st.eds && st.eds.length < st.total ? `<button type="button" class="lk" id="edmore">Show more editions</button>` : ''}`}
    ${r.links.length ? `<div class="legal"><p class="sm">${KIND[r.links[0].kind]}</p>${r.links.map(x => `<a class="lk" href="${esc(x.url)}" target="_blank" rel="noopener noreferrer">${icon('out')}${esc(x.label)}</a>`).join('')}</div>` : ''}
    <p class="soft sm">This adds the book's details, not the book itself. You can attach your own PDF or EPUB afterwards.</p>`;
  };
  const d = sheet('Add to my library', `<div id="rsb"></div>${field('Status', `<select name="status">${opts(Object.entries(K.STATUS), 'want')}</select>`)}`, f => { add(st.pick >= 0 ? st.eds[st.pick] : null, f.status); }, { save: 'Add to My Library' });
  const box = d.querySelector('#rsb'), draw = () => { if (!box.isConnected) return; const y = d.scrollTop, open = box.querySelector('.dsc')?.open; box.innerHTML = body(); if (open) box.querySelector('.dsc').open = true; d.scrollTop = y; };
  box.addEventListener('change', e => { if (e.target.id === 'edlang') { st.lang = e.target.value; draw(); } else if (e.target.name === 'ed') st.pick = +e.target.value; });
  box.addEventListener('click', async e => { if (e.target.id !== 'edmore') return; if (!st.all && st.eds.length > 12) { st.all = true; if (st.eds.length < st.total) await more(); } else await more(); draw(); });
  const more = async () => { try { const j = await X.editions(r, st.eds?.length || 0); st.total = j.total; st.eds = [...(st.eds || []), ...j.list]; } catch (e) { st.err = e.kind || 'x'; st.eds ??= []; } };
  async function add(e, status) {
    const from = e || r, b = K.newBook({ title: from.title || r.title, subtitle: from.subtitle || '', authors: r.authors, publisher: from.publisher || '', year: from.year || r.year, isbn: from.isbn || '', pages: from.pages || 0, lang: from.lang || r.lang, cat: r.cats[0] || '', desc: st.desc || '', edition: [from.edition, from.form].filter(Boolean).join(', '), coverUrl: from.cover || r.cover, links: r.links.map(({ label, url }) => ({ label, url })), source: { name: r.src === 'ol' ? 'Open Library' : 'Google Books', url: from.url || r.url } });
    if (!await save(b)) return; toast('Added to your library'); go('library-book-' + b.id); if (status !== 'want') setStatus(b.id, status); if (b.coverUrl) { const im = await X.fetchCover(b.coverUrl); if (im) { await D.setCover(b.id, im); redraw(); } }
  }
  draw();
  if (r.src === 'ol') { await more(); const isbn = X.cleanIsbn(V.find.q); if (isbn) st.pick = st.eds.findIndex(e => e.isbns.includes(isbn)); if (st.pick < 0 && st.total === 1 && st.eds.length === 1) st.pick = 0; if (st.pick >= 12) { const [e] = st.eds.splice(st.pick, 1); st.eds.unshift(e); st.pick = 0; } draw(); if (st.desc === '') { st.desc = await X.describe(r).catch(() => null); draw(); } }
  return false;
});

/* Files */
on('l-upload', id => { const i = document.createElement('input'); i.type = 'file'; i.accept = '.pdf,.epub,application/pdf,application/epub+zip'; i.id = 'lfile'; i.hidden = true; i.onchange = () => { const f = i.files[0]; i.remove(); if (f) take(f, typeof id === 'string' ? id : ''); }; document.getElementById('lfile')?.remove(); document.body.append(i); i.click(); return false; });
export async function take(file, id) {
  if (await soundKind(file).catch(() => '') || /\.zip$/i.test(file.name)) { takeAudio([file], id); return; }
  const d = sheet('Reading the file', `<div class="lbusy"><span class="spin"></span><p>${esc(file.name)}<br><span class="soft sm">${D.size(file.size)}</span></p></div>`); let p;
  try { const e = await navigator.storage?.estimate?.().catch(() => null); if (e?.quota && e.quota - e.usage < file.size * 1.1) throw new FileError(`There is not enough room on this device. The file needs ${D.size(file.size)}.`); p = await peek(file); }
  catch (e) { console.warn(e); sheet('This file was not added', `<p>${esc(e instanceof FileError ? e.message : navigator.onLine ? 'The file could not be read.' : 'The reading tools are not on this device yet. Open the planner once with a connection, then try again.')}</p>`); return; }
  if (!d.open) return;
  const at = id && book(id), near = !at && L.books.find(b => K.same(b, p)), own = [...L.books].sort((a, b) => a.title.localeCompare(b.title));
  const pg = b => p.type === 'pdf' && b?.pages && b.pages !== p.pages ? `<label class="c"><input type="checkbox" name="usepages" checked> Count progress in the PDF's ${p.pages} pages, instead of ${b.pages}</label>` : '';
  sheet(at ? 'Add this file' : 'Add this book', `<div class="rs0">${p.cover ? `<span class="cv"><img src="${URL.createObjectURL(p.cover)}" alt=""></span>` : cover({ title: at?.title || p.title, authors: p.authors })}<div><b dir="auto" style="overflow-wrap:anywhere">${esc(file.name)}</b><p class="soft sm">${p.type.toUpperCase()}, ${D.size(file.size)}${p.pages ? `, ${p.pages} pages` : ''}</p></div></div>
  ${at ? pg(at) : `${own.length ? field('Place it with', `<select name="to" id="lto">${opts([['', 'A new book'], ...own.map(b => [b.id, b.title])], near?.id || '')}</select>`) : ''}<div id="lnew" class="stack" ${near ? 'hidden' : ''}>${field('Title', `<input name="title" maxlength="300" dir="auto" value="${esc(p.title)}">`)}${field('Author', `<input name="authors" maxlength="300" dir="auto" value="${esc(p.authors.join(', '))}">`)}</div><div id="lpg">${pg(near)}</div>`}<p class="soft sm">The file is copied into this browser only. It is not sent anywhere.</p>`, (f, el) => {
    const b = at || f.to && book(f.to); if (!b && !f.title.trim()) return 'A title is needed.'; const use = !b || !b.pages || el.querySelector('[name=usepages]')?.checked;
    keep(file, p, b, f, use);
  }, { save: at ? 'Add the file' : 'Add to my library' });
  const to = $('lto'); if (to) to.onchange = () => { $('lnew').hidden = !!to.value; $('lpg').innerHTML = pg(book(to.value)); };
}
async function keep(file, p, b, f, use) {
  const fid = U.uid(); setTimeout(() => sheet('Saving the book', `<div class="lbusy"><span class="spin"></span><p>Copying it to this device. Please keep the planner open.</p></div>`));
  try { await D.storeFile(fid, new Blob([file], { type: p.type === 'pdf' ? 'application/pdf' : 'application/epub+zip' })); }
  catch (e) { console.warn(e); setTimeout(() => sheet('The book was not saved', `<p>${e?.name === 'QuotaExceededError' ? 'This device has no room left for it. Freeing some space, or deleting a file you no longer need, will help.' : 'The browser could not store the file. Nothing was added.'}</p>`)); return; }
  const isNew = !b; b = b ? { ...b } : K.newBook({ title: f.title.trim(), authors: people(f.authors || ''), lang: p.lang, publisher: p.publisher, year: p.year, desc: p.desc, isbn: p.isbn });
  b.files = [...b.files, { id: fid, name: file.name, type: p.type, size: file.size, added: U.today(), pages: p.pages, pos: null, at: '' }]; b.lastFile = fid; if (p.type === 'pdf' && use) { b.pages = p.pages; if (b.page > p.pages) b.page = p.pages; }
  const back = adopt(b, b.files.at(-1), L.notes); b.marks = back.marks;
  if (!await save(b)) { await D.dropFile(fid).catch(() => {}); setTimeout(closeSheet); return; }
  for (const n of back.notes) await put('notes', n);
  if (p.cover && !D.coverUrls.has(b.id) && !(b.coverUrl && !isNew)) await D.setCover(b.id, p.cover); navigator.storage?.persist?.().catch(() => {});
  setTimeout(() => { closeSheet(); toast(`Saved on this device, ${D.size(file.size)}`); go('library-book-' + b.id); });
}
on('l-file-del', a => { const [id, fid] = a.split(','), b = book(id), f = b?.files.find(x => x.id === fid); if (!f) return false; ask('Delete this file?', `${esc(f.name)} will be removed from this device. The book, its notes and its progress stay.`, 'Delete the file', () => { (async () => { const blob = await D.getFile(fid).catch(() => null), old = b; if (!await save({ ...b, files: b.files.filter(x => x.id !== fid), lastFile: textOf(b).find(x => x.id !== fid)?.id || '' })) return; await D.dropFile(fid).catch(() => {}); redraw(); toast('File deleted', blob ? async () => { try { await D.storeFile(fid, blob); await save({ ...book(id), files: old.files, lastFile: old.lastFile }); } catch { toast('The file could not be put back'); } redraw(); } : null); })(); }); return false; });
on('l-del', id => { const b = book(id); if (!b) return false; const n = D.notesOf(id).length, s = D.sessionsOf(id).length, l = [b.files.length && `${b.files.length} file${b.files.length > 1 ? 's' : ''} (${D.size(U.sum(b.files.map(f => f.size)))})`, n && `${n} journal entr${n > 1 ? 'ies' : 'y'}`, s && `${s} reading session${s > 1 ? 's' : ''}`].filter(Boolean); ask('Delete this book?', `“${esc(b.title)}” will leave your library${l.length ? `, together with ${l.join(', ')}` : ''}. ${n || b.files.length ? 'Save a backup first if you might want them again.' : ''}`, 'Delete the book', () => { D.removeBook(id).then(undo => { if (!undo) return; go('library-books'); toast('Book deleted', undo); }); }); return false; });

/* Status, dates, progress */
export function setStatus(id, st) {
  const b = book(id); if (!b) return; const n = { ...b, status: st }; if (st === 'reading' && !n.started) n.started = U.today(); if (st === 'reading' && b.status === 'finished') { n.finished = ''; } if (st !== 'finished') { save(n).then(redraw); return; }
  const left = b.by === 'page' && b.pages > b.page ? b.pages - b.page : 0;
  sheet('Finished', `<p dir="auto">${esc(b.title)}</p>${field('Completion date, if you know it', `<input type="date" name="d" value="${b.finished || U.today()}" max="${U.today()}">`)}${left && b.page ? `<label class="c"><input type="checkbox" name="log" checked> Count the last ${left} pages as read that day</label>` : ''}<label class="f"><span>Your rating, if you like</span><select name="r">${opts([[0, 'No rating'], [1, '1 of 5'], [2, '2 of 5'], [3, '3 of 5'], [4, '4 of 5'], [5, '5 of 5']], b.rating)}</select></label>`, f => {
    if (f.d && b.started && f.d < b.started) return 'The completion date is before the day you started.'; const d = day(f.d);
    if (f.log && d) put('sessions', { id: U.uid(), book: id, kind: 'progress', date: d, at: Date.now(), from: b.page, to: b.pages, pages: left, secs: 0, note: '' });
    save({ ...book(id), status: 'finished', finished: d, rating: +f.r, page: b.pages || b.page, touched: Date.now() }).then(redraw); toast('A book finished. Well read.');
  }, { save: 'Mark as finished' });
}
on('l-au-done', id => { setStatus(id, 'finished'); return false; });
on('l-rate', a => { const [id, n] = a.split(','), b = book(id); save({ ...b, rating: b.rating === +n ? 0 : +n }); });
on('l-dates', id => { const b = book(id); sheet('Dates', `${field('Started', `<input type="date" name="s" value="${b.started}">`)}${field('Finished', `<input type="date" name="f" value="${b.finished}">`)}${field('I would like to finish by (optional)', `<input type="date" name="a" value="${b.aim}">`)}`, f => { if (f.s && f.f && f.f < f.s) return 'The completion date is before the day you started.'; save({ ...b, started: day(f.s), finished: day(f.f), aim: day(f.a) }).then(redraw); }); return false; });
on('l-progress', id => {
  const b = book(id), pct = !b.pages && (b.by === 'pct' || b.files.some(f => f.type === 'epub'));
  sheet('Where are you?', `<div class="row">${field('Current page', `<input name="page" type="number" inputmode="numeric" min="0" max="50000" value="${b.by === 'page' && b.page || ''}">`)}${field('Total pages', `<input name="pages" type="number" inputmode="numeric" min="0" max="50000" value="${b.pages || ''}" placeholder="If known">`)}</div>${field('Or a percentage, when pages mean nothing', `<input name="pct" type="number" inputmode="numeric" min="0" max="100" value="${pct ? K.progress(b) : ''}">`)}<label class="c"><input type="checkbox" name="log" checked> Count the new pages as read today</label>`, f => {
    const page = num(f.page), pages = num(f.pages), hasPct = f.pct !== '' && (f.page === '' || pct && num(f.pct) !== K.progress(b)); if (pages && page > pages) return `The book has ${pages} pages.`; if (f.page === '' && f.pct === '' && pages === b.pages) return 'Give a page or a percentage.';
    const n = { ...b, pages, touched: Date.now() }; if (hasPct) Object.assign(n, { by: 'pct', pct: U.clamp(num(f.pct), 0, 100), chapter: '' }); else if (f.page !== '') Object.assign(n, { by: 'page', page });
    const was = b.by === 'page' ? b.page : 0, more = !hasPct && f.page !== '' && page > was; if (f.log && more && (b.by === 'page' || !b.pct)) put('sessions', { id: U.uid(), book: id, kind: 'progress', date: U.today(), at: Date.now(), from: was, to: page, pages: page - was, secs: 0, note: '' });
    if (['want', 'hold'].includes(b.status) && (more || hasPct && n.pct)) { n.status = 'reading'; n.started ||= U.today(); }
    save(n).then(() => { redraw(); if (n.status !== 'finished' && (n.by === 'page' ? pages && page === pages : n.pct >= 100)) setTimeout(() => setStatus(id, 'finished')); });
  }); return false;
});

/* Sessions */
function sessionForm(s, isNew) {
  const b = book(s.book), m = s.secs ? Math.round(s.secs / 60) : '';
  sheet(isNew ? 'Record a session' : 'Edit the session', `${field('Date', `<input type="date" name="date" required max="${U.today()}" value="${s.date}">`)}<div class="row">${field('From page', `<input name="from" type="number" inputmode="numeric" min="0" value="${s.from ?? ''}">`)}${field('To page', `<input name="to" type="number" inputmode="numeric" min="0" ${b?.pages ? `max="${b.pages}"` : ''} value="${s.to || ''}">`)}</div><p class="soft sm" id="lsp">“From” is the page where you had stopped before.</p>${field('Minutes', `<input name="min" type="number" inputmode="numeric" min="0" max="1440" value="${m}">`)}${field('Notes, if you like', `<textarea name="note" dir="auto">${esc(s.note)}</textarea>`)}`, f => {
    if (!U.isDate(f.date) || f.date > U.today()) return 'Choose a date that is not in the future.'; const from = num(f.from), to = num(f.to), secs = num(f.min) * 60; if (f.to !== '' && to < from) return 'The last page is before the first one.'; if (b?.pages && to > b.pages) return `The book has ${b.pages} pages.`; if (!secs && !(f.to !== '' && to > from)) return 'Give the pages, the minutes, or both.';
    const same = !isNew && String(f.min) === String(m), pagesSame = !isNew && String(f.from) === String(s.from ?? '') && String(f.to) === String(s.to || '');
    put('sessions', { ...s, date: f.date, from: pagesSame ? s.from : from, to: pagesSame ? s.to : to, pages: pagesSame ? s.pages : f.to !== '' ? to - from : 0, secs: same ? s.secs : secs, note: f.note.trim() });
    if (b && isNew) { const n = { ...b, touched: Date.now() }; if (f.to !== '' && b.status !== 'finished' && (b.by === 'page' ? to > b.page : !b.pct)) { n.page = to; n.by = 'page'; } if (['want', 'hold'].includes(b.status)) { n.status = 'reading'; n.started ||= f.date; } save(n).then(() => { redraw(); if (n.pages && n.page === n.pages && n.status !== 'finished') setTimeout(() => setStatus(b.id, 'finished')); }); }
  }, { extra: isNew ? '' : `<button type="button" class="btn q" ${A('l-ses-del', s.id)}>Delete</button>` });
  const f = $('dlg').querySelector('form'), say = () => { const n = num(f.to.value) - num(f.from.value); if (f.to.value !== '') $('lsp').textContent = n >= 0 ? `${n} page${n === 1 ? '' : 's'} read.` : 'The last page is before the first one.'; }; f.from.oninput = f.to.oninput = say;
}
on('l-session', id => { const b = book(id); sessionForm({ id: U.uid(), book: id, kind: 'session', date: U.today(), at: Date.now(), from: b.by === 'page' ? b.page : '', to: '', pages: 0, secs: 0, note: '' }, true); return false; });
on('l-ses-edit', id => { const s = L.sessions.find(x => x.id === id); if (s) sessionForm(s); return false; });
on('l-ses-del', id => { const s = L.sessions.find(x => x.id === id); closeSheet(); D.del('sessions', id).then(redraw); toast('Session deleted', () => put('sessions', s).then(redraw)); return false; });

/* Journal */
export function noteForm(n, isNew, then) {
  sheet(isNew ? 'Write in my journal' : 'Edit the entry', `${field('Kind', `<select name="kind">${opts(Object.entries(NOTE).map(([k, x]) => [k, x[0]]), n.kind)}</select>`)}${n.fixed ? '' : field('Book', `<select name="book">${opts([['', 'No particular book'], ...[...L.books].sort((a, b) => a.title.localeCompare(b.title)).map(b => [b.id, b.title])], n.book)}</select>`)}${field('Text', `<textarea name="text" required dir="auto" style="min-height:150px">${esc(n.text)}</textarea>`)}${n.about || isMarked(n) ? field('My thought about it', `<textarea name="about" dir="auto" placeholder="Optional">${esc(n.about)}</textarea>`) : ''}<div class="row">${field('Page', `<input name="page" maxlength="12" inputmode="numeric" value="${esc(n.page)}">`)}${field('Chapter', `<input name="chapter" maxlength="160" dir="auto" value="${esc(n.chapter)}">`)}</div>`, f => {
    if (!f.text.trim()) return 'Write a few words first.'; const { fixed, ...x } = n, bk = fixed ? n.book : f.book; put('notes', { ...x, kind: f.kind, book: bk, text: f.text.trim(), about: (f.about ?? n.about ?? '').trim(), page: f.page.trim(), chapter: f.chapter.trim(), loc: bk === n.book ? n.loc : null }).then(ok => { redraw(); if (ok) { toast('Kept in your journal'); then?.(); } });
  });
}
export const blankNote = o => ({ id: U.uid(), book: '', kind: 'note', text: '', about: '', page: '', chapter: '', loc: null, created: Date.now(), ...o });
on('l-note', a => { const [k, id] = a.split(','); if (k === 'edit') { const n = L.notes.find(x => x.id === id); if (n) noteForm(n); } else { const b = book(id); noteForm(blankNote({ book: id || '', kind: V.kind && NOTE[V.kind] && !id ? V.kind : id ? 'note' : 'reflection', page: b?.by === 'page' && b.page ? String(b.page) : '', chapter: b?.chapter || '' }), true); } return false; });
on('l-note-del', id => { const n = L.notes.find(x => x.id === id); if (!n) return false; ask('Delete this entry?', `“${esc(n.text.slice(0, 90))}${n.text.length > 90 ? '…' : ''}”`, 'Delete', () => { D.del('notes', id).then(redraw); setTimeout(() => toast('Entry deleted', () => put('notes', n).then(redraw))); }); return false; });
on('l-kind', k => { V.kind = k; });

/* Collections */
const nameForm = (title, val, fn) => sheet(title, field('Name', `<input name="name" required maxlength="60" dir="auto" value="${esc(val)}">`), f => { const n = f.name.trim(); if (!n) return 'Give it a name.'; if (n !== val && L.shelves.some(s => s.name.toLowerCase() === n.toLowerCase())) return 'You already have a collection with this name.'; fn(n); });
on('l-shelf-new', id => { nameForm('New collection', '', async name => { const s = { id: U.uid(), name, n: Math.max(-1, ...L.shelves.map(x => x.n)) + 1 }; await put('shelves', s); const b = book(id); if (b) await save({ ...b, shelves: [...b.shelves, s.id] }); redraw(); }); return false; });
on('l-shelf-name', id => { const s = L.shelves.find(x => x.id === id); nameForm('Rename the collection', s.name, name => put('shelves', { ...s, name }).then(redraw)); return false; });
on('l-shelf-del', id => { const s = L.shelves.find(x => x.id === id), had = L.books.filter(b => b.shelves.includes(id)); ask('Delete this collection?', `“${esc(s.name)}” will be removed. ${had.length ? 'Its books stay in your library.' : ''}`, 'Delete the collection', () => { (async () => { for (const b of had) await save({ ...b, shelves: b.shelves.filter(x => x !== id) }); await D.del('shelves', id); go('library-shelves'); toast('Collection deleted', async () => { await put('shelves', s); for (const b of had) { const n = book(b.id); if (n) await save({ ...n, shelves: [...n.shelves, id] }); } redraw(); }); })(); }); return false; });
on('l-shelf-fill', id => { const s = L.shelves.find(x => x.id === id); if (!L.books.length) { toast('Add a book first.'); return false; } sheet(esc(s.name), `<fieldset class="ck col"><legend>Tick the books that belong here</legend>${K.sorted(L.books, 'title').map(b => `<label class="chk"><input type="checkbox" name="b" value="${b.id}" ${b.shelves.includes(id) ? 'checked' : ''}><span dir="auto">${esc(b.title)}</span></label>`).join('')}</fieldset>`, (f, el) => { const want = new Set([...el.querySelectorAll('[name=b]:checked')].map(x => x.value)); (async () => { for (const b of [...L.books]) if (want.has(b.id) !== b.shelves.includes(id)) await save({ ...b, shelves: want.has(b.id) ? [...b.shelves, id] : b.shelves.filter(x => x !== id) }); redraw(); })(); }); return false; });
on('l-in', a => { const [id, s] = a.split(','), b = book(id); save({ ...b, shelves: b.shelves.includes(s) ? b.shelves.filter(x => x !== s) : [...b.shelves, s] }); });
on('l-view', v => { D.pref('view', v); }); on('l-chart', k => { V.chart = k; V.month = -1; }); on('l-month', i => { V.month = +i; }); on('l-retry', async () => { await D.load(); });

/* Backup */
const RECORDS = ['books', 'sessions', 'notes', 'shelves'];
export const records = () => structuredClone({ v: 1, saved: U.today(), ...Object.fromEntries(RECORDS.map(k => [k, L[k]])), goals: L.goals });
const wait = t => sheet(t, '<div class="lbusy"><span class="spin"></span><p>Please keep the planner open.</p></div>');
function saveBlob(name, blob) { const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 6e5); }
on('l-export', async k => {
  const data = { app: 'planner2027-library', ...records() };
  if (k === 'data') { download(`library-records-${U.today()}.json`, JSON.stringify(data), 'application/json'); toast('Saved to your downloads'); return false; }
  wait('Preparing your backup');
  try {
    const list = [['library.json', new Blob([JSON.stringify(data)], { type: 'application/json' })]], miss = [];
    for (const id of D.coverUrls.keys()) { const c = await D.getCover(id); if (c) list.push([`covers/${id}.jpg`, c]); }
    for (const b of L.books) for (const f of b.files) { const x = await D.getFile(f.id); x ? list.push([`books/${f.id}__${f.name.replace(/[\\/:*?"<>|\u0000-\u001f]/g, '_')}`, x]) : miss.push(f.name); }
    const z = await pack(list); saveBlob(`library-${U.today()}.zip`, z);
    sheet('Your backup is ready', `<p>${D.size(z.size)}, saved to your downloads. Keep it somewhere safe, such as your computer or your own cloud drive.</p>${miss.length ? `<p>These files were not on this device, so they are not inside: ${miss.map(esc).join(', ')}.</p>` : ''}`);
  } catch (e) { console.warn(e); sheet('The backup was not saved', `<p>${e.message === 'too big' ? 'Your books are larger than 4 GB together, which one backup file cannot hold. Save the records only, and keep your book files separately.' : 'The browser could not build the file. Records only is smaller and may work.'}</p>`); }
  return false;
});
on('l-import', () => { sheet('Restore a backup', `${field('Backup file, .zip or .json', '<input type="file" name="file" accept=".zip,.json,application/zip,application/json" required>')}<fieldset class="ck col"><legend>What should happen?</legend><label class="chk"><input type="radio" name="how" value="add" checked><span>Add to what is here. If a book is in both, the most recent version is kept.</span></label><label class="chk"><input type="radio" name="how" value="all"><span>Replace everything here with the backup.</span></label></fieldset>`, (f, el) => { const file = el.querySelector('[type=file]').files[0]; if (!file) return 'Choose a file.'; setTimeout(() => restore(file, f.how === 'all')); }, { save: 'Restore' }); return false; });
const ok = (k, r) => r && typeof r === 'object' && typeof r.id === 'string' && /^[\w-]{1,60}$/.test(r.id) && (k === 'books' ? typeof r.title === 'string' : k === 'shelves' ? typeof r.name === 'string' : k === 'notes' ? typeof r.text === 'string' : U.isDate(r.date));
const web = u => typeof u === 'string' && u.startsWith('https://') ? u : '';
// Records from outside are given the right shape, so an old or edited file cannot break a page.
const tidy = { books: r => { const o = K.newBook({ ...r }), b = K.newBook({}); for (const k in b) if (k !== 'source' && k !== 'pace' && typeof o[k] !== typeof b[k] || Array.isArray(b[k]) !== Array.isArray(o[k])) o[k] = b[k]; if (!K.STATUS[o.status]) o.status = 'want'; o.marks = tidyMarks(o.marks); o.pace = tidyPace(o.pace); o.audio = tidyAudio(o.audio); o.authors = o.authors.map(String); o.shelves = o.shelves.map(String); o.coverUrl = web(o.coverUrl); o.links = o.links.filter(x => web(x?.url)); o.source = web(o.source?.url) ? { name: String(o.source.name), url: o.source.url } : null; for (const k of ['started', 'finished', 'aim']) o[k] = day(o[k]); if (!U.isDate(o.added)) o.added = U.today(); o.files = o.files.filter(f => f && /^[\w-]{1,60}$/.test(f.id) && ['pdf', 'epub', 'audio'].includes(f.type)).map(f => ({ ...f, ...tidyTrack(f), name: String(f.name), size: num(f.size), pages: num(f.pages), at: String(f.at || ''), added: U.isDate(f.added) ? f.added : U.today() })); return o; }, notes: ({ tint, ...r }) => ({ ...blankNote({}), ...r, ...(TINTS[tint] ? { tint } : {}), about: String(r.about ?? ''), loc: tidyLoc(r.loc), kind: NOTE[r.kind] ? r.kind : 'note', created: num(r.created) || Date.now(), page: String(r.page ?? ''), chapter: String(r.chapter ?? ''), book: String(r.book ?? '') }), sessions: r => ({ ...r, book: String(r.book), pages: num(r.pages), secs: num(r.secs), from: num(r.from), to: num(r.to), at: num(r.at), fromPct: +r.fromPct || 0, toPct: +r.toPct || 0, note: String(r.note ?? '') }), shelves: r => ({ id: r.id, name: r.name.slice(0, 60), n: num(r.n), updated: num(r.updated) }) };
// Adds or replaces. Files come first: a record never points to a book file that is not really here.
export async function applyRecords(j, { all = false, files = new Map(), covers = new Map() } = {}) {
  const inn = Object.fromEntries(RECORDS.map(k => [k, (Array.isArray(j[k]) ? j[k] : []).filter(r => ok(k, r)).map(tidy[k])])), have = new Set(await D.fileIds()), bad = [], fresh = [];
  try { for (const b of inn.books) for (const f of b.files) if (!have.has(f.id) && files.has(f.id)) { try { await D.storeFile(f.id, await files.get(f.id)(f.type === 'audio' ? f.mime : f.type === 'pdf' ? 'application/pdf' : 'application/epub+zip')); have.add(f.id); fresh.push(f.id); } catch (e) { if (e?.name === 'QuotaExceededError') throw e; bad.push(f.name); } } }
  catch (e) { for (const id of fresh) await D.dropFile(id).catch(() => {}); throw e; }
  let lost = 0; const near = {}; if (!all) for (const s of inn.shelves) { const x = L.shelves.find(y => y.id !== s.id && y.name.toLowerCase() === s.name.toLowerCase()); if (x) near[s.id] = x.id; }
  for (const b of inn.books) { const mine = book(b.id), n = b.files.length; b.files = b.files.filter(f => have.has(f.id)); lost += n - b.files.length; if (!all && mine) b.files = [...b.files, ...mine.files.filter(f => !b.files.some(x => x.id === f.id))]; b.shelves = [...new Set(b.shelves.map(s => near[s] || s))]; if (!all && mine?.marks) b.marks = [...b.marks, ...mine.marks.filter(m => !b.marks.some(x => x.id === m.id))]; }
  const write = {}; for (const k of RECORDS) write[k] = inn[k].filter(r => !(k === 'shelves' && near[r.id]) && (all || !(L[k].find(x => x.id === r.id)?.updated > (r.updated || 0))));
  // A book kept in its present version may still be missing a file that the backup holds.
  if (!all) for (const b of inn.books) { const m = book(b.id); if (m && !write.books.includes(b) && b.files.length > m.files.length) write.books.push({ ...m, files: b.files }); }
  const gone = all ? [...have].filter(id => !inn.books.some(b => b.files.some(f => f.id === id))) : [];
  await D.tx([...RECORDS, 'files', 'covers', 'meta'], 'readwrite', t => { if (all) { RECORDS.forEach(k => t.objectStore(k).clear()); t.objectStore('covers').clear(); gone.forEach(id => t.objectStore('files').delete(id)); if (j.goals && typeof j.goals === 'object') t.objectStore('meta').put(Object.fromEntries(Object.entries(j.goals).filter(([k, v]) => typeof v === typeof L.goals[k])), 'goals'); } RECORDS.forEach(k => write[k].forEach(r => t.objectStore(k).put(r))); });
  for (const [id, get] of covers) if (inn.books.some(b => b.id === id) && (all || !D.coverUrls.has(id))) try { await D.setCover(id, await get('image/jpeg')); } catch { bad.push('a cover'); }
  await D.load(); D.tellOthers(); return { books: inn.books.length, notes: inn.notes.length, files: fresh.length, lost, bad };
}
async function restore(file, all) {
  wait('Restoring your library'); const no = t => sheet('Nothing was restored', `<p>${t}</p>`); let j; const files = new Map(), covers = new Map();
  try { const head = new Uint8Array(await file.slice(0, 2).arrayBuffer()); if (head[0] === 80 && head[1] === 75) { const z = await unpack(file); if (!z.has('library.json')) throw 0; j = JSON.parse(await (await z.get('library.json')('application/json')).text()); for (const [n, g] of z) { let m; if ((m = n.match(/^books\/([\w-]+?)__/))) files.set(m[1], g); else if ((m = n.match(/^covers\/([\w-]+)\.jpg$/))) covers.set(m[1], g); } } else j = JSON.parse(await file.text()); } catch (e) { console.warn(e); no('This file could not be read as a library backup.'); return; }
  if (j?.app === 'planner2027' && j.library) j = { app: 'planner2027-library', ...j.library }; if (j?.app !== 'planner2027-library' || !Array.isArray(j.books)) { no('This file is not a library backup.'); return; }
  const run = async () => { wait('Restoring your library'); try { const r = await applyRecords(j, { all, files, covers }); redraw(); sheet('Your library is restored', `<p>${r.books} book${r.books === 1 ? '' : 's'}, ${r.notes} journal entr${r.notes === 1 ? 'y' : 'ies'}, ${r.files} file${r.files === 1 ? '' : 's'} added to this device.</p>${r.lost ? `<p>${r.lost} book file${r.lost === 1 ? ' was' : 's were'} not in this backup, so ${r.lost === 1 ? 'it needs' : 'they need'} to be uploaded again.</p>` : ''}${r.bad.length ? `<p>Could not be read from the backup: ${r.bad.map(esc).join(', ')}.</p>` : ''}`); } catch (e) { console.warn(e); no(e?.name === 'QuotaExceededError' ? 'There is not enough room on this device for the book files. What you had is unchanged.' : 'The browser could not store the backup. What you had is unchanged.'); } };
  if (all && (L.books.length || L.notes.length)) sheet('Replace your library?', `<p>The ${L.books.length} book${L.books.length === 1 ? '' : 's'} and ${L.notes.length} journal entr${L.notes.length === 1 ? 'y' : 'ies'} here now, with their files, will be removed and replaced by the backup of ${U.isDate(j.saved) ? U.short(j.saved) : 'an unknown date'} (${j.books.length} books). This cannot be undone.</p>`, () => { setTimeout(run); }, { save: 'Replace' }); else run();
}
on('l-wipe', () => { const n = L.books.length; ask('Empty the library?', `All ${n} book${n === 1 ? '' : 's'}, their files, your reading journal, sessions, collections and goals will be removed from this device. The rest of the planner is not touched. This cannot be undone, so save a backup first.`, 'Empty the library', () => { D.emptyLibrary().then(() => { redraw(); toast('The library is empty again'); }).catch(() => toast('The library could not be emptied')); }); return false; });
on('l-ics', () => { const t = (L.goals.at || '21:00').replace(':', '') + '00', d = U.today().replace(/-/g, ''); download('reading-reminder.ics', ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Planner 2027//Library//EN', 'BEGIN:VEVENT', 'UID:reading-reminder@planner-2027', `DTSTAMP:${d}T000000Z`, `DTSTART:${d}T${t}`, 'DURATION:PT20M', 'RRULE:FREQ=DAILY', 'SUMMARY:A quiet moment with a book', 'BEGIN:VALARM', 'ACTION:DISPLAY', 'DESCRIPTION:A quiet moment with a book', 'TRIGGER:PT0M', 'END:VALARM', 'END:VEVENT', 'END:VCALENDAR'].join('\r\n'), 'text/calendar'); toast('Calendar file saved. Open it to add the daily reminder.'); return false; });
export async function showSpace() { const e = $('lspace'); if (!e) return; const s = await D.space(); if (!e.isConnected) return; e.innerHTML = `<p>Your book files take <b>${s.files ? D.size(s.files) : 'no space yet'}</b>.${s.quota ? ` The browser allows the planner about ${D.size(s.quota - s.used)} more.` : ''}</p><p class="soft sm" style="margin-top:6px">${s.kept ? 'This browser has agreed to keep your data and not clear it by itself.' : 'If the device runs very low on space, the browser could clear stored files. Installing the planner on your phone makes that much less likely, and a backup protects you in any case.'} Clearing the browser's site data also removes the library.</p>`; }

/* Fields */
let typing; const soon = fn => { clearTimeout(typing); typing = setTimeout(fn, 180); };
export const inputs = {
  'l-q': (p, v) => { V.q = v; soon(() => { const e = $('lres'); if (e) e.innerHTML = booksOut(e.dataset.st || '', e.dataset.sh || ''); }); },
  'l-fq': (p, v) => { V.find.q = v; }, 'l-jq': (p, v) => { V.jq = v; soon(() => { const e = $('jres'); if (e) e.innerHTML = journalOut(); }); },
  'l-ff': (p, v) => { V.find.f[p] = v.trim(); return false; }, 'l-sort': (p, v) => { D.pref('sort', v); }, 'l-status': (id, v) => { setStatus(id, v); },
  'l-review': (id, v) => { const b = book(id); if (!b) return; b.review = v; clearTimeout(revT); revT = setTimeout(() => { const n = book(id); if (n) put('books', { ...n, review: v }, true); }, 400); },
  'l-goal': (k, v, el) => { D.goal(k, el.type === 'checkbox' ? el.checked : k === 'weekUnit' ? v : k === 'at' ? (/^\d\d:\d\d$/.test(v) ? v : L.goals.at) : U.clamp(num(v), 0, +el.max)); }, 'l-google': (p, v, el) => { D.pref('google', el.checked); }, 'l-key': (p, v) => { D.setMeta('googleKey', v.trim()); toast(v.trim() ? 'Key kept on this device' : 'Key removed'); },
};
let revT;
export const live = ['l-q', 'l-fq', 'l-jq', 'l-review'];
