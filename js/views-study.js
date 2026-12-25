import * as U from './util.js';
import { still } from './alive.js';
import { S, save, course, tasksOn, timesOn, day } from './store.js';
import { icon } from './icons.js';
import { A, tick, bar, head, sheet, on, toast, field, opts, md, ask } from './ui.js';
import { buildPlan, learnMins, slotAt, TYPES, restReason, inRamadan } from './plan.js';
import { cheer, praise } from './words.js';
import { shelf, empty } from './motifs.js';
import * as Tr from './train.js';
import { isWork } from './train-work.js';
import { isOpen, opened, studyCard } from './views-garden.js';
import { COURSES, GROUPS, TONE, tone, byId, tomes, TOMES } from './courses.js';
const { esc } = U;
export const examNow = () => [...S.settings.exams].sort((a, b) => a.date < b.date ? -1 : 1).find(e => e.date >= U.today());
export const missed = () => S.tasks.filter(t => t.status !== 'done' && t.date < U.today());
const STATUS = { new: 'Not started', doing: 'In progress', done: 'Completed' };
export const title = t => t.course && byId[t.course] ? byId[t.course].title : t.title || TYPES[t.type];
// A course too long for one session is learnt in parts; say which one, so the second does not read as a repeat.
const typeLabel = t => {
  if (!t.course || !['learn', 'deepen'].includes(t.type)) return TYPES[t.type];
  const l = S.tasks.filter(x => x.course === t.course && x.type === t.type && x.exam === t.exam).sort((a, b) => a.date < b.date ? -1 : a.date > b.date ? 1 : a.slot - b.slot || a.n - b.n);
  return l.length > 1 ? `${TYPES[t.type]}, part ${l.indexOf(t) + 1} of ${l.length}` : TYPES[t.type];
};
const kind = t => ['learn', 'deepen'].includes(t.type) ? 'new' : ['recall', 'weekly', 'final'].includes(t.type) ? 'rev' : 'wri';
const tomeTag = id => tomes(id) ? `<span class="tome" lang="fr">${tomes(id)}</span>` : '';
// The suggested hours stand above the title. Work that no longer fits its session has none until one is chosen.
const hours = (t, o = {}) => { const h = timesOn(t.date)[t.id]; return h ? `<span class="hrs">${h[0]} to ${h[1]}</span>` : t.status === 'done' || o.quiet ? '' : '<span class="hrs">No set time</span>'; };
// A practice session opens on its question and the timer, or on its answer once done. The others open the course.
const name = t => isWork(t) ? t.status === 'done' ? `<a class="t" lang="fr" href="#train-work-${t.id}">${esc(title(t))}</a>` : `<button class="t" lang="fr" ${A('focus-on', t.id)}>${esc(title(t))}</button>` : t.course ? `<a class="t" lang="fr" href="#course-${t.course}">${esc(title(t))}</a>` : `<button class="t" ${A('task-info', t.id)}>${esc(title(t))}</button>`;
export const taskRow = (t, date) => `<div class="task ${t.status === 'done' ? 'done' : ''} ${tone(t.course) ? 'th' : ''}" ${tone(t.course) ? `style="--tc:${tone(t.course)}"` : ''}>${tick(t.status === 'done', 'task', t.id, title(t) + ' done')}<div>${date ? '' : hours(t)}${name(t)}<span class="m">${t.course || t.title ? `<span class="ty ${kind(t)}">${esc(typeLabel(t))}</span>` : ''}${tomeTag(t.course)}${date ? U.short(t.date) + ', ' : ''}${U.hm(t.actual ?? t.mins)}${t.list?.length ? `, ${t.list.length} courses` : ''}${t.type === 'mock' ? `, part ${t.part || 1}` : ''}</span></div><button class="ib" ${A('task-menu', t.id)} aria-label="Options for ${esc(title(t))}">${icon('more')}</button></div>`;

// A coming session, to be read and not ticked.
export const previewRow = t => `<div class="task pre ${tone(t.course) ? 'th' : ''}" ${tone(t.course) ? `style="--tc:${tone(t.course)}"` : ''}><div>${hours(t)}${name(t)}<span class="m">${t.course || t.title ? `<span class="ty ${kind(t)}">${esc(typeLabel(t))}</span>` : ''}${tomeTag(t.course)}${U.hm(t.mins)}</span></div></div>`;

