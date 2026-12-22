// The Cinematic Corner's own storage: one IndexedDB database, apart from the planner's data and from the library.
import { toast } from './ui.js';
const NAME = 'planner2027-cinema', KV = ['meta', 'posters', 'own', 'cache'];
export const LISTS = ['films', 'entries', 'lists', 'nights'];
export const SUGGESTED = ['Comfort Movies', 'Thought-provoking Films', 'Beautiful Cinematography', 'International Cinema', 'Psychological Thrillers', 'Films to Rewatch', 'Weekend Picks'];
export const NIGHT = { on: true, dow: 3, time: '', remind: '', cal: true };
export const PREFS = { lang: 'en', sort: 'added', genres: [], moods: [], langs: [], countries: [], rt: '', y1: '', y2: '' };
// Everything is kept in memory so pages can be drawn at once. `own` holds the posters uploaded by hand.
export const C = { ready: false, ok: true, films: [], entries: [], lists: [], nights: [], night: { ...NIGHT }, prefs: { ...PREFS }, key: '', own: {} };
export const posterUrls = new Map();
let dbp;
const open = () => dbp ??= new Promise((ok, no) => {
  const r = indexedDB.open(NAME, 1);
  r.onupgradeneeded = () => { LISTS.forEach(s => r.result.createObjectStore(s, { keyPath: 'id' })); KV.forEach(s => r.result.createObjectStore(s)); };
  r.onsuccess = () => { r.result.onversionchange = () => { r.result.close(); dbp = null; }; r.result.onclose = () => { dbp = null; }; ok(r.result); };
  r.onerror = () => no(r.error); r.onblocked = () => no(new Error('blocked'));
}).catch(e => { dbp = null; throw e; });
// One transaction. It counts as done only when the browser says it is complete.
export async function tx(stores, mode, fn) {
  const db = await open();
  return new Promise((ok, no) => { const t = db.transaction(stores, mode); let out; const r = fn(t); if (r && 'onsuccess' in r) r.onsuccess = () => { out = r.result; }; t.oncomplete = () => ok(out); t.onerror = t.onabort = () => no(t.error || new Error('aborted')); });
}
export const redraw = () => dispatchEvent(new Event('planner:draw'));
const bc = 'BroadcastChannel' in window ? new BroadcastChannel(NAME) : null;
export const tellOthers = () => bc?.postMessage(1);
if (bc) bc.onmessage = () => load().then(redraw);
const failed = e => { C.ok = false; console.warn('Films not saved', e); toast(e?.name === 'QuotaExceededError' ? 'This device is out of space, so that was not saved.' : 'The Cinematic Corner could not save that. Please try again.'); redraw(); return false; };
const all = async s => { const [k, v] = await Promise.all([tx([s], 'readonly', t => t.objectStore(s).getAllKeys()), tx([s], 'readonly', t => t.objectStore(s).getAll())]); return k.map((x, i) => [x, v[i]]); };

// Pictures copied from TMDB are only a convenience for offline use. They are dropped after five months and fetched again when needed.
const KEEP = 150 * 864e5;
export async function load() {
  try {
    const got = await Promise.all(LISTS.map(s => tx([s], 'readonly', t => t.objectStore(s).getAll()))); LISTS.forEach((s, i) => { C[s] = got[i]; });
    const meta = Object.fromEntries(await all('meta')); C.night = { ...NIGHT, ...meta.night }; C.prefs = { ...PREFS, ...meta.prefs }; C.key = meta.key || ''; C.own = Object.fromEntries(await all('own'));
    if (!meta.seeded) {
      if (!C.lists.length) C.lists = SUGGESTED.map((name, n) => ({ id: 'c' + n, name, n, updated: 0 }));
      await tx(['meta', 'lists'], 'readwrite', t => { C.lists.forEach(s => t.objectStore('lists').put(s)); t.objectStore('meta').put(true, 'seeded'); });
    }
    const pics = await all('posters'), old = pics.filter(([, v]) => !v?.blob || Date.now() - v.t > KEEP).map(([k]) => k), have = new Map(pics.filter(([k]) => !old.includes(k)));
    for (const [k, u] of posterUrls) if (!have.has(k)) { URL.revokeObjectURL(u); posterUrls.delete(k); }
    for (const [k, v] of have) if (!posterUrls.has(k)) posterUrls.set(k, URL.createObjectURL(v.blob));
    if (old.length) await tx(['posters'], 'readwrite', t => { old.forEach(k => t.objectStore('posters').delete(k)); });
    C.ok = true;
  } catch (e) { C.ok = false; console.warn('Cinematic Corner unavailable', e); }
  C.ready = true;
}
export async function setMeta(k, v) { C[k] = v; try { await tx(['meta'], 'readwrite', t => { t.objectStore('meta').put(v, k); }); tellOthers(); return true; } catch (e) { return failed(e); } }
export const pref = (k, v) => setMeta('prefs', { ...C.prefs, [k]: v });

