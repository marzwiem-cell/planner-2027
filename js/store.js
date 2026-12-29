import { timesFor } from './plan.js';
import { today, isDate } from './util.js';
import { inPeriod } from './cycle.js';
import { habitDefaults, fixHabits, isOff, ownOn } from './habits.js';
import { visionDefaults, fixVision } from './vision-fix.js';
import { danceDefaults, fixDance } from './dance-core.js';
import { wishDefaults, grocDefaults, fixWish, fixGroc } from './shop-fix.js';
const KEY = 'planner2027';
export const PRAYERS = [['fajr', 'Fajr'], ['dhuhr', 'Dhuhr'], ['asr', 'Asr'], ['maghrib', 'Maghrib'], ['isha', 'Isha']];
export const defaults = () => ({
  v: 1,
  settings: {
    name: '', welcomed: false,
    studyStart: '2026-12-25', restDay: 6, blocked: [],
    exams: [{ id: 'board', name: 'Board Certification', date: '2027-02-04', oral: false }, { id: 'assist', name: 'Assistanat', date: '2027-03-30', oral: true }],
    sessions: [['09:00', '11:00'], ['11:30', '13:30'], ['15:30', '17:30']],
    ramadan: { on: true, from: '2027-02-08', to: '2027-03-09', eid: '2027-03-10', sessions: [['10:00', '12:00'], ['14:00', '16:00']] },
    quranPages: 2, water: 1750, cup: 200, walk: 25,
    min: { study: 120, quran: 1, walk: 10, am: ['cleanser', 'moisturizer', 'sunscreen'], pm: ['cleanser', 'moisturizer'] },
    am: [['cleanser', 'Cleanser'], ['serum', 'Serum'], ['moisturizer', 'Moisturizer'], ['sunscreen', 'Sunscreen']],
    pm: [['cleanser', 'Cleanser'], ['serum', 'Serum'], ['moisturizer', 'Moisturizer']],
    weekly: [['exfoliant', 'Gentle exfoliation', 6]],
    weights: { study: 3, prayers: 2, quran: 1, adhkar: 1, water: 1, walk: 1, beauty: 1, top3: 1, meals: 1, own: 1 },
    showWellbeing: false, evening: 'auto', theme: 'ivory', modesSeen: false, city: 'tunis', motion: 'full', sound: { kind: 'auto', vol: .5, mins: 0 }, garden: true, reflect: true, kind: true, homeList: false, focusLen: 0, library: { on: true, nav: 'more', home: true }, cinema: { on: true, home: true },
  },
  days: {}, courses: {}, tasks: [], planV: 0, read: { page: 1, size: 28, text: 18 }, mesbaha: { cur: 'istighfar', n: {}, goal: {} }, cycle: { periods: [], log: {}, len: 28, days: 5, pauseQuran: false, showDay: false }, focus: null, unplaced: [], events: [], weeks: {}, mocks: [], train: { prep: null, every: 7, snooze: '', cards: {}, newPerDay: 15, day: { d: '', n: 0, r: 0 }, papers: {}, run: null, oral: [] }, quarters: { wins: [], letters: {}, aims: {}, came: {}, keep: {}, seen: '' }, vision: visionDefaults(), wish: wishDefaults(), groc: grocDefaults(), todo: { items: [] }, dance: danceDefaults(), habits: habitDefaults(), grove: { treat: '', had: {}, seen: [] }, lastBackup: '', bday7: true,
  fin: { on: false, currency: 'TND', fx: {}, tx: [], cats: ['Housing', 'Food', 'Transport', 'Healthcare', 'Beauty and personal care', 'Shopping', 'Family support', 'Gifts', 'Travel', 'Education', 'Other'], income: ['Monthly salary', 'Additional income', 'Other sources'], goals: [['emergency', 'Emergency fund', 0], ['family', 'Family support', 0], ['car', 'Car savings', 0], ['travel', 'Travel fund', 0], ['long', 'Long-term savings', 0]].map(([id, name, target]) => ({ id, name, target })) },
});
const obj = x => x && typeof x === 'object' && !Array.isArray(x);
// Fill in anything missing or of the wrong shape, so an old or partial backup still opens.
export function repair(raw, base = defaults()) {
  if (!obj(raw)) return base;
  const merge = (b, r) => {
    const o = { ...r };
    for (const k in b) {
      if (r[k] === undefined || r[k] === null) o[k] = b[k];
      else if (Array.isArray(b[k])) o[k] = Array.isArray(r[k]) ? r[k] : b[k];
      else if (obj(b[k])) o[k] = obj(r[k]) ? merge(b[k], r[k]) : b[k];
      else if (typeof b[k] !== typeof r[k]) o[k] = b[k];
    }
    return o;
  };
  const s = merge(base, raw);
  s.events = s.events.filter(e => obj(e) && isDate(e.date));
  s.cycle.periods = s.cycle.periods.filter(p => obj(p) && isDate(p.from) && (!p.to || isDate(p.to)));
  // Birthdays are announced from seven days before. Those saved with a shorter notice are changed once; a later choice is kept.
  if (!raw.bday7) { s.events.forEach(e => { if (e.cat === 'birthday' && !(+e.remind >= 7)) e.remind = '7'; }); s.bday7 = true; }
  s.tasks = s.tasks.filter(t => obj(t) && isDate(t.date));
  { const ids = new Set(); s.tasks.forEach((t, i) => { if (ids.has(t.id)) t.id = `${t.id}-r${i}`; ids.add(t.id); }); }
  for (const t of s.tasks) if ('at' in t && !/^([01]\d|2[0-3]):[0-5]\d$/.test(t.at)) delete t.at;
  fixVision(s.vision); fixWish(s.wish); fixGroc(s.groc); fixHabits(s.habits); fixDance(s.dance);
  s.todo.items = s.todo.items.filter(x => obj(x) && typeof x.id === 'string' && typeof x.t === 'string' && x.t.trim()).map(x => ({ id: x.id, t: x.t, done: isDate(x.done) ? x.done : '' }));
  s.fin.tx = s.fin.tx.filter(t => obj(t) && isDate(t.date) && isFinite(t.amount));
  for (const k in s.days) if (!isDate(k) || !obj(s.days[k])) delete s.days[k];
  return s;
}
export let S = defaults();
export let storageOk = true;
export function load() {
  let raw = null;
  try { raw = localStorage.getItem(KEY); } catch { storageOk = false; }
  if (raw) {
    try { S = repair(JSON.parse(raw)); }
    catch { try { localStorage.setItem(KEY + '-damaged-' + Date.now(), raw); } catch { /* keep going with a fresh start */ } }
  }
  return !!raw;
}
export function save() {
  try { localStorage.setItem(KEY, JSON.stringify(S)); storageOk = true; } catch { storageOk = false; }
  snapshot();
}
export function replaceAll(next) { S = repair(next); save(); }
// Another open tab saved: take its version instead of overwriting it later.
export function onOtherTab(fn) { addEventListener('storage', e => { if (e.key === KEY && e.newValue) { try { S = repair(JSON.parse(e.newValue)); fn(); } catch { /* ignore */ } } }); }