export function replan(from, tasks = S.tasks) {
  const r = buildPlan({ courses: COURSES, settings: S.settings, events: S.events, tasks, progress: S.courses, from });
  S.tasks = r.tasks; S.unplaced = r.unplaced; S.planV = PLAN; save();
}
export const planFrom = () => U.today() > S.settings.studyStart ? U.today() : S.settings.studyStart;
// Raised when the order of courses changes: an existing plan is rebuilt once, from tomorrow at the earliest. Finished, moved and added sessions stay.
const PLAN = 3;
export function ensurePlan() {
  if (!examNow()) return;
  if (!S.tasks.length) return replan(planFrom());
  if (S.planV >= PLAN) return;
  const next = U.addDays(U.today(), 1); replan(next > S.settings.studyStart ? next : S.settings.studyStart);
}
export function redistribute() {
  const t = U.today(), before = S.tasks, moved = missed();
  // Unfinished work leaves its old date and goes back into the queue; finished work stays where it was done.
  const pinned = moved.filter(x => x.pinned || x.type === 'custom').map(x => ({ ...x, date: t, pinned: true }));
  replan(t, [...S.tasks.filter(x => !moved.includes(x)), ...pinned]);
  const n = S.unplaced.length;
  toast(n ? `Rearranged. ${n} course${n > 1 ? 's' : ''} need your decision in Study.` : 'Rearranged. Every course still fits.', () => { S.tasks = before; S.unplaced = []; save(); dispatchEvent(new Event('planner:draw')); });
}
export function progress(examId) {
  const main = S.settings.exams.findIndex(e => e.id === examId) > 0 ? 'deepen' : 'learn';
  const done = COURSES.filter(c => { if (main === 'learn') return course(c.id).status === 'done'; const l = S.tasks.filter(t => t.exam === examId && t.type === 'deepen' && t.course === c.id); return l.length && l.every(t => t.status === 'done'); });
  return { done, main };
}
let tab = 'plan', week = null, filt = 'all', q = '';
export function study() {
  const d = U.today(), ex = examNow(), p = progress(ex?.id), wait = [...new Set(S.tasks.filter(t => t.type === 'recall' && t.status !== 'done' && t.date <= U.addDays(d, 7) && course(t.course).status === 'done').map(t => t.course))], hard = COURSES.filter(c => course(c.id).flag);
  week ??= U.weekStart(d < S.settings.studyStart && ex ? S.settings.studyStart : d);
  const tabs = [['plan', 'Plan'], ['courses', 'Courses'], ['progress', 'Progress'], ['mocks', 'Training']];
  return head('Study library', ex ? `${esc(ex.name)} is on ${U.fmt(ex.date, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}, ${U.diff(d, ex.date)} days from today.` : 'Your exams are behind you. The course library stays here, and you can add study sessions whenever you like.', '', 'study') +
  `<section class="card gild lib"><div class="row sp wrap"><p><span class="num big">${p.done.length}</span> <span class="soft">of ${COURSES.length}</span><br><span class="soft">courses ${p.main === 'deepen' ? 'deepened' : 'completed'}</span></p><button class="btn o s" ${A('task-new', d)}>${icon('plus')}Add a session</button></div>${studyCard()}${shelf(COURSES.map(c => [c.title, TONE[c.group], p.done.includes(c) ? 2 : p.main === 'learn' && course(c.id).status === 'doing' ? 1 : 0]), `Library: ${p.done.length} of ${COURSES.length} books in colour`)}<div class="two"><p><span class="num">${wait.length}</span>to revise this week</p><p><span class="num">${hard.length}</span>flagged as difficult</p></div></section>
  ${S.unplaced.length ? `<div class="note"><div><b>${S.unplaced.length} course${S.unplaced.length > 1 ? 's do' : ' does'} not fit before the exam at this pace.</b><p>Nothing has been removed. ${S.unplaced.map(u => `<a lang="fr" href="#course-${u.course}">${esc(byId[u.course]?.title)}</a> (${U.hm(u.mins)})`).join(', ')}. You can open a rest day, lengthen sessions in Settings, or lower a course's priority.</p></div><button class="btn o s" ${A('go', 'settings')}>Study settings</button></div>` : ''}
  <div class="seg" style="margin-bottom:20px" role="group" aria-label="Study views">${tabs.map(([k, l]) => `<button class="chip" aria-pressed="${tab === k}" ${A('stab', k)}>${l}</button>`).join('')}</div>` + ({ plan, courses: courseList, progress: prog, mocks }[tab])();
}
// The week by theme: how the planned hours are shared.
function balance() {
  const by = {}; [0, 1, 2, 3, 4, 5, 6].forEach(i => tasksOn(U.addDays(week, i)).forEach(t => { const g = byId[t.course]?.group; if (g) by[g] = (by[g] || 0) + t.mins; }));
  const l = GROUPS.filter(g => by[g]), sum = U.sum(l.map(g => by[g])); if (!sum) return '';
  return `<section class="card" style="margin-bottom:14px"><h3>This week by theme</h3><div class="blc" aria-hidden="true">${l.map(g => `<i style="flex:${by[g]};background:${TONE[g]}"></i>`).join('')}</div><div class="lgd">${l.map(g => `<span class="tone" lang="fr" style="--tc:${TONE[g]}">${g} <b>${U.hm(by[g])}</b></span>`).join('')}</div></section>`;
}
function plan() {
  const miss = missed(), t = U.today();
  return `${miss.length ? `<section class="card" style="margin-bottom:20px"><div class="ch"><h2>Still open from earlier</h2><button class="btn s" ${A('redistribute')}>Spread it out</button></div>${miss.slice(0, 12).map(x => taskRow(x, true)).join('')}${miss.length > 12 ? `<p class="soft">And ${miss.length - 12} more.</p>` : ''}</section>` : ''}
  <div class="ch"><button class="ib" ${A('sweek', -7)} aria-label="Previous week">${icon('left')}</button><h2>${U.fmt(week, { day: 'numeric', month: 'short' })} to ${U.fmt(U.addDays(week, 6), { day: 'numeric', month: 'short' })}</h2><button class="ib" ${A('sweek', 7)} aria-label="Next week">${icon('right')}</button></div>
  <div class="row wrap" style="margin-bottom:14px"><a class="btn o s" href="#train-behind">${icon('leaf')}I'm behind</a></div>${balance()}<div class="stack">${[0, 1, 2, 3, 4, 5, 6].map(i => { const d = U.addDays(week, i), l = tasksOn(d), r = restReason(S.settings, S.events, d); const side = `<span class="soft sm">${r ? esc(r) : l.length ? U.hm(U.sum(l.map(x => x.mins))) : 'Nothing planned'}${inRamadan(S.settings, d) ? ', Ramadan rhythm' : ''}${d < t && l.length ? `, ${l.filter(x => x.status === 'done').length} of ${l.length} done` : ''}</span>`, name = `<h2>${U.fmt(d, { weekday: 'long', day: 'numeric' })}</h2>`; return d < t && l.length ? `<details class="card day" data-k="${d}"><summary>${name}<span class="row gap8" style="justify-content:end">${side}${icon('right').replace('class="i"', 'class="i ar2"')}</span></summary><div>${l.map(x => taskRow(x)).join('')}</div></details>` : `<section class="card ${d === t ? 'gild' : ''}"><div class="ch" ${l.length ? '' : 'style="margin:0"'}>${name}${side}</div>${l.map(x => taskRow(x)).join('')}</section>`; }).join('')}</div>`;
}
const dots = m => m ? `<span class="dots" role="img" aria-label="Mastery ${m} of 5">${'●'.repeat(m)}${'○'.repeat(5 - m)}</span>` : '';
const listRows = () => { const n = s => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
  return GROUPS.map(g => { const l = COURSES.filter(c => c.group === g && n(c.title).includes(n(q)) && (filt === 'all' || (filt === 'flag' ? course(c.id).flag : filt === 'ep' ? c.ep : course(c.id).status === filt))); return l.length ? `<section class="card"><div class="ch"><h2 lang="fr" class="tone" style="--tc:${TONE[g]}">${g}</h2><span class="soft sm">${l.length}</span></div>${l.map(c => { const x = course(c.id); return `<a class="crs" href="#course-${c.id}"><span class="t" lang="fr">${x.flag ? '<svg class="rib" viewBox="0 0 11 17" aria-hidden="true"><path d="M0 0h11v17l-5.5-4L0 17z"/></svg>' : ''}<b style="font-weight:550">${esc(c.title)}</b></span><span class="tag ${{ done: '', doing: 'g', new: 'n' }[x.status]}">${x.status === 'done' ? icon('check') : ''}${STATUS[x.status]}</span><span class="soft sm">${c.ep ? `Past paper ${c.ep}` : 'Priority ' + (x.tier || c.tier) + ' of 3'}${tomes(c.id) ? ', <span lang="fr">' + tomes(c.id) + '</span>' : ''}${ready?.has(c.id) ? ', page ready' : ''}${x.studied ? ', studied ' + U.short(x.studied) : ''}${x.flag ? ', difficult' : ''}</span>${dots(x.mastery)}</a>`; }).join('')}</section>` : ''; }).join('') || empty('No course matches.', 'page'); };
