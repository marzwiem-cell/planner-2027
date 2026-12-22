// Everything that can be done in the Cinematic Corner.
import * as U from './util.js';
import { S, save } from './store.js';
import { icon } from './icons.js';
import { A, on, field, opts, sheet, toast, ask, download, closeSheet } from './ui.js';
import * as D from './cine-db.js';
import * as K from './cine-core.js';
import * as X from './cine-api.js';
import { V, filmsOut, journalOut, poster, plural } from './cine-views.js';
const { esc } = U, { C, film, byTmdb, put, redraw } = D, $ = id => document.getElementById(id), go = h => { location.hash = h; }, later = fn => setTimeout(fn);
const num = v => Math.max(0, Math.round(+v) || 0), split = s => [...new Set(s.split(/[,;\n]/).map(x => x.trim()).filter(Boolean))], keep = f => put('films', f);
const COPY = ['title', 'orig', 'year', 'date', 'genres', 'runtime', 'desc', 'lang', 'countries', 'director', 'cast', 'poster', 'backdrop', 'vote', 'votes'];

/* Adding */
on('cn-add', () => { sheet('Add a film', `<div class="stack gap8"><a class="opt" href="#cinema-find">${icon('search')}<span><b>Search for it</b><small>${C.key ? 'By title, actor or director, on TMDB' : 'On TMDB, with a free key'}</small></span></a><button type="button" class="opt" ${A('cn-manual')}>${icon('edit')}<span><b>Write it in</b><small>With your own poster, if you like</small></span></button></div>`); return false; });
// Adds a film from TMDB. It appears at once; its details and its poster follow.
async function take(id, how = 'want') {
  const had = byTmdb(+id); if (had) { toast('Already in your films'); return had; } const r = X.known.get(+id); if (!r) return null;
  const f = K.newFilm({ ...Object.fromEntries(COPY.filter(k => r[k] !== undefined).map(k => [k, r[k]])), tmdb: +id, at: r.full ? U.today() : '', status: how === 'fav' ? 'watched' : how === 'watched' ? 'want' : how, fav: how === 'fav' });
  if (!await keep(f)) return null; navigator.storage?.persist?.().catch(() => {}); complete(f.id, r.full ? r : null); return f;
}
async function complete(id, r) {
  let f = film(id); if (!f?.tmdb) return;
  if (!r) try { r = await X.details(f.tmdb); } catch { r = null; }
  f = film(id); if (!f) return; if (r?.full) { const n = { ...f, at: U.today() }; for (const k of COPY) if (r[k] !== undefined && !f.mine.includes(k)) n[k] = r[k]; await put('films', n, true, f.updated); redraw(); }
  if (film(id)?.poster && !C.own[id] && !D.posterUrls.has(id)) { const b = await X.fetchPoster(film(id).poster); if (b && film(id)) { await D.setPoster(id, b); redraw(); } }
}
// Details older than five months, and posters not copied yet, are renewed quietly, a few at a time.
export async function renew() { if (!navigator.onLine || !C.ready || !S.settings.cinema.on) return; const old = f => f.tmdb && C.key && (!f.at || U.diff(f.at, U.today()) > 150), bare = f => f.tmdb && f.poster && !C.own[f.id] && !D.posterUrls.has(f.id); for (const f of C.films.filter(f => old(f) || bare(f)).slice(0, 12)) await complete(f.id, old(f) ? null : {}); }
on('cn-quick', id => { take(id).then(f => { if (!f) return; toast('Added to Want to Watch', () => D.removeFilm(f.id).then(redraw)); redraw(); }); return false; });
on('cn-take', id => { sheet('Where does it belong?', `<div class="stack gap8">${Object.entries({ want: 'An evening to look forward to', planned: 'You already have a moment in mind', watching: 'You have started it', watched: 'Then write a few words, if you like', fav: 'A film you already know and love', no: 'Kept aside, and out of the suggestions' }).map(([k, t]) => `<button type="button" class="opt" ${A('cn-put', id + ',' + k)}>${icon({ want: 'bookmark', planned: 'calendar', watching: 'cinema', watched: 'check', fav: 'heart', no: 'minus' }[k])}<span><b>${K.STATUS[k]}</b><small>${t}</small></span></button>`).join('')}</div>`); return false; });
on('cn-put', a => { const [id, k] = a.split(','); closeSheet(); take(id, k).then(f => { if (!f) return; go('cinema-film-' + f.id); redraw(); if (k === 'watched') later(() => entryForm(K.newEntry({ film: f.id, date: U.today() }), true)); else toast(`Added to ${K.STATUS[k]}`); }); return false; });
const lists = l => `<fieldset class="ck"><legend>Collections</legend>${[...C.lists].sort((a, b) => a.n - b.n).map(s => `<label class="chk"><input type="checkbox" name="list" value="${esc(s.id)}" ${l.includes(s.id) ? 'checked' : ''}><span dir="auto">${esc(s.name)}</span></label>`).join('')}</fieldset>`;
function filmForm(f, isNew) {
  const lang = [['', 'Not recorded'], ...[...new Set([...K.LANGS, f.lang].filter(Boolean))].map(c => [c, K.langName(c)]).sort((a, b) => a[1].localeCompare(b[1]))], land = [['', 'Not recorded'], ...[...new Set([...K.COUNTRIES, ...f.countries])].map(c => [c, K.countryName(c)]).sort((a, b) => a[1].localeCompare(b[1]))], has = C.own[f.id];
  sheet(isNew ? 'Write a film in' : 'Edit the details', `${field('Title', `<input name="title" required maxlength="300" dir="auto" value="${esc(f.title)}">`)}${field('Original title, if different', `<input name="orig" maxlength="300" dir="auto" value="${esc(f.orig)}">`)}<div class="row">${field('Release year', `<input name="year" type="number" inputmode="numeric" min="1880" max="2100" value="${esc(f.year)}">`)}${field('Runtime, minutes', `<input name="runtime" type="number" inputmode="numeric" min="0" max="1500" value="${f.runtime || ''}">`)}</div>${field('Genres, separated by commas', `<input name="genres" maxlength="200" list="cngen" value="${esc(f.genres.join(', '))}"><datalist id="cngen">${Object.values(K.GENRES).map(g => `<option value="${g}">`).join('')}</datalist>`)}${field('Director', `<input name="director" maxlength="200" dir="auto" value="${esc(f.director.join(', '))}">`)}<div class="row">${field('Language', `<select name="lang">${opts(lang, f.lang)}</select>`)}${field('Country', `<select name="country">${opts(land, f.countries[0] || '')}</select>`)}</div>${field('Synopsis', `<textarea name="desc" dir="auto" maxlength="4000">${esc(f.desc)}</textarea>`)}${field(has ? 'Replace my poster' : 'Poster, a picture from this device', '<input name="pic" type="file" accept="image/*">')}${has ? `<label class="c"><input type="checkbox" name="nopic"> Remove my poster</label>` : ''}${isNew ? field('Place it in', `<select name="status">${opts(Object.entries(K.STATUS), 'want')}</select>`) : ''}${lists(f.lists)}`, (x, el) => {
    if (!x.title.trim()) return 'A title is needed.'; if (x.year && !(+x.year >= 1880 && +x.year <= 2100)) return 'Check the year.';
    const n = { ...f, title: x.title.trim(), orig: x.orig.trim(), year: x.year ? String(num(x.year)) : '', runtime: num(x.runtime), genres: split(x.genres), director: split(x.director), lang: x.lang, countries: x.country === (f.countries[0] || '') ? f.countries : x.country ? [x.country] : [], desc: x.desc.trim(), lists: [...el.querySelectorAll('[name=list]:checked')].map(i => i.value) };
    if (n.year !== f.year) n.date = ''; const st = isNew ? x.status : ''; if (st) Object.assign(n, { status: st === 'fav' ? 'watched' : st === 'watched' ? 'want' : st, fav: st === 'fav' });
    // What was written by hand is never replaced by TMDB later.
    n.mine = [...new Set([...f.mine, ...COPY.filter(k => JSON.stringify(n[k]) !== JSON.stringify(f[k]))])]; const pic = el.querySelector('[name=pic]').files[0];
    (async () => { if (!await keep(n)) return; if (pic) try { await D.setOwn(n.id, await X.dataUrl(pic)); } catch { toast('That picture could not be used'); } else if (x.nopic) await D.setOwn(n.id, ''); if (isNew) { go('cinema-film-' + n.id); if (st === 'watched') { redraw(); entryForm(K.newEntry({ film: n.id, date: U.today() }), true); return; } } redraw(); toast(isNew ? 'Added to your films' : 'Saved'); })();
  });
}
on('cn-manual', t => { filmForm(K.newFilm({ title: typeof t === 'string' ? t : '' }), true); return false; });
on('cn-edit', id => { const f = film(id); if (f) filmForm(f); return false; });
on('cn-del', id => { const f = film(id); if (!f) return false; const n = D.entriesOf(id).length; ask('Remove this film?', `“${esc(f.title)}” will leave your collection${n ? `, together with ${n} journal entr${n > 1 ? 'ies' : 'y'}` : ''}.`, 'Remove the film', () => { D.removeFilm(id).then(undo => { if (!undo) return; go('cinema-films'); redraw(); toast('Film removed', undo); }); }); return false; });

