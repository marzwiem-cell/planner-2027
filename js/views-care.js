import * as U from './util.js';
import { S, save, day, editDay, score, PRAYERS, quranPages, quranPer, hasData, beautyOf, studyOf, onPeriod, quranRests, removed, ownOf } from './store.js';
import { garden, empty } from './motifs.js';
import { icon } from './icons.js';
import { A, head, on, field, bar, sheet, opts, toast } from './ui.js';
import { readLink } from './views-read.js';
import { prayerCards, adhkar, waterCard, walkCard, careTiles, mealsRow, minToggle } from './views-home.js';
import { BUILT, isOff, ruleOn } from './habits.js';
import { danceCard } from './dance.js';
import { ownRows } from './views-habits.js';
const { esc } = U;
let D0 = null; const cur = () => D0 || U.today();
const picker = () => { const d = cur(), t = U.today(); return `<div class="row gap8"><button class="ib" ${A('cday', -1)} aria-label="Previous day">${icon('left')}</button><span>${d === t ? 'Today' : U.short(d)}</span><button class="ib" ${A('cday', 1)} ${d >= t ? 'disabled' : ''} aria-label="Next day">${icon('right')}</button></div>`; };
on('cday', n => { const d = U.addDays(cur(), +n); D0 = d >= U.today() ? null : d; });
export const resetDay = () => { D0 = null; };
const last7 = d => Array.from({ length: 7 }, (_, i) => U.addDays(d, i - 6));
export const week7 = (d, f) => `<div class="trend">${last7(d).map(x => `<span>${f(x) === null ? '<i class="rest" title="Resting"></i>' : `<i style="height:${Math.min(100, Math.round(100 * f(x)))}%"></i>`}${U.fmt(x, { weekday: 'short' }).slice(0, 2)}</span>`).join('')}</div>`;
export function spiritual() {
  const d = cur(), D = day(d), n = PRAYERS.filter(([k]) => D.prayers[k]).length, pages = quranPages(d), goal = 5 * quranPer(d);
  return head('Spiritual', 'A quiet place for prayer, Quran and remembrance.', picker(), 'spiritual') + `<div class="g g2"><div class="stack"><section class="card"><div class="ch"><h2>Five prayers</h2><span class="soft">${onPeriod(d) ? 'Resting' : n + ' of 5'}</span></div>${prayerCards(d, false)}<a class="lk" style="margin-top:8px" href="#cycle">${onPeriod(d) ? 'Open my cycle' : 'On your period? Let prayers rest'}${icon('right')}</a></section>
  <section class="card"><div class="ch"><h2>Quran</h2><span class="soft">${quranRests(d) ? `Resting, ${pages} pages` : `${pages} of ${goal} pages`}</span></div><div class="sym" style="margin-bottom:16px">${PRAYERS.map(([k, l]) => `<button class="sy qr" style="padding:15px 4px" aria-pressed="${!!D.quran[k]}" ${A('quran', d + ',' + k)}>${icon('quran')}<span>${l}<br>${quranPer(d)} ${quranPer(d) === 1 ? 'page' : 'pages'}</span></button>`).join('')}</div>${bar(pages / goal, 'go')}<div style="margin-top:16px">${readLink()}</div></section>
  <section class="card"><div class="ch"><h2>Adhkar</h2></div>${adhkar(d)}</section>
  <section class="card"><div class="ch"><h2>Mesbaha</h2><span class="soft">${U.sum(Object.values(day(d).tasbih))} counted</span></div><p class="soft" style="margin-bottom:14px">Istighfar and tasbih, each with its own count.</p><a class="btn s" href="#mesbaha">${icon('mesbaha')}Open the mesbaha</a></section></div>
  <div class="stack"><section class="card"><div class="ch"><h2>Prayers, last seven days</h2></div>${week7(d, x => onPeriod(x) ? null : PRAYERS.filter(([k]) => day(x).prayers[k]).length / 5)}</section><section class="card"><div class="ch"><h2>Quran, last seven days</h2><span class="soft">${U.sum(last7(d).map(quranPages))} pages</span></div>${week7(d, x => quranRests(x) && !quranPages(x) ? null : quranPages(x) / (5 * quranPer(x)))}</section>
  <section class="card"><div class="ch"><h2>My targets</h2></div>${field('Quran pages with each prayer', `<input type="number" id="qp" data-i="qp" min="1" max="20" value="${S.settings.quranPages}">`)}</section></div></div>`;
}
// Morning and evening as two small rituals, then the week behind them.
function rituals(d) {
  const b = beautyOf(d), D = day(d), n = (k, l, x = D) => l.filter(i => x[k][i[0]]).length;
  const one = (k, t, l) => l.length ? `<div><div class="row sp"><h3>${t}</h3><span class="soft sm">${n(k, l)} of ${l.length}</span></div><div style="margin-top:10px">${bar(n(k, l) / l.length)}</div>${careTiles(d, k, l, k === 'weekly' ? 2 : 4)}</div>` : '';
  const row = (k, t) => `<tr><td>${t}</td>${last7(d).map(x => { const l = beautyOf(x)[k], r = l.length ? n(k, l, day(x)) / l.length : 0; return `<td><span class="pie ${r === 1 ? 'full' : r ? '' : 'off'}" style="--v:${r.toFixed(2)}" role="img" aria-label="${t}, ${U.short(x)}: ${Math.round(r * 100)}%"></span></td>`; }).join('')}</tr>`;
  return `<section class="card gild" style="margin-bottom:20px"><div class="ch"><h2>Skincare rituals</h2></div>${b.am.length + b.pm.length + b.weekly.length ? '' : empty('No steps yet. Add them under My routine.')}<div class="rit">${one('am', 'Morning', b.am)}${one('pm', 'Evening', b.pm)}${one('weekly', 'Once a week', b.weekly)}</div>
  <h3 style="margin:20px 0 2px">The last seven days</h3><table class="hab"><thead><tr><th></th>${last7(d).map(x => `<th>${U.fmt(x, { weekday: 'short' }).slice(0, 2)}</th>`).join('')}</tr></thead><tbody>${row('am', 'Morning')}${row('pm', 'Evening')}</tbody></table></section>`;
}
export function care() {
  const d = cur(), D = day(d), s = S.settings;
  const ed = (k, t) => `<div class="ch" style="margin:14px 0 4px"><h3>${t}</h3><button class="lk" ${A('step-new', k)}>${icon('plus')}Add</button></div>${s[k].map((i, n) => `<div class="task" style="grid-template-columns:1fr auto"><span>${esc(i[1])}${k === 'weekly' ? `<span class="m" style="display:block">${U.DOW[i[2]]}</span>` : ''}</span><button class="ib" ${A('step-edit', k + ',' + n)} aria-label="Edit ${esc(i[1])}">${icon('edit')}</button></div>`).join('')}`;
  return head('Health and beauty', D.min ? 'Minimum Day: only the essentials are shown.' : 'Small, steady care.', picker(), 'care') + rituals(d) + `<div class="g g3"><section class="card">${waterCard(d)}</section><div class="stack"><section class="card">${walkCard(d)}</section><section class="card">${danceCard(d)}</section></div>
  <section class="card"><div class="ch"><h2>Wellbeing</h2><span class="soft sm">Optional</span></div><div class="stack">${field('Sleep, hours', `<input type="number" id="slp" step="0.25" min="0" max="24" data-i="sleep" data-p="${d}" value="${D.sleep}">`)}<div class="en"><p class="soft sm" style="margin-bottom:6px">Energy</p><div class="row gap8">${[1, 2, 3, 4, 5].map(n => `<button aria-pressed="${D.energy >= n}" ${A('energy', d + ',' + n)} aria-label="Energy ${n} of 5">${n}</button>`).join('')}</div></div><div><p class="soft sm" style="margin-bottom:6px">Meals</p>${mealsRow(d)}</div>${field('How I feel', `<textarea id="wel" data-i="well" data-p="${d}">${esc(D.well)}</textarea>`)}</div></section></div>
  <section class="card" style="margin-top:20px"><h2>My routine</h2><div class="g g3"><div>${ed('am', 'Morning')}</div><div>${ed('pm', 'Evening')}</div><div>${ed('weekly', 'Weekly care')}</div></div></section>`;
}
export function habits() {
  const t = U.today(), days = last7(cur());
  const mo = cur().slice(0, 7), [y, m] = mo.split('-').map(Number), month = Array.from({ length: U.daysInMonth(y, m) }, (_, i) => { const d = `${mo}-${String(i + 1).padStart(2, '0')}`; return [d, d <= t && hasData(d) ? score(d).pct : 0]; });
  const dot = '<span class="soft">·</span>', line = (l, ic, cells) => `<tr><td><span class="row gap8">${icon(ic)}<span>${l}</span></span></td>${cells.map(c => `<td>${c}</td>`).join('')}</tr>`, pc = r => Math.round(r * 100) + '%';
  // A removed habit leaves at once; going back to a day before that shows it again.
  const rows = BUILT.filter(([k]) => !removed(k, days[6])).map(([k, l, ic]) => line(l, ic, days.map(d => { const p = score(d).parts.find(p => p.k === k); return p && hasData(d) ? leaf(p.r, `${l}, ${U.short(d)}: ${pc(p.r)}`) : k === 'walk' && day(d).walkRest && !removed(k, d) ? `<span class="soft" role="img" aria-label="Walking, ${U.short(d)}: resting" title="Resting">~</span>` : dot; })));
  const byDay = days.map(ownOf), mine = S.habits.own.filter(h => !isOff(S.habits, h.id, days[6]) && (h.from <= days[6] || byDay.some(l => l.some(x => x.h === h)))).map(h => line(esc(h.name), h.icon, days.map((d, i) => { const x = byDay[i].find(x => x.h === h); return x && hasData(d) ? leaf(x.r, `${h.name}, ${U.short(d)}: ${ruleOn(h, d).goal > 1 ? `${x.n} of ${x.goal}` : x.n ? 'done' : 'not marked'}`) : dot; })));
  const marks = ownRows(cur()), show = k => !removed(k, cur()), quick = (show('prayers') || show('quran') ? prayerCards(cur(), show('quran'), show('prayers')) : '') + (show('adhkar') ? adhkar(cur()) : '');
  return head('Habits', 'Seven days at a glance. Each leaf fills with what you did; an empty one is simply a day that went otherwise.', picker(), 'habits') + (S.settings.garden ? `<section class="card gild" style="margin-bottom:20px"><div class="ch"><h2>Garden of ${U.fmt(mo + '-01', { month: 'long' })}</h2></div>${garden(mo, month, t)}<p class="soft sm" style="margin-top:8px">One stem a day. The fuller the day, the taller it grows.</p></section>` : '') + `<section class="card"><div class="ch"><h2>My habits</h2><button class="lk" ${A('hb-manage')}>${icon('edit')}Add or remove</button></div><table class="hab"><thead><tr><th></th>${days.map(d => `<th>${U.fmt(d, { weekday: 'short' }).slice(0, 2)}<br>${+d.slice(8)}</th>`).join('')}</tr></thead><tbody>${rows.join('')}${mine.join('')}</tbody></table><button class="lk" style="margin-top:8px" ${A('hb-new')}>${icon('plus')}Add a habit</button></section>
  <div class="g half" style="margin-top:20px"><section class="card"><div class="ch"><h2>${cur() === t ? 'Today' : U.short(cur())}</h2>${minToggle(cur())}</div>${score(cur()).parts.map(p => `<div style="margin:12px 0"><div class="row sp"><span>${esc(p.label)}</span><span class="soft sm">${p.unit === 'min' ? U.hm(p.done) + ' of ' + U.hm(p.total) : `${p.done} of ${p.total}${p.unit ? ' ' + esc(p.unit) : ''}`}</span></div>${bar(p.r)}</div>`).join('')}</section><section class="card"><div class="ch"><h2>Mark quickly</h2></div>${marks}${marks && quick ? '<div style="height:14px"></div>' : ''}${quick}${marks || quick ? '' : empty('Add a habit and it will wait for you here.')}</section></div>`;
}
const leaf = (r, label) => `<svg width="26" height="26" viewBox="0 0 24 24" role="img" aria-label="${esc(label)}"><title>${esc(label)}</title><path d="M4 20C4 10 10 4 20 4c0 10-6 16-16 16z" fill="var(--green)" fill-opacity="${(r * .95).toFixed(2)}" stroke="var(--sage)" stroke-width="1.2"/></svg>`;
on('energy', a => { const [d, n] = a.split(','); editDay(d, D => { D.energy = D.energy === +n ? 0 : +n; }); });
const stepForm = (k, i) => field('Name', `<input name="n" required maxlength="40" value="${esc(i[1])}">`) + (k === 'weekly' ? field('Day', `<select name="d">${opts(U.DOW.map((x, j) => [j, x]), i[2])}</select>`) : '');
on('step-new', k => sheet('Add a step', stepForm(k, ['', '', 6]), f => { if (!f.n.trim()) return 'Give it a name.'; S.settings[k].push([U.uid(), f.n.trim(), ...(k === 'weekly' ? [+f.d] : [])]); save(); }));
on('step-edit', a => { const [k, n] = a.split(','), i = S.settings[k][n]; sheet('Edit step', stepForm(k, i), f => { if (!f.n.trim()) return 'Give it a name.'; i[1] = f.n.trim(); if (k === 'weekly') i[2] = +f.d; save(); }, { extra: `<button type="button" class="btn q" ${A('step-del', a)}>Remove</button>` }); });
on('step-del', a => { const [k, n] = a.split(','), [x] = S.settings[k].splice(n, 1); save(); document.getElementById('dlg').close(); toast('Step removed', () => { S.settings[k].splice(n, 0, x); save(); dispatchEvent(new Event('planner:draw')); }); });
export const inputs = { sleep: (d, v) => editDay(d, D => { D.sleep = v; }), well: (d, v) => editDay(d, D => { D.well = v; }), qp: (_, v) => { S.settings.quranPages = U.clamp(Math.round(+v) || 2, 1, 20); save(); } };
