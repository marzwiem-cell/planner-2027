// Saving a wish and changing it. Whatever arrives is stored first, then its page opens, so nothing is lost if the phone rings.
import * as U from './util.js';
import { S, save } from './store.js';
import { A, on, toast, opts, field, sheet, closeSheet } from './ui.js';
import { icon } from './icons.js';
import { blankWish } from './shop-fix.js';
import { store, urlOf, get } from './vision-db.js';
import { addTx } from './views-finance.js';
import { ready, check, readLink } from './wish-read.js';
const { esc } = U, W = () => S.wish, redraw = () => dispatchEvent(new Event('planner:draw'));
export const webUrl = s => { try { const u = new URL(s); return /^https?:$/.test(u.protocol) ? u.href : ''; } catch { return ''; } };
export const host = s => { const u = webUrl(s); return u ? new URL(u).hostname.replace(/^(www|m)\./, '') : ''; };
// Splits shared words into a link and a name. On Android the link usually comes inside the text.
export function readText({ title = '', text = '', url = '' }) {
  const all = [url, text, title].join('\n'), m = all.match(/https?:\/\/[^\s<>"]+/i), link = m ? webUrl(m[0].replace(/[),.;!]+$/, '')) : '', clean = s => s.replace(/https?:\/\/[^\s<>"]+/gi, ' ').replace(/\s+/g, ' ').trim();
  const t = clean(title), x = clean(text), name = (t || x).slice(0, 140); return { link, name, note: t && x && x !== t ? x.slice(0, 600) : '' };
}
async function pictures(files) { const out = []; let bad = 0; for (const f of files) try { const { id, r } = await store(f); out.push({ id, r }); } catch { bad++; } if (bad) toast(bad === 1 ? 'One picture could not be read' : `${bad} pictures could not be read`); return out; }
export async function capture({ files = [], cat = '', title, text, url }) {
  const imgs = await pictures(files), t = readText({ title, text, url }); if (!imgs.length && !t.link && !t.name) return null;
  const w = { ...blankWish(), id: U.uid(), at: U.today(), cat, imgs, ...t }; W().items.push(w); save(); open(w, { fresh: true }); redraw(); return w;
}
let draft = null, src = null, fresh = false;
const strip = () => draft.imgs.map((m, i) => `<figure><img src="${urlOf(m.id)}" alt="Picture ${i + 1}">${`<button type="button" class="ib" ${A('w-img-del', m.id)} aria-label="Remove picture ${i + 1}">${icon('close')}</button>`}</figure>`).join('');
const paint = () => { const b = document.querySelector('#dlg .w-strip'); if (b) { b.innerHTML = strip(); b.dataset.n = draft.imgs.length; } };
const name = w => w.name || host(w.link) || 'A picture without a name';
export function open(w, { fresh: f = false, cat = '' } = {}) {
  src = w; fresh = f; draft = w ? structuredClone(w) : { ...blankWish(), cat };
  // A picture shared alone may belong to something already saved.
  const others = f && draft.imgs.length && !draft.link && !draft.name ? W().items.filter(x => x.id !== w.id && !x.got).slice(-30).reverse() : [], link = webUrl(draft.link);
  const d = sheet(f ? 'Saved' : w ? 'Your wish' : 'A new wish', `${f ? '<p class="soft">It is on your wishlist. Everything below is optional.</p>' : ''}<div class="w-strip" data-n="${draft.imgs.length}">${strip()}</div><div class="row wrap"><label class="btn o s" tabindex="0">${icon('image')}${draft.imgs.length ? 'Another picture' : 'Add a picture'}<input type="file" id="w-more" accept="image/*" multiple></label>${link ? `<a class="btn o s" href="${esc(link)}" target="_blank" rel="noopener noreferrer">${icon('out')}Open the page</a>` : ''}${w && draft.imgs.length && canShare() ? `<button type="button" class="btn o s" ${A('w-lens')}>${icon('search')}Find who sells it</button>` : ''}</div>${ready() ? `<div class="w-read"><button type="button" class="btn o s" ${A('w-fill')} ${link ? '' : 'hidden'}>${icon('download')}Fill in from the page</button><p class="soft sm" role="status"></p></div>` : ''}
  ${others.length ? field('This picture is for', `<select name="into">${opts([['', 'A new wish'], ...others.map(x => [x.id, name(x)])], '')}</select>`) : ''}${field('Name', `<input name="name" maxlength="140" dir="auto" value="${esc(draft.name)}">`)}${field('Category', `<select name="cat">${opts([['', 'None yet'], ...W().cats.map(c => [c.id, c.name])], draft.cat)}</select>`)}<div class="row">${field('Price', `<input name="price" type="number" inputmode="decimal" min="0" step="any" value="${draft.price ?? ''}">`)}${field('Currency', `<input name="cur" maxlength="3" value="${esc(draft.cur || S.fin.currency)}">`)}</div>${field('Link', `<input name="link" inputmode="url" autocapitalize="none" maxlength="3000" value="${esc(draft.link)}">`)}${field('Size, colour or shade', `<input name="size" maxlength="80" dir="auto" value="${esc(draft.size)}">`)}${field('Description', `<textarea name="desc" maxlength="1000" dir="auto">${esc(draft.desc)}</textarea>`)}${field('My note', `<textarea name="note" maxlength="1000" dir="auto">${esc(draft.note)}</textarea>`)}${w?.got && S.fin.on ? S.fin.tx.some(t => t.id === w.fin) ? '<p class="soft sm">Recorded in Finances.</p>' : `<button type="button" class="lk" ${A('w-fin', w.id)}>${icon('finance')}Record it in Finances</button>` : ''}`, keep, { save: f ? 'Done' : 'Save', extra: w ? `<button type="button" class="btn q" ${A('w-del', w.id)}>Remove</button>` : '' });
  const more = d.querySelector('#w-more'); more.onchange = async () => { const mine = draft, l = await pictures([...more.files]); mine.imgs.push(...l); more.value = ''; if (mine === draft) paint(); };
  const l = d.querySelector('[name=link]'), b = d.querySelector('[data-a=w-fill]'); if (b) { l.addEventListener('change', () => { b.hidden = !l.value.trim(); if (l.value.trim() && l.value.trim() !== draft.link) fill(); }); if (f && link) fill(); }
}
// Puts what the shop states into the empty fields, for the user to look over. Anything already written stays.
async function fill() {
  const mine = draft, form = document.querySelector('#dlg form'), el = n => form.querySelector(`[name=${n}]`), say = t => { if (form.isConnected) form.querySelector('.w-read p').textContent = t; }, b = form.querySelector('[data-a=w-fill]'), v = el('link').value.trim(), u = webUrl(v) || webUrl('https://' + v);
  if (!u || b.disabled) return; if (!navigator.onLine) { say('You are offline. The link is kept, and you can fill in the rest later.'); return; }
  b.disabled = true; say('Reading the page'); const given = fresh ? src.name : '';
  try {
    const r = await readLink(u); if (mine !== draft || !form.isConnected) return; const got = [], put = (n, x, l) => { const e = el(n); if (x && (!e.value.trim() || n === 'name' && given && e.value === given)) { e.value = x; got.push(l); } };
    put('name', r.name, 'name'); if (r.price && !el('price').value) { el('price').value = r.price; el('cur').value = r.cur; got.push('price'); } put('desc', r.desc, 'description');
    if (r.blob && !mine.imgs.length) { const l = await pictures([r.blob]); if (mine !== draft || !form.isConnected) return; if (l.length) { mine.imgs.push(...l); paint(); got.push('photo'); } }
    const no = [[r.price || el('price').value, 'price'], [mine.imgs.length, 'photo']].filter(x => !x[0]).map(x => x[1]);
    say(`${got.length ? `Filled in from ${host(u)}: ${got.join(', ')}. Look it over, then tap ${fresh ? 'Done' : 'Save'}.` : 'Nothing new was found on the page.'}${no.length ? ` Not found: ${no.join(' and ')}.` : ''}${!r.price && r.seen ? ` The page mentions ${r.seen}, so the price is left to you.` : ''}`);
  } catch { say('This shop did not let the planner read its page. The link is kept, and you can fill in the rest yourself.'); }
  finally { b.disabled = false; }
}
on('w-fill', () => { fill(); return false; });
// The helper's code, ready to paste. It is fetched when the window opens, so the copy happens within the tap.
let code = ''; const getCode = () => fetch('relay/worker.js').then(r => r.ok ? r.text() : '').then(t => { code = t.includes('PLANNER') ? t : ''; }).catch(() => {});
on('w-copy', async () => { try { if (!code) await getCode(); if (!code) throw 0; await navigator.clipboard.writeText(code); toast('Copied. Now paste it in Cloudflare.'); } catch { toast('It could not be copied. Check your connection and try again.'); } return false; });
// The address of the user's own helper. It is stored on the device and never in the code.
on('w-helper', () => { getCode(); sheet('Fill in from links', `<p>The planner cannot open a shop's page by itself. Your own helper on Cloudflare fetches it. Your links go to that helper and to the shop, nowhere else.</p>${W().helper ? '' : `<a class="btn o s" style="justify-self:start" href="https://deploy.workers.cloudflare.com/?url=https://github.com/marzwiem-cell/planner-2027/tree/main/relay" target="_blank" rel="noopener noreferrer">${icon('out')}Create my helper</a><p class="soft sm">Then paste below the address Cloudflare gives you. It ends in workers.dev.</p><details class="w-how"><summary>It did not work? Do it without GitHub</summary><ol class="w-steps"><li>Copy the helper: <button type="button" class="btn o s" ${A('w-copy')}>${icon('copy')}Copy the code</button></li><li><a href="https://dash.cloudflare.com/?to=/:account/workers-and-pages" target="_blank" rel="noopener noreferrer">Open Cloudflare</a>. Tap <b>Create application</b>, then <b>Start with Hello World</b>, then <b>Deploy</b>.</li><li>Tap <b>Edit code</b>. Clear everything there, paste, and tap <b>Deploy</b>.</li><li>Copy the address ending in workers.dev and paste it below.</li></ol></details>`}${field('Address of my helper', `<input name="h" inputmode="url" autocapitalize="none" maxlength="300" placeholder="https://" value="${esc(W().helper)}">`)}<p class="soft sm">Clear it to switch this off.</p>`, (f, form) => {
  const v = f.h.trim(); if (!v) { W().helper = ''; save(); return; } const u = webUrl(/^https?:/i.test(v) ? v : 'https://' + v); if (!u.startsWith('https://')) return 'The address has to begin with https://';
  const a = new URL(u), at = a.origin + a.pathname, p = form.querySelector('.err'); p.hidden = false; p.textContent = 'Checking'; check(at).then(ok => { if (!form.isConnected) return; if (!ok) { p.textContent = 'No answer from that address. Check it, and your connection.'; return; } W().helper = at; save(); closeSheet(); toast('Ready. Paste a link to try it.'); }); return 'Checking';
}, { save: 'Connect' }); return false; });
function keep(f) {
  const link = f.link.trim(), cur = f.cur.trim().toUpperCase(), t = link ? webUrl(link) || webUrl('https://' + link) : ''; if (link && (!t || !new URL(t).hostname.includes('.'))) return 'The link does not look like a web address. Correct it or clear it.';
  if (f.price && !(+f.price >= 0)) return 'Write the price as a number, or leave it empty.'; if (f.price && !/^[A-Z]{3}$/.test(cur)) return 'Write the currency with three letters, such as TND or EUR.';
  const into = f.into && W().items.find(x => x.id === f.into); if (into) { into.imgs.push(...draft.imgs); W().items = W().items.filter(x => x.id !== src.id); save(); toast('Picture added to ' + name(into)); return; }
  Object.assign(draft, { name: f.name.trim(), cat: f.cat, price: +f.price > 0 ? +f.price : null, cur: +f.price > 0 ? cur : '', link: t, size: f.size.trim(), desc: f.desc.trim(), note: f.note.trim() });
  if (!draft.name && !draft.link && !draft.imgs.length && !draft.note && !draft.desc) return 'Add a picture, a link or a name.';
  if (src) Object.assign(W().items.find(x => x.id === src.id) || {}, draft); else W().items.push({ ...draft, id: U.uid(), at: U.today() });
  save(); if (!fresh) toast(src ? 'Saved' : 'Added to your wishlist');
}
const canShare = () => { try { return !!navigator.canShare?.({ files: [new File(['x'], 'p.jpg', { type: 'image/jpeg' })] }); } catch { return false; } };
on('w-img-del', id => { draft.imgs = draft.imgs.filter(m => m.id !== id); paint(); return false; });
// Hands the picture to an app the user picks, such as Google Lens. Nothing is sent before that choice.
let sending; on('w-lens', async () => { if (!draft.imgs.length) return false; try { const b = sending ??= await get(draft.imgs[0].id); sending = null; if (!b) return false; await navigator.share({ files: [new File([b], 'picture.jpg', { type: 'image/jpeg' })] }); } catch (e) { sending = null; if (e.name !== 'AbortError') toast('Sharing did not work here. Try again.'); } return false; });
on('w-del', id => { const was = W().items; W().items = was.filter(w => w.id !== id); save(); closeSheet(); toast('Removed from your wishlist', () => { W().items = was; save(); redraw(); }); });
on('w-fin', id => { const w = W().items.find(x => x.id === id); closeSheet(); setTimeout(() => addTx({ amount: w.price ?? undefined, cur: w.cur, cat: w.cat === 'beauty' && S.fin.cats.includes('Beauty and personal care') ? 'Beauty and personal care' : S.fin.cats.includes('Shopping') ? 'Shopping' : S.fin.cats[0], note: name(w).slice(0, 200), date: w.got }, t => { w.fin = t; save(); }), 60); return false; });
// Names in a list that can be renamed, reordered, added to and removed. Used for categories and for aisles.
export function editRows(title, rows, done, hint, fixed = '') {
  const row = (id, n) => `<div class="row e-row" data-id="${esc(id)}"><button type="button" class="ib" data-up aria-label="Move up">${icon('up')}</button><input maxlength="50" dir="auto" aria-label="Name" value="${esc(n)}"></div>`;
  const d = sheet(title, `<p class="soft sm">${hint}</p><div class="e-rows">${rows.map(r => row(r.id, r.name)).join('')}</div><button type="button" class="lk" data-more>${icon('plus')}Add another</button>`, () => {
    const l = [...d.querySelectorAll('.e-row')].map(e => ({ id: e.dataset.id, name: e.querySelector('input').value.trim() })).map(r => r.id === fixed && !r.name ? { ...r, name: 'Other' } : r).filter(r => r.name); if (!l.length) return 'Keep at least one.'; done(l); });
  const box = d.querySelector('.e-rows'); box.onclick = e => { const r = e.target.closest('[data-up]')?.closest('.e-row'); if (r?.previousElementSibling) { r.previousElementSibling.before(r); r.querySelector('[data-up]').focus(); } };
  d.querySelector('[data-more]').onclick = () => { box.insertAdjacentHTML('beforeend', row(U.uid(), '')); box.lastElementChild.querySelector('input').focus(); };
}
