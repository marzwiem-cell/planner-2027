// The vision board's pictures. They live in their own IndexedDB on this device and leave it only inside a backup or an export.
import * as U from './util.js';
import { S, snapshots } from './store.js';
const NAME = 'planner2027-vision', MAX = 1600;
let dbp; const urls = new Map(), gone = new Set(), asked = new Set();
const open = () => dbp ??= new Promise((ok, no) => {
  const r = indexedDB.open(NAME, 1);
  r.onupgradeneeded = () => r.result.createObjectStore('img');
  r.onsuccess = () => { r.result.onversionchange = () => { r.result.close(); dbp = null; }; r.result.onclose = () => { dbp = null; }; ok(r.result); };
  r.onerror = () => no(r.error);
}).catch(e => { dbp = null; throw e; });
// Counts as done only when the browser says the transaction is complete.
async function tx(mode, fn) { const db = await open(); return new Promise((ok, no) => { const t = db.transaction('img', mode); let out; const r = fn(t.objectStore('img')); if (r) r.onsuccess = () => { out = r.result; }; t.oncomplete = () => ok(out); t.onerror = t.onabort = () => no(t.error || new Error('aborted')); }); }
export const redraw = () => dispatchEvent(new Event('planner:draw'));
const show = (id, blob) => { if (urls.has(id)) URL.revokeObjectURL(urls.get(id)); urls.set(id, URL.createObjectURL(blob)); gone.delete(id); };
export const missing = id => gone.has(id), get = id => tx('readonly', s => s.get(id));
// The address of a picture, or nothing yet: it is then fetched and the page drawn again.
export function urlOf(id) {
  if (!urls.has(id) && !gone.has(id) && !asked.has(id)) { asked.add(id); get(id).then(b => { b ? show(id, b) : gone.add(id); }).catch(() => gone.add(id)).then(() => { asked.delete(id); if (!asked.size) redraw(); }); }
  return urls.get(id) || '';
}
export async function keep(id, blob) { await tx('readwrite', s => { s.put(blob, id); }); show(id, blob); }
// Made smaller before it is stored, and turned the right way up. The original stays in the gallery, untouched. Drawing it again also leaves out the place and date hidden in the file.
async function shrink(file) {
  const im = await createImageBitmap(file, { imageOrientation: 'from-image' }), k = Math.min(1, MAX / Math.max(im.width, im.height)), c = document.createElement('canvas');
  c.width = Math.max(1, Math.round(im.width * k)); c.height = Math.max(1, Math.round(im.height * k));
  const x = c.getContext('2d'); x.fillStyle = '#FFFDF8'; x.fillRect(0, 0, c.width, c.height); x.imageSmoothingQuality = 'high'; x.drawImage(im, 0, 0, c.width, c.height); im.close();
  const blob = await new Promise((ok, no) => c.toBlob(b => b ? ok(b) : no(new Error('empty')), 'image/jpeg', .84));
  return { blob, r: +(c.height / c.width).toFixed(4) };
}
export class Unreadable extends Error {}
// Stores one picture and hands back its record for a card.
export async function store(file, extra = {}) {
  let p; try { p = await shrink(file); } catch { throw new Unreadable(); }
  const id = U.uid(); await keep(id, p.blob); return { id, r: p.r, cx: .5, cy: .5, z: 1, cap: '', ...extra };
}
export const asText = blob => new Promise((ok, no) => { const r = new FileReader(); r.onload = () => ok(r.result); r.onerror = () => no(r.error); r.readAsDataURL(blob); });
const ids = () => [...new Set(S.vision.cards.flatMap(c => c.imgs.map(m => m.id)))];
export const count = () => ids().length;
// The wishlist keeps its pictures here too, so one backup, one clean-up and one erase cover both.
const wished = () => S.wish.items.flatMap(w => w.imgs.map(m => m.id)), everyId = () => [...new Set([...ids(), ...wished()])];
// For the backup: every picture as text. `lost` counts those that could not be read, so that it can be said.
export async function forBackup() {
  const out = {}; let lost = 0;
  for (const id of everyId()) try { const b = await get(id); if (b) out[id] = await asText(b); else lost++; } catch { lost++; }
  return { part: Object.keys(out).length ? { visionPhotos: out } : {}, lost };
}
export async function fromBackup(map) {
  let bad; for (const [id, d] of Object.entries(map)) { if (typeof d !== 'string' || !d.startsWith('data:image/jpeg;base64,')) continue; try { await keep(id, new Blob([Uint8Array.from(atob(d.slice(23)), c => c.charCodeAt(0))], { type: 'image/jpeg' })); } catch (e) { bad = e; } }
  if (bad) throw bad;
}
export async function wipe() { await tx('readwrite', s => { s.clear(); }); urls.forEach(u => URL.revokeObjectURL(u)); urls.clear(); }
// Pictures no longer used are kept while one of the daily safety copies still names them, then cleared.
export async function tidy() {
  try {
    const all = await tx('readonly', s => s.getAllKeys()); if (!all.length) return;
    const text = JSON.stringify(S.vision.cards) + JSON.stringify(S.wish.items) + (await snapshots()).map(x => x[1]).join(''), old = all.filter(id => !text.includes(`"${id}"`) && Date.now() - parseInt(String(id).slice(0, 8), 36) > 864e5);
    if (old.length) await tx('readwrite', s => { old.forEach(id => s.delete(id)); });
  } catch { /* only tidying */ }
}
export async function space() { let n = 0; for (const id of ids()) n += (await get(id).catch(() => null))?.size || 0; return { size: n, kept: await navigator.storage?.persisted?.().catch(() => false), free: await navigator.storage?.estimate?.().then(e => e.quota - e.usage).catch(() => 0) }; }
