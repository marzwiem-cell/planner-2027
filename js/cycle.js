// The cycle, from the dates entered. Everything about the future is an estimate. Pure functions, so they can be tested without a browser.
import { addDays, diff, sum, clamp } from './util.js';
export const PHASES = { period: 'Period', rise: 'Follicular phase', ovul: 'Around ovulation', luteal: 'Luteal phase', pre: 'Premenstrual days' };
// Is this day inside a period? One that has no last day yet runs up to today.
export const inPeriod = (c, d, today) => c.periods.some(p => d >= p.from && d <= (p.to || (today > p.from ? today : p.from)));
export function facts(c, today) {
  const l = c.periods.slice().sort((a, b) => a.from < b.from ? -1 : 1), gaps = l.slice(1).map((p, i) => diff(l[i].from, p.from)).filter(n => n >= 15 && n <= 60).slice(-6), done = l.filter(p => p.to).slice(-6).map(p => diff(p.from, p.to) + 1);
  const len = gaps.length ? Math.round(sum(gaps) / gaps.length) : clamp(c.len, 15, 60), days = done.length ? Math.round(sum(done) / done.length) : clamp(c.days, 1, 14);
  const last = l.filter(p => p.from <= today).pop() || null, open = last && !last.to ? last : null;
  // How far the next date can move: the spread seen so far, never less than three days.
  const give = Math.max(3, gaps.length > 1 ? Math.ceil((Math.max(...gaps) - Math.min(...gaps)) / 2) : 4);
  return { l, gaps, len, days, last, open, give, learnt: gaps.length, next: last ? addDays(last.from, len) : '' };
}
// Ovulation is placed 13 days before the next period: the time between the two averaged 12.4 days in 612,613 cycles and is given as about 14 in textbooks.
export const BEFORE = 13;
export function phaseOn(c, d, today) {
  const f = facts(c, today); if (!f.last) return null;
  const from = f.l.filter(p => p.from <= d).pop(); if (!from) return null;
  const later = f.l.find(p => p.from > d), real = inPeriod(c, d, today);
  let start = from.from, next = later ? later.from : addDays(start, f.len), late = 0;
  if (!later && d >= next) { if (d <= today || next <= today) { if (d <= today) late = diff(next, d) + 1; else return null; } else while (d >= next) { start = next; next = addDays(start, f.len); } }
  const n = diff(start, d) + 1, ov = addDays(next, -BEFORE), guess = start !== from.from;
  const k = real || (guess && n <= f.days) || (!guess && !from.to && d > today && n <= f.days) ? 'period' : late ? 'pre' : d >= addDays(next, -5) ? 'pre' : d < addDays(ov, -2) ? 'rise' : d <= addDays(ov, 1) ? 'ovul' : 'luteal';
  return { k, n, late, start, next, ov, len: diff(start, next), guess: guess || d > today };
}
