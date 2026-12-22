import * as U from './util.js';
import { S, save, day, editDay, score, PRAYERS, quranPages, quranPer, beautyOf, tasksOn, studyOf, course } from './store.js';
import { icon, wreath, glass, EVENT_CATS } from './icons.js';
import { A, tick, bar, head, sheet, on, toast, field, opts } from './ui.js';
import { TYPES, restReason, inRamadan } from './plan.js';
import { byId } from './courses.js';
import { focusLink } from './views-focus.js';
import { taskRow, missed, examNow } from './views-study.js';
const { esc } = U;
export const eventsOn = d => S.events.filter(e => U.occursOn(e, d)).sort((a, b) => (a.time || '') < (b.time || '') ? -1 : 1);
export const allEvents = () => [...S.events, ...S.settings.exams.map(x => ({ id: 'x-' + x.id, title: x.name + ' examination', date: x.date, cat: 'exam', fixed: true, major: true }))];
export function upcoming(from, n = 60) {
  return allEvents().map(e => ({ e, d: U.nextOccurrence(e, from) })).filter(x => x.d && U.diff(from, x.d) <= n).sort((a, b) => a.d < b.d ? -1 : a.d > b.d ? 1 : 0);
}
export const inDays = n => n === 0 ? 'Today' : n === 1 ? 'Tomorrow' : `In ${n} days`;
export const evRow = (e, d, from) => `<button class="task" style="width:100%" ${e.fixed ? 'data-a="go" data-p="settings"' : A('ev-edit', e.id)}><span style="width:10px;height:10px;border-radius:50%;background:${(EVENT_CATS[e.cat] || EVENT_CATS.personal)[1]}"></span><span><span class="t">${esc(e.title)}</span><span class="m">${U.short(d)}${e.time ? ', ' + esc(e.time) : ''}</span></span><span class="tag">${inDays(U.diff(from, d))}</span></button>`;

export const prayerCards = (d, quran = true) => { const D = day(d); return `<div class="sym">${PRAYERS.map(([k, n]) => `<button class="sy" aria-pressed="${!!D.prayers[k]}" ${A('pray', d + ',' + k)}>${icon(k)}${n}</button>`).join('')}${quran ? PRAYERS.map(([k, n]) => `<button class="sy qr" aria-pressed="${!!D.quran[k]}" ${A('quran', d + ',' + k)} aria-label="${quranPer(d)} Quran pages with ${n}">${icon('quran')}${quranPer(d)} p.</button>`).join('') : ''}</div>`; };
export const adhkar = d => { const D = day(d); return `<div class="sym" style="--n:2;margin-top:9px">${[['sabah', 'Adhkar Sabah'], ['masaa', 'Adhkar Masaa']].map(([k, n]) => `<button class="sy" style="grid-template-columns:auto auto;justify-content:center;align-items:center" aria-pressed="${!!D.adhkar[k]}" ${A('adhkar', d + ',' + k)}>${icon(k)}${n}</button>`).join('')}${[['sabah', 'Read sabah'], ['masaa', 'Read masaa']].map(([k, n]) => `<a class="lk" style="justify-content:center" href="#adhkar-${k}">${n}${icon('right')}</a>`).join('')}</div>`; };
const beadsLink = `<a class="lk" href="#mesbaha">${icon('mesbaha')}Mesbaha</a>`;
export const waterCard = d => {
  const D = day(d), ml = U.sum(D.water.map(w => w.ml)), s = S.settings;
  return `<div class="ch"><h2>Water</h2><span class="soft sm">Goal ${s.water} ml</span></div><div class="row" style="gap:20px">${glass(ml / s.water)}<div class="grow stack" style="gap:10px"><div><span class="num big">${ml}</span> <span class="soft">ml</span><div class="soft sm">${Math.round(100 * ml / s.water)}% of today's goal</div></div><button class="btn" ${A('water', d)}>${icon('plus')}${s.cup} ml</button><button class="lk" ${A('water-undo', d)} ${D.water.length ? '' : 'disabled style="opacity:.4"'}>${icon('undo')}Undo last</button></div></div><div class="chips" style="margin-top:14px" role="group" aria-label="Cup size">${[150, 200, 250].map(n => `<button class="chip" aria-pressed="${s.cup === n}" ${A('cup', n)}>${n} ml</button>`).join('')}<button class="chip" aria-pressed="${![150, 200, 250].includes(s.cup)}" ${A('cup-custom')}>${[150, 200, 250].includes(s.cup) ? 'Custom' : s.cup + ' ml'}</button></div>`;
};
export const walkCard = d => {
  const D = day(d), m = U.sum(D.walks.map(w => w.m)), goal = D.min ? S.settings.min.walk : S.settings.walk;
  return `<div class="ch"><h2>${D.min ? 'Gentle movement' : 'Walking'}</h2>${icon('walk')}</div><p style="margin-bottom:9px"><span class="num big">${m}</span> <span class="soft">of ${goal} minutes</span></p>${bar(m / goal, 'go')}<div class="chips" style="margin-top:14px">${[5, 10, 20, 30].map(n => `<button class="chip" ${A('walk', d + ',' + n)}>+${n} min</button>`).join('')}<button class="chip" ${A('walk-custom', d)}>Other</button>${D.walks.length ? `<button class="lk" ${A('walk-undo', d)}>${icon('undo')}Undo</button>` : ''}</div>`;
};
const ICONS = ['cleanser', 'serum', 'moisturizer', 'sunscreen', 'exfoliant'];
export const beautyCard = (d, which) => {
  const b = beautyOf(d), D = day(d), blk = (k, t, list) => list.length ? `<h3 style="margin:14px 0 9px">${t}</h3><div class="sym" style="--n:${k === 'weekly' ? 2 : 4}">${list.map(i => `<button class="sy" aria-pressed="${!!D[k][i[0]]}" ${A('care', [d, k, i[0]].join())}>${icon(ICONS.includes(i[0]) ? i[0] : i[0].startsWith('exf') ? 'exfoliant' : 'care')}${esc(i[1])}</button>`).join('')}</div>` : '';
  return blk('am', 'Morning', b.am) + blk('pm', 'Evening', b.pm) + blk('weekly', 'This evening, once a week', b.weekly);
};
export const minToggle = d => { const m = day(d).min; return `<button class="btn o" aria-pressed="${m}" ${A('minday', d)}>${icon('leaf')}${m ? 'Return to a full day' : 'Minimum Day'}</button>`; };

