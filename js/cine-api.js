// Film details from TMDB, asked with the user's own key. The key stays in this browser and never enters the code or a backup.
import { C, cached, remember } from './cine-db.js';
import { GENRES, FEEL, RTR } from './cine-core.js';
import { shrink } from './lib-api.js';
const API = 'https://api.themoviedb.org/3', IMG = 'https://image.tmdb.org/t/p/';
export const img = (path, size = 'w342') => /^\/[\w.-]+$/.test(path || '') ? IMG + size + path : '';
class ApiError extends Error { constructor(kind) { super(kind); this.kind = kind; } }
export const WHY = { offline: 'You are offline. Discovering films needs a connection; your own collection does not.', nokey: 'Discovering films needs your free TMDB key.', refused: 'TMDB did not accept the key. Check it in Preferences.', busy: 'TMDB is receiving too many requests. Try again in a moment.', missing: 'TMDB has no record of this film.', unreachable: 'TMDB could not be reached just now.' };
export const cleanKey = s => { const x = String(s || '').replace(/\s/g, ''); return /^[0-9a-f]{32}$/i.test(x) || /^[\w-]+\.[\w-]+\.[\w-]+$/.test(x) ? x : ''; };
const LOCALE = { en: 'en-US', fr: 'fr-FR', ar: 'ar-SA' };
// Either form of key works: the short one goes in the address, the long one in a header.
async function get(path, params = {}, { key = C.key, keep = true } = {}) {
  if (!key) throw new ApiError('nokey');
  const q = new URLSearchParams(Object.entries(params).filter(([, v]) => v !== '' && v !== undefined && v !== null)), name = `${path}?${q}`, hit = keep && await cached(name); if (hit) return hit;
  if (!navigator.onLine) throw new ApiError('offline');
  const long = key.includes('.'); if (!long) q.set('api_key', key); let r;
  try { r = await fetch(`${API}${path}?${q}`, { signal: AbortSignal.timeout?.(20000), credentials: 'omit', referrerPolicy: 'no-referrer', headers: long ? { Authorization: 'Bearer ' + key } : {} }); } catch { throw new ApiError('unreachable'); }
  if (!r.ok) throw new ApiError(r.status === 401 || r.status === 403 ? 'refused' : r.status === 404 ? 'missing' : r.status === 429 ? 'busy' : 'unreachable');
  const j = await r.json().catch(() => { throw new ApiError('unreachable'); }); if (keep) remember(name, j); return j;
}
export const check = key => get('/configuration', {}, { key, keep: false });
const lang = () => LOCALE[C.prefs.lang] || 'en-US';
// Every film that was shown lately, so a press on it finds its details.
export const known = new Map();
const genres = m => (m.genre_ids || (m.genres || []).map(g => g.id)).map(id => GENRES[id] || m.genres?.find(g => g.id === id)?.name).filter(Boolean);
const film = m => { const r = { tmdb: m.id, title: m.title || m.original_title || 'Untitled', orig: m.original_title && m.original_title !== m.title ? m.original_title : '', date: m.release_date || '', year: (m.release_date || '').slice(0, 4), genres: genres(m), gids: m.genre_ids || [], desc: m.overview || '', poster: m.poster_path || '', backdrop: m.backdrop_path || '', vote: m.vote_average || 0, votes: m.vote_count || 0, lang: m.original_language || '', pop: m.popularity || 0 }; if (!known.has(r.tmdb) || !known.get(r.tmdb).full) known.set(r.tmdb, r); return r; };
const pageOf = j => ({ list: (j.results || []).filter(m => m.id).map(film), more: (j.page || 1) < Math.min(j.total_pages || 1, 500) });
export const search = async (q, page = 1, year = '') => pageOf(await get('/search/movie', { query: q, page, primary_release_year: year, include_adult: false, language: lang() }));
export const people = async q => ((await get('/search/person', { query: q, include_adult: false, language: lang() })).results || []).map(p => ({ id: p.id, name: p.name, job: p.known_for_department || '', pic: p.profile_path || '', known: (p.known_for || []).map(m => m.title || m.name).filter(Boolean) }));
// One person's films, with what they did in each.
export async function person(id) {
  const j = await get(`/person/${+id}`, { append_to_response: 'movie_credits', language: lang() }), by = new Map();
  for (const [m, role] of [...(j.movie_credits?.crew || []).map(m => [m, m.job]), ...(j.movie_credits?.cast || []).map(m => [m, 'Actor'])]) { if (m.adult) continue; const x = by.get(m.id) || { ...film(m), roles: [] }; if (role && !x.roles.includes(role)) x.roles.push(role); by.set(m.id, x); }
  return { id: j.id, name: j.name, job: j.known_for_department || '', pic: j.profile_path || '', list: [...by.values()].sort((a, b) => b.pop - a.pop) };
}
const today = () => new Date().toISOString().slice(0, 10);
const discover = async (p, page) => pageOf(await get('/discover/movie', { include_adult: false, include_video: false, language: lang(), page, 'primary_release_date.lte': today(), ...p }));
const span = rt => { const [a, b] = RTR[rt] || ['', '']; return { 'with_runtime.gte': a || (b ? 40 : ''), 'with_runtime.lte': b }; };   // shorter than 40 minutes is a short film, or a length nobody recorded
const years = (a, b) => ({ 'primary_release_date.gte': a ? `${a}-01-01` : '', 'primary_release_date.lte': b && `${b}-12-31` < today() ? `${b}-12-31` : today() });
export const FILTER = { genre: '', lang: '', country: '', y1: '', y2: '', rt: '', vote: '', sort: 'popularity.desc' };
export const byFilter = (f, page) => discover({ sort_by: f.sort, with_genres: f.genre, with_original_language: f.lang, with_origin_country: f.country, ...span(f.rt), ...years(f.y1, f.y2), 'vote_average.gte': f.vote, 'vote_count.gte': f.vote || f.sort.startsWith('vote') ? 100 : '' }, page);
export const forYou = page => { const p = C.prefs, g = [...new Set([...p.genres, ...p.moods.flatMap(m => FEEL[m]?.[1] || [])])]; return discover({ sort_by: 'popularity.desc', with_genres: g.join('|'), with_original_language: p.langs.join('|'), with_origin_country: p.countries.join('|'), ...span(p.rt), ...years(p.y1, p.y2), 'vote_average.gte': 6, 'vote_count.gte': 40 }, page); };
export const browse = async (k, page) => pageOf(await get({ trend: '/trending/movie/week', popular: '/movie/popular', top: '/movie/top_rated' }[k], { page, language: lang() }));
export async function details(id) {
  const m = await get(`/movie/${+id}`, { append_to_response: 'credits', language: lang() }), base = film(m);
  if (!base.desc && C.prefs.lang !== 'en') base.desc = (await get(`/movie/${+id}`, { language: 'en-US' }).catch(() => ({}))).overview || '';   // no synopsis in the chosen language
  const r = { ...base, genres: genres(m), runtime: m.runtime || 0, countries: m.origin_country?.length ? m.origin_country : (m.production_countries || []).map(c => c.iso_3166_1), director: [...new Set((m.credits?.crew || []).filter(c => c.job === 'Director').map(c => c.name))], cast: (m.credits?.cast || []).slice(0, 12).map(c => ({ n: c.name, c: c.character || '' })), full: true };
  known.set(r.tmdb, r); return r;
}
// A copy of the poster, so the collection keeps its look without a connection.
export async function fetchPoster(path) { try { const r = await fetch(img(path), { mode: 'cors', credentials: 'omit', referrerPolicy: 'no-referrer' }); if (r.ok) return await r.blob(); } catch { /* shown online only */ } return null; }
export const dataUrl = async file => { const b = await shrink(file, 420); return new Promise((ok, no) => { const r = new FileReader(); r.onload = () => ok(r.result); r.onerror = no; r.readAsDataURL(b); }); };
