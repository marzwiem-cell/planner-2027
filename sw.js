// Offline copy of the app. Raise VERSION with every release so devices pick up the new files together.
const VERSION = 'v101';
const CORE = ['./', 'index.html', 'manifest.webmanifest', 'relay/worker.js', 'css/app.css', 'css/library.css', 'css/train.css', 'css/quarter.css', 'css/alive.css', 'css/air.css', 'css/themes.css', 'css/cine.css', 'icons/tmdb.svg', 'css/vision.css', 'css/shop.css', 'css/habits.css', 'css/garden.css', 'css/dance.css', 'icons/camille.webp', ...['app', 'dance', 'dance-core', 'dance-coach', 'camille', 'camille-class', 'camille-words', 'camille-room', 'dance-moves', 'dance-beat', 'dance-music', 'dance-media', 'dance-db', 'flora', 'views-garden', 'util', 'store', 'plan', 'courses', 'icons', 'motifs', 'sun', 'alive', 'air', 'sound', 'views-sound', 'cycle', 'bloom', 'vase', 'words', 'scene', 'themes', 'views-modes', 'views-check', 'ui', 'views-home', 'views-study', 'views-calendar', 'views-care', 'habits', 'views-habits', 'views-finance', 'views-review', 'views-read', 'views-focus', 'views-cycle', 'views-settings', 'lib', 'lib-db', 'lib-core', 'lib-api', 'lib-zip', 'lib-files', 'lib-parts', 'lib-views', 'lib-acts', 'lib-marks', 'lib-turn', 'lib-tags', 'lib-audio', 'lib-audio-in', 'lib-voice', 'lib-teller', 'lib-teller-work', 'lib-reader', 'cine', 'cine-db', 'cine-core', 'cine-api', 'cine-views', 'cine-acts', 'train', 'train-data', 'train-cards', 'train-mock', 'train-oral', 'train-work', 'train-plan', 'train-backup', 'views-quarter', 'quarter-art', 'vision', 'vision-fix', 'vision-db', 'vision-core', 'vision-free', 'vision-edit', 'vision-find', 'vision-out', 'shop-fix', 'wish', 'wish-edit', 'wish-share', 'wish-read', 'groceries'].map(f => `js/${f}.js`), ...['cormorant-garamond-latin-500-normal', 'cormorant-garamond-latin-500-italic', 'cormorant-garamond-latin-600-normal', 'figtree-latin-wght-normal'].map(f => `fonts/${f}.woff2`), 'icons/planner-bloom-192.png', 'icons/planner-bloom-512.png', 'icons/favicon.svg', 'data/courses/index.json', 'data/train/index.json', 'data/train/mocks.json', 'data/train/dossiers.md', 'data/adhkar.json', 'fonts/amiri-arabic-400-normal.woff2'];
// The Quran text and its fonts never change with a release, so they keep their own copy and are downloaded once.
const QURAN = 'quran-1', QFILES = ['data/quran/qalun.json', 'fonts/UthmanicQaloun.ttf'];
// The PDF and EPUB readers, kept the same way. Character maps and spare fonts join them when a book needs one.
const READER = 'reader-1', RFILES = ['pdfjs/pdf.js', 'pdfjs/pdf.worker.js', 'pdfjs/wasm/openjpeg.wasm', 'pdfjs/wasm/jbig2.wasm', 'pdfjs/wasm/qcms_bg.wasm', 'epub/jszip.js', 'epub/epub.js', 'coach/atelier3d.js', 'coach/camille2.glb', 'fonts/literata.woff2', 'fonts/literata-italic.woff2', 'fonts/lora.woff2', 'fonts/lora-italic.woff2', 'fonts/atkinson.woff2', 'fonts/atkinson-italic.woff2'].map(f => 'vendor/' + f);
const NAME = 'planner-' + VERSION;
self.addEventListener('install', e => e.waitUntil((async () => {
  const c = await caches.open(NAME); await c.addAll(CORE.map(u => new Request(u, { cache: 'reload' })));
  // Course pages are kept too, one by one, so a missing page never blocks the app.
  const ids = await (await c.match('data/courses/index.json')).json();
  await Promise.allSettled(ids.map(async id => { const u = `data/courses/${id}.md`, r = await fetch(u, { cache: 'reload' }); if (r.ok) await c.put(u, r); }));
  const tids = await (await c.match('data/train/index.json')).json();
  await Promise.allSettled(tids.map(async id => { const u = `data/train/${id}.md`, r = await fetch(u, { cache: 'reload' }); if (r.ok) await c.put(u, r); }));
  // The full written answers, one file for each question that has one.
  const papers = (await (await c.match('data/train/mocks.json')).json()).papers, reps = papers.flatMap(p => p.qs.flatMap((q, n) => q.rep ? [`data/train/rep/${p.id}.${n}.md`] : []));
  await Promise.allSettled(reps.map(async u => { const r = await fetch(u, { cache: 'reload' }); if (r.ok) await c.put(u, r); }));
  const qc = await caches.open(QURAN);
  await Promise.allSettled(QFILES.map(async u => { if (await qc.match(u)) return; const r = await fetch(u, { cache: 'reload' }); if (r.ok) await qc.put(u, r); }));
  const rc = await caches.open(READER);
  await Promise.allSettled(RFILES.map(async u => { if (await rc.match(u)) return; const r = await fetch(u, { cache: 'reload' }); if (r.ok) await rc.put(u, r); }));
  // Everything is stored, so the new version takes over now instead of waiting for every window to close.
  await self.skipWaiting();
})()));
self.addEventListener('activate', e => e.waitUntil((async () => { for (const k of await caches.keys()) if (k.startsWith('planner-') && k !== NAME) await caches.delete(k); const q = await caches.open(QURAN); for (const r of await q.keys()) if (!QFILES.some(u => r.url.endsWith('/' + u))) await q.delete(r); const rc = await caches.open(READER); for (const u of ['vendor/coach/three.js', 'vendor/coach/coach.glb', 'vendor/coach/camille.glb']) await rc.delete(u); await self.clients.claim(); })()));
// Something shared to the planner from another app. It is set aside on the device, and the wishlist takes it in when it opens.
async function receive(req) {
  try {
    const f = await req.formData(), k = Date.now(), c = await caches.open('shared-in'), t = n => String(f.get(n) || ''), pics = f.getAll('files').filter(x => typeof x !== 'string' && x.size).slice(0, 8);
    for (const [i, p] of pics.entries()) await c.put(`shared/${k}/${i}`, new Response(p, { headers: { 'content-type': p.type || 'image/jpeg' } }));
    await c.put(`shared/${k}/about`, new Response(JSON.stringify({ title: t('title'), text: t('text'), url: t('url'), pics: pics.length })));
    return Response.redirect('./#wishlist-shared', 303);
  } catch { return Response.redirect('./#wishlist-failed', 303); }
}
self.addEventListener('fetch', e => {
  if (e.request.method === 'POST' && e.request.url === new URL('share', self.registration.scope).href) { e.respondWith(receive(e.request)); return; }
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith((async () => { const big = QFILES.some(u => e.request.url.split('?')[0].endsWith('/' + u)), c = await caches.open(big ? QURAN : e.request.url.startsWith(new URL('vendor/', self.registration.scope).href) ? READER : NAME), hit = await c.match(e.request, { ignoreSearch: true }) || (e.request.mode === 'navigate' && await c.match('index.html')); if (hit) return hit; const r = await fetch(e.request); if (r.ok) c.put(e.request, r.clone()); return r; })());
});
