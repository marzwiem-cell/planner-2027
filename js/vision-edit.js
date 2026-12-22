// Creating and changing visions and their pictures.
import * as U from './util.js';
import { S, save } from './store.js';
import { A, on, sheet, field, opts, toast, closeSheet } from './ui.js';
import { icon } from './icons.js';
import * as D from './vision-db.js';
import { blankCard } from './vision-fix.js';
import { V, card, board, cur, active, cat, STATUS, TONES, LOOKS, known, label, place, targets, cells, crop } from './vision-core.js';
const { esc } = U, MAXPICS = 8;
const radios = (name, list, v) => `<div class="chips v-pick">${list.map(([k, l]) => `<label class="chip"><input type="radio" name="${name}" value="${k}" ${k === v ? 'checked' : ''}><span>${l}</span></label>`).join('')}</div>`;
const set = (l, html) => `<fieldset class="v-f"><legend>${l}</legend>${html}</fieldset>`;
function form(c, fresh) {
  const more = field('Status', `<select name="status">${opts(STATUS, c.status)}</select>`)
    + `<div class="row">${field('Target year', `<input name="year" inputmode="numeric" pattern="[0-9]{4}" maxlength="4" placeholder="Any time" value="${esc(c.year)}">`)}${field('Or an exact date', `<input type="date" name="date" value="${esc(c.date)}">`)}</div><p class="soft sm">Both can stay empty. Not every dream needs a date.</p>`
    + field('Connect it to something in the planner', `<select name="link"><option value="">Nothing, leave it free</option>${targets().map(([g, l]) => `<optgroup label="${esc(g)}">${opts(l, c.link)}</optgroup>`).join('')}</select>`)
    + field('Or a practical goal of its own', `<input name="goal" maxlength="160" dir="auto" value="${esc(c.goal)}">`) + field('Steps, one per line', `<textarea name="steps" maxlength="2000" dir="auto">${esc(c.steps.map(s => s.t).join('\n'))}</textarea>`)
    + field('Personal notes', `<textarea name="notes" maxlength="4000" dir="auto">${esc(c.notes)}</textarea>`) + `<label class="c"><input type="checkbox" name="prio" ${c.prio ? 'checked' : ''}> A priority for me</label>`;
  const words = !c.imgs.length, look = set('Picture style', radios('look', LOOKS, known(LOOKS, c.look))), tone = set('Colour, for a card of words', radios('tone', TONES, known(TONES, c.tone)));
  return (fresh ? field('Pictures, if you like', '<input type="file" name="files" accept="image/*" multiple>') : '') + field('Title', `<input name="title" maxlength="80" dir="auto" value="${esc(c.title)}">`) + field('A quote or affirmation', `<textarea name="quote" maxlength="240" dir="auto" style="min-height:70px">${esc(c.quote)}</textarea>`) + field('Description', `<textarea name="desc" maxlength="2000" dir="auto">${esc(c.desc)}</textarea>`)
    + field('Category', `<select name="cat">${opts([['', 'None'], ...V().cats.map(k => [k.id, k.name])], c.cat)}</select>`) + (fresh ? look + tone : words ? tone : look) + `<details class="v-det" ${fresh ? '' : 'open'}><summary>Goal, date and notes</summary><div class="stack">${more}</div></details>`;
}
function read(c, f, pics) {
  const t = k => (f[k] || '').trim(); if (!t('title') && !t('quote') && !pics) return 'Give it a title, a quote or a picture.'; if (t('year') && !/^\d{4}$/.test(t('year'))) return 'Write the year with four digits, or leave it empty.';
  const old = c.steps; Object.assign(c, { title: t('title'), quote: t('quote'), desc: t('desc'), notes: t('notes'), goal: t('goal'), year: t('year'), date: U.isDate(f.date) ? f.date : '', cat: f.cat || '', link: f.link || '', prio: !!f.prio, look: f.look || c.look, tone: f.tone || c.tone });
  c.steps = t('steps').split('\n').map(x => x.trim()).filter(Boolean).map(x => ({ t: x, d: old.find(s => s.t === x)?.d || '' })); status(c, f.status || c.status);
}
function status(c, s) { c.done = s === 'achieved' ? c.done || U.today() : ''; c.status = known(STATUS, s); }
const failed = e => toast(e instanceof D.Unreadable ? 'That picture could not be read. Try a JPEG or PNG, or a screenshot of it.' : e?.name === 'QuotaExceededError' ? 'This device is out of space, so the picture was not saved.' : 'The picture could not be saved. Please try again.');
// Reads and stores files one after the other; returns those that worked and says if some did not.
async function takeAll(files, max = MAXPICS) {
  const l = []; let err = null; for (const f of files.slice(0, max)) try { l.push(await D.store(f)); } catch (e) { err = e; if (e?.name === 'QuotaExceededError') break; }
  return { l, err, over: files.length > max };
}
const choose = (many, fn) => { document.getElementById('vfile')?.remove(); const i = document.createElement('input'); i.type = 'file'; i.accept = 'image/*'; i.multiple = many; i.id = 'vfile'; i.hidden = true; i.onchange = () => { const f = [...i.files]; i.remove(); if (f.length) fn(f); }; document.body.append(i); i.click(); return false; };

