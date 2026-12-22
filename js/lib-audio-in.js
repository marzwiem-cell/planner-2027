// Bringing audiobooks in: the user's own files, and free LibriVox recordings.
import * as U from './util.js';
import { icon } from './icons.js';
import { A, on, field, opts, sheet, ask, toast, closeSheet } from './ui.js';
import * as D from './lib-db.js';
import * as K from './lib-core.js';
import * as X from './lib-api.js';
import { FileError } from './lib-files.js';
import { unpack } from './lib-zip.js';
import { soundKind, tags, lengthOf, MIME, NAMES } from './lib-tags.js';
import { tracks, isText, hasAudio, span, online, clock, stop } from './lib-audio.js';
import { cover, by } from './lib-parts.js';
import { V } from './lib-views.js';
const { esc } = U, { L, book, put } = D, $ = id => document.getElementById(id), go = h => { location.hash = h; };
const busy = (t, p) => sheet(t, `<div class="lbusy"><span class="spin"></span><p id="aubusy">${p}</p></div>`), say = t => { const e = $('aubusy'); if (e) e.textContent = t; };
const people = s => s.split(/[,;\n]/).map(x => x.trim()).filter(Boolean), order = new Intl.Collator('en', { numeric: true, sensitivity: 'base' }), num = v => Math.max(0, +v || 0);
const common = l => { const x = new Set(l.filter(Boolean)); return x.size === 1 ? [...x][0] : ''; };
const LOCKED = 'This audiobook is locked by its shop (DRM), so it can only be played in that shop\'s own app.', MUTE = 'This phone cannot play this kind of sound. MP3 and M4B files work.';
// Zip files are opened, and pictures beside the sound become the cover.
async function unfold(files) {
  const out = [], pics = []; let name = '';
  for (const f of files) {
    if (!/\.zip$/i.test(f.name) && !f.type.includes('zip')) { (f.type.startsWith('image/') ? pics : out).push(f); continue; }
    name = f.name.replace(/\.zip$/i, ''); let z; try { z = await unpack(f); } catch { throw new FileError('This .zip could not be opened. The file may be damaged.'); }
    for (const [n, get] of z) { const base = n.split('/').pop(); if (n.includes('__MACOSX') || base.startsWith('.')) continue; if (NAMES.test(base)) { say(base); out.push(new File([await get('')], base)); } else if (/\.(jpe?g|png)$/i.test(base)) pics.push(new File([await get('image/jpeg')], base)); }
  }
  pics.sort((a, b) => /cover|folder|front/i.test(b.name) - /cover|folder|front/i.test(a.name)); return { files: out, pic: pics[0] || null, name };
}
async function read(given) {
  const { files, pic, name } = await unfold(given); if (!files.length) throw new FileError('No sound was found in there. MP3 and M4B files work.'); const list = [], bad = [];
  for (const [i, f] of files.entries()) {
    say(files.length > 1 ? `Reading ${i + 1} of ${files.length}` : f.name); const kind = await soundKind(f);
    if (!MIME[kind]) { bad.push([f.name, kind === 'locked' ? LOCKED : kind === 'other' ? MUTE : 'This is not a sound file.']); continue; }
    const blob = new Blob([f], { type: MIME[kind] }), secs = await lengthOf(blob).catch(() => 0); if (!secs) { bad.push([f.name, MUTE]); continue; } list.push({ blob, name: f.name, size: f.size, mime: MIME[kind], secs: Math.round(secs * 10) / 10, ...await tags(f, kind) });
  }
  if (!list.length) throw new FileError(bad[0][1]); const byNo = list.every(x => x.track) && new Set(list.map(x => x.disc * 1e4 + x.track)).size === list.length;
  list.sort((a, b) => byNo ? a.disc - b.disc || a.track - b.track : order.compare(a.name, b.name)); const plain = s => s.replace(/\.\w{2,4}$/, '').replace(/_+/g, ' ').trim(), one = list.length === 1 ? list[0] : null;
  // The number shared by every title is worth nothing, so equal titles give way to the file names.
  const same = !one && new Set(list.map(x => x.title)).size < list.length; for (const x of list) if (same || !x.title) x.title = plain(x.name);
  let stem = one ? '' : list[0].name; while (stem && !list.every(x => x.name.startsWith(stem))) stem = stem.slice(0, -1); const img = list.find(x => x.cover)?.cover || pic;
  return { list, bad, title: common(list.map(x => x.album)) || one?.title || plain(name) || plain(stem.replace(/[\s\d_.-]+$/, '')) || plain(list[0].name), authors: people(common(list.map(x => x.artist)) || common(list.map(x => x.band))), cover: img ? await X.shrink(img).catch(() => null) : null };
}
export async function takeAudio(given, id) {
  const d = busy('Reading the recording', esc(given.length > 1 ? `${given.length} files` : given[0].name)), sizes = U.sum([...given].map(f => f.size)); let p;
  try { const e = await navigator.storage?.estimate?.().catch(() => null); if (e?.quota && e.quota - e.usage < sizes * 1.1) throw new FileError(`There is not enough room on this device. The recording needs ${D.size(sizes)}.`); p = await read([...given]); } catch (e) { console.warn(e); sheet('This recording was not added', `<p>${esc(e instanceof FileError ? e.message : 'The files could not be read.')}</p>`); return; }
  if (!d.open) return; const at = id && book(id), l = p.list, can = L.books.filter(b => !b.audio?.item).sort((a, b) => a.title.localeCompare(b.title)), near = !at && (can.find(b => K.same(b, p)) || can.find(b => b.title.toLowerCase() === p.title.toLowerCase())), total = U.sum(l.map(x => x.size)), had = at && hasAudio(at);
  sheet(at ? 'Add this recording' : 'Add this audiobook', `<div class="rs0">${p.cover ? `<span class="cv"><img src="${URL.createObjectURL(p.cover)}" alt=""></span>` : cover({ title: at?.title || p.title, authors: p.authors })}<div><b dir="auto" style="overflow-wrap:anywhere">${esc(at?.title || p.title)}</b><p class="soft sm">${l.length} file${l.length > 1 ? 's' : ''}, ${span(l)}, ${D.size(total)}</p></div></div>
  ${at ? (had ? '<p>These parts will follow the ones already here.</p>' : '') : `${can.length ? field('Place it with', `<select name="to" id="lto">${opts([['', 'A new book'], ...can.map(b => [b.id, b.title])], near?.id || '')}</select>`) : ''}<div id="lnew" class="stack" ${near ? 'hidden' : ''}>${field('Title', `<input name="title" maxlength="300" dir="auto" value="${esc(p.title)}">`)}${field('Author', `<input name="authors" maxlength="300" dir="auto" value="${esc(p.authors.join(', '))}">`)}</div>`}
  ${l.length > 1 ? `<details><summary class="lk">See the order of the parts</summary><ol class="auo">${l.map(x => `<li dir="auto">${esc(x.title)} <span class="soft">${clock(x.secs)}</span></li>`).join('')}</ol></details>` : l[0].chapters ? `<p class="soft sm">${l[0].chapters.length} chapters found inside.</p>` : ''}${p.bad.length ? `<div class="note"><p>Left out: ${p.bad.map(([n]) => esc(n)).join(', ')}. ${p.bad[0][1]}</p></div>` : ''}<p class="soft sm">The recording is copied into this browser only. It is not sent anywhere.</p>`, f => {
    const b = at || f.to && book(f.to); if (!b && !f.title.trim()) return 'A title is needed.'; setTimeout(() => keepOwn(p, b, f));
  }, { save: at ? 'Add the recording' : 'Add to my library' });
  const to = $('lto'); if (to) to.onchange = () => { $('lnew').hidden = !!to.value; };
}
async function keepOwn(p, b, f) {
  busy('Saving the recording', 'Copying it to this device. Please keep the planner open.'); const done = [];
  try { for (const [i, x] of p.list.entries()) { if (p.list.length > 1) say(`Part ${i + 1} of ${p.list.length}. Please keep the planner open.`); const id = U.uid(); await D.storeFile(id, x.blob); done.push(id); } }
  catch (e) { console.warn(e); for (const id of done) await D.dropFile(id).catch(() => {}); sheet('The recording was not saved', `<p>${e?.name === 'QuotaExceededError' ? 'This device has no room left for it. Freeing some space will help.' : 'The browser could not store the files.'} Nothing was added.</p>`); return; }
  const n = b ? { ...book(b.id) } : K.newBook({ title: f.title.trim(), authors: people(f.authors || '') }), from = Math.max(-1, ...n.files.filter(x => !isText(x)).map(x => x.n || 0)) + 1;
  n.files = [...n.files, ...p.list.map((x, i) => ({ id: done[i], name: x.name, type: 'audio', mime: x.mime, size: x.size, secs: x.secs, title: x.title, n: from + i, ...(x.chapters ? { chapters: x.chapters } : {}), added: U.today(), pages: 0, pos: null, at: '' }))];
  if (!await put('books', n)) { for (const id of done) await D.dropFile(id).catch(() => {}); closeSheet(); return; }
  if (p.cover && !D.coverUrls.has(n.id) && !n.coverUrl) await D.setCover(n.id, p.cover); navigator.storage?.persist?.().catch(() => {}); closeSheet(); toast(`Saved on this device, ${D.size(U.sum(p.list.map(x => x.size)))}`); go('library-listen-' + n.id); D.redraw();
}
on('l-au-add', id => { const i = document.createElement('input'); i.type = 'file'; i.multiple = true; i.id = 'lfile'; i.hidden = true; i.onchange = () => { const l = [...i.files]; i.remove(); if (l.length) takeAudio(l, typeof id === 'string' ? id : ''); }; $('lfile')?.remove(); document.body.append(i); i.click(); return false; });
on('l-au-del', id => { const b = book(id), l = b?.files.filter(f => !isText(f)) || []; if (!l.length) return false; const kept = !!b.audio?.item; ask(kept ? 'Remove it from this phone?' : 'Delete the recording?', `${l.length} sound file${l.length > 1 ? 's' : ''}, ${D.size(U.sum(l.map(f => f.size)))}, will be removed from this device. ${kept ? 'You can still listen with a connection, from the same place.' : 'The book, its notes and its progress stay, and you can upload the files again.'}`, kept ? 'Remove' : 'Delete the recording', () => { (async () => { stop(); if (!await put('books', { ...book(id), files: b.files.filter(isText), audio: kept ? book(id).audio : null })) return; for (const f of l) await D.dropFile(f.id).catch(() => {}); D.redraw(); toast(kept ? 'Removed from this phone' : 'Recording deleted'); })(); }); return false; });

