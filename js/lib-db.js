// The library's own storage: one IndexedDB database, apart from the planner's data. Book files are kept here as they are, never in localStorage.
import * as U from './util.js';
import { toast } from './ui.js';
const NAME = 'planner2027-library', LISTS = ['books', 'sessions', 'notes', 'shelves'], KV = ['meta', 'files', 'covers', 'cache'];
export const SUGGESTED = ['Literature', 'Personal Development', 'Psychology', 'History', 'Philosophy', 'Spirituality', 'Medicine', 'Science', 'Biography', 'Other'];
const GOALS = { dayMin: 0, dayPages: 0, week: 0, weekUnit: 'min', year: 0, streak: false, remind: false, at: '21:00' };
const PREFS = { theme: 'paper', size: 100, zoom: 1, font: 'literata', lead: 'calm', side: 'calm', turn: 'paper', look: 'ribbon', tint: 'honey', rate: 1, voices: {}, view: 'covers', sort: 'added', google: true };
// Everything except files, kept in memory so pages can be drawn at once.
export const L = { ready: false, ok: true, books: [], sessions: [], notes: [], shelves: [], goals: { ...GOALS }, prefs: { ...PREFS }, key: '' };
export const coverUrls = new Map();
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
const failed = e => { L.ok = false; console.warn('Library not saved', e); toast(e?.name === 'QuotaExceededError' ? 'This device is out of space, so that was not saved.' : 'The library could not save that. Please try again.'); redraw(); return false; };

export async function load() {
  try {
    const got = await Promise.all(LISTS.map(s => tx([s], 'readonly', t => t.objectStore(s).getAll())));
    LISTS.forEach((s, i) => { L[s] = got[i]; });
    const meta = k => tx(['meta'], 'readonly', t => t.objectStore('meta').get(k));
    L.goals = { ...GOALS, ...await meta('goals') }; L.prefs = { ...PREFS, ...await meta('prefs') }; L.key = await meta('googleKey') || '';
    if (!await meta('seeded')) {
      if (!L.shelves.length) L.shelves = SUGGESTED.map((name, n) => ({ id: 's' + n, name, n, updated: 0 }));
      await tx(['meta', 'shelves'], 'readwrite', t => { L.shelves.forEach(s => t.objectStore('shelves').put(s)); t.objectStore('meta').put(true, 'seeded'); });
    }
    const cv = await tx(['covers'], 'readonly', t => t.objectStore('covers').getAllKeys());
    for (const [k, u] of coverUrls) if (!cv.includes(k)) { URL.revokeObjectURL(u); coverUrls.delete(k); }
    for (const k of cv) if (!coverUrls.has(k)) coverUrls.set(k, URL.createObjectURL(await tx(['covers'], 'readonly', t => t.objectStore('covers').get(k))));
    L.ok = true;
  } catch (e) { L.ok = false; console.warn('Library unavailable', e); }
  L.ready = true;
}
export async function setMeta(k, v) { if (k === 'googleKey') L.key = v; else L[k] = v; try { await tx(['meta'], 'readwrite', t => { t.objectStore('meta').put(v, k); }); tellOthers(); return true; } catch (e) { return failed(e); } }
export const goal = (k, v) => setMeta('goals', { ...L.goals, [k]: v });
export const pref = (k, v) => setMeta('prefs', { ...L.prefs, [k]: v });

// Records: shown at once, then written. A failed write is always said.
export async function put(store, rec, quiet) {
  rec.updated = Date.now(); const i = L[store].findIndex(x => x.id === rec.id); if (i < 0) L[store].push(rec); else L[store][i] = rec;
  try { await tx([store], 'readwrite', t => { t.objectStore(store).put(rec); }); L.ok = true; if (!quiet) tellOthers(); return true; } catch (e) { return failed(e); }
}
export async function del(store, id) { L[store] = L[store].filter(x => x.id !== id); try { await tx([store], 'readwrite', t => { t.objectStore(store).delete(id); }); tellOthers(); return true; } catch (e) { return failed(e); } }
export const book = id => L.books.find(b => b.id === id);
export const notesOf = id => L.notes.filter(n => n.book === id).sort((a, b) => b.created - a.created);
export const sessionsOf = id => L.sessions.filter(s => s.book === id).sort((a, b) => a.date < b.date ? 1 : a.date > b.date ? -1 : b.at - a.at);

