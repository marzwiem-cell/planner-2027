// The course garden: one flower for each course. It is worked out from the study data each time, so what was already ticked is there too.
// A seed becomes a sprout with the first session, grows its organ half way, and opens its flower when the course is learnt. Nothing ever wilts or shrinks with time.
import * as U from './util.js';
import { S, save, course, tasksOn } from './store.js';
import { icon } from './icons.js';
import { A, on, head as top, sheet, field, bar } from './ui.js';
import { COURSES, GROUPS, TONE, byId } from './courses.js';
import { head, ghost, bud, organ, seed } from './flora.js';
const { esc } = U, f = n => Math.round(n * 10) / 10;
const SEED = 0, SPROUT = 1, BUD = 2, OPEN = 3;

/** How far a course has grown, and how many finished sessions have watered it. */
export function growth(id, tasks = S.tasks.filter(t => t.course === id)) {
  const c = course(id), water = tasks.filter(t => t.status === 'done').length;
  if (c.status === 'done') return { stage: OPEN, water, gold: c.mastery >= 4 };
  const learn = tasks.filter(t => t.type === 'learn'), all = U.sum(learn.map(t => t.mins)), begun = learn.reduce((a, t) => a + (t.status === 'done' ? t.mins : Math.min(t.mins, S.days[t.date]?.focus?.[t.id] || 0)), 0);
  return { stage: all && begun / all >= .5 ? BUD : c.status === 'doing' || water || begun ? SPROUT : SEED, water, gold: false };
}
const all = () => { const by = {}; S.tasks.forEach(t => { if (t.course) (by[t.course] ??= []).push(t); }); return COURSES.map((c, i) => ({ c, i, ...growth(c.id, by[c.id] || []) })); };
export const isOpen = id => !!byId[id] && growth(id).stage === OPEN;
const name = id => `<span lang="fr">${esc(byId[id].title)}</span>`;

const leaf = (x, y, s, k = 1) => `<path class="lf gl" transform="translate(${f(x)} ${f(y)}) scale(${s * k} ${k})" d="M0 0C5 -12 18 -16 29 -11C25 2 12 6 0 0Z"/><path class="vein" transform="translate(${f(x)} ${f(y)}) scale(${s * k} ${k})" d="M0 0C9 -4 17 -8 25 -10"/>`;
const wings = '<g class="bf"><path d="M0 0C-3 -10 -13 -11 -12 -3C-12 2 -5 3 0 0C-7 2 -9 9 -4 9C-1 9 0 4 0 0C0 4 1 9 4 9C9 9 7 2 0 0C5 3 12 2 12 -3C13 -11 3 -10 0 0Z"/><path d="M0 -3V6" stroke-width="1.6"/></g>';
const G = 212, HEAD = 34, ORG = 108;   // ground, flower and organ, on a sheet 120 wide and 232 high
const stemTo = (y, x = 60) => `<path class="gst" d="M60 ${G}Q60 ${f(G - (G - y) * .5)} ${f(x)} ${f(y)}"/>`;
// Two small leaves hold the organ from below, like the cup of a fruit.
const cup = (x, y, k) => `<path class="lf gl" transform="translate(${f(x)} ${f(y)}) scale(${k})" d="M0 6C-12 6 -24 -1 -29 -15C-16 -13 -5 -8 0 0C5 -8 16 -13 29 -15C24 -1 12 6 0 6Z"/>`;
/** The grown plant without its earth: stem, organ, flower. Also used small, in the meadow. */
function grown(id, water, gold) {
  const i = COURSES.indexOf(byId[id]), lean = (seed(i + 30) - .5) * 9, x = 60 + lean, y = HEAD + seed(i) * 5, side = i % 2 ? 1 : -1;
  return `${stemTo(y, x)}${Array.from({ length: Math.min(4, 2 + Math.floor(water / 3)) }, (_, k) => leaf(60, G - 14 - k * 11, k % 2 ? -side : side, .9 - k * .1)).join('')}${cup(60 + lean * .3, ORG + 42, 1)}<g class="or" transform="translate(${f(60 + lean * .35)} ${ORG}) scale(.76)">${organ(id)}</g><g class="hd" transform="translate(${f(x)} ${f(y)}) scale(.64)"><g class="op">${head(id)}</g></g>${gold ? `<g transform="translate(${side > 0 ? 14 : 106} ${HEAD + 34}) rotate(${side * 14})">${wings}</g>` : ''}`;
}
/** One plant on its patch of earth. */
export function plant(id, g = growth(id)) {
  const i = COURSES.indexOf(byId[id]), side = i % 2 ? 1 : -1, soil = `<path class="soil" d="M22 ${G + 3}Q60 ${G - 9} 98 ${G + 3}Q60 ${G + 11} 22 ${G + 3}Z"/>`;
  let s = '';
  if (g.stage < OPEN) s += `<g class="gh"><path d="M60 ${G}V${HEAD + 34}"/>${g.stage < BUD ? `<ellipse cx="60" cy="${ORG + 2}" rx="25" ry="31" fill="var(--card)"/>` : ''}<g transform="translate(60 ${HEAD + 2}) scale(.64)">${ghost(id)}</g></g>`;
  if (g.stage === SPROUT) s += `${stemTo(G - 32, 61)}${leaf(60, G - 20, 1, .7)}${leaf(60, G - 25, -1, .75)}`;
  // Half way: the organ has come out of the stem, still a little small, and a bud waits above it.
  if (g.stage === BUD) s += `${stemTo(HEAD + 24)}${leaf(60, G - 14, side, .9)}${leaf(60, G - 25, -side, .8)}${cup(60, ORG + 40, .85)}<g class="or" transform="translate(60 ${ORG + 6}) scale(.62)">${organ(id)}</g><g transform="translate(60 ${HEAD + 26}) scale(.95)">${bud(id)}</g>`;
  if (g.stage === OPEN) s += grown(id, g.water, g.gold);
  return `<svg class="plant" viewBox="0 0 120 232" aria-hidden="true">${soil}${s}</svg>`;
}

