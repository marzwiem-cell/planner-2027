// Memory cards. Each answer sets the day the card returns; before an exam no card is left unseen for long.
import * as U from './util.js';
import { S, save, course } from './store.js';
import { A, on, head, toast, bar } from './ui.js';
import { icon } from './icons.js';
import { empty } from './motifs.js';
import { praise } from './words.js';
import { COURSES, byId, tone } from './courses.js';
import { DATA, allCards, inline, loaded } from './train-data.js';
const { esc } = U, ROUND = 15;
const T = () => S.train;
const examAhead = d => S.settings.exams.map(e => e.date).filter(e => e > d).sort()[0];
const spread = id => [...id].reduce((a, c) => (a * 31 + c.charCodeAt(0)) % 9973, 7) % 10;
// Card state: [day due, interval in days, ease, times seen, times forgotten]
export function next(id, was, grade, d) {
  let [due, ivl, ease, seen, lost] = was || ['', 0, 2.5, 0, 0]; const late = due ? Math.max(ivl, U.diff(U.addDays(due, -ivl), d)) : 0;
  if (grade === 0) { ivl = 1; ease = Math.max(1.3, ease - .2); lost++; }
  else if (!seen || ivl < 1) ivl = [0, 1, 2, 4][grade];
  else if (grade === 1) { ivl = Math.max(ivl + (late > ivl ? 0 : 1), Math.round(ivl * 1.2)); ease = Math.max(1.3, ease - .15); }
  else { ivl = Math.max(ivl + 1, Math.round(late * ease * (grade === 3 ? 1.3 : 1))); if (grade === 3) ease = Math.min(3, ease + .15); }
  let to = U.addDays(d, ivl);
  // The last days before an exam bring back every card once, a few each day.
  const ex = examAhead(d); if (ex) { let last = U.addDays(ex, -2 - spread(id)); const left = U.diff(d, ex) - 2; if (last <= d && left > 0) last = U.addDays(d, 1 + spread(id) % left); if (to > last && last > d) { to = last; ivl = U.diff(d, to); } }
  return [to, ivl, +ease.toFixed(2), seen + 1, lost];
}
const learnt = id => course(id).status !== 'new';
export const dueCards = d => allCards().filter(c => T().cards[c.id] && T().cards[c.id][0] <= d).sort((a, b) => course(b.course).flag - course(a.course).flag || (T().cards[a.id][0] < T().cards[b.id][0] ? -1 : 1));
export const newCards = d => { const room = Math.max(0, T().newPerDay - (T().day.d === d ? T().day.n : 0)); return allCards().filter(c => !T().cards[c.id] && learnt(c.course)).slice(0, room); };
export const waiting = d => dueCards(d).length + newCards(d).length;
let ses = null;   // { q: [cards], open, done, again: Set, name }
export const inSession = () => !!ses;
export const leave = () => { ses = null; };
export function cardsPage() {
  const d = U.today();
  if (ses) return ses.q.length ? face(ses.q[0], d) : finished(d);
  const due = dueCards(d).length, fresh = newCards(d).length, n = Math.min(ROUND, due + fresh), later = Object.values(T().cards).map(x => x[0]).filter(x => x > d).sort()[0];
  return `<a class="lk" href="#study">${icon('left')}Study</a>` + head('Memory cards', 'Short questions on scores, classifications and key figures. Each one returns just before you would forget it.') +
  `<div class="g half"><section class="card gild"><p><span class="num big">${due + fresh}</span> <span class="soft">${due + fresh === 1 ? 'card' : 'cards'} for today</span></p><p class="soft" style="margin:6px 0 14px">${due + fresh ? `${due} to see again, ${fresh} new.` : !loaded ? 'Opening your cards.' : later ? `Nothing waits today. The next cards return on ${U.short(later)}.` : 'Cards join here once you have started a course. You can also practise any course below.'}</p>${n ? `<button class="btn" ${A('cards-go')}>Begin with ${n}</button>` : ''}
  <h3 style="margin:20px 0 9px">New cards a day</h3><div class="chips" role="group" aria-label="New cards a day">${[5, 10, 15, 25].map(x => `<button class="chip" aria-pressed="${T().newPerDay === x}" ${A('cards-new', x)}>${x}</button>`).join('')}</div></section>
  <section class="card"><div class="ch"><h2>By course</h2></div>${COURSES.filter(c => DATA[c.id]?.cards.length).map(c => { const l = DATA[c.id].cards, seen = l.filter(x => T().cards[x.id]), firm = seen.filter(x => T().cards[x.id][1] >= 7).length; return `<button class="crs tcr" ${A('cards-course', c.id)}><span class="t tone" lang="fr" style="--tc:${tone(c.id)}">${esc(c.title)}</span><span class="soft sm">${l.length} cards</span><span class="tb">${bar(firm / l.length)}</span></button>`; }).join('') || empty('The cards are on their way.', 'page')}<p class="soft sm" style="margin-top:12px">The line shows cards you now remember for a week or more. Cards are written only from finished course pages, and the others will follow.</p></section></div>`;
}
const GR = ['Again', 'Hard', 'Good', 'Easy'];
const when = (c, g, d) => ses.again.has(c.id) || !g ? (g ? 'tomorrow' : 'in a moment') : (n => n === 1 ? 'tomorrow' : `${n} days`)(U.diff(d, next(c.id, T().cards[c.id], g, d)[0]));
const face = (c, d) => `<div class="tfull"><div class="row sp"><button class="ib" ${A('cards-stop')} aria-label="Close the cards">${icon('close')}</button><span class="soft sm">${ses.q.length} left</span></div>${bar(ses.done / (ses.done + ses.q.length))}
  <article class="tcard" lang="fr"><p class="tone soft sm" style="--tc:${tone(c.course)}">${esc(byId[c.course].title)}</p><h1>${inline(c.q)}</h1>${ses.open ? `<div class="tans">${c.a.map(x => `<p>${inline(x)}</p>`).join('')}</div>` : ''}</article>
  ${ses.open ? `<div class="tgr" role="group" aria-label="How well did you know it?">${GR.map((g, i) => `<button ${A('card-grade', i)}><b>${g}</b><small>${when(c, i, d)}</small></button>`).join('')}</div><a class="lk" style="justify-content:center" href="#course-${c.course}">Open the course</a>` : `<button class="btn" ${A('card-open')}>Show the answer</button>`}</div>`;