// One safety copy per day in IndexedDB, last 7 days kept.
const idb = () => new Promise((ok, no) => { const r = indexedDB.open('planner2027', 1); r.onupgradeneeded = () => r.result.createObjectStore('snap'); r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); });
let snapT;
function snapshot() {
  clearTimeout(snapT);
  snapT = setTimeout(async () => {
    try {
      const db = await idb(), st = db.transaction('snap', 'readwrite').objectStore('snap');
      st.put(JSON.stringify(S), today());
      const q = st.getAllKeys(); q.onsuccess = () => q.result.slice(0, -7).forEach(k => st.delete(k));
      st.transaction.oncomplete = () => db.close();
    } catch { /* safety copies are a bonus */ }
  }, 1500);
}
export async function snapshots() {
  try { const db = await idb(); return await new Promise(ok => { const st = db.transaction('snap').objectStore('snap'), out = []; const c = st.openCursor(); c.onsuccess = () => { const r = c.result; if (r) { out.push([r.key, r.value]); r.continue(); } else { db.close(); ok(out.reverse()); } }; c.onerror = () => ok([]); }); } catch { return []; }
}
export const blankDay = () => ({ min: false, prayers: {}, quran: {}, adhkar: {}, dhikr: {}, tasbih: {}, focus: {}, water: [], walks: [], walkRest: false, am: {}, pm: {}, weekly: {}, top3: [], notes: '', reflect: '', meals: {}, sleep: '', energy: 0, well: '', own: {}, dance: [] });
export const day = d => ({ ...blankDay(), ...(S.days[d] || {}) });
export const editDay = (d, fn) => { const x = structuredClone(day(d)); fn(x); S.days[d] = x; save(); };