/* The meadow: every open flower at once, each always in the same place. */
function meadow(l) {
  const W = 340, H = 236, ROWS = [[14, 98, .27], [15, 134, .32], [14, 174, .38], [15, 218, .45]], spots = ROWS.flatMap(([n, y, k], r) => Array.from({ length: n }, (_, j) => ({ r, k, x: 12 + (j + .5 + (seed(j + r * 20) - .5) * .5) * (W - 24) / n, y: y + (seed(j + r * 31) - .5) * 9 })));
  const open = l.filter(x => x.stage === OPEN), at = l.map(x => ({ ...x, s: spots[(x.i * 23 + 36) % 58] })).sort((a, b) => a.s.y - b.s.y);
  const tuft = (x, y, k, i) => `<path class="gr" transform="translate(${f(x)} ${f(y)}) scale(${f(k * 3)})" d="M0 0Q-1 -5 -4 -8M0 0Q0 -6 ${i % 2 ? 1 : -1} -10M0 0Q1 -5 4 -7"/>`;
  const one = ({ c, i, stage, s: { x, y, k } }) => { const h = 104 * k * (.95 + seed(i + 9) * .35);
    if (stage === OPEN) { const z = k * (.92 + seed(i + 9) * .16); return `<g transform="translate(${f(x - 60 * z)} ${f(y - G * z)}) scale(${z.toFixed(3)})"><use href="#fl-${c.id}"/></g>`; }
    return tuft(x, y, k, i) + (stage ? `<path class="gst" stroke-width="${f(k * 5)}" d="M${f(x)} ${f(y)}v${f(-h * .4)}"/>${leaf(x, y - h * .2, 1, k * .7)}${leaf(x, y - h * .28, -1, k * .7)}` + (stage === BUD ? `<g transform="translate(${f(x)} ${f(y - h * .4)}) scale(${f(k * 1.1 * 10) / 10})">${bud(c.id)}</g>` : '') : ''); };
  return `<svg class="meadow" viewBox="0 0 ${W} ${H}" role="img" aria-label="Meadow with ${open.length} of ${l.length} flowers open"><defs>${open.map(x => `<g id="fl-${x.c.id}">${grown(x.c.id, 0, false)}</g>`).join('')}</defs><path class="h1" d="M0 78Q70 44 150 66T340 52V${H}H0Z"/><path class="h2" d="M0 104Q110 74 210 94T340 86V${H}H0Z"/><path class="h3" d="M0 150Q90 128 190 142T340 134V${H}H0Z"/>${at.map(one).join('')}</svg>`;
}

