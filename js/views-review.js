import * as U from './util.js';
import { S, save, day, score, PRAYERS, quranPages, quranPer, hasData, studyOf, course, onPeriod, quranRests, removed, ownOf } from './store.js';
import { A, head, on, field } from './ui.js';
import { empty } from './motifs.js';
import { icon } from './icons.js';
import { byId } from './courses.js';
import { upcoming, evRow } from './views-home.js';
import { totals } from './views-finance.js';
import { weekWins } from './views-quarter.js';
const { esc } = U;
let wk = null;
// On Sunday the page opens on the week that has just ended.
const start = () => wk ??= U.dow(U.today()) === 0 ? U.addDays(U.today(), -7) : U.weekStart(U.today());
export function stats(w) {
  const ds = Array.from({ length: 7 }, (_, i) => U.addDays(w, i)).filter(d => d <= U.today()), used = ds.filter(hasData);
  const avg = f => used.length ? U.sum(used.map(f)) / used.length : null, part = k => { const p = used.map(d => score(d).parts.find(x => x.k === k)).filter(Boolean); return p.length ? U.sum(p.map(x => x.r)) / p.length : null; };
  const ts = S.tasks.filter(t => t.date >= w && t.date <= U.addDays(w, 6));
  return { used: used.length, pct: avg(d => score(d).pct), study: U.sum(ds.map(d => studyOf(d).done)), planned: U.sum(ts.map(t => t.mins)), courses: Object.entries(S.courses).filter(([, c]) => c.studied >= w && c.studied <= U.addDays(w, 6)).map(([id]) => id), rest: ds.filter(onPeriod).length, prayers: U.sum(ds.filter(d => !onPeriod(d)).map(d => PRAYERS.filter(([p]) => day(d).prayers[p]).length)), prayMax: used.filter(d => !onPeriod(d)).length * 5, prayWeek: 5 * Array.from({ length: 7 }, (_, i) => U.addDays(w, i)).filter(d => !onPeriod(d)).length, pages: U.sum(ds.map(quranPages)), pagesMax: U.sum(used.filter(d => !quranRests(d)).map(d => 5 * quranPer(d))), water: part('water'), walkRest: ds.filter(d => day(d).walkRest).length, walk: U.sum(ds.map(d => U.sum(day(d).walks.map(x => x.m)))), beauty: part('beauty'), min: ds.filter(d => day(d).min).length };
}
export function summary(w) {
  const s = stats(w); if (!s.used) return 'Nothing was recorded this week. That is fine: the page is here whenever you come back.';
  const o = [`You recorded ${s.used} day${s.used > 1 ? 's' : ''}, with ${U.hm(s.study)} of focused study.`];
  if (s.courses.length) o.push(`${s.courses.length} course${s.courses.length > 1 ? 's were' : ' was'} completed.`);
  o.push(s.prayMax ? `${s.prayers} prayers and ${s.pages} pages of Quran were marked.` : `${s.pages} pages of Quran were marked.`);
  if (s.rest) o.push(`Prayers rested for ${s.rest} day${s.rest > 1 ? 's' : ''}.`);
  const good = [['water', 'water'], ['beauty', 'your care routine']].filter(([k]) => s[k] >= .8).map(x => x[1]); if (good.length) o.push(`${good.join(' and ').replace(/^./, c => c.toUpperCase())} held steady.`);
  if (s.min) o.push(`${s.min} Minimum Day${s.min > 1 ? 's' : ''} gave you room to breathe.`);
  return o.join(' ');
}
// The user's own habits over a week, and whether a built-in one was removed for all of it.
const ownWeek = w => { const m = new Map(); for (let i = 0; i < 7; i++) { const d = U.addDays(w, i); if (d > U.today()) break; for (const x of ownOf(d)) { const o = m.get(x.h) || [0, 0]; m.set(x.h, [o[0] + (x.r >= 1), o[1] + 1]); } } return [...m].map(([h, [n, of]]) => [esc(h.name), `${n} of ${of} day${of === 1 ? '' : 's'}`]); };
export function review() {
  const w = start(), s = stats(w), R = S.weeks[w] || {}, end = U.addDays(w, 6), eight = Array.from({ length: 8 }, (_, i) => U.addDays(w, (i - 7) * 7)), st = eight.map(stats);
  const gone = k => Array.from({ length: 7 }, (_, i) => removed(k, U.addDays(w, i))).every(Boolean);
  const pc = v => v === null ? 'Not recorded' : Math.round(v * 100) + '%', need = Object.entries(S.courses).filter(([id, c]) => byId[id] && (c.flag || (c.mastery && c.mastery <= 2))), exp = S.fin.on ? U.sum(Array.from({ length: 7 }, (_, i) => totals(U.addDays(w, i)).exp)) : null;
  const tr = (t, f, max, lab) => { const v = st.map(f); const mx = max || Math.max(1, ...v.map(x => x ?? 0)); return `<section class="card"><div class="ch"><h2>${t}</h2></div><div class="trend">${v.map((x, i) => `<span title="${lab(x, i)}"><i ${x === null ? 'class="rest"' : `style="height:${Math.min(100, x / mx * 100)}%"`}></i>${U.fmt(eight[i], { day: 'numeric', month: 'short' }).replace(' ', '<br>')}</span>`).join('')}</div></section>`; };
  return head('Weekly review', 'A look back, without judgement.', `<div class="row gap8"><button class="ib" ${A('wk', -7)} aria-label="Previous week">${icon('left')}</button><span>${U.fmt(w, { day: 'numeric', month: 'short' })} to ${U.fmt(end, { day: 'numeric', month: 'short' })}</span><button class="ib" ${A('wk', 7)} ${end >= U.today() ? 'disabled' : ''} aria-label="Next week">${icon('right')}</button></div>`, 'review') +
  `<section class="card gild" style="background:var(--hero);margin-bottom:20px"><p style="font:500 23px/1.38 var(--serif);font-variant-numeric:lining-nums;max-width:58ch">${esc(summary(w))}</p></section>
  <div class="g half"><section class="card"><div class="ch"><h2>This week</h2></div><table><tbody>${[['Study', `${U.hm(s.study)}${s.planned ? ' of ' + U.hm(s.planned) + ' planned' : ''}`], ['Courses completed', s.courses.length], ['Prayers', s.prayMax ? `${s.prayers} of ${s.prayMax}` : s.rest ? 'Resting' : 'Not recorded'], ['Quran', s.pagesMax ? `${s.pages} of ${s.pagesMax} pages` : s.pages ? `${s.pages} pages` : s.rest ? 'Resting' : 'Not recorded'], ...(gone('water') ? [] : [['Water', pc(s.water)]]), ...(gone('walk') ? [] : [['Walking', U.hm(s.walk) + (s.walkRest ? `, ${s.walkRest} day${s.walkRest > 1 ? 's' : ''} of rest` : '')]]), ...(gone('beauty') ? [] : [['Care routine', pc(s.beauty)]]), ...ownWeek(w), ...(exp === null ? [] : [['Expenses', U.money(exp, S.fin.currency)]])].map(([a, b]) => `<tr><td>${a}</td><td class="r">${b}</td></tr>`).join('')}</tbody></table><p class="soft sm" style="margin-top:10px">Counted over the days you used the planner.</p></section>
  <section class="card"><div class="ch"><h2>Courses</h2></div>${s.courses.map(id => `<a class="crs" lang="fr" href="#course-${id}">${esc(byId[id]?.title)}</a>`).join('') || empty('None completed this week.', 'page')}<h3 style="margin:16px 0 4px">To see again</h3>${need.map(([id]) => `<a class="crs" lang="fr" href="#course-${id}">${esc(byId[id].title)}</a>`).join('') || '<p class="soft">Nothing flagged.</p>'}</section>
  ${weekWins(w)}<section class="card stack"><h2>Reflection</h2>${[['well', 'What went well?'], ['hard', 'What was difficult?'], ['adjust', 'What should I adjust next week?'], ['obs', 'Personal observations']].map(([k, l]) => field(l, `<textarea id="r-${k}" data-i="rev" data-p="${w},${k}">${esc(R[k])}</textarea>`)).join('')}</section>
  <div class="stack"><section class="card stack"><h2>Next week's priorities</h2>${[0, 1, 2].map(i => `<input id="r-p${i}" data-i="rev" data-p="${w},p${i}" value="${esc(R['p' + i])}" aria-label="Priority ${i + 1}" maxlength="120">`).join('')}</section><section class="card"><div class="ch"><h2>Coming up</h2></div>${upcoming(U.today(), 14).map(x => evRow(x.e, x.d, U.today())).join('') || empty('Nothing in the next two weeks.', 'cup')}</section></div>
  ${tr('Study hours, eight weeks', x => x.study / 60, 0, v => v.toFixed(1) + ' h')}${tr('Prayers, eight weeks', x => x.prayWeek ? x.prayers / x.prayWeek : null, 1, (v, i) => v === null ? 'Resting' : `${st[i].prayers} of ${st[i].prayWeek}`)}${tr('Quran pages, eight weeks', x => x.pages, 0, v => v + ' pages')}${tr('Daily completion, eight weeks', x => x.pct || 0, 100, v => Math.round(v) + '%')}</div>`;
}
on('wk', n => { wk = U.addDays(start(), +n); });
export const inputs = { rev: (a, v) => { const [w, k] = a.split(','); S.weeks[w] = { ...(S.weeks[w] || {}), [k]: v }; save(); } };
