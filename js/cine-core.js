// What the Cinematic Corner knows and counts: categories, movie nights and figures. Only what was recorded is counted.
import * as U from './util.js';
import { S } from './store.js';
import { C, film, entriesOf } from './cine-db.js';
// Favourite sits beside the others: a film can be watched and loved at once.
export const STATUS = { want: 'Want to Watch', planned: 'Planned', watching: 'Watching', watched: 'Watched', fav: 'Favourite', no: 'Not for Me' };
export const inCat = (f, k) => !k || (k === 'fav' ? f.fav : f.status === k);
export const newFilm = o => ({ id: U.uid(), title: '', orig: '', year: '', date: '', genres: [], runtime: 0, desc: '', lang: '', countries: [], director: [], cast: [], poster: '', backdrop: '', tmdb: 0, vote: 0, votes: 0, at: '', mine: [], status: 'want', fav: false, rating: 0, notes: '', lists: [], added: U.today(), addedAt: Date.now(), ...o });
export const newEntry = o => ({ id: U.uid(), film: '', date: '', rating: 0, moods: [], scene: '', quote: '', text: '', again: '', created: Date.now(), ...o });
export const MOODS = ['Moved', 'Comforted', 'Inspired', 'Thoughtful', 'Amused', 'Enchanted', 'Calm', 'Hopeful', 'Melancholic', 'Unsettled', 'Surprised', 'Unconvinced'];
export const AGAIN = { yes: 'Yes, gladly', maybe: 'Perhaps one day', no: 'Once was enough' };
export const runtime = m => m ? U.hm(m) : '';

/* Discovery vocabulary. The numbers are TMDB's own genre numbers. */
export const GENRES = { 28: 'Action', 12: 'Adventure', 16: 'Animation', 35: 'Comedy', 80: 'Crime', 99: 'Documentary', 18: 'Drama', 10751: 'Family', 14: 'Fantasy', 36: 'History', 27: 'Horror', 10402: 'Music', 9648: 'Mystery', 10749: 'Romance', 878: 'Science Fiction', 10770: 'TV Movie', 53: 'Thriller', 10752: 'War', 37: 'Western' };
// TMDB has no moods. Each one is simply a group of genres, and the page says so.
export const FEEL = { comfort: ['Comforting', [35, 10751, 16]], think: ['Thought-provoking', [18, 99, 36]], love: ['Romantic', [10749]], wonder: ['Full of wonder', [14, 12, 878]], tense: ['Suspenseful', [53, 9648, 80]], music: ['Musical', [10402]] };
export const RT = { '': 'Any length', s: 'Under 1 h 30', m: '1 h 30 to 2 h', l: 'Over 2 h' };
export const RTR = { s: ['', 90], m: [90, 120], l: [120, ''] };
export const LANGS = ['ar', 'en', 'fr', 'it', 'es', 'de', 'tr', 'fa', 'ja', 'ko', 'hi', 'zh', 'pt', 'ru', 'sv', 'da', 'pl'];
export const COUNTRIES = ['TN', 'EG', 'LB', 'MA', 'DZ', 'PS', 'FR', 'IT', 'ES', 'GB', 'US', 'DE', 'BE', 'TR', 'IR', 'JP', 'KR', 'IN', 'CN', 'SE', 'DK', 'PL', 'RU', 'BR', 'MX', 'AR', 'CA', 'AU'];
const names = {}; const nameOf = type => c => { try { names[type] ??= new Intl.DisplayNames(['en'], { type }); return c ? names[type].of(c) : ''; } catch { return c || ''; } };
export const langName = nameOf('language'), countryName = nameOf('region');
export const hasPrefs = () => { const p = C.prefs; return !!(p.genres.length || p.moods.length || p.langs.length || p.countries.length || p.rt || p.y1 || p.y2); };

/* Movie nights. Each belongs to a week; it falls on the usual day unless it was moved. */
export const usual = w => U.addDays(w, C.night.dow);
export const night = w => { const r = C.nights.find(n => n.id === w); return { id: w, film: '', title: '', state: '', was: '', from: '', ...r, date: r?.date || usual(w), moved: !!r?.date && r.date !== usual(w) }; };
const around = (d, a, b) => Array.from({ length: b - a + 1 }, (_, i) => night(U.addDays(U.weekStart(d), 7 * (a + i))));
export const nextNight = (d = U.today()) => around(d, -8, 12).filter(n => !n.state && n.date >= d).sort((a, b) => a.date < b.date ? -1 : 1)[0];
export const nightOn = d => !S.settings.cinema.on || !C.ready || !C.night.on || !C.night.cal ? [] : around(d, -8, 8).filter(n => n.date === d && n.state !== 'skip' && (d >= U.today() || n.film || n.title)).map(n => ({ id: 'night-' + n.id, title: titleOf(n) ? 'Movie night: ' + titleOf(n) : 'Movie night', time: C.night.time, cat: 'film', fixed: true, go: 'cinema-night' }));
export const titleOf = n => film(n.film)?.title || n.title || '';
// Evenings that had a film. One that passed without an answer is simply listed; it is never late.
export const pastNights = () => { const t = U.today(); return C.nights.map(n => night(n.id)).filter(n => titleOf(n) && (n.state === 'held' || n.state === 'past' || !n.state && n.date < t)).sort((a, b) => a.date < b.date ? 1 : -1); };
export const toTell = () => { const n = pastNights()[0]; return n && !n.state && film(n.film) && U.diff(n.date, U.today()) <= 10 ? n : null; };
export const restedNow = () => { const n = night(U.weekStart(U.today())); return n.state === 'skip' && n.date >= U.today() ? n : null; };

/* Figures */
export const isSeen = f => f.status === 'watched' || C.entries.some(e => e.film === f.id);
export const lastSeen = f => entriesOf(f.id).find(e => e.date)?.date || '';
export function stats() {
  const seen = C.films.filter(isSeen), y = U.today().slice(0, 4), rated = C.films.filter(f => f.rating), g = {}; seen.forEach(f => f.genres.forEach(x => { g[x] = (g[x] || 0) + 1; }));
  return { total: C.films.length, seen: seen.length, year: new Set(C.entries.filter(e => e.date.startsWith(y) && film(e.film)).map(e => e.film)).size, avg: rated.length ? U.sum(rated.map(f => f.rating)) / rated.length : 0, rated: rated.length, genres: Object.entries(g).sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])).slice(0, 6), recent: seen.filter(lastSeen).sort((a, b) => lastSeen(a) < lastSeen(b) ? 1 : -1), top: rated.filter(f => f.rating >= 4).sort((a, b) => b.rating - a.rating || (lastSeen(a) < lastSeen(b) ? 1 : -1)) };
}
export const SORTS = { added: 'Date added', title: 'Title', year: 'Release year', rating: 'My rating', seen: 'Date watched' };
export const sorted = (l, k) => [...l].sort((a, b) => k === 'title' ? a.title.localeCompare(b.title) : k === 'year' ? (+b.year || 0) - (+a.year || 0) : k === 'rating' ? b.rating - a.rating || a.title.localeCompare(b.title) : k === 'seen' ? lastSeen(b).localeCompare(lastSeen(a)) : b.addedAt - a.addedAt);
const flat = s => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
export const matches = (f, q) => !q.trim() || flat(q).trim().split(/\s+/).every(w => flat([f.title, f.orig, f.year, ...f.genres, ...f.director, ...f.cast.map(c => c.n), langName(f.lang), ...f.countries.map(countryName)].join(' ')).includes(w));
