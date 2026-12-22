// The wishlist. A picture alone or a link alone is enough; everything else can come later, or never.
import * as U from './util.js';
import { S, save } from './store.js';
import { A, on, head, toast, field, sheet, tick } from './ui.js';
import { icon } from './icons.js';
import { empty } from './motifs.js';
import { urlOf, missing } from './vision-db.js';
import { host, webUrl, capture, open, editRows } from './wish-edit.js';
import { arrived } from './wish-share.js';
const { esc } = U, W = () => S.wish;
let cat = '', view = 'want', q = '', shopping = false, installed = () => matchMedia('(display-mode: standalone)').matches;
const redraw = () => dispatchEvent(new Event('planner:draw'));
export const label = w => w.name || host(w.link) || '';
const money = (n, c) => U.money(n, c).replace(/\.0+(?= )/, '');
const catName = id => W().cats.find(c => c.id === id)?.name || '';
const ICON = { beauty: 'serum', clothes: 'wishlist', accessories: 'rings', electronics: 'tumbler', home: 'home' };
function face(w) {
  const m = w.imgs[0], u = m && urlOf(m.id);
  if (u) return `<img src="${u}" alt="">`;
  return `<span class="w-no">${icon(m && !missing(m.id) ? 'image' : w.link && !w.cat ? 'link' : ICON[w.cat] || 'heart')}</span>`;
}
function card(w) {
  const l = label(w), say = l || `Wish saved ${U.isDate(w.at) ? U.short(w.at) : ''}`, sub = [w.price ? money(w.price, w.cur || S.fin.currency) : '', w.name && w.link ? host(w.link) : ''].filter(Boolean).join(', ');
  return `<article class="w-card ${w.got ? 'got' : ''}"><button class="w-open" ${A('w-open', w.id)} aria-label="${esc(say)}"><span class="w-pic">${face(w)}</span>${l ? `<b dir="auto">${esc(l)}</b>` : ''}${sub ? `<span class="soft sm">${esc(sub)}</span>` : ''}</button><button class="w-fav" aria-pressed="${w.fav}" ${A('w-fav', w.id)} aria-label="A favourite: ${esc(say)}">${icon('heart')}</button><div class="w-foot">${tick(w.got, 'w-got', w.id, `Bought: ${say}`)}<span class="soft sm">${w.got ? 'Bought ' + U.fmt(w.got, { day: 'numeric', month: 'short' }) : 'I bought it'}</span></div></article>`;
}
// Shops whose own search address was checked on 22 December 2026. Every other shop is searched through Google, limited to its site.
const g = (s, site) => 'https://www.google.com/search?q=' + encodeURIComponent((site ? `site:${site} ` : '') + s);
const SHOPS = [
  ['Google', [], s => g(s)], ['Google Images', [], s => g(s) + '&udm=2'],
  ['Fatales', ['beauty'], s => g(s, 'fatales.tn')], ['Parashop', ['beauty'], s => g(s, 'parashop.tn')],
  ['Zara', ['clothes', 'accessories'], s => 'https://www.zara.com/tn/fr/search?searchTerm=' + encodeURIComponent(s)], ['Mango', ['clothes', 'accessories'], s => g(s, 'shop.mango.com/tn')],
  ['Tunisianet', ['electronics', 'home'], s => 'https://www.tunisianet.com.tn/recherche?controller=search&s=' + encodeURIComponent(s)], ['Mytek', ['electronics', 'home'], s => g(s, 'mytek.tn')],
];
const shops = () => [...SHOPS.filter(x => !x[1].length || !cat || x[1].includes(cat) || !SHOPS.some(y => y[1].includes(cat))), ...W().shops.map(x => [x.name, [], s => g(s, x.site)])];
const search = () => `<details class="card w-find" ${shopping ? 'open' : ''}><summary><h2>Search the shops</h2></summary><p class="soft sm">Opens the shop or Google in your browser. Only the words you type are sent there.</p><input id="w-q" type="search" data-i="wq" maxlength="100" placeholder="What are you looking for?" aria-label="What are you looking for?" value="${esc(q)}"><div class="chips">${shops().map(([n, , f], i) => `<a class="chip w-shop" data-n="${i}" target="_blank" rel="noopener noreferrer" href="${esc(f(q.trim()))}">${esc(n)}${icon('out')}</a>`).join('')}</div><button class="lk" ${A('w-shops')}>${icon('plus')}My own shops</button></details>`;
const how = () => `<details class="w-how"><summary>How do I save something I see in another app?</summary><p>${installed() ? 'In a shop, your browser, Instagram or your gallery, tap <b>Share</b> and choose <b>Planner</b>. A page, a picture or a screenshot is saved here at once.' : 'Install the planner first, from <a href="#settings">Settings</a>. Then tap <b>Share</b> in any app and choose <b>Planner</b>.'}</p><p>If Planner is not in the list yet, close the planner, leave the phone charging on Wi-Fi for a while, then look again. Until then, copy the link or the picture and tap <b>Paste</b> here.</p></details>`;
export function wishlist() {
  const all = W().items, side = all.filter(w => !!w.got === (view === 'got')); if (cat && !W().cats.some(c => c.id === cat)) cat = '';
  const list = side.filter(w => !cat || w.cat === cat).sort((a, b) => view === 'got' ? (a.got < b.got ? 1 : a.got > b.got ? -1 : 0) : b.fav - a.fav || (a.id < b.id ? 1 : -1));
  const sums = {}; list.forEach(w => { if (w.price) { const c = w.cur || S.fin.currency; sums[c] = (sums[c] || 0) + w.price; } });
  const total = Object.entries(sums).map(([c, n]) => money(n, c)).join(' and '), priced = list.filter(w => w.price).length;
  return head('Wishlist', 'Everything that caught your eye.', '', 'wishlist') + `<section class="card w-add"><div class="w-three"><label class="btn" tabindex="0">${icon('image')}Add a picture<input type="file" id="w-file" accept="image/*" multiple></label><button class="btn o" ${A('w-paste')}>${icon('paste')}Paste</button><button class="btn o" ${A('w-new')}>${icon('edit')}Write it</button></div>${how()}<button class="lk" ${A('w-helper')}>${icon('download')}${W().helper ? 'Links are filled in for you' : 'Fill in photo and price from links'}</button></section>` +
  (all.length ? `<div class="w-bar"><div class="seg" role="group" aria-label="Show"><button class="chip" aria-pressed="${view === 'want'}" ${A('w-view', 'want')}>I want</button><button class="chip" aria-pressed="${view === 'got'}" ${A('w-view', 'got')}>Bought</button></div><button class="lk" ${A('w-cats')}>Edit categories</button></div><div class="chips w-cats" role="group" aria-label="Category">${[['', 'All'], ...W().cats.map(c => [c.id, c.name])].map(([k, l]) => `<button class="chip" aria-pressed="${cat === k}" ${A('w-cat', k)} dir="auto">${esc(l)}</button>`).join('')}</div>` : '') +
  (list.length ? `<div class="w-grid">${list.map(card).join('')}</div>${total ? `<p class="soft sm w-sum">${esc(total)} in all${priced < list.length ? `, counting the ${priced} with a price` : ''}</p>` : ''}` : `<section class="card" style="margin-bottom:18px">${empty(!all.length ? 'Nothing here yet. A picture of something you like is enough to begin.' : view === 'got' ? 'Things you mark as bought will rest here.' : cat ? `Nothing in ${esc(catName(cat))} yet.` : 'Nothing waiting here.')}</section>`) + search();
}
export function afterDraw() {
  const f = document.getElementById('w-file'); if (f) f.onchange = async () => { const l = [...f.files]; f.value = ''; if (l.length) await capture({ files: l, cat }); };
  document.querySelector('.w-find')?.addEventListener('toggle', e => { shopping = e.target.open; });
  document.querySelectorAll('.w-shop').forEach(a => a.addEventListener('click', e => { if (!q.trim()) { e.preventDefault(); document.getElementById('w-q').focus(); toast('Write what you are looking for first'); } }));
  arrived();
}
export const live = ['wq'];
export const inputs = { wq: (_, v) => { q = v; const l = shops(); document.querySelectorAll('.w-shop').forEach(a => { a.href = l[a.dataset.n][2](q.trim()); }); return false; } };
const find = id => W().items.find(w => w.id === id);
on('w-view', v => { view = v; }); on('w-cat', c => { cat = c; }); on('w-new', () => { open(null, { cat }); return false; });
on('w-open', id => { const w = find(id); if (w) open(w); return false; });
on('w-fav', id => { const w = find(id); w.fav = !w.fav; save(); });
on('w-got', id => { const w = find(id), was = w.got; w.got = was ? '' : U.today(); save(); toast(was ? 'Back on your wishlist' : 'Bought. Enjoy it!', () => { w.got = was; save(); redraw(); }); });
// What was copied: a picture, a link, or words.
on('w-paste', async () => {
  try {
    for (const it of await navigator.clipboard.read()) {
      const t = it.types.find(x => x.startsWith('image/')); if (t) { await capture({ files: [await it.getType(t)], cat }); return false; }
      if (it.types.includes('text/plain')) { const s = (await (await it.getType('text/plain')).text()).trim(); if (s) { await capture({ text: s, cat }); return false; } }
    }
    toast('Nothing copied yet. Copy a link or a picture first.');
  } catch { open(null, { cat }); toast('The planner could not read what you copied. Paste the link in the form.'); }
  return false;
});
on('w-cats', () => { editRows('Categories', W().cats, l => { W().cats = l; W().items.forEach(w => { if (!l.some(c => c.id === w.cat)) w.cat = ''; }); save(); }, 'Clear a name to remove a category. Its wishes stay, without a category.'); return false; });
on('w-shops', () => { sheet('My own shops', `${W().shops.map(s => `<div class="row sp"><span><b>${esc(s.name)}</b><br><span class="soft sm">${esc(s.site)}</span></span><button type="button" class="ib" ${A('w-shop-del', s.id)} aria-label="Remove ${esc(s.name)}">${icon('trash')}</button></div>`).join('')}${field('Name', '<input name="name" maxlength="40" required>')}${field('Website', '<input name="site" maxlength="200" required placeholder="example.tn" autocapitalize="none" inputmode="url">')}<p class="soft sm">The planner searches it through Google.</p>`, f => {
  const u = webUrl(/^https?:/i.test(f.site.trim()) ? f.site.trim() : 'https://' + f.site.trim()); if (!u || !new URL(u).hostname.includes('.')) return 'This does not look like a website.'; if (!f.name.trim()) return 'Give the shop a name.'; W().shops.push({ id: U.uid(), name: f.name.trim(), site: host(u) }); save(); toast('Shop added'); }, { save: 'Add this shop' }); return false; });
on('w-shop-del', id => { W().shops = W().shops.filter(s => s.id !== id); save(); document.getElementById('dlg').close(); toast('Shop removed'); });
