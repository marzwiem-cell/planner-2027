// "I'm behind": shows what a rearranged plan would look like before anything changes, and what it costs.
import * as U from './util.js';
import { S, save, course } from './store.js';
import { A, on, head, toast } from './ui.js';
import { icon } from './icons.js';
import { buildPlan } from './plan.js';
import { COURSES, byId } from './courses.js';
import { examNow } from './views-study.js';
const { esc } = U, PRACTICE = ['written', 'long', 'oral', 'case', 'mcq'];
let from = 0, light = null, memo = '';   // from: 0 today, 1 tomorrow. light: course id -> 'short' | 'aside'
const start = () => U.addDays(U.today(), from), tier = id => course(id).tier || byId[id].tier;
const openBefore = d => S.tasks.filter(t => t.status !== 'done' && t.date < d);
const progressWith = l => { const p = { ...S.courses }; for (const id in l) p[id] = { ...course(id), ...(l[id] === 'short' ? { tier: Math.max(1, tier(id) - 1) } : { skip: examNow().id }) }; return p; };
export function simulate(l, d = start()) {
  const old = openBefore(d), keep = old.filter(t => t.pinned || t.type === 'custom').map(t => ({ ...t, date: d, pinned: true }));
  return buildPlan({ courses: COURSES, settings: S.settings, events: S.events, tasks: [...S.tasks.filter(t => !old.includes(t)), ...keep], progress: progressWith(l), from: d });
}
const short = r => r.unplaced.filter(u => u.phase === examNow().id);
// Suggests as little as possible: shorten first, set aside only if that is not enough. Past-paper and flagged courses are never touched.
export function suggest(d = start()) {
  const l = {}, can = COURSES.filter(c => !c.ep && !course(c.id).flag && course(c.id).status === 'new' && !course(c.id).skip).reverse(); if (!short(simulate(l, d)).length) return l;
  const steps = [...can.filter(c => tier(c.id) === 3).map(c => [c.id, 'short']), ...can.filter(c => tier(c.id) === 2).map(c => [c.id, 'short']), ...can.slice().sort((a, b) => tier(a.id) - tier(b.id)).map(c => [c.id, 'aside'])];
  for (const [id, k] of steps) { l[id] = k; if (!short(simulate(l, d)).length) break; }
  // Give back every change that turns out not to be needed.
  for (const id of Object.keys(l)) { const t = { ...l }; delete t[id]; if (!short(simulate(t, d)).length) delete l[id]; }
  return l;
}
const mins = (l, ex, d) => U.sum(l.filter(t => t.status !== 'done' && t.exam === ex && PRACTICE.includes(t.type) && t.date >= d).map(t => t.mins));
export function behindPage() {
  const ex = examNow(), back = `<a class="lk" href="#study">${icon('left')}Study</a>`; if (!ex) return back + head('Your exams are behind you', 'There is nothing to catch up on.');
  const d = start(), k = d + JSON.stringify([S.tasks.length, S.settings.exams, S.settings.sessions]); if (memo !== k) { memo = k; light = suggest(d); }
  const r = simulate(light), miss = openBefore(d), left = short(r), was = mins(S.tasks, ex.id, '2000'), now = mins(r.tasks, ex.id, d), learn = r.tasks.filter(t => t.exam === ex.id && ['learn', 'deepen'].includes(t.type) && t.date >= d && t.status !== 'done'), last = learn.map(t => t.date).sort().at(-1);
  const changed = Object.keys(light), aside = COURSES.filter(c => course(c.id).skip === ex.id), per = {}; r.tasks.forEach(t => { if (t.date >= d) per[t.date] = (per[t.date] || 0) + t.mins; }); const max = Math.max(0, ...Object.values(per)), lost = was - now;
  const choice = c => `<div class="lgh"><span lang="fr">${esc(c.title)}</span><div class="seg" role="group" aria-label="${esc(c.title)}">${[['', 'Full'], ...(tier(c.id) > 1 ? [['short', 'Shorter']] : []), ['aside', 'After']].map(([v, l]) => `<button class="chip" aria-pressed="${(light[c.id] || '') === v}" ${A('light', c.id + ',' + v)}>${l}</button>`).join('')}</div></div>`;
  const others = COURSES.filter(c => course(c.id).status === 'new' && !course(c.id).skip && !changed.includes(c.id));
  return back + head('Let us rearrange, gently', 'Nothing changes until you accept. Being behind is part of every long plan.') + `<div class="g half"><section class="card stack gild"><h2>Where you are</h2>
  <p>${miss.length ? `<b>${U.hm(U.sum(miss.map(t => t.mins)))}</b> of study is still open.` : 'Nothing is open from earlier days.'} ${esc(ex.name)} is in <b>${U.diff(U.today(), ex.date)} days</b>.</p><h3>Start again</h3><div class="chips">${[['Today', 0], ['Tomorrow, today is for rest', 1]].map(([l, n]) => `<button class="chip" aria-pressed="${from === n}" ${A('behind-from', n)}>${l}</button>`).join('')}</div>
  <h3>The honest picture</h3><ul class="plain">${left.length ? `<li><b>${left.length === 1 ? '1 course does' : left.length + ' courses do'} not fit</b> before the exam: <span lang="fr">${left.map(u => esc(byId[u.course].title)).join(', ')}</span>. Choose some courses to lighten below, or open one more half day in Settings.</li>` : `<li><b>${changed.length ? 'With the changes below, everything else fits.' : 'Every course still fits.'}</b>${last ? ` The last one ends on ${U.short(last)}, ${U.diff(last, ex.date)} days before the exam.` : ''}</li>`}<li>No day goes above ${U.hm(max)} of study, and your rest days stay free.</li>${lost >= 60 ? `<li>The price is about <b>${U.hm(lost)} less practice</b> with written answers, orals and cases.</li>` : '<li>Your practice time stays about the same.</li>'}</ul>
  <button class="btn" ${A('behind-go')}>Rearrange my plan</button></section>
  <div class="stack"><section class="card"><div class="ch"><h2>What to lighten</h2></div>${changed.length ? `<p class="soft" style="margin-bottom:6px">My suggestion, as small as I could make it. I never suggest a past-paper subject.</p>${changed.map(id => choice(byId[id])).join('')}` : '<p class="soft">Nothing needs to go. You can still lighten a course yourself.</p>'}${others.length ? `<details class="tmiss"><summary><span>Choose courses yourself</span></summary>${others.map(choice).join('')}</details>` : ''}<p class="soft sm" style="margin-top:12px"><b>Shorter</b> takes one hour off the course. <b>After</b> sets it aside until ${esc(ex.name)} is over.</p></section>
  ${aside.length ? `<section class="card"><div class="ch"><h2>Set aside for now</h2></div>${aside.map(c => `<div class="row sp" style="padding:6px 0"><a lang="fr" href="#course-${c.id}">${esc(c.title)}</a><button class="lk" ${A('aside-back', c.id)}>Bring it back</button></div>`).join('')}</section>` : ''}</div></div>`;
}
on('behind-from', n => { from = +n; });
on('light', a => { const [id, v] = a.split(','); if (v) light[id] = v; else delete light[id]; });
const undoable = (msg, fn) => { const was = structuredClone([S.tasks, S.courses, S.unplaced]); fn(); save(); memo = ''; toast(msg, () => { [S.tasks, S.courses, S.unplaced] = was; memo = ''; save(); dispatchEvent(new Event('planner:draw')); }); };
on('behind-go', () => { const l = { ...light }, r = simulate(l); undoable(r.unplaced.length ? 'Rearranged. Some courses still need your decision in Study.' : 'Rearranged. One day at a time.', () => { const p = progressWith(l); S.tasks = r.tasks; S.unplaced = r.unplaced; S.courses = p; }); light = null; location.hash = 'study'; });
on('aside-back', id => undoable('It is back in your plan', () => { S.courses[id] = { ...course(id), skip: '' }; const d = U.addDays(U.today(), 1), r = buildPlan({ courses: COURSES, settings: S.settings, events: S.events, tasks: S.tasks, progress: S.courses, from: d }); S.tasks = r.tasks; S.unplaced = r.unplaced; }));