/* LibriVox */
const mins = s => s ? U.hm(Math.max(1, s / 60)) : 'length not recorded';
export const audioOut = () => {
  const F = V.find; return `<p class="soft sm" style="margin-bottom:10px">Each of these is a complete recording that you can listen to, free and legally.</p><section class="card">${F.list.map((r, i) => `<div class="bl res"><button ${A('l-au-res', i)}>${cover(r, 's')}<span><span class="t" dir="auto">${esc(r.title)}</span><span class="m" dir="auto">${by(r)}</span><span class="m">${[mins(r.secs), K.langName(r.lang)].filter(Boolean).map(esc).join(' · ')}</span><span class="tags">${L.books.some(b => b.audio?.item === r.key) ? `<span class="tag">${icon('check')}In my library</span>` : ''}<span class="tag g">${icon('listen')}Can be listened to</span></span></span></button></div>`).join('')}</section>`;
};
on('l-au-res', async i => {
  const r = V.find.list?.[+i]; if (!r) return false; const mine = L.books.find(b => b.audio?.item === r.key), free = L.books.filter(b => !hasAudio(b)).sort((a, b) => a.title.localeCompare(b.title)), near = free.find(b => K.same(b, r)) || free.find(b => b.title.toLowerCase() === r.title.toLowerCase()); let rec = null, err = false;
  const body = () => `<div class="rs0">${cover(r)}<div><h2 dir="auto">${esc(r.title)}</h2><p dir="auto">${by(r)}</p><p class="soft sm">${[mins(r.secs), K.langName(r.lang)].filter(Boolean).map(esc).join(', ')}</p>${mine ? `<a class="lk" href="#library-listen-${mine.id}">${icon('check')}Already in my library</a>` : ''}</div></div>${rec ? `${rec.desc ? `<details class="dsc" ${rec.desc.length < 300 ? 'open' : ''}><summary><b>About this recording</b></summary><p dir="auto">${esc(rec.desc)}</p></details>` : ''}<div><p class="sm" style="margin-bottom:6px">Hear how it is read</p><audio controls preload="none" src="${esc(online(r.key, rec.tracks[0].n))}"></audio></div><p class="soft sm">${rec.tracks.length} part${rec.tracks.length > 1 ? 's' : ''}, ${D.size(U.sum(rec.tracks.map(t => t.z)))} if you keep it all on this phone.</p>` : err ? '<p>The parts of this recording could not be loaded just now, so it cannot be added yet. Try again in a moment.</p>' : '<div class="lbusy"><span class="spin"></span><p class="soft">Fetching its parts…</p></div>'}<a class="lk" href="${esc(r.url)}" target="_blank" rel="noopener noreferrer">${icon('out')}Its page at the Internet Archive</a>`;
  const d = sheet('Add this audiobook', `<div id="rsb">${body()}</div>${free.length ? field('Place it with', `<select name="to">${opts([['', 'A new book'], ...free.map(b => [b.id, b.title])], near?.id || '')}</select>`) : ''}`, f => { if (!rec) return err ? 'The recording could not be loaded. Close this and try again.' : 'One moment, its parts are still loading.'; add(f.to); }, { save: 'Add to My Library' }), box = d.querySelector('#rsb');
  async function add(to) {
    const audio = { item: r.key, tracks: rec.tracks, k: rec.tracks[0].n, at: 0, rate: 1 }, link = { label: 'Recording at the Internet Archive', url: r.url }, old = to && book(to);
    const b = old ? { ...old, audio, links: [...old.links.filter(x => x.url !== r.url), link] } : K.newBook({ title: r.title, authors: r.authors, lang: r.lang, desc: rec.desc, coverUrl: r.cover, links: [link], source: { name: 'LibriVox', url: r.url }, audio }); if (!await put('books', b)) return; toast('Added to your library'); go('library-listen-' + b.id);
  }
  try { rec = await X.recording(r.key); if (!rec.tracks.length) throw new Error('empty'); } catch (e) { console.warn(e); err = true; } if (box.isConnected) box.innerHTML = body(); return false;
});
// Keeps an online recording on the phone, track by track. What has arrived stays, even if the rest does not.
let keeping = null;
on('l-au-keep', id => {
  if (keeping) { keeping.off = true; return false; } const b = book(id), l = tracks(b).filter(t => !t.file), job = keeping = { off: false }, all = l.length, show = n => { const e = $('aukeep'); if (e) e.innerHTML = `<div class="lbusy"><span class="spin"></span><p>Part ${n + 1} of ${all} is arriving. You can go on listening. <button class="lk" ${A('l-au-keep', id)}>Stop</button></p></div>`; };
  (async () => {
    let n = 0, why = ''; navigator.storage?.persist?.().catch(() => {});
    for (const t of l) {
      if (job.off || !book(id)) break; show(n);
      try { const e = await navigator.storage?.estimate?.().catch(() => null); if (e?.quota && e.quota - e.usage < t.size * 1.1) throw Object.assign(new Error('full'), { name: 'QuotaExceededError' }); const r = await fetch(t.url, { credentials: 'omit', referrerPolicy: 'no-referrer' }); if (!r.ok) throw new Error('answer ' + r.status); const x = await r.blob(); if (!x.size || t.size && Math.abs(x.size - t.size) > t.size * .02) throw new Error('incomplete'); const fid = U.uid(); await D.storeFile(fid, new Blob([x], { type: 'audio/mpeg' })); const c = book(id); if (!c || !await put('books', { ...c, files: [...c.files, { id: fid, name: t.k, src: t.k, type: 'audio', mime: 'audio/mpeg', size: x.size, secs: t.secs, title: t.title, n, added: U.today(), pages: 0, pos: null, at: '' }] })) { await D.dropFile(fid).catch(() => {}); break; } n++; }
      catch (e) { console.warn(e); why = e.name === 'QuotaExceededError' ? 'This device has no room left for the rest.' : navigator.onLine ? 'The Internet Archive did not let the rest through.' : 'The connection was lost.'; break; }
    }
    keeping = null; D.redraw(); if (why) sheet(n ? 'Part of it is here' : 'It could not be kept', `<p>${why} ${n ? `${n} part${n > 1 ? 's are' : ' is'} on this phone. Press the button again to continue.` : 'You can still listen with a connection. You can also download the files from its page, then upload them here.'}</p><a class="lk" href="https://archive.org/details/${encodeURIComponent(b.audio.item)}" target="_blank" rel="noopener noreferrer">${icon('out')}Its page at the Internet Archive</a>`); else if (!job.off) toast('The whole recording is on this phone');
  })(); return false;
});

/* Read back from a backup */
const txt = (s, n) => String(s ?? '').slice(0, n);
export const tidyTrack = f => f.type !== 'audio' ? {} : { mime: Object.values(MIME).includes(f.mime) ? f.mime : 'audio/mpeg', secs: num(f.secs), title: txt(f.title, 300), n: num(f.n), ...(f.src ? { src: txt(f.src, 300) } : {}), chapters: Array.isArray(f.chapters) && f.chapters.length > 1 ? f.chapters.filter(c => Array.isArray(c) && Number.isFinite(c[0])).slice(0, 1000).map(c => [num(c[0]), txt(c[1], 300)]) : undefined };
export const tidyAudio = a => { if (!a || typeof a !== 'object') return null; const o = { at: num(a.at), rate: U.clamp(num(a.rate) || 1, .5, 3) }; if (a.k) o.k = txt(a.k, 300); if (/^[\w.-]{2,120}$/.test(a.item) && Array.isArray(a.tracks) && a.tracks.length) Object.assign(o, { item: a.item, tracks: a.tracks.filter(t => t?.n).slice(0, 2000).map(t => ({ n: txt(t.n, 300), t: txt(t.t, 300), s: num(t.s), z: num(t.z) })) }); return o; };