export function mealsRow(d) { const D = day(d); return `<div class="sym" style="--n:3">${[['b', 'Breakfast'], ['l', 'Lunch'], ['d', 'Dinner']].map(([k, n]) => `<button class="sy qr" aria-pressed="${!!D.meals[k]}" ${A('meal', d + ',' + k)}>${n}</button>`).join('')}</div>`; }

function reminders(d) {
  const out = [];
  for (const e of allEvents()) { if (e.fixed) continue; const n = +(e.remind ?? 0); if (!(n > 0)) continue; const o = U.nextOccurrence(e, U.addDays(d, 1), 32); if (o && U.diff(d, o) <= n) out.push([e, o]); }
  return out.sort((a, b) => a[1] < b[1] ? -1 : 1);
}
export function home() {
  const d = U.today(), D = day(d), s = S.settings, sc = score(d), st = studyOf(d), h = +U.nowTime().slice(0, 2);
  const greet = h < 5 ? 'Good night' : h < 12 ? 'Good morning' : h < 18 ? 'Good afternoon' : 'Good evening';
  const ex = examNow(), rest = restReason(s, S.events, d), tk = tasksOn(d), miss = missed(), up = upcoming(d, 120), ev = eventsOn(d), rem = reminders(d);
  const line = D.min ? 'A gentle day. These few things are enough.' : rest ? `${esc(rest)}. No study is planned today.` : d < s.studyStart ? `Your study plan opens ${U.short(s.studyStart)}.` : st.planned ? `${U.hm(st.planned)} of study planned${st.done ? `, ${U.hm(st.done)} completed` : ''}.` : 'Nothing is scheduled for study today.';
  const nx = tk.length ? '' : S.tasks.filter(t => t.status !== 'done' && t.date > d).map(t => t.date).sort()[0];
  const t3 = [0, 1, 2].map(i => D.top3[i] || { t: '', done: false });
  return `<section class="hero"><p class="date">${U.fmt(d, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}</p><div><h1>${greet}${s.name ? ',<br>' + esc(s.name) : ''}</h1><p style="max-width:40ch">${line}</p></div>
  <button class="ringb" ${A('score', d)} aria-label="Today ${sc.pct}%. See how it is calculated">${wreath(sc.pct)}<span><span class="num">${sc.pct}%</span><small>of today</small></span></button>
  <div class="acts row wrap">${minToggle(d)}${ex ? `<span class="cd2">${esc(ex.name)} in <b>${U.diff(d, ex.date)}</b> days</span>` : ''}</div></section>
  ${!s.welcomed ? `<div class="note"><p><b>Welcome.</b> Import your starter file to add your name and important dates, or begin with an empty planner.</p><span class="row wrap"><button class="btn s" ${A('import')}>Import a file</button><button class="btn o s" ${A('welcome')}>Set up by hand</button></span></div>` : ''}
  ${miss.length ? `<div class="note"><p><b>${U.hm(U.sum(miss.map(t => t.mins)))} of earlier study is still open.</b> The planner can spread it over the coming days, keeping each day at its normal length.</p><span class="row wrap"><button class="btn s" ${A('redistribute')}>Spread it out</button><button class="btn o s" ${A('go', 'study')}>See it first</button></span></div>` : ''}
  ${rem.map(([e, o]) => `<div class="note"><p>${icon('bell')} <b>${esc(e.title)}</b> is ${inDays(U.diff(d, o)).toLowerCase()}, ${U.short(o)}.</p></div>`).join('')}
  <div class="g g2"><div class="stack">
    <section class="card gild"><div class="ch"><h2>${tk.length ? "Today's study" : 'Next study day'}</h2><a href="#study">Open planner</a></div>${tk.length ? sessions(d, tk, D.min) : `<p class="soft">${nx ? `${U.fmt(nx, { weekday: 'long', day: 'numeric', month: 'long' })}. ${rest ? 'Enjoy the time off until then.' : ''}` : 'No sessions planned.'}</p>${nx ? tasksOn(nx).slice(0, 3).map(t => taskRow(t)).join('') : ''}`}${tk.length || S.focus ? `<div style="margin-top:14px">${focusLink()}</div>` : ''}</section>
    <section class="card"><div class="ch"><h2>Three priorities</h2></div>${t3.map((t, i) => `<div class="task ${t.done ? 'done' : ''}">${tick(t.done, 'top3', d + ',' + i, 'Priority ' + (i + 1) + ' done')}<input class="bare" id="top${i}" data-i="top3" data-p="${d},${i}" value="${esc(t.t)}" placeholder="${['What matters most today?', 'And then?', 'If there is room'][i]}" maxlength="120" aria-label="Priority ${i + 1}"></div>`).join('')}</section>
    <section class="card"><div class="ch"><h2>Prayer and Quran</h2><a href="#spiritual">${quranPages(d)} of ${5 * quranPer(d)} pages</a></div>${prayerCards(d)}<div class="row sp"><a class="lk" href="#quran">Read the Quran, page ${S.read.page}${icon('right')}</a>${beadsLink}</div>${D.min ? '' : adhkar(d)}</section>
    <section class="card"><div class="ch"><h2>${D.min ? 'Basic care' : 'Care routine'}</h2><a href="#care">Edit</a></div>${beautyCard(d)}</section>
  </div><div class="stack">
    <section class="card">${waterCard(d)}</section>
    <section class="card">${walkCard(d)}</section>
    ${D.min ? `<section class="card"><div class="ch"><h2>Regular meals</h2></div>${mealsRow(d)}</section>` : ''}
    <section class="card"><div class="ch"><h2>Coming up</h2><a href="#calendar">Calendar</a></div>${ev.length ? ev.map(e => evRow(e, d, d)).join('') : ''}${up.filter(x => x.d > d).slice(0, 5).map(x => evRow(x.e, x.d, d)).join('') || (ev.length ? '' : '<p class="soft">No dates yet.</p>')}<button class="lk" ${A('ev-new', d)}>${icon('plus')}Add a date</button></section>
    <section class="card"><div class="ch"><h2>Notes</h2></div><textarea id="notes" data-i="notes" data-p="${d}" placeholder="A thought, a detail, something to remember" aria-label="Notes for today">${esc(D.notes)}</textarea></section>
  </div></div>`;
}
export function sessions(d, tk, min) {
  const ses = (inRamadan(S.settings, d) ? S.settings.ramadan.sessions : S.settings.sessions), by = {};
  tk.forEach(t => (by[t.slot] ??= []).push(t));
  let used = 0;
  return Object.entries(by).map(([i, l], ix) => { const aside = min && used >= S.settings.min.study; used += U.sum(l.map(t => t.mins)); return `<div style="${aside ? 'opacity:.5' : ''}"><div class="ses"><b>${['First session', 'Second session', 'Third session'][i] || 'Extra'}</b><span>${aside ? 'Set aside today' : ses[i] ? ses[i].join(' to ') : ''}</span></div>${l.map(t => taskRow(t)).join('')}</div>`; }).join('');
}

