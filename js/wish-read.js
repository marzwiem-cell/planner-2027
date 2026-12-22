// Reads a product's name, price, description and photo from its page. Only what the shop itself states is used; anything unclear stays empty.
import { S } from './store.js';
export class Refused extends Error {}
const list = x => Array.isArray(x) ? x : x == null ? [] : [x], text = (x, n) => { const d = new DOMParser().parseFromString(String(x ?? '').replace(/<(br|\/p|\/li|\/div)[^>]*>/gi, ' $&'), 'text/html'); return d.body.textContent.replace(/\s+/g, ' ').trim().slice(0, n); };
const type = (x, t) => list(x?.['@type']).some(y => String(y).replace(/^.*[/#]/, '') === t), THREE = ['TND', 'KWD', 'BHD', 'OMR', 'JOD', 'LYD', 'IQD'];
// A price as a number, or null when it could be read two ways: "3,500" may be three and a half dinars or three thousand five hundred.
export function amount(v, cur) {
  if (typeof v === 'number') return v > 0 && isFinite(v) ? v : null;
  const s = String(v ?? '').replace(/[\s\u00a0\u202f']/g, ''); if (!/^\d[\d.,]*$/.test(s)) return null; const d = s.split('.').length - 1, c = s.split(',').length - 1; let n;
  if (d && c) { const last = s.lastIndexOf('.') > s.lastIndexOf(',') ? '.' : ',', other = last === '.' ? ',' : '.'; if (s.split(last).length > 2) return null; n = s.split(other).join('').replace(',', '.'); }
  else if (!d && !c) n = s; else { const sep = d ? '.' : ',', tail = s.split(sep).pop(); if (d + c > 1) { if (!/^\d{1,3}([.,]\d{3})+$/.test(s)) return null; n = s.split(sep).join(''); } else if (tail.length === 3 && !(sep === '.' && THREE.includes(cur))) return null; else n = s.replace(',', '.'); }
  return +n > 0 ? +n : null;
}
const currency = x => /^[A-Z]{3}$/.test(String(x ?? '').trim().toUpperCase()) ? String(x).trim().toUpperCase() : '';
function products(doc) {
  const out = [], walk = (x, deep) => { if (!x || typeof x !== 'object' || deep > 4) return; if (Array.isArray(x)) return x.forEach(y => walk(y, deep + 1)); if (type(x, 'Product') || type(x, 'ProductGroup')) return out.push(x); walk(x['@graph'], deep + 1); walk(x.mainEntity, deep + 1); };
  doc.querySelectorAll('script[type="application/ld+json" i]').forEach(e => { try { walk(JSON.parse(e.textContent.replace(/[\u0000-\u001f]+/g, ' ')), 0); } catch { /* a broken block says nothing */ } }); return out;
}
// Every price the shop states for this product. More than one different price means the shop has not said which applies.
function prices(p) {
  const out = [], add = (v, c) => { c = currency(c); if (v != null && v !== '') out.push({ n: c ? amount(v, c) : null, c, raw: `${v} ${c}`.trim() }); };
  const offer = o => { if (!o || typeof o !== 'object') return; if (o.price != null && o.price !== '') add(o.price, o.priceCurrency); else if (type(o, 'AggregateOffer') || o.lowPrice != null) { add(o.lowPrice, o.priceCurrency); if (o.highPrice != null) add(o.highPrice, o.priceCurrency); } else list(o.priceSpecification).filter(s => !/Strikethrough|ListPrice|SRP|MSRP/i.test(s?.priceType || '')).forEach(s => add(s?.price, s?.priceCurrency)); };
  list(p.offers).forEach(offer); if (!out.length) list(p.hasVariant).forEach(v => list(v?.offers).forEach(offer)); return out;
}
const pic = x => { for (const i of list(x)) { const u = typeof i === 'string' ? i : i?.url || i?.contentUrl; if (typeof u === 'string' && u) return u; if (Array.isArray(u) && u[0]) return u[0]; } return ''; };
export function readPage(html, url) {
  const doc = new DOMParser().parseFromString(html, 'text/html'), meta = (...ks) => { for (const k of ks) { const v = doc.querySelector(`meta[property="${k}" i],meta[name="${k}" i],meta[itemprop="${k}" i]`)?.getAttribute('content')?.trim(); if (v) return v; } return ''; };
  const og = text(meta('og:title', 'twitter:title'), 140), all = products(doc), path = u => { try { return new URL(u, url).pathname.replace(/\/$/, ''); } catch { return ''; } };
  const p = all.length < 2 ? all[0] : all.find(x => x.url && path(x.url) === path(url)) || all.find(x => og && x.name && og.toLowerCase().includes(text(x.name, 140).toLowerCase())), out = { name: '', desc: '', image: '', price: null, cur: '', seen: '' };
  const head = text(doc.querySelector('title')?.textContent, 140), h1 = text(doc.querySelector('h1')?.textContent, 140), wall = /just a moment|access denied|attention required|are you (a )?(human|robot)|captcha|robot check|forbidden|page not found|page introuvable|\b40[34]\b/i;
  if (!p && wall.test(`${head} ${h1}`)) throw new Refused('wall');
  out.name = text(p?.name, 140) || og || (h1 && head ? h1 : ''); out.desc = text(p?.description, 600) || text(meta('og:description', 'description'), 600);
  let l = p ? prices(p) : []; if (!l.length && !(all.length > 1 && !p)) { const v = meta('product:price:amount', 'og:price:amount', 'product:sale_price:amount'), c = meta('product:price:currency', 'og:price:currency', 'product:sale_price:currency'); if (v) l = [{ n: currency(c) ? amount(v, currency(c)) : null, c: currency(c), raw: `${v} ${currency(c)}`.trim() }]; }
  if (!l.length) { const box = doc.querySelectorAll('[itemtype$="schema.org/Product" i]'); if (box.length === 1) { const g = k => { const e = box[0].querySelector(`[itemprop="${k}"]`); return e?.getAttribute('content') || e?.textContent.trim() || ''; }, v = g('price'), c = currency(g('priceCurrency')); if (v) l = [{ n: c ? amount(v, c) : null, c, raw: `${v} ${c}`.trim() }]; out.name ||= text(g('name'), 140); } }
  const kinds = [...new Set(l.map(x => x.raw))]; if (l.length && l.every(x => x.n && x.n === l[0].n && x.c === l[0].c)) { out.price = l[0].n; out.cur = l[0].c; } else if (l.length) out.seen = kinds.slice(0, 3).join(', ').slice(0, 80);
  const img = pic(p?.image) || meta('og:image:secure_url', 'og:image', 'twitter:image', 'twitter:image:src'); try { const u = new URL(img, url); if (img && /^https?:$/.test(u.protocol)) out.image = u.href; } catch { /* no usable picture */ }
  if (!out.name && !out.image && !out.price) throw new Refused('empty'); return out;
}
const ask = u => fetch(`${S.wish.helper}?u=${encodeURIComponent(u)}`, { credentials: 'omit', referrerPolicy: 'no-referrer', signal: AbortSignal.timeout(25000) });
export const ready = () => !!S.wish.helper;
export async function check(address) { try { const r = await fetch(address, { credentials: 'omit', signal: AbortSignal.timeout(12000) }); return r.ok && (await r.json()).helper === 'planner'; } catch { return false; } }
export async function readLink(url) {
  const r = await ask(url); if (!r.ok) throw new Refused(r.status); const kind = r.headers.get('x-page-type') || ''; if (/^image\//i.test(kind)) return { name: '', desc: '', price: null, cur: '', seen: '', image: '', blob: await r.blob() };
  const b = await r.arrayBuffer(), first = new TextDecoder('latin1').decode(b.slice(0, 3000)), cs = kind.match(/charset=["']?([\w-]+)/i)?.[1] || first.match(/<meta[^>]+charset=["']?([\w-]+)/i)?.[1] || 'utf-8'; let html; try { html = new TextDecoder(cs).decode(b); } catch { html = new TextDecoder().decode(b); }
  const out = readPage(html, r.headers.get('x-page-url') || url); if (out.image) try { const i = await ask(out.image); if (i.ok && /^image\//i.test(i.headers.get('x-page-type') || '')) out.blob = await i.blob(); } catch { /* the rest is still useful */ } return out;
}
