// The habits themselves: the seven that come with the planner, and the user's own. Plain rules, no page and no storage here.
import { addDays, dow, isDate } from './util.js';
export const BUILT = [['prayers', 'Prayers', 'spiritual'], ['quran', 'Quran', 'quran'], ['adhkar', 'Adhkar', 'sabah'], ['water', 'Water', 'glass'], ['walk', 'Walking', 'walk'], ['beauty', 'Care', 'care'], ['study', 'Study', 'study']];
// own: [{ id, name, icon, goal, unit, days, min, from, was }]. off: for each habit that was removed, the spans [from, to) without it; an empty end means still removed.
export const habitDefaults = () => ({ own: [], off: {} });
const obj = x => x && typeof x === 'object' && !Array.isArray(x);
const rule = r => { r.goal = Math.min(9999, Math.max(1, Math.round(+r.goal) || 1)); r.days = Array.isArray(r.days) ? r.days.filter(n => Number.isInteger(n) && n >= 0 && n < 7) : []; return r; };
export function fixHabits(H) {
  const seen = new Set();
  H.own = H.own.filter(h => obj(h) && /^[\w-]+$/.test(h.id) && typeof h.name === 'string' && h.name.trim() && isDate(h.from) && !seen.has(h.id) && seen.add(h.id));
  for (const h of H.own) { rule(h); h.unit = typeof h.unit === 'string' ? h.unit : ''; h.was = Array.isArray(h.was) ? h.was.filter(w => obj(w) && isDate(w.to)).map(rule) : []; }
  for (const k in H.off) { H.off[k] = Array.isArray(H.off[k]) ? H.off[k].filter(r => Array.isArray(r) && isDate(r[0]) && (!r[1] || isDate(r[1]))) : []; if (!H.off[k].length) delete H.off[k]; }
}
export const isOff = (H, k, d) => (H.off[k] || []).some(([a, b]) => d >= a && (!b || d < b));
export function remove(H, k, d) { if (!isOff(H, k, d)) (H.off[k] ??= []).push([d, '']); }
export function restore(H, k, d) { H.off[k] = (H.off[k] || []).map(([a, b]) => [a, b || d]).filter(([a, b]) => a < b); if (!H.off[k].length) delete H.off[k]; }
// How often and how much, as it was on that day: a change of goal never rewrites the days before it.
export const ruleOn = (h, d) => h.was.find(w => d < w.to) || h;
export function change(h, next, d) {
  const same = h.goal === next.goal && h.days.join() === next.days.join();
  if (!same && h.from < d && h.was.at(-1)?.to !== d) h.was.push({ to: d, goal: h.goal, days: h.days });
  Object.assign(h, next);
}
const due = (h, d) => { const l = ruleOn(h, d).days; return !l.length || l.includes(dow(d)); };
// The user's habits that belong to a day. One marked on another day than planned is shown there too.
export const ownOn = (H, d, D) => H.own.filter(h => !isOff(H, h.id, d) && (D.own[h.id] > 0 || d >= h.from && due(h, d) && (!D.min || h.min))).map(h => { const goal = ruleOn(h, d).goal, n = +D.own[h.id] || 0; return { h, goal, n, r: Math.min(1, n / goal) }; });
export const lastDays = (d, n = 7) => Array.from({ length: n }, (_, i) => addDays(d, i - n + 1));
