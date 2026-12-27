// Exam training: routes, the hub inside Study, and the one-page summaries.
import * as U from './util.js';
import { S, course } from './store.js';
import { head, md } from './ui.js';
import { icon } from './icons.js';
import { COURSES, GROUPS, TONE, byId, tone } from './courses.js';
import { DATA, loaded } from './train-data.js';
import * as K from './train-cards.js';
import * as M from './train-mock.js';
import * as O from './train-oral.js';
import { workPage, workTitle, answerPage } from './train-work.js';
import { behindPage } from './train-plan.js';
const { esc } = U;
const PAGES = { cards: ['Memory cards', K.cardsPage], mocks: ['Mock papers', M.mocksPage], oral: ['Oral training', O.oralPage], sums: ['Summaries', sums], behind: ['Rearrange', behindPage] };
export const page = p => p.startsWith('answer-') ? answerPage(p.slice(7)) : p.startsWith('work-') ? workPage(p.slice(5)) : p.startsWith('paper-') ? M.paperPage(p.slice(6)) : p.startsWith('sum-') ? sum(p.slice(4)) : (PAGES[p]?.[1] || hub)();
export const title = p => p.startsWith('answer-') ? 'Full written answer' : p.startsWith('work-') ? workTitle(p.slice(5)) : p.startsWith('sum-') ? byId[p.slice(4)]?.title || 'Summary' : PAGES[p]?.[0] || 'Mock paper';
export const full = p => p === 'cards' && K.inSession() || p === 'oral' && O.busy();
export const busy = O.busy, afterDraw = O.afterDraw, inputs = O.inputs, leaveCards = K.leave;
export const hasSum = id => !!DATA[id]?.sum;
const finalToday = () => S.tasks.find(t => t.type === 'final' && t.date === U.today() && t.status !== 'done');
export function hub() {
  const d = U.today(), n = K.waiting(d), ready = Object.keys(DATA).length, t = (h, i, l, s) => `<a class="sy ttl" href="#train-${h}">${i}<b>${l}</b><small>${s}</small></a>`;
  return `${M.openPaper()}<div class="sym tt" style="--n:2">${t('mocks', icon('edit'), 'Mock papers', '3 hours, then correct')}${t('cards', icon('bookmark'), 'Memory cards', loaded ? n ? `${n} for today` : 'None due today' : '…')}${t('sums', icon('review'), 'Summaries', loaded ? `${ready} of ${COURSES.length} ready` : '…')}${t('oral', O.mic, 'Oral training', '10 minutes, recorded')}</div>`;
}
function sums() {
  const f = finalToday(), row = c => hasSum(c.id) ? `<a class="crs" href="#train-sum-${c.id}"><span class="t" lang="fr"><b style="font-weight:550">${esc(c.title)}</b></span>${icon('right')}</a>` : `<div class="crs"><span class="t soft" lang="fr">${esc(c.title)}</span><span class="soft sm">Later</span></div>`;
  return `<a class="lk" href="#study">${icon('left')}Study</a>` + head('One-page summaries', 'The essentials only, for the last days before the exam.') + (loaded ? `<div class="g half">${f?.list?.length ? `<section class="card gild"><div class="ch"><h2>For this session</h2></div>${f.list.map(id => row(byId[id])).join('')}</section>` : ''}${GROUPS.map(g => `<section class="card"><div class="ch"><h2 lang="fr" class="tone" style="--tc:${TONE[g]}">${g}</h2></div>${COURSES.filter(c => c.group === g).map(row).join('')}</section>`).join('')}</div><p class="soft sm" style="margin-top:14px">A summary is written once its course page is finished and sourced. “Later” means that page is still being completed.</p>` : '<p class="soft">Opening them.</p>');
}
function sum(id) {
  const c = byId[id], back = `<a class="lk" href="#train-sums">${icon('left')}Summaries</a>`; if (!c || !hasSum(id)) return back + head(loaded ? 'This summary is not ready yet' : 'Opening', c ? `<span lang="fr">${esc(c.title)}</span>` : '');
  const l = COURSES.filter(x => hasSum(x.id)), i = l.indexOf(c), near = (x, side) => x ? `<a class="lk" lang="fr" href="#train-sum-${x.id}">${side ? '' : icon('left')}${esc(x.title)}${side ? icon('right') : ''}</a>` : '<span></span>', notes = course(id).notes.trim();
  return back + `<article class="card md onep" lang="fr"><p class="tone soft sm" style="--tc:${tone(id)}">${c.group}</p><h1>${esc(c.title)}</h1>${md(DATA[id].sum).html}${notes ? `<h3>Mes notes</h3><p style="white-space:pre-wrap">${esc(notes)}</p>` : ''}</article>
  <div class="row wrap" style="margin-top:14px"><a class="btn o s" href="#course-${id}">${icon('study')}Full course and sources</a><button class="btn o s" data-a="cards-course" data-p="${id}">${icon('bookmark')}Its ${DATA[id].cards.length} cards</button></div><div class="row sp" style="margin-top:10px">${near(l[i - 1], 0)}${near(l[i + 1], 1)}</div>`;
}
// Links shown on a course page once its training material exists.
export const courseLinks = id => DATA[id] ? `<div class="row wrap gap8"><a class="btn o s" href="#train-sum-${id}">${icon('review')}One-page summary</a><button class="btn o s" data-a="cards-course" data-p="${id}">${icon('bookmark')}${DATA[id].cards.length} memory cards</button></div>` : '';
