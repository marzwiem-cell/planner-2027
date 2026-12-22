// Adding, changing, removing and marking the user's own habits, on the Habits page and on Home.
import * as U from './util.js';
import { S, save, day, editDay, ownOf } from './store.js';
import { BUILT, isOff, remove, restore, change, ruleOn } from './habits.js';
import { icon } from './icons.js';
import { A, on, field, sheet, toast, ask, closeSheet } from './ui.js';
import { reached } from './words.js';
const { esc } = U;
const redraw = () => dispatchEvent(new Event('planner:draw'));
const ICONS = [['leaf', 'Leaf'], ['flame', 'Flame'], ['walk', 'Movement'], ['health', 'Drop'], ['sleep', 'Sleep'], ['cup', 'Cup'], ['study', 'Book'], ['edit', 'Pen'], ['timer', 'Timer'], ['care', 'Flower'], ['wave', 'Wave'], ['home', 'Home'], ['finance', 'Wallet'], ['bell', 'Bell']];
const step = goal => goal >= 100 ? 10 : goal >= 15 ? 5 : 1;
const often = (h, d = U.today()) => { const r = ruleOn(h, d), days = r.days.length && r.days.length < 7 ? r.days.map(n => U.DOW[n].slice(0, 3)).join(', ') : 'Every day'; return days + (r.goal > 1 ? `, ${r.goal} ${h.unit || 'times'}` : ''); };
export const ownRows = d => ownOf(d).map(({ h, goal, n, r }) => {
  const full = r >= 1, many = goal > 1, by = step(goal), unit = h.unit || 'times';
  return `<div class="task own ${full ? 'done' : ''}"><button class="tick ${many && !full ? 'add' : ''}" aria-pressed="${full}" ${A('hb-mark', d + ',' + h.id)} aria-label="${esc(many ? `${h.name}: add ${by}. ${n} of ${goal} ${unit}` : h.name)}">${icon(many && !full ? 'plus' : 'check')}</button>${many ? `<button class="t" ${A('hb-count', d + ',' + h.id)}>${esc(h.name)}<span class="m">${n} of ${goal} ${esc(unit)}</span></button>` : `<span class="t">${esc(h.name)}</span>`}${many && n ? `<button class="ib" ${A('hb-less', d + ',' + h.id)} aria-label="${esc(h.name)}: take ${by} away">${icon('undo')}</button>` : `<span class="hic">${icon(h.icon)}</span>`}</div>`;
}).join('');
export const homeHabits = d => { const l = ownRows(d); return l ? `<section class="card anchor" id="h-own"><div class="ch"><h2>My habits</h2><a href="#habits">Open</a></div>${l}</section>` : ''; };
const set = (a, f) => { const [d, id] = a.split(','), x = ownOf(d).find(o => o.h.id === id); if (!x) return; const n = Math.max(0, f(x)); editDay(d, D => { if (n) D.own[id] = n; else delete D.own[id]; }); reached('own', x.r >= 1, n >= x.goal); };
on('hb-mark', a => set(a, x => x.goal === 1 ? (x.n ? 0 : 1) : x.n + step(x.goal)));
on('hb-less', a => set(a, x => x.n - step(x.goal)));
on('hb-count', a => { const [d, id] = a.split(','), x = ownOf(d).find(o => o.h.id === id); if (!x) return; sheet(esc(x.h.name), field(`How many ${esc(x.h.unit || 'times')}`, `<input name="n" type="number" inputmode="numeric" min="0" max="9999" value="${x.n}" required>`), f => set(a, () => U.clamp(Math.round(+f.n) || 0, 0, 9999))); });

const form = h => field('Name', `<input name="name" required maxlength="40" value="${esc(h.name)}" placeholder="For example, stretching" autocomplete="off">`) +
  `<fieldset class="hf"><legend>Symbol</legend><div class="chips v-pick hpi">${ICONS.map(([k, l]) => `<label class="chip"><input type="radio" name="icon" value="${k}" ${k === h.icon ? 'checked' : ''} aria-label="${l}">${icon(k)}</label>`).join('')}</div></fieldset>
  <fieldset class="hf"><legend>On these days</legend><div class="chips v-pick hdays">${U.DOW.map((l, i) => `<label class="chip"><input type="checkbox" name="d${i}" ${!h.days.length || h.days.includes(i) ? 'checked' : ''} aria-label="${l}"><span>${l.slice(0, 2)}</span></label>`).join('')}</div></fieldset>
  <div class="row hgoal">${field('How much a day', `<input name="goal" type="number" inputmode="numeric" min="1" max="9999" value="${h.goal}" required>`)}${field('Unit, optional', `<input name="unit" maxlength="16" value="${esc(h.unit)}" placeholder="pages, minutes" autocomplete="off">`)}</div><p class="soft sm" style="margin-top:-6px">Leave 1 for a habit you simply tick.</p>
  <label class="c"><input type="checkbox" name="min" ${h.min ? 'checked' : ''}> Keep it on a Minimum Day</label>`;