/* The treat: a full study week, from Sunday to Friday, earns something the user has chosen. */
const weekOf = from => { const days = [0, 1, 2, 3, 4, 5, 6].map(i => tasksOn(U.addDays(from, i))).map((l, i) => ({ d: U.addDays(from, i), n: l.length, done: l.length > 0 && l.every(t => t.status === 'done') })).filter(x => x.n); return { from, days, full: days.length > 0 && days.every(x => x.done) }; };
/** The week whose treat is waiting: this one, or the last one if it was not taken yet. */
export const earned = () => { const w = U.weekStart(U.today()); return [w, U.addDays(w, -7)].map(weekOf).find(x => x.full && !S.grove.had[x.from]); };
function treat() {
  const w = weekOf(U.weekStart(U.today())), e = earned(), t = S.grove.treat.trim(), had = S.grove.had[w.from], n = w.days.filter(x => x.done).length;
  return `<section class="card gtreat"><div class="ch"><h2>Treat of the week</h2><button class="lk" ${A('g-treat')}>${icon('edit')}${t ? 'Change' : 'Choose'}</button></div>` + (e ? `<p class="kind">${t ? `It is yours: ${esc(t)}.` : 'You have earned a treat. What would you love?'}</p><button class="btn" ${A('g-had', e.from)}>${icon('check')}Enjoyed</button>`
    : had !== undefined ? `<p class="kind">Enjoyed this week${had ? ': ' + esc(had) : ''}. A new one starts on Sunday.</p>`
      : `<p>${t ? `<b>${esc(t)}</b>` : '<span class="soft">A movie night, a long bath, a cake by the sea. You choose.</span>'}</p>${w.days.length ? `<div class="gdays" role="img" aria-label="${n} of ${w.days.length} study days complete">${w.days.map(x => `<span class="${x.done ? 'on' : ''}">${icon(x.done ? 'check' : 'leaf')}<small>${U.fmt(x.d, { weekday: 'short' })}</small></span>`).join('')}</div><p class="soft sm">When every study day of the week is complete, it is yours. A session moved to another week does not count against you.</p>` : '<p class="soft sm">No study is planned this week. Rest is a treat too.</p>'}`) + '</section>';
}
on('g-treat', () => sheet('Your treat of the week', field('Something you look forward to', `<input name="t" maxlength="80" value="${esc(S.grove.treat)}" placeholder="Movie night">`), x => { S.grove.treat = x.t.trim(); save(); }));
on('g-had', from => { S.grove.had[from] = S.grove.treat.trim(); save(); });