/* Categories, rating, notes */
on('cn-status', a => {
  const [id, k] = a.split(','), f = film(id); if (!f) return; if (k === 'fav') { keep({ ...f, fav: !f.fav }).then(redraw); return; } if (f.status === k) return false;
  if (k === 'watched') { entryForm(K.newEntry({ film: id, date: U.today(), rating: f.rating }), true); return false; }
  const was = f.status; keep({ ...f, status: k }).then(redraw); toast(`Moved to ${K.STATUS[k]}`, () => { const n = film(id); if (n) keep({ ...n, status: was }).then(redraw); });
});
on('cn-rate', a => { const [id, n] = a.split(','), f = film(id); if (f) keep({ ...f, rating: f.rating === +n ? 0 : +n }); });
on('cn-in', a => { const [id, l] = a.split(','), f = film(id); if (f) keep({ ...f, lists: f.lists.includes(l) ? f.lists.filter(x => x !== l) : [...f.lists, l] }); });

/* Film journal. Nothing in it is required. */
function entryForm(e, isNew, nightId) {
  const f = film(e.film);
  const d = sheet(isNew ? 'After the film' : 'Edit the entry', `<p dir="auto"><b>${esc(f?.title || '')}</b><br><span class="soft sm">Fill in only what you feel like.</span></p>${field('Date watched', `<input type="date" name="date" max="${U.today()}" value="${e.date}">`)}<div class="f"><span class="soft sm">My rating</span><input type="hidden" name="rating" value="${e.rating}"><span class="stars" id="cnst" role="group" aria-label="My rating">${[1, 2, 3, 4, 5].map(i => `<button type="button" data-n="${i}" aria-label="${i} of 5"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3.6l2.5 5.3 5.8.7-4.3 4 1.1 5.700L12 16.500l-5.100 2.800 1.100-5.700-4.300-4 5.800-.7z"/></svg></button>`).join('')}</span></div><fieldset class="ck mood"><legend>It left me</legend>${[...new Set([...K.MOODS, ...e.moods])].map(m => `<label class="chip"><input type="checkbox" name="mood" value="${esc(m)}" ${e.moods.includes(m) ? 'checked' : ''}>${esc(m)}</label>`).join('')}</fieldset>${field('Favourite scene', `<textarea name="scene" dir="auto" style="min-height:64px">${esc(e.scene)}</textarea>`)}${field('Favourite quote', `<textarea name="quote" dir="auto" style="min-height:64px">${esc(e.quote)}</textarea>`)}${field('My thoughts and review', `<textarea name="text" dir="auto">${esc(e.text)}</textarea>`)}${field('Would I watch it again?', `<select name="again">${opts([['', 'No answer'], ...Object.entries(K.AGAIN)], e.again)}</select>`)}`, (x, el) => {
    if (x.date && (!U.isDate(x.date) || x.date > U.today())) return 'Choose a date that is not in the future.';
    const n = { ...e, date: x.date, rating: num(x.rating), moods: [...el.querySelectorAll('[name=mood]:checked')].map(i => i.value), scene: x.scene.trim(), quote: x.quote.trim(), text: x.text.trim(), again: x.again }, any = n.date || n.rating || n.moods.length || n.scene || n.quote || n.text || n.again;
    (async () => { const cur = film(e.film); if (!cur) return; if (any || !isNew) if (!await put('entries', n)) return; await keep({ ...cur, ...(isNew ? { status: 'watched' } : {}), rating: n.rating || cur.rating }); if (nightId) await put('nights', { ...rec(nightId), film: e.film, title: cur.title, state: 'held' }); redraw(); toast(isNew ? 'Kept in your film journal' : 'Saved'); })();
  }, { save: isNew ? 'Mark as watched' : 'Save' });
  const h = d.querySelector('[name=rating]'), show = () => d.querySelectorAll('#cnst button').forEach(b => { const o = +b.dataset.n <= +h.value; b.setAttribute('aria-pressed', o); b.firstElementChild.classList.toggle('on', o); }); d.querySelector('#cnst').onclick = ev => { const b = ev.target.closest('button'); if (b) { h.value = h.value === b.dataset.n ? 0 : b.dataset.n; show(); } }; show();
}
on('cn-write', id => {
  if (film(id)) { entryForm(K.newEntry({ film: id, date: U.today(), rating: film(id).rating }), true); return false; } if (!C.films.length) { toast('Add a film first.'); return false; }
  sheet('Which film?', field('Film', `<select name="f">${opts(K.sorted(C.films, 'title').map(f => [f.id, f.title]), '')}</select>`), x => { later(() => entryForm(K.newEntry({ film: x.f, date: U.today(), rating: film(x.f)?.rating || 0 }), true)); }, { save: 'Continue' }); return false;
});
on('cn-entry', id => { const e = C.entries.find(x => x.id === id); if (e) entryForm(e); return false; });
on('cn-entry-del', id => { const e = C.entries.find(x => x.id === id); if (!e) return false; ask('Delete this entry?', 'The film itself stays in your collection.', 'Delete', () => { D.del('entries', id).then(redraw); later(() => toast('Entry deleted', () => put('entries', e).then(redraw))); }); return false; });

