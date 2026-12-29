// Sound files added to the studio stay in this phone's own storage. They are never sent anywhere and are not part of the backup.
const open = () => new Promise((ok, no) => { const r = indexedDB.open('planner2027-dance', 1); r.onupgradeneeded = () => r.result.createObjectStore('files'); r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); });
const tx = async (mode, fn) => { const db = await open(); try { return await new Promise((ok, no) => { const t = db.transaction('files', mode); let out; const r = fn(t.objectStore('files')); r.onsuccess = () => { out = r.result; }; t.oncomplete = () => ok(out); t.onerror = t.onabort = () => no(t.error || new Error('aborted')); }); } finally { db.close(); } };
export const put = (id, blob) => tx('readwrite', s => s.put(blob, id));
export const get = id => tx('readonly', s => s.get(id)).catch(() => null);
export const drop = id => tx('readwrite', s => s.delete(id)).catch(() => {});