const tog = (name, key) => on(name, a => { const [d, k] = a.split(','); editDay(d, D => { D[key][k] = !D[key][k]; }); });
tog('pray', 'prayers'); tog('adhkar', 'adhkar'); tog('meal', 'meals');
on('quran', a => { const [d, k] = a.split(','); editDay(d, D => { D.quran[k] = D.quran[k] ? 0 : quranPer(d); }); });
on('care', a => { const [d, g, k] = a.split(','); editDay(d, D => { D[g][k] = !D[g][k]; }); });
on('water', d => { const ml = S.settings.cup; editDay(d, D => D.water.push({ ml, t: U.nowTime() })); });
on('water-undo', d => editDay(d, D => D.water.pop()));
on('cup', n => { S.settings.cup = +n; save(); });
on('cup-custom', () => sheet('Cup size', field('Millilitres', `<input name="n" type="number" inputmode="numeric" min="30" max="1500" value="${S.settings.cup}" required>`), f => { S.settings.cup = U.clamp(Math.round(+f.n), 30, 1500); save(); }));
on('walk', a => { const [d, n] = a.split(','); editDay(d, D => D.walks.push({ m: +n, t: U.nowTime() })); });
on('walk-undo', d => editDay(d, D => D.walks.pop()));
on('walk-custom', d => sheet('Record a walk', field('Minutes', '<input name="n" type="number" inputmode="numeric" min="1" max="600" required>'), f => { if (!(+f.n > 0)) return 'Enter the number of minutes.'; editDay(d, D => D.walks.push({ m: Math.round(+f.n), t: U.nowTime() })); }));
on('minday', d => { editDay(d, D => { D.min = !D.min; }); toast(day(d).min ? 'Minimum Day is on. This is enough for today.' : 'Your full day is back.'); });
on('top3', a => { const [d, i] = a.split(','); editDay(d, D => { for (let j = 0; j < 3; j++) D.top3[j] ??= { t: '', done: false }; if (D.top3[i].t) D.top3[i].done = !D.top3[i].done; }); });
on('welcome', () => sheet('Your planner', field('Your name', `<input name="name" maxlength="40" value="${esc(S.settings.name)}" autocomplete="given-name">`), f => { S.settings.name = f.name.trim(); S.settings.welcomed = true; save(); }));
on('score', d => { const sc = score(d); sheet(`${sc.pct}% of today`, `<p class="soft">Each part counts by its weight. Anything not scheduled today is left out, so it never lowers the figure.</p><div class="scroll"><table><thead><tr><th>Part</th><th class="r">Done</th><th class="r">Weight</th></tr></thead><tbody>${sc.parts.map(p => `<tr><td>${p.label}</td><td class="r">${p.unit === 'min' ? U.hm(p.done) + ' of ' + U.hm(p.total) : p.done + ' of ' + p.total + (p.unit ? ' ' + p.unit : '')}</td><td class="r">${p.w}</td></tr>`).join('')}</tbody></table></div><a class="lk" href="#settings">Change the weights in Settings</a>`); });
export const inputs = {
  top3: (a, v) => { const [d, i] = a.split(','); editDay(d, D => { for (let j = 0; j < 3; j++) D.top3[j] ??= { t: '', done: false }; D.top3[i] = { t: v.trim(), done: v.trim() ? D.top3[i].done : false }; }); },
  notes: (d, v) => editDay(d, D => { D.notes = v; }),
};