function courseList() { return `<div class="row wrap" style="margin-bottom:16px"><input id="cq" data-i="cq" style="max-width:320px" type="search" placeholder="Search a course" aria-label="Search a course" value="${esc(q)}"><div class="chips">${[['all', 'All'], ['new', 'Not started'], ['doing', 'In progress'], ['done', 'Completed'], ['flag', 'Difficult'], ['ep', 'Past papers']].map(([k, l]) => `<button class="chip" aria-pressed="${filt === k}" ${A('sfilt', k)}>${l}</button>`).join('')}</div></div><div class="g half" id="clist">${listRows()}</div>`; }
function prog() {
  const d = U.today(), next = S.tasks.filter(t => ['recall', 'weekly'].includes(t.type) && t.status !== 'done' && t.date >= d).slice().sort((a, b) => a.date < b.date ? -1 : 1).slice(0, 8), hard = COURSES.filter(c => course(c.id).flag || (course(c.id).mastery && course(c.id).mastery <= 2));
  return `<div class="g half"><section class="card"><div class="ch"><h2>By theme</h2></div>${GROUPS.map(g => { const l = COURSES.filter(c => c.group === g), n = l.filter(c => course(c.id).status === 'done').length; return `<div style="margin-bottom:14px"><div class="row sp"><span lang="fr" class="tone" style="--tc:${TONE[g]}">${g}</span><span class="soft sm">${n} of ${l.length}</span></div><div style="--prog:${TONE[g]}">${bar(n / l.length)}</div></div>`; }).join('')}</section>
  <div class="stack"><section class="card"><div class="ch"><h2>Next exam</h2></div>${[examNow()].filter(Boolean).map(e => `<div class="task" style="grid-template-columns:1fr auto"><span><span class="t">${esc(e.name)}</span><span class="m">${U.short(e.date)}</span></span><span class="num" style="font-size:30px">${U.diff(d, e.date) ? U.diff(d, e.date) + (U.diff(d, e.date) === 1 ? ' day' : ' days') : 'Today'}</span></div>`).join('') || '<p class="soft">Your exams are behind you.</p>'}</section>
  <section class="card"><div class="ch"><h2>Difficult topics</h2></div>${hard.map(c => `<a class="crs" href="#course-${c.id}"><span class="t" lang="fr">${esc(c.title)}</span>${dots(course(c.id).mastery)}</a>`).join('') || empty('Flag a course and it appears here, with more frequent revision.', 'page')}</section></div>
  <section class="card"><div class="ch"><h2>Next revisions</h2></div>${next.map(t => taskRow(t, true)).join('') || empty('None planned yet.')}</section>
  <section class="card"><div class="ch"><h2>Mock results</h2><button class="lk" ${A('stab', 'mocks')}>Open</button></div>${S.mocks.length ? mockBars() : empty('Your first mock is in the plan. Record its mark afterwards.', 'page')}</section></div>`;
}
const mockBars = () => `<div class="trend">${S.mocks.slice(-8).map(m => `<span><i style="height:${m.score / m.outOf * 100}%"></i>${m.score}/${m.outOf}</span>`).join('')}</div>`;
function mocks() {
  const plan = S.tasks.filter(t => t.type === 'mock' && (t.part || 1) === 1);
  return `${Tr.hub()}<div class="g half"><section class="card"><div class="ch"><h2>Planned mocks</h2><a href="#train-mocks">Choose a paper</a></div>${plan.map(t => taskRow(t, true)).join('') || '<p class="soft">None planned.</p>'}<p class="soft sm" style="margin-top:12px">Written paper for the Board: 3 hours, six questions, about 30 minutes each. Assistanat day 1: 3 hours, two long questions. Each mock keeps one hour for correction.</p></section>
  <section class="card"><div class="ch"><h2>Results</h2><button class="btn s" ${A('mock-new')}>Record a result</button></div>${S.mocks.length ? mockBars() + S.mocks.slice().reverse().map(m => `<div class="task" style="grid-template-columns:1fr auto auto"><span><span class="t">${esc(m.name)}</span><span class="m">${U.short(m.date)}${m.note ? ', ' + esc(m.note) : ''}</span></span><b>${m.score}/${m.outOf}</b><button class="ib" ${A('mock-del', m.id)} aria-label="Delete result">${icon('trash')}</button></div>`).join('') : empty('No results yet.', 'page')}</section>
</div>`;
}
const cache = {}; let ready = null;
fetch('data/courses/index.json').then(r => r.json()).then(l => { ready = new Set(l); if (location.hash === '#study') dispatchEvent(new Event('planner:draw')); }).catch(() => {});
export function courseBody(id) {
  if (cache[id] === undefined) { cache[id] = null; fetch(`data/courses/${id}.md`).then(r => r.ok ? r.text() : '').then(t => { cache[id] = t.trimStart().startsWith('## ') ? md(t) : false; }).catch(() => { cache[id] = undefined; }).finally(() => { if ((['#course-' + id, '#read-' + id, '#focus'].includes(location.hash) || location.hash.startsWith('#train-work-')) && cache[id] !== undefined) dispatchEvent(new Event('planner:draw')); }); }
  return cache[id];
}
export function coursePage(id) {
  const c = byId[id]; if (!c) return head('Course not found', '', '<a class="btn o" href="#study">Back to Study</a>');
  const x = course(id), sess = S.tasks.filter(t => t.course === id).sort((a, b) => a.date < b.date ? -1 : 1), body = courseBody(id);
  return `<a class="lk" href="#study">${icon('left')}Study</a>` + head(`<span lang="fr">${esc(c.title)}</span>`, `<span lang="fr" class="tone" style="--tc:${tone(id)}">${c.group}</span>${c.ep ? `. Appeared in the ${c.ep} papers.` : ''}${tomes(id) ? ` <span class="tome" lang="fr">${tomes(id)}</span>` : ''}`) +
  `<div class="g lay" style="grid-template-columns:minmax(0,1fr) 300px;align-items:start"><div class="stack">${body ? `<a class="btn" style="justify-self:start" href="#read-${id}">${icon('study')}${x.place?.i ? `Continue reading${x.place.s ? ': ' + esc(x.place.s) : ''}` : 'Open the reading view'}</a>` : ''}${Tr.courseLinks(id)}<nav class="jump" aria-label="Sections of this course"><button class="chip only-s" ${A('jump', 'track')}>My tracking</button>${body ? body.toc.map((h, i) => `<button class="chip" lang="fr" ${A('jump', 's' + (i + 1))}>${esc(h)}</button>`).join('') : ''}</nav>${c.tomes.length ? `<section class="card" lang="fr"><h2>À lire dans mes tomes</h2>${c.tomes.map(n => `<p class="rd"><span class="tome">Tome ${n}</span>${esc(TOMES[id][n])}</p>`).join('')}</section>` : ''}<article class="card md" lang="fr" style="max-width:none">${body ? body.html : body === false ? '<h2>Cours en préparation</h2><p lang="en">The researched page for this course has not been written yet. It will appear here by itself. You can already track it, plan revisions and keep your own notes.</p>' : '<p class="soft">…</p>'}</article></div>
  <aside class="stack" id="track" style="order:0"><section class="card stack"><h2>My tracking</h2><div class="chips" role="group" aria-label="Status">${Object.entries(STATUS).map(([k, l]) => `<button class="chip" aria-pressed="${x.status === k}" ${A('cstatus', id + ',' + k)}>${l}</button>`).join('')}</div>
  ${field('Date studied', `<input type="date" id="cd" data-i="cdate" data-p="${id}" value="${x.studied}">`)}
  <div class="en"><p class="soft sm" style="margin-bottom:6px">Mastery</p><div class="row gap8">${[1, 2, 3, 4, 5].map(n => `<button aria-pressed="${x.mastery >= n}" ${A('mastery', id + ',' + n)} aria-label="Mastery ${n} of 5">${n}</button>`).join('')}</div></div>
  <button class="chip" style="justify-self:start" aria-pressed="${x.flag}" ${A('cflag', id)}>${x.flag ? 'Flagged as difficult' : 'Flag as difficult'}</button>
  ${field('Priority in the plan', `<select id="ct" data-i="ctier" data-p="${id}">${opts([[1, '1, focused (1 h)'], [2, '2, standard (2 h)'], [3, '3, major (3 h)']], x.tier || c.tier)}</select>`)}${c.tomes.length > 1 ? `<p class="soft sm">${c.tomes.length} volumes to read, so the plan aims for ${U.hm(learnMins(c, x.tier || c.tier))}.</p>` : ''}
  ${x.skip ? `<p class="soft sm">Set aside for one exam. <a href="#train-behind">Bring it back</a></p>` : ''}<button class="btn o s" ${A('rev-new', id)}>Schedule a revision</button></section>
  <section class="card"><div class="ch"><h2>My notes</h2></div><textarea id="cn" data-i="cnotes" data-p="${id}" style="min-height:140px" aria-label="My notes on this course">${esc(x.notes)}</textarea></section>
  <section class="card"><div class="ch"><h2>In my plan</h2></div>${sess.slice(0, 14).map(t => `<div class="task" style="grid-template-columns:auto 1fr">${tick(t.status === 'done', 'task', t.id, 'Done')}<span><span class="t">${typeLabel(t)}</span><span class="m">${U.short(t.date)}, ${timesOn(t.date)[t.id]?.join(' to ') || U.hm(t.mins)}</span></span></div>`).join('') || '<p class="soft">Not scheduled yet.</p>'}</section></aside></div>`;
}
const setC = (id, o) => { S.courses[id] = { ...course(id), ...o }; save(); };
const find = id => S.tasks.find(t => t.id === id);
on('jump', id => { const e = document.getElementById(id); e?.scrollIntoView({ behavior: still() ? 'auto' : 'smooth', block: 'start' }); return false; });
on('stab', k => { tab = k; }); on('sfilt', k => { filt = k; }); on('sweek', n => { week = U.addDays(week, +n); });
on('redistribute', redistribute);
// Marks one task and brings its course up to date.
function mark(t, done) {
  t.status = done ? 'done' : 'todo'; if (!done) delete t.actual;
  if (t.course && t.type === 'learn') {
    const l = S.tasks.filter(x => x.course === t.course && x.type === 'learn'), n = l.filter(x => x.status === 'done').length;
    setC(t.course, n === l.length ? { status: 'done', studied: U.today() } : { status: n ? 'doing' : 'new', ...(n ? {} : { studied: '' }) });
  }
  save();
}
const dayDone = t => { const l = tasksOn(U.today()); return l.length > 1 && l.includes(t) && l.every(x => x.status === 'done'); };
// One tap for a whole session, whatever it holds.
on('ses-done', a => {
  const [d, slot] = a.split(','), l = tasksOn(d).filter(t => t.slot === +slot && t.status !== 'done'); if (!l.length) return; const was = structuredClone(S.courses), before = l.filter(t => t.course && !isOpen(t.course)).map(t => t.course);
  l.forEach(t => mark(t, true)); const bloom = before.find(isOpen); toast(bloom ? `${byId[bloom].title} is in bloom in your garden.` : S.settings.kind ? praise(dayDone(l[0]) ? 'studyday' : l.some(t => ['learn', 'deepen'].includes(t.type)) ? 'study' : 'recall') : 'Session done', () => { l.forEach(t => { t.status = 'todo'; delete t.actual; }); S.courses = was; save(); dispatchEvent(new Event('planner:draw')); });
});
on('task', id => {
  const t = find(id); if (!t) return; const was = isOpen(t.course); mark(t, t.status !== 'done');
  if (t.status === 'done') { cheer(dayDone(t) ? 'studyday' : ['recall', 'weekly', 'final', 'oral', 'mcq'].includes(t.type) ? 'recall' : ['written', 'long', 'case', 'mock'].includes(t.type) ? 'hard' : 'study'); }
  if (t.status === 'done' && ['learn', 'recall', 'deepen'].includes(t.type) && !S.tasks.some(x => x !== t && x.course === t.course && x.type === t.type && x.date === t.date && x.status !== 'done')) rate(t.course, !was && isOpen(t.course));
});
const rate = (id, bloom) => sheet('How well do you know it now?', `${bloom ? opened(id) : S.settings.kind ? `<p class="kind">${praise('study')}</p>` : ''}<p class="soft" lang="fr">${esc(byId[id].title)}</p><p>1 means I need to see it again soon. 5 means I could present it tomorrow. Your answer sets how often it returns.</p><div class="en row gap8">${[1, 2, 3, 4, 5].map(n => `<button type="button" ${A('mastery', id + ',' + n + ',close')} aria-pressed="${course(id).mastery === n}">${n}</button>`).join('')}</div>`, null, { extra: `<button type="button" class="lk" ${A('close')}>Not now</button>` });
on('close', () => document.getElementById('dlg').close());
on('mastery', a => { const [id, n, c] = a.split(','); setC(id, { mastery: +n }); if (c) document.getElementById('dlg').close(); refit(); });
// Mastery or difficulty changed: only future days are rearranged, today stays as it is.
const refit = () => { if (examNow()) replan(U.addDays(U.today(), 1) > S.settings.studyStart ? U.addDays(U.today(), 1) : S.settings.studyStart); };
on('cflag', id => { setC(id, { flag: !course(id).flag }); refit(); });
on('cstatus', a => { const [id, k] = a.split(','); setC(id, { status: k, studied: k === 'done' ? course(id).studied || U.today() : k === 'new' ? '' : course(id).studied }); refit(); });
const dateField = v => field('Date', `<input type="date" name="date" required value="${v}">`);
on('rev-new', id => sheet('Schedule a revision', dateField(U.addDays(U.today(), 1)) + field('Minutes', '<input type="number" name="mins" min="10" max="360" value="30" required>'), f => { if (!U.isDate(f.date)) return 'Choose a date.'; add({ date: f.date, type: 'recall', mins: +f.mins, course: id }); toast('Revision added for ' + U.short(f.date)); }));
const add = t => { S.tasks.push({ id: 'u' + U.uid(), slot: 0, n: 999, status: 'todo', pinned: true, exam: examNow()?.id || '', course: '', ...t }); save(); };
on('task-new', d => sheet('Add a study session', field('What', `<select name="course"><option value="">Something else</option>${opts(COURSES.map(c => [c.id, c.title]), '')}</select>`) + field('Title, if something else', '<input name="title" maxlength="100">') + field('Type', `<select name="type">${opts(Object.entries(TYPES).filter(([k]) => !['learn', 'deepen', 'final', 'mock', 'weekly'].includes(k)), 'custom')}</select>`) + dateField(d || U.today()) + field('Session', `<select name="slot">${opts([[0, 'First'], [1, 'Second'], [2, 'Third']], 0)}</select>`) + field('Minutes', '<input type="number" name="mins" min="10" max="360" value="60" required>'), f => { if (!f.course && !f.title.trim()) return 'Choose a course or type a title.'; if (!U.isDate(f.date)) return 'Choose a date.'; add({ ...f, slot: +f.slot, mins: +f.mins, title: f.title.trim() }); }));
on('task-info', id => { const t = find(id); if (!t) return; sheet(esc(title(t)), t.list?.length ? `<p class="soft">Courses to go through:</p><div>${t.list.map(c => `<a class="crs" lang="fr" href="#course-${c}">${esc(byId[c]?.title)}</a>`).join('')}</div>${t.type === 'final' ? '<a class="btn" href="#train-sums">Open the one-page summaries</a>' : ''}` : t.type === 'mock' ? '<p>Parts one and two together make a three-hour paper followed by one hour of correction. Write by hand, without notes.</p><a class="btn" href="#train-mocks">Choose a paper</a>' : `<p>${U.hm(t.mins)}</p>`); });
on('task-menu', id => { const t = find(id); if (!t) return; const was = timesOn(t.date)[id]?.[0] || '', over = d => U.sum(tasksOn(d).filter(x => x.id !== id).map(x => x.mins)) + t.mins;
  sheet(esc(title(t)), dateField(t.date) + field('Starts at', `<input type="time" name="at" value="${was}">`) + '<p class="soft sm">Only a suggestion. Choose the hour you prefer, or empty it to return to the suggested one.</p>' + field('Minutes planned', `<input type="number" name="mins" min="10" max="360" value="${t.mins}">`) + field('Minutes really studied, once done', `<input type="number" name="actual" min="0" max="600" value="${t.actual ?? ''}" placeholder="Same as planned">`), f => {
    if (!U.isDate(f.date)) return 'Choose a date.';
    if (f.date !== t.date) { t.pinned = true; t.date = f.date; if (f.at === was) delete t.at; const n = over(f.date); toast(n > 400 ? `Moved. ${U.short(f.date)} now holds ${U.hm(n)}.` : 'Moved to ' + U.short(f.date)); }
    if (!f.at) delete t.at; else if (f.at !== was) { t.at = f.at; t.slot = slotAt(S.settings, t.date, f.at); t.pinned = true; }
    t.mins = U.clamp(+f.mins || t.mins, 5, 600); if (f.actual !== '') { t.actual = +f.actual; t.status = 'done'; } save();
  }, { extra: `<button type="button" class="btn o" ${A('focus-on', id)}>${isWork(t) ? 'Open the question and timer' : 'Focus on this'}</button>${t.pinned ? `<button type="button" class="btn q" ${A('task-del', id)}>Remove</button>` : `<button type="button" class="btn o" ${A('task-later', id)}>Find me another day</button>`}` }); });
