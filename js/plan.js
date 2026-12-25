// Builds the study calendar. Pure function of its inputs, so it can be tested without a browser.
import { addDays, dow, diff, occursOn } from './util.js';
export const TYPES = {
  learn: 'New course', deepen: 'Deepen course', recall: 'Active recall', written: 'Timed written answer', long: 'Long written answer',
  oral: 'Oral questions', case: 'Clinical case, 10 min', mcq: 'MCQs', weekly: 'Weekly revision', mock: 'Mock examination', final: 'Final revision', custom: 'Study task',
};
const toMin = t => { const [h, m] = t.split(':').map(Number); return h * 60 + m; };
export const inRamadan = (s, d) => s.ramadan.on && d >= s.ramadan.from && d <= s.ramadan.to;
export function restReason(s, events, d) {
  if (s.exams.some(e => e.date === d)) return 'Exam day';
  if (s.exams.some(e => addDays(e.date, 1) === d)) return 'Rest after the exam';
  if (s.ramadan.on && d === s.ramadan.eid) return 'Eid al-Fitr';
  if (dow(d) === +s.restDay) return 'Rest day';
  if (s.blocked.includes(d)) return 'Day off';
  const e = events.find(e => e.noStudy && occursOn(e, d));
  return e ? e.title : '';
}
export function slotsFor(s, events, d) {
  if (restReason(s, events, d)) return [];
  return (inRamadan(s, d) ? s.ramadan.sessions : s.sessions).map(([a, b], i) => ({ i, start: a, end: b, left: toMin(b) - toMin(a) })).filter(x => x.left > 0);
}
const toTime = m => `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;
export const slotAt = (s, d, at) => Math.max(0, (inRamadan(s, d) ? s.ramadan.sessions : s.sessions).findLastIndex(x => x[0] <= at));
/** Suggested hours for one day's tasks: each session is filled in order from its first minute, around the times chosen by hand (`at`).
 *  What does not fit inside its session gets no time. @returns {Record<string, [string, string]>} */
export function timesFor(s, d, tasks) {
  const ses = inRamadan(s, d) ? s.ramadan.sessions : s.sessions, out = {}, taken = [];
  const set = (t, a) => { taken.push([a, a + t.mins]); out[t.id] = [toTime(a), toTime(Math.min(a + t.mins, 1439))]; };
  for (const t of tasks) if (t.at) set(t, toMin(t.at));
  for (const t of tasks) {
    if (t.at || !ses[t.slot]) continue;
    let a = toMin(ses[t.slot][0]), hit; while ((hit = taken.find(x => a < x[1] && a + t.mins > x[0]))) a = hit[1];
    if (a + t.mins <= toMin(ses[t.slot][1])) set(t, a);
  }
  return out;
}
const LEARN = { 3: 180, 2: 120, 1: 60 }, DEEP = { 3: 120, 2: 60, 1: 30 };
// Each further volume adds half an hour of first reading, up to the four hours one day can give to new courses.
export const learnMins = (c, tier = c.tier, perTome = 30) => Math.min(240, LEARN[tier] + perTome * Math.max(0, (c.tomes?.length || 0) - 1));

/** @returns {{tasks: object[], unplaced: {course:string, mins:number, phase:string}[]}} new tasks from `from`, never touching completed, pinned or earlier ones. */
export function buildPlan(input) {
  // When time is short, new courses borrow up to 90 minutes from the afternoon revision block before anything is left out.
  // First choice: every course finished on the day it starts, one major course a day at most. If days are missing, courses may be split and packed closer.
  // After missed days, one or two hours of the afternoon go to courses before that rule is given up.
  // The study days written in courses.js come first, each kept whole. They are given up only when they no longer fit.
  // When one day is lost, the final revision gives up its first day, so the order and the grouping stay as written.
  for (const finalDays of [4, 3]) { const r = attempt({ ...input, squeeze: 0, whole: true, spare: 60, grouped: true, finalDays }); if (!r.unplaced.length) return r; }
  // Then the extra time for several volumes goes, before any course is split or left out.
  for (const perTome of [30, 0]) for (const spare of [0, 30, 60, 90, 120]) { const r = attempt({ ...input, squeeze: 0, whole: true, spare, perTome }); if (!r.unplaced.length) return r; }
  let best = null;
  for (let squeeze = 0; squeeze <= 3; squeeze++) { const r = attempt({ ...input, squeeze, perTome: 0 }); if (!best || r.unplaced.length < best.unplaced.length) best = r; if (!r.unplaced.length) break; }
  return best;
}
function attempt({ courses, settings: s, events = [], tasks = [], progress = {}, from, squeeze, whole, spare = 0, grouped, perTome = 30, finalDays = squeeze > 1 ? 3 : 4 }) {
  const keep = tasks.filter(t => t.status === 'done' || t.pinned || t.date < from);
  const out = [], unplaced = [];
  let seq = 0;
  // Kept work may come from a plan built the same day, so its names are never given twice.
  const used = new Set(keep.map(t => t.id)), newId = ex => { let id; do id = `${from}-${ex}-${seq++}`; while (used.has(id)); return id; };
  const tierOf = c => progress[c.id]?.tier || c.tier;
  const exams = [...s.exams].sort((a, b) => a.date < b.date ? -1 : 1);
  exams.forEach((exam, pi) => {
    const start = [from, s.studyStart, pi ? addDays(exams[pi - 1].date, 1) : from].sort().at(-1), end = addDays(exam.date, -1);
    if (start > end) return;
    const second = pi > 0, kind = second ? 'deepen' : 'learn';
    const days = [];
    for (let d = start; d <= end; d = addDays(d, 1)) {
      const slots = slotsFor(s, events, d);
      // Time already used by finished or pinned work is not planned twice.
      for (const t of keep) if (t.date === d) { const sl = slots.find(x => x.i === t.slot) || slots[0]; if (sl) sl.left = Math.max(0, sl.left - t.mins); }
      if (slots.length) days.push({ d, slots });
    }
    if (!days.length) return;
    const finals = new Set(days.filter(x => diff(x.d, exam.date) <= (second ? 3 : finalDays)).map(x => x.d));
    const mocks = new Set();
    for (const back of second ? [7, 14, 21, 28] : [7, 14, 21]) {
      const target = addDays(exam.date, -back); if (target < start) continue;
      const near = days.filter(x => !finals.has(x.d) && x.d <= target && x.slots.length > 1 && x.slots[0].left >= 120 && x.slots[1].left >= 120).at(-1);
      if (near && diff(near.d, target) < 4 && !keep.some(t => t.type === 'mock' && Math.abs(diff(t.date, near.d)) < 4)) mocks.add(near.d);
    }
    const mine = t => t.exam === exam.id;
    const spent = id => keep.filter(t => mine(t) && t.type === kind && t.course === id).reduce((a, t) => a + t.mins, 0);
    // A course can be set aside for one exam only. If it was never learnt, it gets its full first-learning time in the next phase.
    const off = id => progress[id]?.skip === true || progress[id]?.skip === exam.id, needOf = c => !second || (progress[c.id]?.skip && progress[c.id]?.status !== 'done') ? learnMins(c, tierOf(c), perTome) : DEEP[tierOf(c)];
    const queue = courses.filter(c => !off(c.id)).map(c => ({ c, left: !second && progress[c.id]?.status === 'done' ? 0 : Math.max(0, needOf(c) - spent(c.id)) }));
    const learnt = {}, reviews = {}, practised = {};
    for (const q of queue) {
      const ds = keep.filter(t => mine(t) && t.course === q.c.id && t.type === kind).map(t => t.date).sort();
      if (!q.left) learnt[q.c.id] = ds.at(-1) || progress[q.c.id]?.studied || start;
      const rs = keep.filter(t => mine(t) && t.course === q.c.id && t.type === 'recall' && !t.same).map(t => t.date).sort();
      reviews[q.c.id] = { n: rs.length, last: rs.at(-1) };
      practised[q.c.id] = keep.filter(t => mine(t) && t.course === q.c.id && ['written', 'oral', 'case', 'mcq', 'long'].includes(t.type)).length;
    }
    const gaps = id => { const m = progress[id]?.mastery || 0; const hard = progress[id]?.flag || (m && m <= 2); return second ? (hard ? [3, 8, 12] : m >= 4 ? [21] : [7, 18]) : (hard ? [1, 4, 8, 12] : m >= 4 ? [6, 14] : [2, 7, 14]); };
    const dueDate = id => { if (!learnt[id]) return null; const r = reviews[id], g = gaps(id); return r.n >= g.length ? null : addDays(r.last && r.last > learnt[id] ? r.last : learnt[id], g[r.n]); };
    const put = (d, slot, type, mins, course, extra) => { slot.left -= mins; out.push({ id: newId(exam.id), date: d, slot: slot.i, n: seq, type, mins, course: course || '', exam: exam.id, status: 'todo', ...extra }); };
    const learnInto = (d, slot, cap = 999) => {
      const touched = [];
      while (slot.left >= 30 && cap >= 30) { const q = queue.find(q => q.left > 0); if (!q) break; const m = Math.min(slot.left, q.left, 120, cap); cap -= m; put(d, slot, kind, m, q.c.id); q.left -= m; touched.push(q.c.id); if (q.left <= 0) learnt[q.c.id] = d; }
      return touched;
    };
    const major = second ? DEEP[3] : LEARN[3];
    const learnDay = (d, slots, extra) => {
      const touched = [], free = x => x === extra ? Math.min(x.left, spare - used) : x.left; let used = 0, byDay, room = slots.reduce((a, x) => a + free(x), 0), heavy = false;
      for (;;) {
        const big = q => needOf(q.c) >= major, fits = q => q.left <= room && !(big(q) && heavy), open = queue.filter(q => q.left > 0);
        // When catching up, a nearby course that fits may come a little earlier.
        const q = grouped ? open.find(q => !touched.length || q.c.day === byDay) : spare && touched.length ? open.slice(0, 8).find(fits) : open[0]; if (!q || room < 30) break;
        byDay = q.c.day;
        // A course longer than the whole day is still started, so short days never block the plan.
        if (touched.length && !fits(q)) break;
        for (const sl of slots) while (free(sl) >= 30 && q.left > 0) { const m = Math.min(free(sl), q.left, 120); put(d, sl, kind, m, q.c.id); if (sl === extra) used += m; q.left -= m; room -= m; }
        touched.push(q.c.id); heavy ||= big(q);
        if (q.left <= 0) learnt[q.c.id] = d; else break;
      }
      return touched;
    };
    const hadWeek = keep.filter(t => mine(t) && t.type === kind && t.date >= addDays(days[0].d, -6)).map(t => t.course);
    const weight = c => (c.ep ? 2 : 0) + tierOf(c) + (progress[c.id]?.flag ? 3 : 0) + (progress[c.id]?.mastery && progress[c.id].mastery <= 2 ? 2 : 0);
    const nextPractice = (filter = () => true) => courses.filter(c => (second || learnt[c.id]) && !off(c.id) && filter(c)).sort((a, b) => (practised[a.id] - weight(a) / 8) - (practised[b.id] - weight(b) / 8))[0];
    const practice = (d, slot, type, mins, filter) => { const c = nextPractice(filter); if (!c || slot.left < mins) return false; practised[c.id]++; put(d, slot, type, mins, c.id); return true; };
    // Courses marked difficult or weakly known go first when a day is full.
    const hardOne = id => !!(progress[id]?.flag || (progress[id]?.mastery && progress[id].mastery <= 2));
    const recallInto = (d, slot, max) => { let n = 0; for (const x of courses.map(c => [dueDate(c.id), c.id]).filter(x => x[0] && x[0] <= d).sort((a, b) => hardOne(b[1]) - hardOne(a[1]) || (a[0] < b[0] ? -1 : 1))) { if (n >= max || slot.left < 30) break; put(d, slot, 'recall', 30, x[1]); reviews[x[1]].n++; reviews[x[1]].last = d; n++; } return n; };
    let rot = 0, finalIx = 0;
    const finalCourses = courses.filter(c => !off(c.id)).sort((a, b) => weight(b) - weight(a));
    days.forEach((x, di) => {
      const { d, slots } = x, last = di === days.length - 1;
      if (finals.has(d)) {
        const use = last ? slots.slice(0, 2) : slots;
        use.forEach(sl => { if (sl.left >= 30) { const n = Math.max(1, Math.round(sl.left / 24)), list = finalCourses.slice(finalIx, finalIx + n).map(c => c.id); finalIx += n; if (finalIx >= finalCourses.length) finalIx = 0; put(d, sl, 'final', last ? Math.min(90, sl.left) : sl.left, '', { list }); } });
        return;
      }
      let rest = [...slots];
      if (mocks.has(d)) { put(d, slots[0], 'mock', 120, '', { part: 1 }); put(d, slots[1], 'mock', 120, '', { part: 2 }); rest = slots.slice(2); }
      // The study day before the weekly rest day closes with a revision of the week.
      const closing = dow(addDays(d, 1)) === +s.restDay && (days.some(y => y.d < d) || hadWeek.length > 0) && !mocks.has(d);
      const lastSlot = rest.at(-1);
      const learnSlots = second ? rest.slice(0, 1) : rest.slice(0, Math.max(1, rest.length - 1));
      const other = rest.filter(r => !learnSlots.includes(r));
      if (mocks.has(d)) { rest.forEach(sl => { recallInto(d, sl, 4); while (practice(d, sl, 'mcq', 30)); }); return; }
      const now = whole ? learnDay(d, spare && other.length && (!closing || grouped) ? [...learnSlots, other[0]] : learnSlots, other[0]) : learnSlots.flatMap(sl => learnInto(d, sl)); hadWeek.push(...now);
      for (const sl of other) {
        if (closing && sl === lastSlot && sl.left >= 60) { put(d, sl, 'weekly', sl.left, '', { list: [...new Set(hadWeek)] }); hadWeek.length = 0; continue; }
        if (second) {
          if (sl.i === 1 && di % 2 === 0) { practice(d, sl, 'long', 90, c => tierOf(c) === 3 || c.ep); recallInto(d, sl, 1); }
          else { recallInto(d, sl, 2); while (practice(d, sl, 'case', 30)); }
          while (practice(d, sl, 'oral', 30));
        } else {
          if (squeeze) now.push(...learnInto(d, sl, 30 * squeeze));
          const n = recallInto(d, sl, 3);
          if (n < 2) for (const id of [...new Set(now)].slice(0, 2 - n)) if (sl.left >= 60) put(d, sl, 'recall', 30, id, { same: true });
          const k = ['written', 'oral', 'written', 'case', 'written', 'mcq'];
          while (sl.left >= 30 && practice(d, sl, k[rot++ % k.length], 30));
        }
        if (sl.left >= 30 && !whole) learnInto(d, sl);
      }
      // Once every course is covered, free learning time becomes extra practice.
      for (const sl of learnSlots) { recallInto(d, sl, 4); while (practice(d, sl, second ? 'case' : ['written', 'case', 'oral'][rot++ % 3], 30)); }
    });
    for (const q of queue) if (q.left > 0) unplaced.push({ course: q.c.id, mins: q.left, phase: exam.id });
  });
  return { tasks: [...keep, ...out], unplaced };
}