const read = f => { const name = f.name.trim(), goal = Math.round(+f.goal), all = [0, 1, 2, 3, 4, 5, 6].filter(i => f['d' + i]); if (!name) return 'Give it a name.'; if (!(goal >= 1)) return 'How much a day has to be at least 1.'; if (!all.length) return 'Choose at least one day.'; return { name, goal: Math.min(goal, 9999), days: all.length === 7 ? [] : all, unit: f.unit.trim(), icon: f.icon || 'leaf', min: !!f.min }; };
on('hb-new', () => { sheet('Add a habit', form({ name: '', icon: 'leaf', days: [], goal: 1, unit: '', min: false }), f => { const x = read(f); if (typeof x === 'string') return x; S.habits.own.push({ id: U.uid(), ...x, from: U.today(), was: [] }); save(); toast(`${x.name} is in your habits`); }, { save: 'Add' }); return false; });
on('hb-edit', id => { const h = S.habits.own.find(x => x.id === id); if (!h) return; sheet('Edit habit', form(h), f => { const x = read(f); if (typeof x === 'string') return x; change(h, x, U.today()); save(); }, { extra: `<button type="button" class="btn q" ${A('hb-remove', id)}>Remove</button>` }); return false; });

// Every habit in one list, with what was removed underneath, ready to come back.
export function manage() {
  const t = U.today(), H = S.habits, all = [...BUILT.map(([id, name, ic]) => ({ id, name, icon: ic })), ...H.own], off = all.filter(h => isOff(H, h.id, t)), here = all.filter(h => !off.includes(h));
  const row = (h, end) => `<div class="task"><span class="hic">${icon(h.icon)}</span><span class="t">${esc(h.name)}${h.from ? `<span class="m">${esc(often(h))}</span>` : ''}</span><span class="row gap8">${end}</span></div>`;
  sheet('My habits', `<p class="soft">Removing a habit takes it off the Habits page, Home and the daily percentage from today. The days before keep it, and you can bring it back.</p><div>${here.map(h => row(h, `${h.from ? `<button type="button" class="ib" ${A('hb-edit', h.id)} aria-label="Edit ${esc(h.name)}">${icon('edit')}</button>` : ''}<button type="button" class="ib" ${A('hb-remove', h.id)} aria-label="Remove ${esc(h.name)}">${icon('close')}</button>`)).join('') || '<p class="soft">No habits at the moment.</p>'}</div>
  ${off.length ? `<div><h3 style="margin:6px 0">Removed</h3>${off.map(h => row(h, `<button type="button" class="lk" ${A('hb-back', h.id)}>Bring back</button>${h.from ? `<button type="button" class="ib" ${A('hb-erase', h.id)} aria-label="Delete ${esc(h.name)} for good">${icon('trash')}</button>` : ''}`)).join('')}</div>` : ''}`, null, { extra: `<button type="button" class="btn" ${A('hb-new')}>${icon('plus')}Add a habit</button>` });
}
const nameOf = id => BUILT.find(b => b[0] === id)?.[1] || S.habits.own.find(h => h.id === id)?.name || '';
on('hb-manage', () => { manage(); return false; });
// From the list the list stays open; from the form of one habit the window closes and the message offers the way back.
on('hb-remove', (id, el) => { const list = !el.closest('form').elements.name; remove(S.habits, id, U.today()); save(); if (list) manage(); else { closeSheet(); toast(`${nameOf(id)} removed`, () => { restore(S.habits, id, U.today()); save(); redraw(); }); } });
on('hb-back', id => { restore(S.habits, id, U.today()); save(); manage(); });
on('hb-erase', id => { ask('Delete for good?', `${esc(nameOf(id))} and everything marked for it will be deleted, on past days too.`, 'Delete', () => { S.habits.own = S.habits.own.filter(h => h.id !== id); delete S.habits.off[id]; for (const d in S.days) if (S.days[d].own) delete S.days[d].own[id]; save(); toast('Habit deleted'); }); return false; });