on('task-del', id => { const b = S.tasks; S.tasks = S.tasks.filter(t => t.id !== id); save(); document.getElementById('dlg').close(); toast('Session removed', () => { S.tasks = b; save(); dispatchEvent(new Event('planner:draw')); }); });
on('task-later', id => { const t = find(id); S.tasks = S.tasks.filter(x => x !== t); const from = U.addDays(t.date > U.today() ? t.date : U.today(), 1); replan(from > S.settings.studyStart ? from : S.settings.studyStart); document.getElementById('dlg').close(); const n = S.tasks.filter(x => x.course === t.course && x.type === t.type && x.status !== 'done' && x.date >= from).map(x => x.date).sort()[0]; toast(n && t.course ? 'Moved to ' + U.short(n) : 'The following days were rearranged.'); });
on('mock-new', () => sheet('Record a mock result', field('Name', '<input name="name" required maxlength="80" value="Mock examination">') + dateField(U.today()) + `<div class="row">${field('Mark', '<input name="score" type="number" step="0.25" min="0" required>')}${field('Out of', '<input name="outOf" type="number" min="1" value="20" required>')}</div>` + field('What to work on', '<input name="note" maxlength="200">'), f => { if (+f.score > +f.outOf) return 'The mark is higher than the maximum.'; S.mocks.push({ id: U.uid(), ...f, score: +f.score, outOf: +f.outOf }); S.mocks.sort((a, b) => a.date < b.date ? -1 : 1); save(); }));
on('mock-del', id => { const b = S.mocks; S.mocks = b.filter(m => m.id !== id); save(); toast('Result deleted', () => { S.mocks = b; save(); dispatchEvent(new Event('planner:draw')); }); });
export const afterDraw = () => {};
export const inputs = {
  cq: (_, v) => { q = v; document.getElementById('clist').innerHTML = listRows(); },
  cdate: (id, v) => setC(id, { studied: U.isDate(v) ? v : '' }), cnotes: (id, v) => setC(id, { notes: v }), ctier: (id, v) => { setC(id, { tier: +v }); refit(); },
};
