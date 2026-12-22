// Dates are plain 'YYYY-MM-DD' strings; arithmetic is done in UTC so it never drifts with the device clock.
export const TZ = 'Africa/Tunis';
const dayFmt = new Intl.DateTimeFormat('en-CA', { timeZone: TZ, year: 'numeric', month: '2-digit', day: '2-digit' });
const timeFmt = new Intl.DateTimeFormat('en-GB', { timeZone: TZ, hour: '2-digit', minute: '2-digit' });
export const today = () => dayFmt.format(new Date());
export const nowTime = () => timeFmt.format(new Date());
const utc = d => new Date(d + 'T00:00:00Z');
export const addDays = (d, n) => { const x = utc(d); x.setUTCDate(x.getUTCDate() + n); return x.toISOString().slice(0, 10); };
export const dow = d => utc(d).getUTCDay();
export const diff = (a, b) => Math.round((utc(b) - utc(a)) / 864e5);
export const daysInMonth = (y, m) => new Date(Date.UTC(y, m, 0)).getUTCDate();
export const weekStart = d => addDays(d, -dow(d));
// One way to write dates everywhere: 'Fri 25 Dec' or 'Friday 25 December 2026'. Browsers disagree on commas and on 'Sept', so both are settled here.
export const fmt = (d, o = { weekday: 'long', day: 'numeric', month: 'long' }) => new Intl.DateTimeFormat('en-GB', { timeZone: 'UTC', ...o }).format(utc(d)).replace(/,/g, '').replace(/\bSept\b/, 'Sep');
export const short = d => fmt(d, { weekday: 'short', day: 'numeric', month: 'short' });
export const isDate = s => /^\d{4}-\d\d-\d\d$/.test(s || '') && !isNaN(utc(s)) && utc(s).toISOString().slice(0, 10) === s;
export const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
export const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
export const clamp = (n, a, b) => Math.min(b, Math.max(a, n));
export const hm = m => { m = Math.round(m); const h = Math.floor(m / 60), r = m % 60; return h ? (r ? `${h} h ${String(r).padStart(2, '0')}` : `${h} h`) : `${r} min`; };
export const sum = a => a.reduce((x, y) => x + y, 0);
export const money = (n, c) => new Intl.NumberFormat('en-GB', { minimumFractionDigits: c === 'TND' ? 3 : 2, maximumFractionDigits: c === 'TND' ? 3 : 2 }).format(n || 0) + ' ' + c;
export const DOW = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

// Does event e fall on date d? Handles 29 February and month ends by using the last valid day.
export function occursOn(e, d) {
  if (!isDate(e.date) || d < e.date) return false;
  if (e.until && d > e.until) return false;
  if (e.date === d) return true;
  const [y, m, dd] = d.split('-').map(Number), [, em, ed] = e.date.split('-').map(Number);
  const last = Math.min(ed, daysInMonth(y, m));
  switch (e.repeat) {
    case 'daily': return true;
    case 'weekly': return dow(e.date) === dow(d);
    case 'monthly': return dd === last;
    case 'yearly': return m === em && dd === last;
    default: return !!e.end && d <= e.end;
  }
}
export function nextOccurrence(e, from, limit = 800) {
  if (!e.repeat || e.repeat === 'none') return (e.end || e.date) >= from ? (e.date >= from ? e.date : from) : null;
  for (let i = 0, d = from > e.date ? from : e.date; i < limit; i++, d = addDays(d, 1)) if (occursOn(e, d)) return d;
  return null;
}