// During a period, prayers are neither missed nor counted. Quran pages rest too only if that was chosen.
export const onPeriod = d => inPeriod(S.cycle, d, today());
// The user's own habits that belong to a day, and whether a built-in one was removed from it.
export const ownOf = d => ownOn(S.habits, d, day(d));
export const removed = (k, d) => isOff(S.habits, k, d);
export const quranRests = d => S.cycle.pauseQuran && onPeriod(d);
// Daily completion. Each part counts by its weight; parts with nothing scheduled are left out entirely.
export function score(d) {
  const D = day(d), s = S.settings, m = D.min, parts = [];
  const add = (k, label, done, total, unit) => { if (total > 0 && !removed(k, d) && (s.weights[k] ?? 1) > 0) parts.push({ k, label, done, total, unit, w: +(s.weights[k] ?? 1), r: Math.min(1, done / total) }); };
  const st = studyOf(d);
  add('study', 'Study', st.done, st.planned, 'min');
  if (!onPeriod(d)) add('prayers', 'Prayers', PRAYERS.filter(([p]) => D.prayers[p]).length, 5);
  if (!quranRests(d)) add('quran', 'Quran pages', quranPages(d), 5 * quranPer(d));
  add('adhkar', 'Adhkar', m ? 0 : ['sabah', 'masaa'].filter(k => D.adhkar[k]).length, m ? 0 : 2);
  add('water', 'Water', D.water.reduce((a, w) => a + w.ml, 0), s.water, 'ml');
  if (!D.walkRest) add('walk', 'Walking', D.walks.reduce((a, w) => a + w.m, 0), m ? s.min.walk : s.walk, 'min');
  const b = beautyOf(d), bi = [...b.am.map(i => D.am[i[0]]), ...b.pm.map(i => D.pm[i[0]]), ...b.weekly.map(i => D.weekly[i[0]])];
  add('beauty', 'Care routine', bi.filter(Boolean).length, bi.length);
  if (m) add('meals', 'Regular meals', ['b', 'l', 'd'].filter(k => D.meals[k]).length, 3);
  for (const { h, goal, n } of ownOf(d)) { const w = +(s.weights.own ?? 1); if (w > 0) parts.push({ k: 'own:' + h.id, label: h.name, done: n, total: goal, unit: h.unit, w, r: Math.min(1, n / goal) }); }
  const t3 = D.top3.filter(t => t.t);
  add('top3', 'Three priorities', t3.filter(t => t.done).length, t3.length);
  const w = parts.reduce((a, p) => a + p.w, 0);
  return { parts, pct: w ? Math.round(100 * parts.reduce((a, p) => a + p.w * p.r, 0) / w) : 0 };
}
export const quranPer = d => day(d).min ? S.settings.min.quran : S.settings.quranPages;
export const quranPages = d => { const D = day(d); return PRAYERS.reduce((a, [p]) => a + (D.quran[p] ? (D.quran[p] === true ? quranPer(d) : D.quran[p]) : 0), 0); };
const inOrder = d => S.tasks.filter(t => t.date === d).sort((a, b) => (a.slot - b.slot) || (a.n || 0) - (b.n || 0));
export const timesOn = d => timesFor(S.settings, d, inOrder(d));
export const tasksOn = d => { const l = inOrder(d); if (!l.some(t => t.at)) return l; const h = timesOn(d), k = t => h[t.id]?.[0] || '99'; return l.sort((a, b) => (a.slot - b.slot) || (k(a) < k(b) ? -1 : k(a) > k(b) ? 1 : 0)); };
export function studyOf(d) {
  const all = tasksOn(d), done = all.filter(t => t.status === 'done').reduce((a, t) => a + (t.actual ?? t.mins), 0)
    // Focus time on a session that is still open, or that was finished on another day.
    + Object.entries(day(d).focus).reduce((a, [id, m]) => a + (all.some(t => t.id === id && t.status === 'done') ? 0 : m), 0);
  let planned = all.reduce((a, t) => a + t.mins, 0);
  if (day(d).min) planned = Math.min(planned, S.settings.min.study);
  return { done, planned };
}
export function beautyOf(d) {
  const s = S.settings, m = day(d).min, wd = new Date(d + 'T00:00:00Z').getUTCDay();
  return { am: m ? s.am.filter(i => s.min.am.includes(i[0])) : s.am, pm: m ? s.pm.filter(i => s.min.pm.includes(i[0])) : s.pm, weekly: m ? [] : s.weekly.filter(i => +i[2] === wd) };
}
export const hasData = d => { const D = S.days[d]; return !!D && (D.water?.length || D.walks?.length || ['prayers', 'quran', 'adhkar', 'am', 'pm', 'weekly', 'own'].some(k => Object.values(D[k] || {}).some(Boolean)) || D.notes || D.reflect) || S.tasks.some(t => t.date === d && t.status === 'done'); };
export const course = id => ({ status: 'new', mastery: 0, notes: '', flag: false, studied: '', tier: 0, ...(S.courses[id] || {}) });
