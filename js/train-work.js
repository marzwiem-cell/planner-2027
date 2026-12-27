// What to work on in a planned practice session: shown beside the timer, with its answer once the writing is over.
import * as U from './util.js';
import { S, save, day } from './store.js';
import { A, on, head, md } from './ui.js';
import { icon } from './icons.js';
import { byId } from './courses.js';
import { DATA, PAPERS, allCases, inline, loaded, sources } from './train-data.js';
import { mark } from './train-mock.js';
import { OUTLINE } from './train-oral.js';
import { courseBody } from './views-study.js';
const { esc } = U, find = id => S.tasks.find(t => t.id === id), PRACTICE = ['written', 'long', 'case', 'oral', 'mcq'];
export const isWork = t => !!t && PRACTICE.includes(t.type) && !!byId[t.course];
const writes = t => t.type === 'written' || t.type === 'long', essential = x => x.startsWith('!'), text = x => essential(x) ? x.slice(1) : x;
// The questions of a course, best first: written for this length of answer, about this course above all, real before practice.
function choices(t) {
  if (t.type === 'case') return allCases().filter(c => c.course === t.course).sort((a, b) => !!b.real - !!a.real).map(c => ({ k: c.id, c }));
  const fits = p => t.type === 'written' ? p.exam === 'board' : p.exam !== 'board', l = PAPERS.flatMap(p => p.qs.map((q, n) => ({ k: `${p.id}.${n}`, p, q, at: q.course.indexOf(t.course) }))).filter(x => x.at >= 0 && x.q.plan);
  const cost = x => (fits(x.p) ? 0 : 4) + (x.at ? 2 : 0) + (x.p.kind === 'annale' ? 0 : 1); return l.sort((a, b) => cost(a) - cost(b));
}
// The one kept with the session, or the one least used by the other sessions of the same kind.
function chosen(t) {
  const l = choices(t), kept = l.find(x => x.k === t.q); if (kept) return kept;
  const used = x => S.tasks.filter(o => o !== t && o.course === t.course && o.q === x.k).length, low = Math.min(...l.map(used)); return l.find(x => used(x) === low);
}
export const keep = t => { if (isWork(t) && (writes(t) || t.type === 'case')) { const x = chosen(t); if (x) t.q = x.k; } };
export const hasAnswer = t => isWork(t) && (writes(t) || t.type === 'case') && !!chosen(t);
// Short questions: those written on the course page for the oral, or the memory cards.
function quick(t) {
  const b = t.type === 'oral' && courseBody(t.course), part = b && b.html.split(/<h2[^>]*>/).find(x => /^Questions d(’|'|&#39;|&#x27;)oral/.test(x)), l = part ? [...part.matchAll(/<details><summary>(.*?)<\/summary>(.*?)<\/details>/gs)].map(m => [m[1], m[2]]) : [];
  return l.length ? l : (DATA[t.course]?.cards || []).map(c => [inline(c.q), c.a.map(x => `<p>${inline(x)}</p>`).join('')]);
}
// The course page is read on its first opening. Without a connection it may never come, so the cards take over after a moment.
let asked = 0;
const pending = t => { if (t.type !== 'oral' || courseBody(t.course) !== null) return false; if (!asked) { asked = Date.now(); setTimeout(() => dispatchEvent(new Event('planner:draw')), 3000); } return Date.now() - asked < 2900; };
const open = new Set();
on('pw-open', k => { open[open.has(k) ? 'delete' : 'add'](k); });
on('pw-next', id => { const t = find(id), l = t && choices(t); if (!l?.length) return; t.q = l[(l.indexOf(l.find(x => x.k === chosen(t).k)) + 1) % l.length].k; save(); });
const from = x => x.p.kind === 'annale' ? `Real exam question, <span lang="fr">${esc(x.p.title)}</span>` : `Practice question, written for you (${esc(x.p.title)})`;
const vignette = c => (c.doc || [c.q]).map(x => `<p>${inline(x)}</p>`).join('');
const HOW = {
  written: x => x.p.exam === 'board' ? 'Write by hand, without notes. At the Board you have about 30 minutes for each question.' : 'This one comes from a longer paper. In 30 minutes, write a complete outline with the essential figures.',
  long: x => x.p.exam === 'board' ? 'Write by hand, without notes. This one is a shorter Board question, so develop every part fully.' : 'Write by hand, without notes, with an introduction and a clear outline.',
  case: () => 'Prepare it on paper for 20 minutes, then present it aloud in 10.',
  oral: () => 'Answer aloud first, then open the answer.',
  mcq: () => 'The planner has no multiple-choice questions yet, so these are quick questions on the course. Answer each one, then open it.',
};
const wait = '<section class="card pwq"><p class="soft">Opening your question.</p></section>';
// Beside the timer. `live` is true once the session has begun: the question no longer changes.
export function workCard(t, live) {
  if (!isWork(t)) return '';
  if (writes(t) || t.type === 'case') {
    const x = chosen(t); if (!x) return loaded ? '' : wait; const many = !live && choices(t).length > 1;
    return `<section class="card pwq"><p class="soft sm">${x.c ? x.c.real ? 'Real exam case' : 'Practice case, invented patient' : from(x)}</p><div class="pwqt" lang="fr">${x.c ? vignette(x.c) : `<p>${inline(x.q.q)}</p>`}</div><p class="soft sm">${HOW[t.type](x)}</p>${x.c ? fold(t.id + '/outline', 'My outline', `<ol class="outl">${OUTLINE.map(o => `<li>${o}</li>`).join('')}</ol>`) : ''}${many ? `<button class="lk" ${A('pw-next', t.id)}>${x.c ? 'Another case' : 'Another question'}</button>` : ''}</section>`;
  }
  if (pending(t)) return wait; const l = quick(t); if (!l.length) return loaded ? '' : wait;
  return `<section class="card pwq"><p class="soft sm">${HOW[t.type]()}</p>${l.map(([q, a], i) => fold(`${t.id}/${i}`, q, a)).join('')}</section>`;
}
const fold = (k, q, a) => `<div class="pwf" lang="fr"><button aria-expanded="${open.has(k)}" ${A('pw-open', k)}><span>${q}</span>${icon('right')}</button>${open.has(k) ? `<div class="pwa">${a}</div>` : ''}</div>`;
export const workTitle = id => byId[find(id)?.course]?.title || 'Practice session';
/* After writing: the question again with its answer, to tick what was there. */
export function workPage(id) {
  const t = find(id), back = `<a class="lk" href="#study">${icon('left')}Study</a>`; if (!isWork(t)) return back + head('Session not found');
  const top = back + head(`<span lang="fr">${esc(byId[t.course].title)}</span>`, { written: 'Timed written answer', long: 'Long written answer', case: 'Clinical case', oral: 'Oral questions', mcq: 'Quick questions' }[t.type]), x = hasAnswer(t) && chosen(t), min = day(t.date).focus?.[t.id] || t.mins;
  const foot = `<div class="row wrap" style="margin-top:16px">${t.status === 'done' ? '' : `<button class="btn" ${A('f-done', t.id + ',' + min)}>Mark this session done</button>`}<a class="btn o" href="#course-${t.course}">${icon('study')}Open the course</a></div>`;
  if (!x) return top + (workCard(t, true) || '<p class="soft">Nothing to show for this session yet.</p>') + foot;
  if (x.c) return top + `<section class="card" lang="fr"><div class="vig" style="margin:0 0 14px">${vignette(x.c)}</div><h2>Réponse proposée</h2><div class="md">${x.c.a.map(a => `<p>${inline(a)}</p>`).join('')}</div>${sources(x.c.src)}<p class="soft sm" lang="en" style="margin-top:8px">${x.c.real ? 'A real exam case. The proposed answer is mine, not the jury’s.' : 'The patient and the findings are invented for training.'}</p></section>` + foot;
  const got = t.got?.k === x.k ? t.got.t : {}, pc = Math.round(100 * mark({ qs: [x.q] }, got).per[0]);
  return top + `<p class="soft" style="margin-bottom:14px;max-width:70ch">Tick what you really wrote. Points with a gold line are essential and count double. The plan is mine, written from the course page, not the jury's.</p><section class="card" lang="fr"><p class="soft sm" lang="en">${from(x)}</p><div class="ch" style="align-items:start"><h2>${inline(x.q.q)}</h2><span class="tag">${pc}%</span></div>${x.q.plan.map(([h, l], s) => `<h3 class="ph">${esc(h)}</h3>${l.map((p, i) => `<button class="pt2 ${essential(p) ? 'es' : ''}" aria-pressed="${!!got[`0.${s}.${i}`]}" ${A('pw-tick', `${t.id},${x.k},0.${s}.${i}`)}><i>${icon('check')}</i><span>${inline(text(p))}</span></button>`).join('')}`).join('')}${sources(x.q.src)}</section>${answerLink(x.p, x.q)}` + foot;
}
on('pw-tick', a => { const [id, k, p] = a.split(','), t = find(id); if (!t) return; if (t.got?.k !== k) t.got = { k, t: {} }; if (t.got.t[p]) delete t.got.t[p]; else t.got.t[p] = 1; t.q = k; save(); });

/* The full written answer to an exam question. Each one is its own small file, read when it is opened. */
const texts = {};
export const answerLink = (p, q) => q.rep ? `<a class="btn o" style="margin-top:12px" lang="en" href="#train-answer-${p.id}.${p.qs.indexOf(q)}">${icon('edit')}Read the full written answer</a>` : '';
export function answerPage(k) {
  const i = k.lastIndexOf('.'), p = PAPERS.find(x => x.id === k.slice(0, i)), q = p?.qs[+k.slice(i + 1)], back = `<button class="lk" ${A('pw-back')}>${icon('left')}Back</button>`;
  if (!q?.rep) return back + head(loaded ? 'No written answer here yet' : 'Opening the answer');
  if (texts[k] === undefined) { texts[k] = null; fetch(`data/train/rep/${k}.md`).then(r => r.ok ? r.text() : Promise.reject()).then(t => { texts[k] = md(t).html; }).catch(() => { texts[k] = false; setTimeout(() => { delete texts[k]; }, 1000); }).finally(() => { if (location.hash === '#train-answer-' + k) dispatchEvent(new Event('planner:draw')); }); }
  return back + head('Full written answer', p.kind === 'annale' ? `Real exam question, <span lang="fr">${esc(p.title)}</span>` : `Practice question (${esc(p.title)})`) +
  `<article class="card md rep" lang="fr"><h1>${inline(q.q)}</h1>${texts[k] || (texts[k] === false ? '<p lang="en">This answer could not be opened. Connect once, then try again.</p>' : '<p class="soft">…</p>')}${sources(q.src)}</article>
  <p class="soft sm" style="margin-top:12px;max-width:70ch">I wrote this answer from your course pages. It covers the whole plan, but it is not the jury's own, so it cannot promise a mark.</p><div class="row wrap" style="margin-top:12px">${q.course.map(c => `<a class="btn o s" lang="fr" href="#course-${c}">${icon('study')}${esc(byId[c]?.title)}</a>`).join('')}</div>`;
}
on('pw-back', () => { if (history.length > 1) history.back(); else location.hash = 'train-mocks'; return false; });
