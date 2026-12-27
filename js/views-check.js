// The checklist on Home: the small things beside the three priorities. What is still open stays until it is ticked; what is ticked leaves the next day. Never part of the daily percentage.
import * as U from './util.js';
import { S, save } from './store.js';
import { icon } from './icons.js';
import { A, sheet, on, toast, field, closeSheet } from './ui.js';
import { cheer } from './words.js';
const { esc } = U, SHOWN = 5;
let typed = '';
const items = () => S.todo.items, find = id => items().find(x => x.id === id), redraw = () => dispatchEvent(new Event('planner:draw'));
const row = x => `<div class="task g-row ${x.done ? 'done' : ''}"><button class="g-hit" aria-pressed="${!!x.done}" ${A('ck-tick', x.id)}><span class="tick" aria-hidden="true">${icon('check')}</span><span class="t" dir="auto">${esc(x.t)}</span></button><button class="ib" ${A('ck-edit', x.id)} aria-label="Change ${esc(x.t)}">${icon('edit')}</button></div>`;
export function checklist(d) {
  const open = items().filter(x => !x.done), done = items().filter(x => x.done === d), all = [...open, ...done], rest = all.slice(SHOWN);
  return `<section class="card" id="h-check"><div class="ch"><h2>Checklist</h2>${all.length ? `<span class="soft sm">${done.length} of ${all.length} done</span>` : ''}</div>${all.slice(0, SHOWN).map(row).join('')}${rest.length ? `<details class="day ck-more" data-k="check"><summary class="lk" style="padding:0">${rest.length} more</summary>${rest.map(row).join('')}</details>` : ''}<form class="row ck-add" id="ck-form"><input id="ckq" data-i="ckq" maxlength="160" enterkeyhint="done" autocomplete="off" dir="auto" aria-label="Add to the checklist" placeholder="Something small to do" value="${esc(typed)}"><button class="btn o" type="submit" aria-label="Add">${icon('plus')}</button></form></section>`;
}
export const inputs = { ckq: (_, v) => { typed = v; } }, live = ['ckq'];
document.addEventListener('submit', e => {
  if (e.target.id !== 'ck-form') return;
  e.preventDefault(); const t = e.target.querySelector('input').value.trim(); if (!t) return;
  typed = ''; items().push({ id: U.uid(), t, done: '' }); save(); redraw(); document.getElementById('ckq').focus({ preventScroll: true });
});
on('ck-tick', id => { const x = find(id); x.done = x.done ? '' : U.today(); save(); if (x.done) cheer(items().some(y => !y.done) ? 'check' : 'checkall'); });
on('ck-edit', id => { sheet('Change', field('What to do', `<input name="t" maxlength="160" required dir="auto" value="${esc(find(id).t)}">`), f => { if (!f.t.trim()) return 'Write a few words.'; find(id).t = f.t.trim(); save(); }, { extra: `<button type="button" class="btn o" ${A('ck-del', id)}>Remove</button>` }); return false; });
on('ck-del', id => { const i = items().findIndex(x => x.id === id), [x] = items().splice(i, 1); save(); closeSheet(); toast('Removed', () => { items().splice(i, 0, x); save(); redraw(); }); });
