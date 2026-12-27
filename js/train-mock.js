// Mock papers: sealed until begun, three hours by the clock, then corrected with the answer plan.
import * as U from './util.js';
import { S, save } from './store.js';
import { A, on, head, toast, ask } from './ui.js';
import { icon } from './icons.js';
import { cheer } from './words.js';
import { byId } from './courses.js';
import { PAPERS, inline, loaded, sources } from './train-data.js';
import { bell } from './views-focus.js';
import { answerLink } from './train-work.js';
const { esc } = U, T = () => S.train, R = () => T().run;
export const paper = id => PAPERS.find(p => p.id === id);
const spent = () => { const r = R(); return r ? r.acc + (r.since ? Math.max(0, (Date.now() - r.since) / 1000) : 0) : 0; };
const clock = s => { const m = s < 0; s = Math.abs(m ? Math.ceil(s) : Math.ceil(s)); return `${m ? '+' : ''}${Math.floor(s / 3600)}:${String(Math.floor(s / 60) % 60).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`; };
const key = (q, s, i) => `${q}.${s}.${i}`, essential = x => x.startsWith('!'), text = x => essential(x) ? x.slice(1) : x;
// Every question counts the same. Inside a question, an essential point counts double.
export function mark(p, ticks) {
  const per = p.qs.map((q, n) => { if (!q.plan) return null; let got = 0, all = 0; q.plan.forEach(([, l], s) => l.forEach((x, i) => { const w = essential(x) ? 2 : 1; all += w; if (ticks[key(n, s, i)]) got += w; })); return got / all; });
  const l = per.filter(x => x !== null); return { per, of20: l.length ? Math.round(U.sum(l) / l.length * 80) / 4 : 0, n: l.length };
}
// Subjects from the discontinued general paper stand alone, with half the time.
const old = p => p.exam === 'old', LEN = p => old(p) ? 5400 : 10800;
const isPast = p => p.kind === 'annale', style = p => old(p) ? '1 h 30, one question' : p.exam === 'board' ? `3 hours, ${p.qs.length} questions` : `3 hours, ${p.qs.length} long questions`;
const row = p => { const r = T().papers[p.id], live = R()?.id === p.id, wait = p.qs.filter(q => !q.plan).length; return `<a class="crs" href="#train-paper-${p.id}"><span class="t"><b style="font-weight:550" lang="fr">${esc(p.title)}</b></span><span class="tag ${r ? '' : live ? 'g' : 'n'}">${live ? 'In progress' : r ? r.score + '/20' : 'Not opened'}</span><span class="soft sm">${style(p)}${wait ? `. Answer plans ready for ${p.qs.length - wait} of ${p.qs.length}` : ''}${r ? ', ' + U.short(r.date) : ''}</span></a>`; };
export function mocksPage() {
  const l = (isP, o = false) => PAPERS.filter(p => isPast(p) === isP && old(p) === o).map(row).join('');
  return `<a class="lk" href="#study">${icon('left')}Study</a>` + head('Mock papers', 'Written like your exam, with an answer plan to correct yourself afterwards.') +
  `<div class="g half"><section class="card"><div class="ch"><h2>Practice papers</h2></div>${l(false) || `<p class="soft">${loaded ? 'None yet.' : 'Opening the papers.'}</p>`}<p class="soft sm" style="margin-top:12px">I wrote these in the style of the papers you sent me. They are not real papers and do not predict yours. The questions stay sealed until you begin.</p></section><section class="card"><div class="ch"><h2>Past papers</h2></div>${l(true)}<p class="soft sm" style="margin-top:12px">The real questions, as you photographed them. The answer plans are mine, written from your course pages. Where no course covers the question, the sources are listed under the answer.</p></section>${l(true, true) ? `<section class="card"><div class="ch"><h2>Extra questions</h2></div>${l(true, true)}<p class="soft sm" style="margin-top:12px">Real subjects from the old 1 h 30 general paper, which no longer exists. They are here as extra practice, and they do not count in your mock results.</p></section>` : ''}</div>`;
}
const sheetHead = p => `<p class="pk">${isPast(p) ? 'Annale' : 'Examen blanc, sujet d’entraînement'}</p><h1>${esc(p.title)}</h1><p class="pk">${old(p) ? 'Ancienne épreuve de pathologie générale' : p.exam === 'board' ? 'Épreuve écrite de pathologie spéciale' : 'Épreuve écrite propre à la spécialité'}<br>Durée ${old(p) ? '1 h 30' : '3 heures'}</p>${p.note ? `<p class="soft sm">${esc(p.note)}</p>` : ''}<p class="pr">${old(p) ? 'Question de réserve : cette épreuve n’existe plus' : p.exam === 'board' ? 'Le candidat doit traiter toutes les questions posées par le jury' : 'Le candidat doit traiter les deux questions proposées par le jury'}</p>`;
export function paperPage(id) {
  const p = paper(id); if (!p) return head(loaded ? 'Paper not found' : 'Opening the paper', '', '<a class="btn o" href="#train-mocks">All papers</a>');
  const r = R(), back = `<a class="lk" href="#train-mocks">${icon('left')}Mock papers</a>`;
  if (r?.id === id) return back + (r.stage === 'fix' ? fix(p, r) : write(p, r));
  const was = T().papers[id], other = r && paper(r.id);
  return back + `<section class="card paper" lang="fr">${sheetHead(p)}${isPast(p) ? `<ol class="pq">${p.qs.map(q => `<li>${inline(q.q)}</li>`).join('')}</ol>` : '<p class="soft seal" lang="en">Sealed until you begin</p>'}</section>
  <div class="stack" style="margin-top:16px;max-width:760px">${other ? `<div class="note"><p>You still have <b lang="fr">${esc(other.title)}</b> open.</p><a class="btn s" href="#train-paper-${other.id}">Return to it</a></div>` : `<p class="soft">Sit with paper and pen, without notes. The clock runs from real time, so locking your phone does not stop it. ${old(p) ? '' : 'The correction takes about an hour.'}</p><div class="row wrap"><button class="btn" ${A('mock-start', id)}>${was ? 'Do it again' : old(p) ? 'Begin the 1 h 30' : 'Begin the three hours'}</button><button class="btn o" ${A('mock-plan', id)}>Go straight to the answer plan</button></div>`}
  ${was ? review(p, was) : ''}</div>`;
}
const missing = (p, ticks) => p.qs.map((q, n) => [q, (q.plan || []).flatMap(([, l], s) => l.filter((x, i) => essential(x) && !ticks[key(n, s, i)]).map(text))]).filter(x => x[1].length);
const review = (p, was) => { const l = missing(p, was.ticks || {}); return `<section class="card"><div class="ch"><h2>Last time, ${was.score}/20</h2><span class="soft sm">${U.short(was.date)}</span></div>${l.length ? `<p class="soft" style="margin-bottom:8px">Essential points worth seeing again</p>${l.map(([q, m]) => `<details class="tmiss"><summary><span lang="fr">${inline(q.q)}</span><span class="tag n">${m.length}</span></summary><ul lang="fr">${m.map(x => `<li>${inline(x)}</li>`).join('')}</ul>${links(q)}</details>`).join('')}` : '<p class="soft">Every essential point was there.</p>'}${p.qs.some(q => q.rep) ? `<h3 class="ph" style="margin-top:16px">Full written answers</h3>${p.qs.map((q, n) => q.rep ? `<a class="crs" href="#train-answer-${p.id}.${n}"><span class="t" lang="fr">${inline(q.q)}</span>${icon('right')}</a>` : '').join('')}` : ''}</section>`; };
const links = q => q.course.map(c => `<a class="lk" lang="fr" href="#course-${c}">${icon('study')}${esc(byId[c]?.title)}</a>`).join(' ');
function write(p, r) {
  run();
  const left = LEN(p) - spent();
  return `<div class="tclock ${left < 0 ? 'over' : ''}"><div><span class="num" id="mtime" role="timer">${clock(left)}</span><small id="mhint">${hint(p)}</small></div><div class="row gap8"><button class="btn o s" ${A(r.since ? 'mock-pause' : 'mock-go')}>${r.since ? 'Pause' : 'Continue'}</button><button class="btn s" ${A('mock-stop')}>I have finished</button></div></div>
  <section class="card paper" lang="fr">${sheetHead(p)}<ol class="pq">${p.qs.map(q => `<li>${inline(q.q)}</li>`).join('')}</ol></section><button class="lk" style="color:var(--soft)" ${A('mock-quit')}>Put this paper away without marking it</button>`;
}
const hint = p => { const s = spent(), each = LEN(p) / p.qs.length, n = Math.floor(s / each) + 1; return !R().since ? 'Paused' : s >= LEN(p) ? 'Time is up. Finish your sentence.' : old(p) ? 'One question, 1 h 30' : `At an even pace, you are on question ${n}`; };
function fix(p, r) {
  const m = mark(p, r.ticks);
  return `<div class="tclock"><div><span class="num">${m.of20}<span class="dec">/20</span></span><small>your own estimate</small></div><button class="btn s" ${A('mock-save')}>Save my result</button></div>
  <p class="soft" style="margin-bottom:14px;max-width:70ch">Tick what you really wrote. Points with a gold line are essential and count double. This scale is mine, not the jury's: use it to compare your papers with each other.${m.n < p.qs.length ? ` The mark covers the ${m.n} questions whose plan is ready.` : ''}</p>
  <div class="stack">${p.qs.map((q, n) => `<section class="card" lang="fr"><div class="ch" style="align-items:start"><h2>${n + 1}. ${inline(q.q)}</h2>${q.plan ? `<span class="tag">${Math.round(m.per[n] * 100)}%</span>` : ''}</div>${q.plan ? q.plan.map(([t, l], s) => `<h3 class="ph">${esc(t)}</h3>${l.map((x, i) => `<button class="pt2 ${essential(x) ? 'es' : ''}" aria-pressed="${!!r.ticks[key(n, s, i)]}" ${A('mock-tick', key(n, s, i))}><i>${icon('check')}</i><span>${inline(text(x))}</span></button>`).join('')}`).join('') : '<p class="soft" lang="en">This answer plan arrives once the course page is finished. Until then, correct yourself with your own references.</p>'}${sources(q.src)}${answerLink(p, q)}<div class="row wrap" style="margin-top:12px">${links(q)}</div></section>`).join('')}</div><button class="btn" style="margin-top:16px" ${A('mock-save')}>Save my result</button>`;
}
const start = (id, stage) => { T().run = { id, stage, acc: 0, since: stage === 'write' ? Date.now() : 0, ticks: {}, rung: 0 }; save(); scrollTo(0, 0); };
on('mock-start', id => { bell(true); start(id, 'write'); });
on('mock-plan', id => { start(id, 'fix'); });
on('mock-pause', () => { const r = R(); r.acc = spent(); r.since = 0; save(); });
on('mock-go', () => { R().since = Date.now(); bell(true); save(); });
const toFix = () => { const r = R(); if (!r) return; r.acc = spent(); r.since = 0; r.stage = 'fix'; save(); scrollTo(0, 0); };
on('mock-stop', () => { const p = paper(R()?.id); if (p && spent() < LEN(p) * .9) ask('Finish now?', 'There is time left. The answer plan opens next, and the clock stops.', 'Open the answer plan', toFix); else toFix(); });
on('mock-quit', () => ask('Put the paper away?', 'Nothing is recorded, and you can begin it again whenever you like.', 'Put it away', () => { T().run = null; save(); }));
on('mock-tick', k => { const t = R()?.ticks; if (!t) return; if (t[k]) delete t[k]; else t[k] = 1; save(); });
on('mock-save', () => {
  const r = R(), p = r && paper(r.id); if (!p) return; const m = mark(p, r.ticks), d = U.today(), mins = Math.round(r.acc / 60);
  if (!old(p)) S.mocks.push({ id: U.uid(), name: p.title, date: d, score: m.of20, outOf: 20, note: mins ? `written in ${U.hm(mins)}` : 'answer plan only' }); S.mocks.sort((a, b) => a.date < b.date ? -1 : 1);
  T().papers[p.id] = { date: d, score: m.of20, ticks: r.ticks }; T().run = null; save(); S.settings.kind ? cheer('hard') : toast('Result saved'); scrollTo(0, 0);
});
export const openPaper = () => { run(); const r = R(), p = r && paper(r.id); return p ? `<div class="note"><p><b lang="fr">${esc(p.title)}</b> is ${r.stage === 'fix' ? 'open for correction' : r.since ? 'running' : 'paused'}.</p><a class="btn s" href="#train-paper-${p.id}">Return to it</a></div>` : ''; };
// The clock ticks only while a paper is running, to spare the battery.
let beat = null;
function tick() {
  const r = R(); if (!r?.since || r.stage !== 'write') { clearInterval(beat); beat = null; return; } const p = paper(r.id); if (!p) return; const left = LEN(p) - spent(), e = document.getElementById('mtime');
  // One soft bell with thirty minutes left, one at the end.
  const due = left <= 0 ? 2 : left <= 1800 ? 1 : 0; if (due > r.rung) { r.rung = due; save(); bell(); toast(due === 2 ? 'Time is up. Finish your sentence.' : 'Thirty minutes left.'); }
  if (e) { e.textContent = clock(left); e.closest('.tclock').classList.toggle('over', left < 0); const h = document.getElementById('mhint'); if (h) h.textContent = hint(p); }
}
const run = () => { if (!beat && R()?.since) beat = setInterval(tick, 1000); };
run();
