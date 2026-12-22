// What every part of the vision board shares: lookups, how a card looks, and real progress of what it is linked to.
import * as U from './util.js';
import { S, score, ownOf } from './store.js';
import { isOff } from './habits.js';
import { bar } from './ui.js';
import { icon } from './icons.js';
import { COURSES } from './courses.js';
import { progress } from './views-study.js';
import { savedFor } from './views-finance.js';
import { L } from './lib-db.js';
import * as D from './vision-db.js';
const { esc } = U;
export const V = () => S.vision, card = id => V().cards.find(c => c.id === id), board = id => V().boards.find(b => b.id === id), cat = id => V().cats.find(c => c.id === id);
export const STATUS = [['dreaming', 'Dreaming'], ['planned', 'Planned'], ['doing', 'In progress'], ['achieved', 'Achieved'], ['rethought', 'Reconsidered']];
export const TONES = [['ivory', 'Ivory'], ['sage', 'Sage'], ['sand', 'Beige'], ['forest', 'Forest']], LOOKS = [['full', 'Edge to edge'], ['paper', 'Paper frame'], ['arch', 'Arch']];
export const known = (list, v) => list.some(x => x[0] === v) ? v : list[0][0], nameOf = (list, v) => (list.find(x => x[0] === v) || list[0])[1];
export const active = () => V().boards.filter(b => !b.archived);
// The board on show: the one last chosen, else this year's, else the first.
export const cur = () => { const b = board(V().cur); if (b) return b; const y = U.today().slice(0, 4), a = active(); return a.find(x => x.kind === 'year' && x.name === y) || a[0] || V().boards[0]; };
export const cardsOf = id => V().cards.filter(c => c.board === id);
export const label = c => c.title || c.quote || 'Untitled vision', whenOf = c => c.date ? U.fmt(c.date, { day: 'numeric', month: 'long', year: 'numeric' }) : c.year || '';
export const seal = '<svg class="v-seal" viewBox="0 0 24 24" role="img" aria-label="Achieved"><circle cx="12" cy="12" r="12"/>' + [0, 72, 144, 216, 288].map(a => `<ellipse cx="12" cy="7.600" rx="2.500" ry="3.700" transform="rotate(${a} 12 12)"/>`).join('') + '<circle class="c" cx="12" cy="12" r="1.900"/></svg>';
export const SPRIG = '<svg class="v-sprig" viewBox="0 0 150 120" aria-hidden="true"><path d="M146 6C104 22 58 54 12 114"/><path class="s" d="M118 20c-3-9-11-14-20-14 2 9 10 15 20 14zM98 33c3 10 0 19-8 25-4-10-1-19 8-25zM84 43c-5-9-14-12-23-10 3 9 13 14 23 10zM66 58c4 10 2 19-5 26-5-9-3-19 5-26zM52 71c-6-7-15-9-24-5 5 8 15 10 24 5zM36 88c5 8 4 17-2 24-5-8-4-17 2-24z"/><path d="M118 20c-6-4-13-9-20-14M98 33c-1 9-4 17-8 25M84 43c-7-4-15-7-23-10M66 58c0 9-2 18-5 26M52 71c-8-1-16-3-24-5"/><circle cx="131" cy="21" r="3"/><circle cx="137" cy="28" r="2.400"/><path d="M126 14l5 5M131 12l5 14"/></svg>';