/* Movie night */
const rec = w => { const { moved, ...n } = K.night(w); return { ...n, date: C.nights.find(x => x.id === w)?.date || '' }; };
// Choosing a film marks it Planned; taking it off puts it back where it was.
async function choose(w, id) {
  const r = rec(w), old = film(r.film), f = film(id); if (old && old.id !== id && r.was && old.status === 'planned') await keep({ ...old, status: r.was });
  const was = !f ? '' : old?.id === id ? r.was : f.status === 'want' ? 'want' : ''; await put('nights', { ...r, film: id, title: f?.title || '', was, from: '' }); if (f && f.status === 'want') await keep({ ...f, status: 'planned' }); redraw();
}
const told = (w, id) => `${film(id).title} is chosen for ${U.short(K.night(w).date)}`;
on('cn-choose', a => { const [w, id] = a.split(','); if (film(id)) choose(w, id).then(() => toast(told(w, id))); return false; });
on('cn-pick', w => {
  const l = K.sorted(C.films.filter(f => ['want', 'planned', 'watching'].includes(f.status)), 'added'), rest = K.sorted(C.films.filter(f => !l.includes(f) && f.status !== 'no'), 'title'); if (!l.length && !rest.length) { sheet('Your list is empty', `<p>Add a film you would like to see, then choose it here.</p><button type="button" class="btn" ${A('cn-add')}>${icon('plus')}Add a film</button>`); return false; }
  const btn = f => `<button type="button" class="pk0" ${A('cn-set', w + ',' + f.id)}>${poster(f, 's')}<span><b dir="auto">${esc(f.title)}</b><small>${[f.year, K.runtime(f.runtime), K.STATUS[f.status]].filter(Boolean).map(esc).join(' · ')}</small></span></button>`;
  sheet('Choose the film', `${l.map(btn).join('') || '<p class="soft">Nothing in Want to Watch yet.</p>'}${rest.length ? `<details><summary class="lk">Or see one again</summary>${rest.map(btn).join('')}</details>` : ''}`); return false;
});
on('cn-set', a => { const [w, id] = a.split(','); closeSheet(); choose(w, id).then(() => toast(told(w, id))); return false; });
on('cn-unpick', w => { const id = rec(w).film; choose(w, '').then(() => toast('The evening is open again', () => choose(w, id))); return false; });
// A film drawn at random from Want to Watch, never the same twice in a row.
function draw(w, last) {
  const all = C.films.filter(f => f.status === 'want'), l = all.length > 1 ? all.filter(f => f.id !== last) : all; if (!l.length) { sheet('Nothing to draw from yet', `<p>Surprise me picks from Want to Watch. Add a film or two there first.</p><button type="button" class="btn" ${A('cn-add')}>${icon('plus')}Add a film</button>`); return; }
  const f = l[crypto.getRandomValues(new Uint32Array(1))[0] % l.length];
  sheet('How about this one?', `<div class="draw">${poster(f, 'l')}<h3 dir="auto">${esc(f.title)}</h3><p class="soft sm">${[f.year, K.runtime(f.runtime), f.genres.slice(0, 3).join(', ')].filter(Boolean).map(esc).join(' · ')}</p>${f.desc ? `<p class="sm" dir="auto">${esc(f.desc.length > 220 ? f.desc.slice(0, 200).replace(/\s+\S*$/, '') + '…' : f.desc)}</p>` : ''}</div>`, () => { choose(w, f.id).then(() => toast(told(w, f.id))); }, { save: 'Choose this film', extra: all.length > 1 ? `<button type="button" class="btn o" ${A('cn-random', w + ',' + f.id)}>${icon('dice')}Another</button>` : '' });
}
on('cn-random', a => { const [w, last] = a.split(','); draw(w, last); return false; });
on('cn-skip', w => { const r = rec(w), d = K.night(w).date, f = film(r.film); (async () => { await put('nights', { ...r, state: 'skip' }); const n = K.nextNight(), mine = f && n && !n.film; if (mine) { await put('nights', { ...rec(n.id), film: f.id, title: f.title, was: r.was, from: w }); await put('nights', { ...rec(w), film: '', title: '', was: '' }); } redraw(); toast(mine ? `${U.short(d)} is free. The film waits for ${U.short(n.date)}` : `${U.short(d)} is free`, async () => { if (mine) await put('nights', { ...rec(n.id), film: '', title: '', was: '' }); await put('nights', r); redraw(); }); })(); return false; });
// Bringing an evening back brings its film back too, if it is still waiting on the later one.
on('cn-unskip', w => { (async () => { const o = C.nights.find(n => n.from === w && n.film && !n.state), r = { ...rec(w), state: '' }; if (o && !r.film) { Object.assign(r, { film: o.film, title: o.title, was: o.was }); await put('nights', { ...rec(o.id), film: '', title: '', was: '', from: '' }); } await put('nights', r); redraw(); })(); return false; });
on('cn-move', w => { const n = K.night(w); sheet('Another day', `${field('Movie night on', `<input type="date" name="d" required min="${U.today()}" value="${n.date}">`)}<p class="soft sm">Only this evening moves. The following ones stay on ${U.DOW[C.night.dow]}.</p>`, x => {
  if (!U.isDate(x.d) || x.d < U.today()) return 'Choose today or a later day.'; if (U.diff(U.weekStart(U.today()), x.d) > 55) return 'Choose a day within the next eight weeks.'; if (C.nights.some(o => o.id !== w && !o.state && o.date === x.d)) return 'There is already a movie night on that day.';
  put('nights', { ...rec(w), date: x.d === K.usual(w) ? '' : x.d }).then(redraw); toast(`Movie night is on ${U.short(x.d)}`); }, { save: 'Move it', extra: n.moved && K.usual(w) >= U.today() ? `<button type="button" class="btn o" ${A('cn-back-usual', w)}>Back to ${U.DOW[C.night.dow]}</button>` : '' }); return false; });