on('v-new', () => {
  const c = { id: U.uid(), ...blankCard(), board: cur().id, steps: [], imgs: [] };
  sheet('New vision', form(c, true), (f, el) => {
    const files = [...el.querySelector('[type=file]').files], e = read(c, f, files.length); if (e) return e;
    const put = () => { place(c); V().cards.push(c); save(); D.redraw(); };
    if (!files.length) { put(); toast('Placed on your board'); return; }
    toast('Placing your vision'); takeAll(files).then(r => { c.imgs = r.l; if (!c.imgs.length && !c.title && !c.quote) return failed(r.err); put(); if (r.err) failed(r.err); else toast(r.over ? `Placed with its first ${MAXPICS} pictures` : 'Placed on your board'); });
  }, { save: 'Place it' }); return false;
});
on('v-quick', () => choose(true, async files => {
  if (files.length > 1) toast('Placing your pictures'); let n = 0, err = null;
  for (const f of files.slice(0, 30)) try { const m = await D.store(f), c = { id: U.uid(), ...blankCard(), board: cur().id, steps: [], imgs: [m] }; place(c); V().cards.push(c); save(); n++; } catch (e) { err = e; if (e?.name === 'QuotaExceededError') break; }
  D.redraw(); if (err) { failed(err); return; } toast(files.length > 30 ? '30 pictures placed. Add the others in a second go.' : n === 1 ? 'Placed. Touch it to give it words.' : `${n} pictures placed`);
}));
on('v-edit', id => { const c = card(id); if (c) sheet('Edit this vision', form(c), f => { const e = read(c, f, c.imgs.length); if (e) return e; save(); }); return false; });
on('v-status', a => { const [id, s] = a.split(','), c = card(id); if (!c) return; const was = c.status; status(c, s); save(); if (s === 'achieved' && was !== s) toast('Achieved. Take a moment to enjoy it.'); });
on('v-step', a => { const [id, i] = a.split(','), s = card(id)?.steps[+i]; if (s) { s.d = s.d ? '' : U.today(); save(); } });
on('v-dup', id => { const c = card(id); if (!c) return; const n = { ...structuredClone(c), id: U.uid() }; const { w, h } = c; place(n); n.w = w; n.h = h; if (n.x + w > 1000) n.x = 1000 - w; if (w > 480) { n.x = Math.min(20, 1000 - w); n.y = Math.max(...V().cards.filter(x => x.board === n.board).map(x => x.y + x.h)) + 20; } V().cards.push(n); save(); const page = location.hash.startsWith('#vision-card-'); toast('Duplicated', () => { V().cards = V().cards.filter(x => x.id !== n.id); save(); if (location.hash === '#vision-card-' + n.id) location.hash = 'vision'; else D.redraw(); }); if (page) { location.hash = 'vision-card-' + n.id; return false; } });
on('v-del', id => { const l = V().cards, i = l.findIndex(c => c.id === id); if (i < 0) return; const [c] = l.splice(i, 1); save(); if (location.hash.startsWith('#vision-card-')) location.hash = 'vision'; toast('Vision deleted', () => { V().cards.splice(i, 0, c); save(); D.redraw(); }); });
on('v-move', id => { const c = card(id); if (!c) return false; const l = V().boards.filter(b => b.id !== c.board); if (!l.length) { toast('There is no other board yet. Create one under Boards.'); return false; } sheet('Move to another board', field('Board', `<select name="board">${opts(l.map(b => [b.id, b.name + (b.archived ? ' (archived)' : '')]), '')}</select>`), f => { if (!board(f.board)) return 'Choose a board.'; const { w, h } = c; c.board = f.board; place(c); if (w <= 480) { c.w = w; c.h = h; } save(); toast(`Moved to ${board(f.board).name}`); }, { save: 'Move' }); return false; });

