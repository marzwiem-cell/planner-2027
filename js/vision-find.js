// Pictures from the internet: Wikimedia Commons, a free library whose pictures carry open licences, or an address that allows copying. No account and no key.
import * as U from './util.js';
import { A, on, sheet, field, toast, closeSheet } from './ui.js';
import { addTo } from './vision-edit.js';
const { esc } = U, API = 'https://commons.wikimedia.org/w/api.php?origin=*&format=json&formatversion=2&action=query&prop=imageinfo&iiprop=url%7Cmime%7Cextmetadata&iiextmetadatafilter=Artist%7CLicenseShortName%7CLicenseUrl&';
const plain = h => new DOMParser().parseFromString(h || '', 'text/html').body.textContent.replace(/\s+/g, ' ').trim(), web = u => /^https:\/\//.test(u || '') ? u : /^\/\//.test(u || '') ? 'https:' + u : (u || '').startsWith('http://') ? 'https' + u.slice(4) : '';
let found = [], next = 0, asked = '';
async function ask(q, off) {
  const r = await fetch(`${API}generator=search&gsrnamespace=6&gsrlimit=20&gsroffset=${off}&gsrsearch=${encodeURIComponent('filetype:bitmap ' + q)}&iiurlwidth=330`, { credentials: 'omit', referrerPolicy: 'no-referrer' }); if (!r.ok) throw new Error(r.status); const j = await r.json(); next = j.continue?.gsroffset || 0;
  // Only pictures whose author and licence are stated, so that both can be kept with the picture.
  return (j.query?.pages || []).sort((a, b) => a.index - b.index).map(p => { const i = p.imageinfo?.[0], x = i?.extmetadata || {}; return i && /^image\/(jpeg|png|webp)$/.test(i.mime) && i.thumburl && x.LicenseShortName?.value ? { title: p.title, name: p.title.replace(/^File:|\.\w+$/g, ''), thumb: i.thumburl, by: plain(x.Artist?.value).slice(0, 120) || 'an unnamed author', lic: plain(x.LicenseShortName.value).slice(0, 60), licUrl: web(x.LicenseUrl?.value), src: web(i.descriptionurl) } : null; }).filter(Boolean);
}
const tiles = id => found.map((p, i) => `<button type="button" ${A('v-take', `${id},${i}`)} aria-label="${esc(p.name)}, by ${esc(p.by)}"><img src="${esc(p.thumb)}" alt="" loading="lazy" referrerpolicy="no-referrer"><small>${esc(p.lic)}</small></button>`).join('');
on('v-find', id => {
  const d = sheet('Search a free library', `<p class="soft sm">Pictures come from Wikimedia Commons, where authors share them under open licences. Only the words you search are sent there. The author and licence stay with the picture.</p><div class="row">${field('Search, best in English', '<input name="q" type="search" enterkeyhint="search" maxlength="80">')}</div><button type="button" class="btn" ${A('v-find-go', id)}>Search</button><div class="v-found" aria-live="polite"></div>`, null);
  d.querySelector('form').addEventListener('submit', () => go(id)); d.querySelector('[name=q]').focus(); return false;
});
async function go(id, more) {
  const d = document.getElementById('dlg'), box = d.querySelector('.v-found'), q = more ? asked : d.querySelector('[name=q]')?.value.trim(); if (!box || !q) return;
  asked = q; if (!more) { found = []; box.innerHTML = '<p class="soft">Searching</p>'; }
  try { const l = await ask(q, more ? next : 0); if (asked !== q || !box.isConnected) return; found = more ? [...found, ...l] : l; box.innerHTML = found.length ? `<div class="v-res">${tiles(id)}</div>${next ? `<button type="button" class="lk" ${A('v-find-more', id)}>More pictures</button>` : ''}` : '<p class="soft">Nothing found. Try a simpler word, in English.</p>'; }
  catch { if (box.isConnected) box.innerHTML = `<p class="soft">${navigator.onLine ? 'The library did not answer. Try again in a moment.' : 'You are offline. Searching needs a connection.'}</p>`; }
}
on('v-find-go', id => { go(id); return false; }); on('v-find-more', id => { go(id, true); return false; });
const grab = async u => { const r = await fetch(u, { mode: 'cors', credentials: 'omit', referrerPolicy: 'no-referrer' }); if (!r.ok) throw new Error(r.status); const b = await r.blob(); if (b.size > 4e7) throw new Error('big'); return b; };
on('v-take', async a => {
  const [id, i] = a.split(','), p = found[+i]; if (!p) return false; closeSheet(); toast('Fetching the picture');
  try { const r = await fetch(`${API}titles=${encodeURIComponent(p.title)}&iiurlwidth=1280`, { credentials: 'omit', referrerPolicy: 'no-referrer' }), u = (await r.json()).query.pages[0].imageinfo[0].thumburl; if (await addTo(id, await grab(u), { by: p.by, lic: p.lic, licUrl: p.licUrl, src: p.src })) toast('Picture added, with its author and licence'); }
  catch { toast('That picture could not be fetched. Try again, or choose another.'); } return false;
});
on('v-url', id => { sheet('From a web address', `${field('Address of the picture', '<input name="u" type="url" required placeholder="https://" maxlength="2000">')}<p class="soft sm">Use pictures you own or are allowed to use. Many sites do not let other apps copy their pictures. If one refuses, save it to your device first, where its owner allows that, and add it from there.</p>`, f => {
  let u; try { u = new URL(f.u.trim()); } catch { return 'This does not look like a web address.'; } if (u.protocol !== 'https:') return 'The address has to begin with https://';
  toast('Fetching the picture'); grab(u.href).then(b => addTo(id, b, { src: u.href })).then(ok => ok && toast('Picture added')).catch(() => toast('That site does not let the planner copy this picture. Save it to your device and add it from there.'));
}, { save: 'Add it' }); return false; });