const STATE = ['Not planted yet', 'Sprouting', 'In bud', 'In bloom'];
// The beds follow the study plan, so the first flowers to open are the first on the page.
const BEDS = [...GROUPS].sort((a, b) => COURSES.findIndex(c => c.group === a) - COURSES.findIndex(c => c.group === b));
// Flowers seen for the first time open before the eyes, also when the page is drawn again in that moment.
const fresh = new Map();
export function gardenPage() {
  const l = all(), n = l.filter(x => x.stage === OPEN).length, now = Date.now();
  for (const [id, t] of fresh) if (now - t > 2500) fresh.delete(id);
  l.forEach(x => { if (x.stage === OPEN && !S.grove.seen.includes(x.c.id) && !fresh.has(x.c.id)) fresh.set(x.c.id, now); });
  const next = l.filter(x => x.stage < OPEN).sort((a, b) => b.stage - a.stage || a.i - b.i)[0];
  return top('Study garden', n ? `${n} of ${l.length} flowers ${n === 1 ? 'is' : 'are'} open.` : `${l.length} seeds are waiting, one for each course.`, '', 'garden') +
  `<section class="card gild gmead">${meadow(l)}<div class="row sp"><p><span class="num big">${n}</span> <span class="soft">of ${l.length} in bloom</span></p>${next ? `<button class="lk" ${A('g-open', next.c.id)}>${icon('leaf')}Next to open</button>` : ''}</div>${bar(n / l.length)}<p class="soft sm" style="margin-top:12px">${n === l.length ? 'Every single course is in bloom. Look at what you have grown.' : 'Each finished session waters its flower. Half way through a course its organ grows from the stem, and when you have learnt it a flower opens on top. Nothing here ever wilts.'}</p></section>
  ${treat()}${BEDS.map(g => { const b = l.filter(x => x.c.group === g), k = b.filter(x => x.stage === OPEN).length; return `<section class="card gbed"><div class="ch"><h2 lang="fr" class="tone" style="--tc:${TONE[g]}">${g}</h2><span class="soft sm">${k} of ${b.length}</span></div><div class="gplots">${b.map(x => `<button class="gp s${x.stage} ${fresh.has(x.c.id) ? 'fresh' : ''}" ${A('g-open', x.c.id)} aria-label="${esc(x.c.title)}: ${STATE[x.stage]}">${plant(x.c.id, x)}<span lang="fr">${esc(x.c.title)}</span></button>`).join('')}</div></section>`; }).join('')}`;
}
export function afterDraw() { const n = COURSES.filter(c => course(c.id).status === 'done' && !S.grove.seen.includes(c.id)).map(c => c.id); if (n.length) { S.grove.seen.push(...n); save(); } }

on('g-open', id => { const g = growth(id), c = course(id), learn = S.tasks.filter(t => t.course === id && t.status !== 'done').map(t => t.date).sort()[0];
  const say = ['A seed, for now. It sprouts with the first session.', 'It has sprouted. Keep watering it, session by session.', 'Its organ has grown from the stem and the bud is ready. Finish the course and the flower opens.', `In bloom${c.studied ? ' since ' + U.short(c.studied) : ''}.`][g.stage] + (g.stage === OPEN ? g.gold ? ' You know it well, so a butterfly has settled on it.' : ' When you know it at 4 or 5 of 5, a butterfly comes.' : '');
  sheet(name(id), `<div class="gbig s${g.stage}">${plant(id, g)}</div><p>${say}</p><p class="soft">${g.water ? `Watered by ${g.water} finished session${g.water > 1 ? 's' : ''}.` : ''}${learn && learn >= U.today() ? ` Next session ${learn === U.today() ? 'today' : U.short(learn)}.` : ''}</p>`, null, { extra: `<a class="btn" href="#course-${id}">Open the course</a>` }); return false; });

/** A flower that has just opened, for the window or the message that follows a finished course. */
export const opened = id => `<div class="gnew">${plant(id, { stage: OPEN, water: 0, gold: false })}<p class="kind">A new flower has opened in your garden.</p></div>`;
/** One line in the study card of Home. */
export function gardenLine(d) {
  const e = earned(), id = [...new Set(tasksOn(d).filter(t => t.type === 'learn' && byId[t.course]).map(t => t.course))].sort((a, b) => isOpen(a) - isOpen(b))[0], n = COURSES.filter(c => course(c.id).status === 'done').length;
  if (!id && !e) return ''; const g = id && growth(id);
  return `<a class="gline" href="#garden">${id ? plant(id, g) : icon('leaf')}<span>${e ? `<b>Your treat is earned</b>${S.grove.treat ? esc(S.grove.treat) : 'Choose something lovely'}` : `<b lang="fr">${esc(byId[id].title)}</b>${['Its seed is in the garden', 'It has sprouted', 'Its bud is ready to open', 'In bloom'][g.stage]}${n ? `, ${n} of ${COURSES.length} open` : ''}`}</span>${icon('right')}</a>`;
}
export const studyCard = () => { const n = COURSES.filter(c => course(c.id).status === 'done').length; return `<a class="btn o s gbtn" href="#garden">${icon('leaf')}${n ? `My garden, ${n} in bloom` : 'My garden'}</a>`; };