const finished = d => { const more = waiting(d); return `<div class="tfull"><div class="row sp"><button class="ib" ${A('cards-stop')} aria-label="Close the cards">${icon('close')}</button></div><div class="tcard"><h1>${ses.done} ${ses.done === 1 ? 'card' : 'cards'} done</h1>${S.settings.kind ? `<p class="kind">${ses.word ??= esc(praise('recall'))}</p>` : ''}<p class="soft">${more ? `${more} more can wait, or you can go on.` : 'That is all for today.'}</p></div><div class="stack" style="gap:8px">${more ? `<button class="btn" ${A('cards-go')}>Another ${Math.min(ROUND, more)}</button>` : ''}<button class="btn o" ${A('cards-stop')}>Finish</button></div></div>`; };
const begin = l => { ses = { q: l, open: false, done: 0, again: new Set() }; scrollTo(0, 0); };
on('cards-go', () => { const d = U.today(); begin([...dueCards(d), ...newCards(d)].slice(0, ROUND)); });
on('cards-course', id => { begin([...(DATA[id]?.cards || [])]); if (location.hash !== '#train-cards') location.hash = 'train-cards'; });
on('cards-new', n => { T().newPerDay = +n; save(); });
on('cards-stop', () => { ses = null; });
on('card-open', () => { ses.open = true; });
on('card-grade', g => {
  if (!ses?.open) return; const d = U.today(), c = ses.q.shift(), t = T(), was = t.cards[c.id];
  if (t.day.d !== d) t.day = { d, n: 0, r: 0 };
  // A card missed a moment ago stays due tomorrow, even if it is known the second time.
  if (!ses.again.has(c.id)) { t.day[was ? 'r' : 'n']++; t.cards[c.id] = next(c.id, was, +g, d); }
  if (+g === 0) { ses.again.add(c.id); ses.q.splice(Math.min(4, ses.q.length), 0, c); } else ses.done++;
  ses.open = false; save(); scrollTo(0, 0);
});
export const cardsLink = d => { const n = loaded ? waiting(d) : 0; return n ? `<a class="lk" href="#train-cards">${icon('bookmark')}${n} memory ${n === 1 ? 'card is' : 'cards are'} ready${icon('right')}</a>` : ''; };