// Pictures of one vision
const find = a => { const [id, p] = a.split(','), c = card(id); return [c, c?.imgs.find(m => m.id === p), id, p]; };
export async function addTo(id, file, extra) {   // from the gallery, an address or the online library
  const c = card(id); if (!c) return false; if (c.imgs.length >= MAXPICS) { toast(`A vision holds up to ${MAXPICS} pictures.`); return false; }
  const first = !c.imgs.length; try { c.imgs.push(await D.store(file, extra)); } catch (e) { failed(e); return false; }
  if (first) c.h = Math.round(U.clamp(c.w * c.imgs[0].r, 220, 900)); save(); D.redraw(); return true;
}
on('v-pics-add', id => { sheet('Add a picture', `<button type="button" class="btn o" ${A('v-from-device', id)}>${icon('image')}From this device</button><button type="button" class="btn o" ${A('v-find', id)}>${icon('search')}Search a free library online</button><button type="button" class="btn o" ${A('v-url', id)}>${icon('upload')}From a web address</button>`, null); return false; });
on('v-from-device', id => { closeSheet(); return choose(true, async files => { const c = card(id); if (!c) return; const room = MAXPICS - c.imgs.length; if (room <= 0) return toast(`A vision holds up to ${MAXPICS} pictures.`); let n = 0; for (const f of files.slice(0, room)) if (await addTo(id, f)) n++; if (n && n === files.length) toast(n === 1 ? 'Picture added' : `${n} pictures added`); }); });
on('v-pic', a => {
  const [c, m, id, p] = find(a); if (!m) return false; const u = D.urlOf(p), i = c.imgs.indexOf(m);
  sheet('This picture', `${u ? `<img class="v-big" src="${u}" alt="">` : ''}${field('Caption', `<input name="cap" maxlength="160" dir="auto" value="${esc(m.cap)}">`)}<div class="chips">${u ? `<button type="button" class="chip" ${A('v-crop', a)}>Crop and position</button>` : ''}<button type="button" class="chip" ${A('v-replace', a)}>Replace</button>${i ? `<button type="button" class="chip" ${A('v-first', a)}>Put it first</button>` : ''}<button type="button" class="chip" style="color:var(--red)" ${A('v-pic-del', a)}>Remove</button></div>`, f => { m.cap = f.cap.trim(); save(); }, { save: 'Save caption' }); return false;
});
on('v-first', a => { const [c, m] = find(a); if (!m) return; c.imgs = [m, ...c.imgs.filter(x => x !== m)]; save(); closeSheet(); });
on('v-pic-del', a => { const [c, m, id] = find(a); if (!m) return; const i = c.imgs.indexOf(m); c.imgs.splice(i, 1); save(); closeSheet(); toast('Picture removed', () => { card(id)?.imgs.splice(i, 0, m); save(); D.redraw(); }); });
on('v-replace', a => { closeSheet(); return choose(false, async ([f]) => { const [c, m] = find(a); if (!m) return; try { const n = await D.store(f, { cap: m.cap }); c.imgs[c.imgs.indexOf(m)] = n; save(); D.redraw(); toast('Picture replaced'); } catch (e) { failed(e); } }); });
// Cropping keeps the whole picture and only remembers which part to show, so it can always be changed again.
on('v-crop', a => {
  const [c, m, , p] = find(a); if (!m) return false; const i = Math.min(3, c.imgs.indexOf(m)), [, , w, h] = cells(Math.min(4, c.imgs.length), c.w, c.h)[i], fr = h / w, n = { ...m };
  const d = sheet('Crop and position', `<div class="v-crop" tabindex="0" role="application" aria-label="Drag the picture, or use the arrow keys" style="aspect-ratio:1/${fr.toFixed(4)};width:min(100%,${(46 / fr).toFixed(1)}dvh)"><img src="${D.urlOf(p)}" alt="" draggable="false"></div>${field('Closer', `<input type="range" name="z" min="1" max="4" step="0.02" value="${m.z}">`)}<p class="soft sm">Drag the picture to choose what shows. The full picture is kept.</p>`, () => { const x = find(a)[1]; if (x) { Object.assign(x, { cx: n.cx, cy: n.cy, z: n.z }); save(); } }, { extra: '<button type="button" class="lk" data-reset>Start again</button>' });
  const box = d.querySelector('.v-crop'), im = box.firstChild, z = d.querySelector('[name=z]'), paint = () => { im.style.cssText = crop(n, fr); }; paint();
  const shift = (dx, dy) => { const r = im.getBoundingClientRect(), b = box.getBoundingClientRect(), sx = r.width - b.width, sy = r.height - b.height; if (sx > .5) n.cx = U.clamp(n.cx - dx / sx, 0, 1); if (sy > .5) n.cy = U.clamp(n.cy - dy / sy, 0, 1); paint(); };
  z.oninput = () => { n.z = +z.value; paint(); }; d.querySelector('[data-reset]').onclick = () => { Object.assign(n, { cx: .5, cy: .5, z: 1 }); z.value = 1; paint(); };
  box.onpointerdown = e => { e.preventDefault(); box.focus({ preventScroll: true }); box.setPointerCapture(e.pointerId); let x = e.clientX, y = e.clientY; box.onpointermove = k => { shift(k.clientX - x, k.clientY - y); x = k.clientX; y = k.clientY; }; box.onpointerup = box.onpointercancel = () => { box.onpointermove = null; }; };
  box.onkeydown = e => { const k = { ArrowLeft: [12, 0], ArrowRight: [-12, 0], ArrowUp: [0, 12], ArrowDown: [0, -12] }[e.key]; if (k) { e.preventDefault(); shift(...k); } };
  return false;
});