// Pictures inside a frame of w by h: one fills it, several make a small composition.
export function cells(n, w, h, g = 8) {
  if (n <= 1) return [[0, 0, w, h]];
  if (n === 2) return w >= h ? [[0, 0, (w - g) / 2, h], [(w + g) / 2, 0, (w - g) / 2, h]] : [[0, 0, w, (h - g) / 2], [0, (h + g) / 2, w, (h - g) / 2]];
  if (n === 3) { if (w >= h) { const a = (w - g) * .6, b = w - g - a, k = (h - g) / 2; return [[0, 0, a, h], [a + g, 0, b, k], [a + g, k + g, b, k]]; } const a = (h - g) * .6, b = h - g - a, k = (w - g) / 2; return [[0, 0, w, a], [0, a + g, k, b], [k + g, a + g, k, b]]; }
  const a = (w - g) / 2, b = (h - g) / 2; return [[0, 0, a, b], [a + g, 0, a, b], [0, b + g, a, b], [a + g, b + g, a, b]];
}
// The chosen part of a picture, for a frame whose height is fr times its width. Written as plain sizes, so screen and export agree.
export function crop(m, fr) { const vw = Math.min(1, m.r / fr) / m.z, vh = Math.min(1, fr / m.r) / m.z, f = n => (n * 100).toFixed(2) + '%'; return `width:${f(1 / vw)};height:${f(1 / vh)};left:${f(-m.cx * (1 - vw) / vw)};top:${f(-m.cy * (1 - vh) / vh)}`; }
export function pics(imgs, w, h) {
  const l = imgs.slice(0, 4), p = (n, t) => (100 * n / t).toFixed(3) + '%';
  return cells(l.length, w, h, Math.min(w, h) * .02).map(([x, y, a, b], i) => { const m = l[i], u = D.urlOf(m.id); return `<span class="v-cell" style="left:${p(x, w)};top:${p(y, h)};width:${p(a, w)};height:${p(b, h)}">${u ? `<img src="${u}" data-img="${esc(m.id)}" alt="${esc(m.cap || '')}" draggable="false" style="${crop(m, b / a)}">` : D.missing(m.id) ? '<span class="v-no">Not on this device</span>' : ''}</span>`; }).join('');
}
// Largest type that fits a box, in board units (the board is 1000 wide).
export function fit(text, w, h, max, min = 26) { let s = max; const words = String(text), long = Math.max(...words.split(/\s+/).map(x => x.length)); while (s > min && (words.split('\n').reduce((a, l) => a + Math.max(1, Math.ceil(l.length * s * .45 / w)), 0) * s * 1.2 > h || long * s * .5 > w)) s -= 1; return s; }
// The inside of a card, in board units. Sizes use cqw: 1cqw is 10 units.
export function face(c) {
  const q = n => (n / 10).toFixed(2) + 'cqw', t = c.title.trim(), say = c.quote.trim(), paper = c.look === 'paper';
  if (!c.imgs.length) {
    const main = t || say, second = t && say ? say : '', room = c.h - 60, a = fit(main, c.w - 70, second ? room * .5 : room, Math.min(84, c.w * .15)), b = second ? fit(second, c.w - 70, room * .42, Math.min(a * .72, 42), 24) : 0;
    return `<span class="v-words" style="padding:${q(26)}"><span class="${t ? 'v-t' : 'v-q'}" dir="auto" style="font-size:${q(a)}">${esc(main || 'Untitled vision')}</span>${second ? `<i class="v-hr"></i><span class="v-q" dir="auto" style="font-size:${q(b)}">${esc(second)}</span>` : ''}</span>`;
  }
  const say1 = t || say, m = paper ? 16 : 0, s = say1 ? fit(say1, c.w - 60, Math.min(c.h * .34, 150), Math.min(58, Math.max(38, c.w * .095)), 30) : 0, foot = paper && say1 ? Math.ceil(say1.length * s * .45 / (c.w - 60)) * s * 1.16 + 30 : 0, w = c.w - 2 * m, h = Math.max(60, c.h - 2 * m - foot);
  const words = say1 ? `<span class="${t ? 'v-t' : 'v-q'}" dir="auto" style="font-size:${q(s)}">${esc(say1)}</span>` : '';
  return `<span class="v-pics" style="left:${q(m)};top:${q(m)};width:${q(w)};height:${q(h)}">${pics(c.imgs, w, h)}</span>${words ? paper ? `<span class="v-foot" style="height:${q(foot + m)}">${words}</span>` : `<span class="v-cap" style="padding:${q(70)} ${q(26)} ${q(24)}">${words}</span>` : ''}`;
}
export const klass = c => c.imgs.length ? 'v-ph v-' + known(LOOKS, c.look) : 'v-wd v-' + known(TONES, c.tone);
export const spot = c => `left:${c.x / 10}%;width:${c.w / 10}%;top:${c.y / 10}cqw;height:${c.h / 10}cqw`;
export const tallness = list => Math.max(300, ...list.map(c => c.y + c.h)) + 20;

// Where a new card lands: under the shorter of two columns, so nothing is covered.
export function place(c) {
  const l = cardsOf(c.board).filter(x => x.id !== c.id), low = (a, b) => Math.max(0, ...l.filter(x => x.x < b && x.x + x.w > a).map(x => x.y + x.h)), a = low(20, 490), b = low(510, 980), m = c.imgs[0];
  c.w = 470; c.x = a <= b ? 20 : 510; c.y = Math.min(a, b) + 20; c.h = Math.round(m ? c.imgs.length > 1 ? 560 : U.clamp(470 * m.r, 320, 660) : U.clamp(200 + label(c).length * 2.2, 230, 470));
}
// A neat collage from any arrangement: reading order kept, wide cards across, column ends level.
export function neat(list) {
  const l = [...list].sort((a, b) => a.y - b.y || a.x - b.x); let y = 20, run = [];
  const flush = () => {
    if (!run.length) return; if (run.length === 1) { const c = run[0]; c.h = Math.round(Math.min(c.h * 960 / c.w, 640)); c.w = 960; c.x = 20; c.y = y; y += c.h + 20; run = []; return; }
    const col = [[], []], h = [0, 0]; run.forEach(c => { c.h = Math.round(U.clamp(c.h * 470 / c.w, 220, 720)); c.w = 470; const i = h[0] <= h[1] ? 0 : 1; c.x = i ? 510 : 20; c.y = y + h[i]; h[i] += c.h + 20; col[i].push(c); });
    const m = Math.max(...h); col.forEach((k, i) => { const extra = m - h[i]; k.forEach((c, j) => { const a = Math.round(extra * j / k.length), b = Math.round(extra * (j + 1) / k.length); c.y += a; c.h += b - a; }); }); y += m; run = [];
  };
  for (const c of l) if (c.w > 700) { flush(); c.x = 20; c.h = Math.round(U.clamp(c.h * 960 / c.w, 240, 900)); c.w = 960; c.y = y; y += c.h + 20; } else run.push(c);
  flush();
}

