// Takes in what other apps shared. The service worker set it aside (see receive in sw.js); here it becomes a wish.
import { toast } from './ui.js';
import { capture } from './wish-edit.js';
let busy = false, looked = false;
export async function arrived() {
  const h = location.hash, sent = h === '#wishlist-shared' || h === '#wishlist-failed'; if (busy || looked && !sent) return; busy = looked = true;
  if (sent) history.replaceState(null, '', '#wishlist'); if (h === '#wishlist-failed') toast('That could not be received. Try sharing it again.');
  try {
    if (!('caches' in window) || !await caches.has('shared-in')) return;
    const c = await caches.open('shared-in'), keys = await c.keys(), ks = [...new Set(keys.map(r => r.url.match(/shared\/(\d+)\//)?.[1]).filter(Boolean))].sort(); let n = 0, got = 0;
    for (const k of ks) {
      const mine = keys.filter(r => r.url.includes(`shared/${k}/`)), a = await c.match(`shared/${k}/about`), t = a ? await a.json() : {}, files = [];
      for (const r of mine) if (!r.url.endsWith('/about')) files.push(await (await c.match(r)).blob());
      if (await capture({ ...t, files })) got++; n++; for (const r of mine) await c.delete(r);
    }
    if (n && !got) toast('There was nothing to save in what was shared.'); else if (got > 1) toast(`${got} wishes saved`);
  } catch { toast('What you shared could not be opened. It will be tried again next time.'); }
  finally { busy = false; }
}