// Records: shown at once, then written. A failed write is always said.
export async function put(store, rec, quiet, stamp = Date.now()) {   // details renewed from TMDB keep the old stamp: they are not a change of the user's
  rec.updated = stamp; const i = C[store].findIndex(x => x.id === rec.id); if (i < 0) C[store].push(rec); else C[store][i] = rec;
  try { await tx([store], 'readwrite', t => { t.objectStore(store).put(rec); }); C.ok = true; if (!quiet) tellOthers(); return true; } catch (e) { return failed(e); }
}
export async function del(store, id) { C[store] = C[store].filter(x => x.id !== id); try { await tx([store], 'readwrite', t => { t.objectStore(store).delete(id); }); tellOthers(); return true; } catch (e) { return failed(e); } }
export const film = id => C.films.find(f => f.id === id);
export const byTmdb = n => n ? C.films.find(f => f.tmdb === n) : undefined;
export const entriesOf = id => C.entries.filter(e => e.film === id).sort((a, b) => a.date < b.date ? 1 : a.date > b.date ? -1 : b.created - a.created);
export async function setPoster(id, blob) { try { await tx(['posters'], 'readwrite', t => { t.objectStore('posters').put({ t: Date.now(), blob }, id); }); } catch { return; } if (posterUrls.has(id)) URL.revokeObjectURL(posterUrls.get(id)); posterUrls.set(id, URL.createObjectURL(blob)); }
export async function setOwn(id, url) { url ? C.own[id] = url : delete C.own[id]; try { await tx(['own'], 'readwrite', t => { url ? t.objectStore('own').put(url, id) : t.objectStore('own').delete(id); }); tellOthers(); return true; } catch (e) { return failed(e); } }
// Takes a film away with its journal entries, and hands back a way to undo. Movie nights keep the title they had.
export async function removeFilm(id) {
  const f = film(id); if (!f) return null; const es = entriesOf(id), own = C.own[id], ns = C.nights.filter(n => n.film === id), cleared = ns.map(n => ({ ...n, film: '', title: f.title }));
  const write = back => tx(['films', 'entries', 'own', 'nights', 'posters'], 'readwrite', t => {
    if (back) t.objectStore('films').put(f); else { t.objectStore('films').delete(id); t.objectStore('own').delete(id); t.objectStore('posters').delete(id); }
    es.forEach(e => back ? t.objectStore('entries').put(e) : t.objectStore('entries').delete(e.id)); if (back && own) t.objectStore('own').put(own, id); (back ? ns : cleared).forEach(n => t.objectStore('nights').put(n));
  });
  try { await write(false); } catch (e) { failed(e); return null; } await load(); tellOthers();
  return async () => { try { await write(true); await load(); tellOthers(); redraw(); } catch (e) { failed(e); } };
}
export async function empty() { await tx([...LISTS, ...KV], 'readwrite', t => { [...LISTS, ...KV].forEach(s => t.objectStore(s).clear()); }); await load(); tellOthers(); }

// Answers from TMDB are kept a day, so the same page is not asked for twice.
export const cached = async k => { try { const r = await tx(['cache'], 'readonly', t => t.objectStore('cache').get(k)); return r && Date.now() - r.t < 864e5 ? r.v : null; } catch { return null; } };
export const remember = async (k, v) => { try { await tx(['cache'], 'readwrite', t => { const s = t.objectStore('cache'), c = s.openCursor(); c.onsuccess = () => { const r = c.result; if (!r) { s.put({ t: Date.now(), v }, k); return; } if (Date.now() - r.value.t > 864e5) r.delete(); r.continue(); }; }); } catch { /* only a convenience */ } };