// What a vision can be linked to. Everything here already exists in the planner, and every figure is counted from what was recorded.
const HABITS = [['prayers', 'The five prayers', 'spiritual'], ['quran', 'Quran pages', 'spiritual'], ['adhkar', 'Adhkar', 'spiritual'], ['water', 'Water', 'care'], ['walk', 'Walking', 'care'], ['beauty', 'Care routine', 'care'], ['study', 'Study plan', 'study']];
const dayMonth = d => U.fmt(d, { day: 'numeric', month: 'long', year: 'numeric' });
export function targets() {
  return [['Examinations', S.settings.exams.map(e => ['exam:' + e.id, e.name])], ['Savings goals', S.fin.goals.map(g => ['save:' + g.id, g.name])], ['Habits', [...HABITS.map(([k, l]) => [k, l]), ...S.habits.own.map(h => ['own:' + h.id, h.name])].filter(([k]) => !isOff(S.habits, k.replace(/^own:/, ''), U.today())).map(([k, l]) => ['habit:' + k, l])],
    ['Dates in the calendar', S.events.filter(e => !e.repeat || e.repeat === 'none').filter(e => (e.end || e.date) >= U.today()).sort((a, b) => a.date < b.date ? -1 : 1).map(e => ['event:' + e.id, e.title])], ['Intentions', Object.entries(S.quarters.aims).flatMap(([q, l]) => (l || []).map((t, i) => t?.trim() ? [`aim:${q},${i}`, t.trim()] : null).filter(Boolean))], ['Reading', L.goals.year > 0 ? [['read:year', 'Books this year']] : []]].filter(g => g[1].length);
}
export function linkOf(v) {
  const [k, id] = [v.slice(0, v.indexOf(':')), v.slice(v.indexOf(':') + 1)], t = U.today(), out = (name, href, text, r = null) => ({ name, href, text, r });
  if (k === 'exam') { const e = S.settings.exams.find(x => x.id === id); if (!e) return null; const n = progress(id).done.length; return out(e.name, '#study', `${n} of ${COURSES.length} courses studied. ${dayMonth(e.date)}`, n / COURSES.length); }
  if (k === 'save') { const g = S.fin.goals.find(x => x.id === id); if (!g) return null; const s = savedFor(g), m = n => U.money(n, S.fin.currency).replace(/\.0+(?= )/, ''); return out(g.name, '#finances', g.target > 0 ? `${m(s)} saved of ${m(g.target)}` : `${m(s)} saved, no target set`, g.target > 0 ? s / g.target : null); }
  if (k === 'habit') { const own = S.habits.own.find(x => 'own:' + x.id === id), h = own ? [id, own.name, 'habits'] : HABITS.find(x => x[0] === id); if (!h) return null; const n = Array.from({ length: 7 }, (_, i) => (own ? ownOf(U.addDays(t, -i)).find(x => x.h === own) : score(U.addDays(t, -i)).parts.find(p => p.k === id))).filter(p => p && p.r >= 1).length; return out(h[1], '#' + h[2], n ? `Complete on ${n} of the last 7 days` : 'Nothing complete in the last 7 days yet, and that is fine'); }
  if (k === 'event') { const e = S.events.find(x => x.id === id); return e ? out(e.title, '#calendar', dayMonth(e.date)) : null; }
  if (k === 'aim') { const [q, i] = id.split(','), x = S.quarters.aims[q]?.[i]?.trim(); return x ? out(x, '#quarter', S.quarters.came[q]?.[i] ? 'It came true' : 'An intention you wrote') : null; }
  if (k === 'read' && L.goals.year > 0) { const n = L.books.filter(b => b.status === 'finished' && b.finished?.startsWith(t.slice(0, 4))).length; return out('Books this year', '#library', `${n} of ${L.goals.year} finished`, n / L.goals.year); }
  return null;
}
export const linkRow = l => `<a class="v-link" href="${l.href}"><span><b dir="auto">${esc(l.name)}</b><span class="soft sm">${esc(l.text)}</span></span>${icon('right')}${l.r === null ? '' : bar(l.r, 'go')}</a>`;