on('cn-back-usual', w => { closeSheet(); put('nights', { ...rec(w), date: '' }).then(redraw); return false; });
on('cn-told', w => { const n = K.night(w); if (film(n.film)) entryForm(K.newEntry({ film: n.film, date: n.date > U.today() ? U.today() : n.date, rating: film(n.film).rating }), true, w); return false; });
on('cn-keep', w => { const r = rec(w), f = film(r.film), n = K.nextNight(); (async () => { if (n?.film && n.film !== r.film) { toast(`${K.titleOf(n)} is already chosen for ${U.short(n.date)}`); return; } if (n) await put('nights', { ...rec(n.id), film: f.id, title: f.title, was: r.was }); await put('nights', { ...r, film: '', title: '', was: '', state: 'skip' }); redraw(); if (n) toast(told(n.id, f.id)); })(); return false; });
on('cn-leave', w => { const r = rec(w); put('nights', { ...r, state: 'past' }).then(redraw); return false; });
async function setNight(k, v) {
  if (k === 'dow') { v = +v; const t = U.today(); for (const n of [...C.nights]) if (!n.date && K.usual(n.id) < t) await put('nights', { ...n, date: K.usual(n.id) }, true); }   // evenings already past keep their real date
  await D.setMeta('night', { ...C.night, [k]: v }); redraw();
}
on('cn-night-on', () => { setNight('on', true); return false; });
on('cn-ics', () => {
  const n = K.nextNight() || K.night(U.addDays(U.weekStart(U.today()), 7)), t = C.night.time, d = n.moved && K.usual(n.id) >= U.today() ? K.usual(n.id) : n.moved ? K.usual(U.addDays(n.id, 7)) : n.date, z = d.replace(/-/g, ''), stamp = new Date().toISOString().replace(/[-:]|\.\d+/g, '');
  download('movie-night.ics', ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Planner 2027//Cinematic Corner//EN', 'BEGIN:VEVENT', 'UID:movie-night@planner-2027', `DTSTAMP:${stamp}`, ...(t ? [`DTSTART:${z}T${t.replace(':', '')}00`, 'DURATION:PT2H'] : [`DTSTART;VALUE=DATE:${z}`]), 'RRULE:FREQ=WEEKLY', 'SUMMARY:Movie night', 'BEGIN:VALARM', 'ACTION:DISPLAY', 'DESCRIPTION:Movie night', `TRIGGER:${t ? '-PT1H' : 'PT18H'}`, 'END:VALARM', 'END:VEVENT', 'END:VCALENDAR'].join('\r\n'), 'text/calendar'); toast('Calendar file saved. Open it to add the weekly evening.'); return false;
});

/* Collections */
const nameForm = (title, val, fn) => sheet(title, field('Name', `<input name="name" required maxlength="60" dir="auto" value="${esc(val)}">`), x => { const n = x.name.trim(); if (!n) return 'Give it a name.'; if (n !== val && C.lists.some(s => s.name.toLowerCase() === n.toLowerCase())) return 'You already have a collection with this name.'; fn(n); });
on('cn-list-new', id => { nameForm('New collection', '', async name => { const s = { id: U.uid(), name, n: Math.max(-1, ...C.lists.map(x => x.n)) + 1 }; await put('lists', s); const f = film(id); if (f) await keep({ ...f, lists: [...f.lists, s.id] }); redraw(); }); return false; });
on('cn-list-name', id => { const s = C.lists.find(x => x.id === id); if (s) nameForm('Rename the collection', s.name, name => put('lists', { ...s, name }).then(redraw)); return false; });
on('cn-list-del', id => { const s = C.lists.find(x => x.id === id), had = C.films.filter(f => f.lists.includes(id)); if (!s) return false; ask('Delete this collection?', `“${esc(s.name)}” will be removed. ${had.length ? 'Its films stay with you.' : ''}`, 'Delete the collection', () => { (async () => { for (const f of had) await keep({ ...f, lists: f.lists.filter(x => x !== id) }); await D.del('lists', id); go('cinema-lists'); redraw(); toast('Collection deleted', async () => { await put('lists', s); for (const f of had) { const n = film(f.id); if (n) await keep({ ...n, lists: [...n.lists, id] }); } redraw(); }); })(); }); return false; });
on('cn-list-fill', id => { const s = C.lists.find(x => x.id === id); if (!C.films.length) { toast('Add a film first.'); return false; } sheet(esc(s.name), `<fieldset class="ck col"><legend>Tick the films that belong here</legend>${K.sorted(C.films, 'title').map(f => `<label class="chk"><input type="checkbox" name="f" value="${f.id}" ${f.lists.includes(id) ? 'checked' : ''}><span dir="auto">${esc(f.title)}</span></label>`).join('')}</fieldset>`, (x, el) => { const want = new Set([...el.querySelectorAll('[name=f]:checked')].map(i => i.value)); (async () => { for (const f of [...C.films]) if (want.has(f.id) !== f.lists.includes(id)) await keep({ ...f, lists: want.has(f.id) ? [...f.lists, id] : f.lists.filter(y => y !== id) }); redraw(); })(); }); return false; });

/* Discover */
async function look(next) {
  const F = V.find; if (F.busy && next) return; const mine = F.run = {}, page = next ? F.page + 1 : 1; F.busy = true; F.err = ''; if (!next) { F.list = null; F.people = null; } later(redraw);
  try {
    if (F.kind === 'search' && F.mode === 'person') { const p = await X.people(F.q.trim()); if (F.run === mine) { F.people = p; F.more = false; } return; }
    const r = await (F.kind === 'search' ? X.search(F.q.trim(), page) : F.tab === 'filter' ? X.byFilter({ ...F.f }, page) : F.tab === 'you' ? X.forYou(page) : X.browse(F.tab, page)); if (F.run !== mine) return;
    const have = new Set((next ? F.list : []).map(x => x.tmdb)); F.list = [...(next ? F.list : []), ...r.list.filter(x => !have.has(x.tmdb))]; F.page = page; F.more = r.more;
  } catch (e) { if (F.run === mine) F.err = e.kind || 'unreachable'; } finally { if (F.run === mine) { F.busy = false; redraw(); } }
}
on('cn-tab', k => { V.find.kind = ''; V.find.tab = k; look(); return false; });
on('cn-more', () => { look(true); return false; });
on('cn-mode', k => { V.find.mode = k; }); on('cn-ff-clear', () => { V.find.f = { ...X.FILTER }; look(); return false; });
on('cn-find-this', q => { Object.assign(V.find, { q, kind: 'search', mode: 'title' }); go('cinema-find'); if (C.key) look(); return false; });
on('cn-role', r => { V.person.role = r; V.person.show = 30; }); on('cn-person-more', () => { V.person.show = (V.person.show || 30) + 30; });
on('cn-back', () => { if (history.length > 1) history.back(); else go('cinema-find'); return false; });
on('cn-reload', () => { const h = location.hash; if (h === '#cinema-find') look(); else { V.detail = {}; V.person = {}; redraw(); } return false; });
// Pages that need TMDB ask for it once they are on the screen.
export function fetchFor(id) {
  if (id === 'find' && C.key && !V.find.list && !V.find.people && !V.find.busy && !V.find.err) { if (!V.find.kind && !V.find.tab) V.find.tab = K.hasPrefs() ? 'you' : 'trend'; look(); }
  const [k, x] = id.split('-');
  if (k === 'tmdb' && !byTmdb(+x) && V.detail.id !== x) { const d = V.detail = { id: x }; X.details(x).then(f => { d.film = f; }, e => { d.err = e.kind || 'unreachable'; }).then(() => { if (V.detail === d) redraw(); }); }
  if (k === 'person' && V.person.id !== x) { const d = V.person = { id: x }; X.person(x).then(p => { d.data = p; }, e => { d.err = e.kind || 'unreachable'; }).then(() => { if (V.person === d) redraw(); }); }
}
document.addEventListener('submit', e => {
  const k = e.target.dataset?.cf; if (!k) return; e.preventDefault(); const i = e.target.querySelector('input'); i?.blur();
  if (k === 'mine') { V.q = i.value; go('cinema-films'); } else if (k === 'find') { V.find.q = i.value; if (!i.value.trim()) { toast('Write a few words to look for.'); return; } V.find.kind = 'search'; look(); } else if (k === 'filter') { V.find.tab = 'filter'; V.find.kind = ''; look(); } else if (k === 'key') saveKey(i);
});
async function saveKey(i) {
  const key = X.cleanKey(i.value); if (!key) { toast('That does not look like a TMDB key. Copy the whole “API Key” line.'); return; } toast('Checking the key with TMDB');
  try { await X.check(key); } catch (e) { if (e.kind === 'refused') { toast('TMDB did not accept this key. Copy it again, without spaces.'); return; } await D.setMeta('key', key); V.find.err = ''; redraw(); toast('Saved, but TMDB could not be reached to check it.'); return; }
  i.value = ''; await D.setMeta('key', key); V.find.err = ''; V.find.list = null; redraw(); toast('Your key works. Enjoy discovering.'); renew();
}
on('cn-key-off', () => { const k = C.key; D.setMeta('key', '').then(redraw); toast('Key removed from this device', () => D.setMeta('key', k).then(redraw)); return false; });

/* Preferences */
const again = () => { if (V.find.tab === 'you' && !V.find.kind) V.find.list = null; };
on('cn-pref', a => { const [k, x] = a.split(','), v = k === 'genres' ? +x : x, l = C.prefs[k]; D.pref(k, l.includes(v) ? l.filter(y => y !== v) : [...l, v]); again(); });
on('cn-pref-clear', () => { D.setMeta('prefs', { ...D.PREFS, lang: C.prefs.lang, sort: C.prefs.sort }); again(); });

/* Backup */
export const records = () => structuredClone({ v: 1, saved: U.today(), ...Object.fromEntries(D.LISTS.map(k => [k, C[k]])), night: C.night, prefs: C.prefs, own: C.own });
on('cn-export', () => { download(`films-${U.today()}.json`, JSON.stringify({ app: 'planner2027-cinema', ...records() }), 'application/json'); toast('Saved to your downloads'); return false; });
on('cn-import', () => { sheet('Restore my films', `<p>Films from the file are added to what is here. If a film is in both, the most recent version is kept.</p>${field('Backup file', '<input type="file" name="file" accept=".json,.txt,application/json,text/plain" required>')}`, (x, el) => { const file = el.querySelector('[type=file]').files[0]; if (!file) return 'Choose a file.'; file.text().then(async t => { let j; try { j = JSON.parse(t); } catch { toast('This file could not be read.'); return; } if (j?.app === 'planner2027' && j.cinema) j = j.cinema; else if (j?.app !== 'planner2027-cinema') { toast('This file holds no films.'); return; } try { const n = await applyRecords(j); redraw(); toast(`${plural(n, 'film')} read from the backup`); } catch (e) { console.warn(e); toast('The films could not be stored. What you had is unchanged.'); } }); }, { save: 'Restore' }); return false; });
const isId = x => typeof x === 'string' && /^[\w-]{1,60}$/.test(x), text = (x, n = 8000) => typeof x === 'string' || typeof x === 'number' ? String(x).slice(0, n) : '', day = x => U.isDate(x) ? x : '', arr = x => Array.isArray(x) ? x : [], strs = x => arr(x).map(y => text(y, 200)).filter(Boolean), path = x => X.img(x) ? x : '', star = x => U.clamp(num(x), 0, 5);
// Records from outside are given the right shape, so an old or edited file cannot break a page.
const tidy = {
  films: r => K.newFilm({ id: r.id, title: text(r.title, 300), orig: text(r.orig, 300), year: /^\d{4}$/.test(r.year) ? String(r.year) : '', date: day(r.date), genres: strs(r.genres), runtime: num(r.runtime), desc: text(r.desc), lang: /^[a-z]{2,3}$/.test(r.lang) ? r.lang : '', countries: strs(r.countries).filter(c => /^[A-Z]{2}$/.test(c)), director: strs(r.director), cast: arr(r.cast).filter(c => c && c.n).map(c => ({ n: text(c.n, 200), c: text(c.c, 200) })), poster: path(r.poster), backdrop: path(r.backdrop), tmdb: num(r.tmdb), vote: Math.min(10, Math.max(0, +r.vote || 0)), votes: num(r.votes), at: day(r.at), mine: strs(r.mine), status: K.STATUS[r.status] && r.status !== 'fav' ? r.status : 'want', fav: !!r.fav || r.status === 'fav', rating: star(r.rating), notes: text(r.notes), lists: strs(r.lists), added: day(r.added) || U.today(), addedAt: num(r.addedAt) || Date.now(), updated: num(r.updated) }),
  entries: r => ({ ...K.newEntry({ id: r.id, film: text(r.film, 60), date: day(r.date), rating: star(r.rating), moods: strs(r.moods), scene: text(r.scene), quote: text(r.quote), text: text(r.text, 40000), again: K.AGAIN[r.again] ? r.again : '', created: num(r.created) || Date.now() }), updated: num(r.updated) }),
  lists: r => ({ id: r.id, name: text(r.name, 60), n: num(r.n), updated: num(r.updated) }),
  nights: r => ({ id: r.id, film: text(r.film, 60), title: text(r.title, 300), state: ['held', 'skip', 'past'].includes(r.state) ? r.state : '', was: r.was === 'want' ? 'want' : '', from: U.isDate(r.from) ? r.from : '', date: day(r.date), updated: num(r.updated) }),
};
// Adds to what is here. The same film or collection under another number is recognised, and the newer record wins.
export async function applyRecords(j) {
  const inn = Object.fromEntries(D.LISTS.map(k => [k, arr(j[k]).filter(r => r && typeof r === 'object' && isId(r.id) && (k === 'films' ? text(r.title) : k === 'lists' ? text(r.name) : k === 'nights' ? U.isDate(r.id) && U.dow(r.id) === 0 : isId(r.film))).map(tidy[k])]));
  const L2 = {}, F2 = {}; for (const s of inn.lists) { const x = C.lists.find(y => y.id !== s.id && y.name.toLowerCase() === s.name.toLowerCase()); if (x) L2[s.id] = x.id; } for (const f of inn.films) { const x = f.tmdb && C.films.find(y => y.id !== f.id && y.tmdb === f.tmdb); if (x) F2[f.id] = x.id; }
  inn.lists = inn.lists.filter(s => !L2[s.id]); inn.films.forEach(f => { f.lists = [...new Set(f.lists.map(s => L2[s] || s))]; f.id = F2[f.id] || f.id; }); inn.entries.forEach(e => { e.film = F2[e.film] || e.film; }); inn.nights.forEach(n => { n.film = F2[n.film] || n.film; });
  const ids = new Set([...C.films, ...inn.films].map(f => f.id)); inn.entries = inn.entries.filter(e => ids.has(e.film)); inn.nights.forEach(n => { if (!ids.has(n.film)) n.film = ''; });
  const write = {}, fresh = !C.films.length && !C.entries.length && !C.nights.length; for (const k of D.LISTS) write[k] = inn[k].filter(r => !(C[k].find(x => x.id === r.id)?.updated > r.updated));
  const own = Object.entries(j.own && typeof j.own === 'object' ? j.own : {}).map(([k, v]) => [F2[k] || k, v]).filter(([k, v]) => ids.has(k) && typeof v === 'string' && /^data:image\/(jpeg|png|webp);base64,[\w+/=]+$/.test(v) && !C.own[k]);
  const like = (b, r) => Object.fromEntries(Object.keys(b).map(k => [k, r && typeof r[k] === typeof b[k] && Array.isArray(r[k]) === Array.isArray(b[k]) ? r[k] : b[k]])), night = like(D.NIGHT, j.night), prefs = like(D.PREFS, j.prefs); night.dow = U.clamp(num(night.dow), 0, 6); if (!/^\d\d:\d\d$/.test(night.time)) night.time = ''; if (!K.SORTS[prefs.sort]) prefs.sort = 'added'; if (!K.RT[prefs.rt]) prefs.rt = ''; prefs.genres = prefs.genres.filter(g => K.GENRES[g]); prefs.moods = prefs.moods.filter(m => K.FEEL[m]); for (const k of ['langs', 'countries']) prefs[k] = prefs[k].filter(c => /^[a-z]{2,3}$|^[A-Z]{2}$/.test(c)); for (const k of ['y1', 'y2']) if (!/^\d{4}$/.test(prefs[k])) prefs[k] = '';
  await D.tx([...D.LISTS, 'own', 'meta'], 'readwrite', t => { D.LISTS.forEach(k => write[k].forEach(r => t.objectStore(k).put(r))); own.forEach(([k, v]) => t.objectStore('own').put(v, k)); t.objectStore('meta').put(true, 'seeded'); if (fresh) { t.objectStore('meta').put(night, 'night'); t.objectStore('meta').put(prefs, 'prefs'); } });
  await D.load(); D.tellOthers(); renew(); return inn.films.length;
}
on('cn-wipe', () => { ask('Empty the Cinematic Corner?', `All ${plural(C.films.length, 'film')}, the film journal, collections, movie nights, preferences and the TMDB key will be removed from this device. The rest of the planner is not touched. Save your films first if you might want them again.`, 'Empty it', () => { D.empty().then(() => { V.find.list = null; redraw(); toast('The Cinematic Corner is empty again'); }).catch(() => toast('It could not be emptied')); }); return false; });

/* Fields */
let typing, noteT; const soon = fn => { clearTimeout(typing); typing = setTimeout(fn, 180); };
export const inputs = {
  'cn-q': (p, v) => { if (V.q === v) return; V.q = v; soon(() => { const e = $('cnres'); if (e) e.innerHTML = filmsOut(e.dataset.st || '', e.dataset.li || ''); }); },
  'cn-jq': (p, v) => { if (V.jq === v) return; V.jq = v; soon(() => { const e = $('cnjres'); if (e) e.innerHTML = journalOut(); }); }, 'cn-fq': (p, v) => { V.find.q = v; },
  'cn-ff': (p, v) => { V.find.f[p] = v; return false; }, 'cn-sort': (p, v) => { D.pref('sort', v); },
  'cn-notes': (id, v) => { const f = film(id); if (!f) return; f.notes = v; clearTimeout(noteT); noteT = setTimeout(() => { const n = film(id); if (n) put('films', { ...n, notes: v }, true); }, 300); },
  'cn-nset': (k, v, el) => { if (k === 'time' && v && !/^\d\d:\d\d$/.test(v)) return; setNight(k, el.type === 'checkbox' ? el.checked : v); return false; },
  'cn-home': (p, v, el) => { S.settings.cinema.home = el.checked; save(); },
  'cn-pset': (k, v) => { if (/^y/.test(k) && v && !/^(18|19|20)\d\d$/.test(v)) return; D.pref(k, v); if (k === 'lang') { V.find.list = null; X.known.clear(); } else again(); },
};
export const live = ['cn-q', 'cn-jq', 'cn-fq', 'cn-notes'];