// Files. Stored, then read back: only a file that really is there is reported as saved.
export async function storeFile(id, blob) {
  await tx(['files'], 'readwrite', t => { t.objectStore('files').put(blob, id); });
  const back = await getFile(id), edge = async b => new Uint8Array(await b.slice(-64).arrayBuffer()).join();
  if (!back || back.size !== blob.size || await edge(back) !== await edge(blob)) { await tx(['files'], 'readwrite', t => { t.objectStore('files').delete(id); }).catch(() => {}); throw new Error('The file did not arrive whole.'); }
}
export const getFile = id => tx(['files'], 'readonly', t => t.objectStore('files').get(id));
export const fileIds = () => tx(['files'], 'readonly', t => t.objectStore('files').getAllKeys());
export const dropFile = id => tx(['files', 'cache'], 'readwrite', t => { t.objectStore('files').delete(id); t.objectStore('cache').delete('loc:' + id); });
export async function setCover(id, blob) {
  try { await tx(['covers'], 'readwrite', t => { blob ? t.objectStore('covers').put(blob, id) : t.objectStore('covers').delete(id); }); } catch (e) { return failed(e); }
  if (coverUrls.has(id)) URL.revokeObjectURL(coverUrls.get(id)); blob ? coverUrls.set(id, URL.createObjectURL(blob)) : coverUrls.delete(id); tellOthers(); return true;
}
export const getCover = id => tx(['covers'], 'readonly', t => t.objectStore('covers').get(id));
// Takes a book away with all that belongs to it, and hands back a way to undo.
export async function removeBook(id) {
  const b = book(id); if (!b) return null;
  const keep = { b, notes: notesOf(id), sessions: sessionsOf(id), cover: await getCover(id).catch(() => null), files: [] };
  for (const f of b.files) keep.files.push([f.id, await getFile(f.id).catch(() => null)]);
  try { await tx(['books', 'notes', 'sessions', 'files', 'covers', 'cache'], 'readwrite', t => { t.objectStore('books').delete(id); t.objectStore('covers').delete(id); keep.notes.forEach(n => t.objectStore('notes').delete(n.id)); keep.sessions.forEach(n => t.objectStore('sessions').delete(n.id)); b.files.forEach(f => { t.objectStore('files').delete(f.id); t.objectStore('cache').delete('loc:' + f.id); }); }); } catch (e) { failed(e); return null; }
  await load(); tellOthers();
  return async () => { try { await tx(['books', 'notes', 'sessions', 'files', 'covers'], 'readwrite', t => { t.objectStore('books').put(b); keep.notes.forEach(n => t.objectStore('notes').put(n)); keep.sessions.forEach(n => t.objectStore('sessions').put(n)); keep.files.forEach(([k, f]) => f && t.objectStore('files').put(f, k)); if (keep.cover) t.objectStore('covers').put(keep.cover, id); }); await load(); tellOthers(); redraw(); } catch (e) { failed(e); } };
}
export async function emptyLibrary() { await tx([...LISTS, ...KV], 'readwrite', t => { [...LISTS, ...KV].forEach(s => t.objectStore(s).clear()); }); await load(); tellOthers(); }

// Search answers are kept a week, so the same question is not sent twice.
const WEEK = 7 * 864e5;
export const cached = async k => { try { const r = await tx(['cache'], 'readonly', t => t.objectStore('cache').get(k)); return r && Date.now() - r.t < (k.startsWith('loc:') ? Infinity : WEEK) ? r.v : null; } catch { return null; } };
export const remember = async (k, v) => { try { await tx(['cache'], 'readwrite', t => { const s = t.objectStore('cache'); s.put({ t: Date.now(), v }, k); const q = s.getAllKeys(); q.onsuccess = () => { const l = q.result.filter(x => !String(x).startsWith('loc:')); if (l.length > 120) l.slice(0, 40).forEach(x => s.delete(x)); }; }); } catch { /* only a convenience */ } };
export async function space() { const e = await navigator.storage?.estimate?.().catch(() => null), kept = await navigator.storage?.persisted?.().catch(() => false); return { files: U.sum(L.books.flatMap(b => b.files.map(f => f.size))), used: e?.usage || 0, quota: e?.quota || 0, kept }; }
export const size = n => n >= 1e9 ? (n / 1e9).toFixed(1) + ' GB' : n >= 1e6 ? (n / 1e6).toFixed(n >= 1e7 ? 0 : 1) + ' MB' : Math.max(1, Math.round(n / 1e3)) + ' KB';
