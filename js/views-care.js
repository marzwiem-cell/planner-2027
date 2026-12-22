import * as U from './util.js';
import { S, save, day, editDay, score, PRAYERS, quranPages, quranPer, hasData, beautyOf, studyOf } from './store.js';
import { icon } from './icons.js';
import { A, head, on, field, bar, sheet, opts, toast } from './ui.js';
import { readLink } from './views-read.js';
import { prayerCards, adhkar, waterCard, walkCard, beautyCard, mealsRow, minToggle } from './views-home.js';
const { esc } = U;
let D0 = null; const cur = () => D0 || U.today();
const picker = () => { const d = cur(), t = U.today(); return `<div class="row gap8"><button class="ib" ${A('cday', -1)} aria-label="Previous day">${icon('left')}</button><span>${d === t ? 'Today' : U.short(d)}</span><button class="ib" ${A('cday', 1)} ${d >= t ? 'disabled style="opacity:.3"' : ''} aria-label="Next day">${icon('right')}</button></div>`; };
on('cday', n => { const d = U.addDays(cur(), +n); D0 = d >= U.today() ? null : d; });
export const resetDay = () => { D0 = null; };
const last7 = d => Array.from({ length: 7 }, (_, i) => U.addDays(d, i - 6));
export const week7 = (d, f) => `<div class="trend">${last7(d).map(x => `<span><i style="height:${Math.min(100, Math.round(100 * f(x)))}%"></i>${U.fmt(x, { weekday: 'short' }).slice(0, 2)}</span>`).join('')}</div>`;
export function spiritual() {
  const d = cur(), D = day(d), n = PRAYERS.filter(([k]) => D.prayers[k]).length, pages = quranPages(d), goal = 5 * quranPer(d);
  return head('Spiritual', 'A quiet place for prayer, Quran and remembrance.', picker()) + `<div class="g g2"><div class="stack"><section class="card"><div class="ch"><h2>Five prayers</h2><span class="soft">${n} of 5</span></div>${prayerCards(d, false)}</section>
  <section class="card"><div class="ch"><h2>Quran</h2><span class="soft">${pages} of ${goal} pages</span></div><div class="sym" style="margin-bottom:16px">${PRAYERS.map(([k, l]) => `<button class="sy qr" style="padding:15px 4px" aria-pressed="${!!D.quran[k]}" ${A('quran', d + ',' + k)}>${icon('quran')}<span>${l}<br>${quranPer(d)} ${quranPer(d) === 1 ? 'page' : 'pages'}</span></button>`).join('')}</div>${bar(pages / goal, 'go')}<div style="margin-top:16px">${readLink()}</div></section>
  <section class="card"><div class="ch"><h2>Adhkar</h2></div>${adhkar(d)}</section>
  <section class="card"><div class="ch"><h2>Mesbaha</h2><span class="soft">${U.sum(Object.values(day(d).tasbih))} counted</span></div><p class="soft" style="margin-bottom:14px">Istighfar, tasbih and more, counted bead by bead.</p><a class="btn s" href="#mesbaha">${icon('mesbaha')}Open the mesbaha</a></section></div>
  <div class="stack"><section class="card"><div class="ch"><h2>Prayers, last seven days</h2></div>${week7(d, x => PRAYERS.filter(([k]) => day(x).prayers[k]).length / 5)}</section><section class="card"><div class="ch"><h2>Quran, last seven days</h2><span class="soft">${U.sum(last7(d).map(quranPages))} pages</span></div>${week7(d, x => quranPages(x) / (5 * quranPer(x)))}</section>
  <section class="card"><div class="ch"><h2>My targets</h2></div>${field('Quran pages with each prayer', `<input type="number" id="qp" data-i="qp" min="1" max="20" value="${S.settings.quranPages}">`)}</section></div></div>`;
}
export function care() {
  const d = cur(), D = day(d), s = S.settings;
  const ed = (k, t) => `<div class="ch" style="margin:14px 0 4px"><h3>${t}</h3><button class="lk" ${A('step-new', k)}>${icon('plus')}Add</button></div>${s[k].map((i, n) => `<div class="task" style="grid-template-columns:1fr auto"><span>${esc(i[1])}${k === 'weekly' ? `<span class="m" style="display:block">${U.DOW[i[2]]}</span>` : ''}</span><button class="ib" ${A('step-edit', k + ',' + n)} aria-label="Edit ${esc(i[1])}">${icon('edit')}</button></div>`).join('')}`;
  return head('Health and beauty', D.min ? 'Minimum Day: only the essentials are shown.' : 'Small, steady care.', picker()) + `<div class="g g3"><section class="card">${waterCard(d)}</section><section class="card">${walkCard(d)}</section>
  <section class="card"><div class="ch"><h2>Wellbeing</h2><span class="soft sm">Optional</span></div><div class="stack">${field('Sleep, hours', `<input type="number" id="slp" step="0.25" min="0" max="24" data-i="sleep" data-p="${d}" value="${D.sleep}">`)}<div class="en"><p class="soft sm" style="margin-bottom:6px">Energy</p><div class="row gap8">${[1, 2, 3, 4, 5].map(n => `<button aria-pressed="${D.energy >= n}" ${A('energy', d + ',' + n)} aria-label="Energy ${n} of 5">${n}</button>`).join('')}</div></div><div><p class="soft sm" style="margin-bottom:6px">Meals</p>${mealsRow(d)}</div>${field('How I feel', `<textarea id="wel" data-i="well" data-p="${d}">${esc(D.well)}</textarea>`)}</div></section></div>
  <div class="g g2" style="margin-top:20px"><section class="card"><h2>Skincare</h2>${beautyCard(d)}</section><section class="card"><h2>My routine</h2>${ed('am', 'Morning')}${ed('pm', 'Evening')}${ed('weekly', 'Weekly care')}</section></div>`;
}
export function habits() {
  const t = U.today(), days = last7(cur());
  const rows = [['prayers', 'Prayers'], ['quran', 'Quran'], ['adhkar', 'Adhkar'], ['water', 'Water'], ['walk', 'Walking'], ['beauty', 'Care routine'], ['study', 'Study']];
  const ic = { prayers: 'spiritual', quran: 'quran', adhkar: 'sabah', water: 'glass', walk: 'walk', beauty: 'care', study: 'study' };
  return head('Habits', 'Seven days at a glance. Each leaf fills with what you did; an empty one is simply a day that went otherwise.', picker()) + `<section class="card scroll"><table><thead><tr><th></th>${days.map(d => `<th style="text-align:center">${U.fmt(d, { weekday: 'short' })}<br>${+d.slice(8)}</th>`).join('')}</tr></thead><tbody>${rows.map(([k, l]) => `<tr><td><span class="row gap8">${icon(ic[k])}<span>${l}</span></span></td>${days.map(d => { const p = score(d).parts.find(p => p.k === k); return `<td style="text-align:center">${p && hasData(d) ? leaf(p.r, `${l}, ${U.short(d)}: ${Math.round(p.r * 100)}%`) : '<span class="soft">·</span>'}</td>`; }).join('')}</tr>`).join('')}</tbody></table></section>
  <div class="g half" style="margin-top:20px"><section class="card"><div class="ch"><h2>${cur() === t ? 'Today' : U.short(cur())}</h2>${minToggle(cur())}</div>${score(cur()).parts.map(p => `<div style="margin:12px 0"><div class="row sp"><span>${p.label}</span><span class="soft sm">${p.unit === 'min' ? U.hm(p.done) + ' of ' + U.hm(p.total) : `${p.done} of ${p.total}${p.unit ? ' ' + p.unit : ''}`}</span></div>${bar(p.r)}</div>`).join('')}</section><section class="card"><div class="ch"><h2>Mark quickly</h2></div>${prayerCards(cur())}${adhkar(cur())}</section></div>`;
}
const leaf = (r, label) => `<svg width="30" height="30" viewBox="0 0 24 24" role="img" aria-label="${esc(label)}"><title>${esc(label)}</title><path d="M4 20C4 10 10 4 20 4c0 10-6 16-16 16z" fill="var(--green)" fill-opacity="${(r * .95).toFixed(2)}" stroke="var(--sage)" stroke-width="1.2"/></svg>`;
on('energy', a => { const [d, n] = a.split(','); editDay(d, D => { D.energy = D.energy === +n ? 0 : +n; }); });
const stepForm = (k, i) => field('Name', `<input name="n" required maxlength="40" value="${esc(i[1])}">`) + (k === 'weekly' ? field('Day', `<select name="d">${opts(U.DOW.map((x, j) => [j, x]), i[2])}</select>`) : '');
on('step-new', k => sheet('Add a step', stepForm(k, ['', '', 6]), f => { if (!f.n.trim()) return 'Give it a name.'; S.settings[k].push([U.uid(), f.n.trim(), ...(k === 'weekly' ? [+f.d] : [])]); save(); }));
on('step-edit', a => { const [k, n] = a.split(','), i = S.settings[k][n]; sheet('Edit step', stepForm(k, i), f => { if (!f.n.trim()) return 'Give it a name.'; i[1] = f.n.trim(); if (k === 'weekly') i[2] = +f.d; save(); }, { extra: `<button type="button" class="btn q" ${A('step-del', a)}>Remove</button>` }); });
on('step-del', a => { const [k, n] = a.split(','), [x] = S.settings[k].splice(n, 1); save(); document.getElementById('dlg').close(); toast('Step removed', () => { S.settings[k].splice(n, 0, x); save(); dispatchEvent(new Event('planner:draw')); }); });
export const inputs = { sleep: (d, v) => editDay(d, D => { D.sleep = v; }), well: (d, v) => editDay(d, D => { D.well = v; }), qp: (_, v) => { S.settings.quranPages = U.clamp(Math.round(+v) || 2, 1, 20); save(); } };
