// What the library counts, and how. Only what was recorded is counted; nothing is estimated.
import * as U from './util.js';
import { L } from './lib-db.js';
export const STATUS = { want: 'Want to Read', reading: 'Currently Reading', hold: 'On Hold', finished: 'Finished', dropped: 'Abandoned' };
export const newBook = o => ({ id: U.uid(), title: '', subtitle: '', authors: [], publisher: '', year: '', isbn: '', pages: 0, lang: '', cat: '', desc: '', edition: '', source: null, links: [], coverUrl: '', status: 'want', rating: 0, review: '', page: 0, pct: 0, by: 'page', chapter: '', started: '', finished: '', aim: '', shelves: [], files: [], lastFile: '', marks: [], pace: null, audio: null, added: U.today(), addedAt: Date.now(), touched: 0, ...o });
// Current page over total pages. A book followed by place in the text (EPUB, or no page count) uses that share instead.
export const progress = b => b.status === 'finished' ? 100 : U.clamp(Math.floor(b.by === 'pct' ? b.pct : b.pages && b.page ? 100 * b.page / b.pages : b.pct || 0), 0, 100);
export const where = b => b.status === 'finished' ? 'Finished' : b.by === 'pct' ? (b.pct ? `${progress(b)}%${b.chapter ? ', ' + b.chapter : ''}` : 'Not started') : b.page ? (b.pages ? `Page ${b.page} of ${b.pages}` : `Page ${b.page}`) : 'Not started';
export const pagesRead = b => Math.max(b.status === 'finished' ? b.pages || b.page : b.by === 'page' ? b.page : 0, U.sum(L.sessions.filter(s => s.book === b.id).map(s => s.pages || 0)));
export const doneIn = y => L.books.filter(b => b.status === 'finished' && b.finished?.startsWith(y));
export const onDay = d => { const l = L.sessions.filter(s => s.date === d); return { pages: U.sum(l.map(s => s.pages || 0)), min: U.sum(l.map(s => s.secs || 0)) / 60, any: l.length > 0 }; };
export const thisWeek = () => { const a = U.weekStart(U.today()), ds = Array.from({ length: 7 }, (_, i) => onDay(U.addDays(a, i))); return { pages: U.sum(ds.map(x => x.pages)), min: U.sum(ds.map(x => x.min)), days: ds.filter(x => x.any).length }; };
// Days in a row, counted back from today, or from yesterday while today is still open.
export const streak = () => { const days = new Set(L.sessions.map(s => s.date)); let d = U.today(), n = 0; if (!days.has(d)) d = U.addDays(d, -1); while (days.has(d)) { n++; d = U.addDays(d, -1); } return n; };
export function stats() {
  const ses = L.sessions, real = ses.filter(s => s.kind !== 'progress'), timed = ses.filter(s => s.secs > 0), paged = real.filter(s => s.pages > 0), days = new Set(timed.map(s => s.date)).size, secs = U.sum(timed.map(s => s.secs));
  return { books: L.books.length, now: L.books.filter(b => b.status === 'reading').length, year: doneIn(U.today().slice(0, 4)).length, done: L.books.filter(b => b.status === 'finished').length, pages: U.sum(L.books.map(pagesRead)), min: secs / 60, days, perDay: days ? secs / 60 / days : 0, perSession: paged.length ? Math.round(U.sum(paged.map(s => s.pages)) / paged.length) : 0, sessions: real.length };
}
export function months(n = 12) {
  let [y, m] = U.today().split('-').map(Number); const out = [];
  for (let i = 0; i < n; i++) { const k = `${y}-${String(m).padStart(2, '0')}`, l = L.sessions.filter(s => s.date.startsWith(k)); out.unshift({ k, pages: U.sum(l.map(s => s.pages || 0)), min: Math.round(U.sum(l.map(s => s.secs || 0)) / 60), books: doneIn(k).length }); if (!--m) { m = 12; y--; } }
  return out;
}
// By collection, or by the book's own category when it has none. Only books that were opened count.
export function categories() {
  const n = {}; let none = 0; for (const b of L.books) { if (b.status === 'want' && !pagesRead(b)) continue; const k = b.shelves.map(id => L.shelves.find(s => s.id === id)?.name).filter(Boolean), l = k.length ? k : b.cat ? [b.cat] : []; if (!l.length) none++; l.forEach(x => { n[x] = (n[x] || 0) + 1; }); }
  return { list: Object.entries(n).sort((a, b) => b[1] - a[1]).slice(0, 8), none };
}
export const SORTS = { added: 'Date added', title: 'Title', author: 'Author', progress: 'Progress', finished: 'Completion date' };
const last = b => (b.authors[0] || '\uffff').trim().split(/\s+/).pop();
export const sorted = (l, k) => [...l].sort((a, b) => k === 'title' ? a.title.localeCompare(b.title) : k === 'author' ? last(a).localeCompare(last(b)) || a.title.localeCompare(b.title) : k === 'progress' ? progress(b) - progress(a) : k === 'finished' ? (b.finished || '').localeCompare(a.finished || '') : b.addedAt - a.addedAt);
const flat = s => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
export const matches = (b, q) => !q || flat(q).split(/\s+/).every(w => flat([b.title, b.subtitle, ...b.authors, b.isbn, b.cat, b.publisher].join(' ')).includes(w));
export const same = (b, r) => !!(b.isbn && r.isbn && b.isbn === r.isbn) || flat(b.title) === flat(r.title) && flat(b.authors[0] || '') === flat(r.authors[0] || '');
let names; export const langName = c => { try { names ??= new Intl.DisplayNames(['en'], { type: 'language' }); return c ? names.of(c) : ''; } catch { return c || ''; } };
export const LANGS = ['en', 'fr', 'ar', 'es', 'it', 'de', 'pt', 'tr', 'ru', 'fa', 'ja', 'zh'];
