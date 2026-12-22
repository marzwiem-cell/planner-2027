// Saving a board or a card as a large picture, or a board as an A4 PDF. Everything is drawn on this device, from the same drawing code as the screen, so layout and type stay the same.
import * as U from './util.js';
import { A, on, sheet, toast } from './ui.js';
import { icon } from './icons.js';
import * as D from './vision-db.js';
import { V, card, board, cat, cardsOf, face, klass, spot, tallness, seal, SPRIG, label, whenOf, pics, fit } from './vision-core.js';
const { esc } = U, DAY = '--bg:#F7F2E8;--card:#FFFDF8;--sand:#E8E0CF;--line:#E2D8C6;--green:#385644;--sage:#B9C3A5;--prog:#8FA07B;--mist:#EAEDDF;--mistl:#C9D1B8;--gold:#C2A66B;--gold2:#7D6532;--ink:#38352F;--soft:#565147;--on:#FFFDF8;--serif:Cormorant,Amiri,Georgia,serif;--sans:Figtree,Amiri,system-ui,sans-serif';
const FONTS = [['Cormorant', 500, 'normal', 'cormorant-garamond-latin-500-normal'], ['Cormorant', 500, 'italic', 'cormorant-garamond-latin-500-italic'], ['Figtree', '300 900', 'normal', 'figtree-latin-wght-normal'], ['Amiri', 400, 'normal', 'amiri-arabic-400-normal']], at = p => new URL('../' + p, import.meta.url).href;
let cssP;
const css = () => cssP ??= Promise.all([fetch(at('css/vision.css')).then(r => r.text()), ...FONTS.map(async ([f, w, s, n]) => `@font-face{font-family:${f};font-weight:${w};font-style:${s};src:url(${await D.asText(await (await fetch(at(`fonts/${n}.woff2`))).blob())}) format("woff2")}`)]).then(([c, ...f]) => `${f.join('')}*{box-sizing:border-box;min-width:0}h1,p{margin:0}.vx{${DAY};width:1000px;color:var(--ink);font:400 16px/1.5 var(--sans)}${c}`).catch(e => { cssP = null; throw e; });
const wait = ms => new Promise(ok => setTimeout(ok, ms));
// HTML of 1000 by h units, drawn onto a canvas.
async function draw(html, h, scale) {
  const box = document.createElement('div'); box.setAttribute('xmlns', 'http://www.w3.org/1999/xhtml'); box.className = 'vx'; box.style.height = h + 'px'; box.innerHTML = html;
  for (const i of box.querySelectorAll('img[data-img]')) { const b = await D.get(i.dataset.img); if (b) i.src = await D.asText(b); else i.remove(); }
  const st = document.createElement('style'); st.textContent = await css(); box.prepend(st);
  const w = 1000 * scale, svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h * scale}" viewBox="0 0 1000 ${h}"><foreignObject width="1000" height="${h}">${new XMLSerializer().serializeToString(box)}</foreignObject></svg>`;
  const im = new Image(); im.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg); await im.decode();
  const c = document.createElement('canvas'); c.width = w; c.height = Math.round(h * scale); const x = c.getContext('2d');
  // Some browsers prepare the fonts and pictures only while drawing, so it is drawn once, given a moment, and drawn again.
  x.drawImage(im, 0, 0); await wait(400); x.fillStyle = '#F7F2E8'; x.fillRect(0, 0, c.width, c.height); x.drawImage(im, 0, 0, c.width, c.height); return c;
}
const toBlob = (c, q = .93) => new Promise((ok, no) => c.toBlob(b => b ? ok(b) : no(new Error('too large')), 'image/jpeg', q));
const credits = l => { const s = [...new Set(l.flatMap(c => c.imgs).filter(m => m.by).map(m => `${m.by} (${m.lic})`))]; return s.length ? `Pictures: ${s.join('; ')}` : ''; };
function boardHtml(b) {
  const l = cardsOf(b.id), H = tallness(l), motto = V().motto.trim(), cr = credits(l), top = motto ? 262 : 206, foot = cr ? 30 + Math.ceil(cr.length / 105) * 24 : 14, h = Math.ceil(top + H + foot);
  return { h, top, cards: l, html: `<div class="v-sheet" style="height:${h}px"><header class="v-head x">${SPRIG}<p class="v-eye">${esc(b.name)}</p><h1>The Life I'm Building</h1>${motto ? `<p class="v-motto" dir="auto">${esc(motto)}</p>` : ''}</header><div class="v-free" style="position:absolute;top:${top}px;left:0;width:1000px"><div class="v-area" style="height:${H / 10}cqw">${l.map(c => `<div class="vc ${klass(c)}" style="${spot(c)}">${face(c)}${c.status === 'achieved' ? seal : ''}</div>`).join('')}</div></div>${cr ? `<p class="v-cr">${esc(cr)}</p>` : ''}</div>` };
}
function cardHtml(c) {
  const big = c.title.trim(), q = c.quote.trim(), info = [cat(c.cat)?.name, whenOf(c)].filter(Boolean).join(' · '), cr = credits([c]), a = big ? fit(big, 840, c.imgs.length ? 190 : 480, c.imgs.length ? 84 : 128, 40) : 0, z = q ? fit(q, 800, c.imgs.length ? 190 : 420, c.imgs.length ? 46 : big ? 64 : 118, 26) : 0;
  return { h: 1250, html: `<div class="v-sheet v-poster ${c.imgs.length ? '' : 'only ' + klass(c)}" style="height:1250px">${SPRIG}${c.imgs.length ? `<div class="v-pics" style="left:60px;top:60px;width:880px;height:${big && q ? 730 : 830}px">${pics(c.imgs, 880, big && q ? 730 : 830)}</div>` : ''}<div class="v-ptext" style="${c.imgs.length ? `top:${big && q ? 810 : 910}px` : 'top:60px'}">${info ? `<p class="v-eye">${esc(info)}</p>` : ''}${big ? `<h1 dir="auto" style="font-size:${a}px">${esc(big)}</h1>` : ''}${big && q ? '<i class="v-hr"></i>' : ''}${q ? `<p class="v-q" dir="auto" style="font-size:${z}px">${esc(q)}</p>` : ''}</div>${cr ? `<p class="v-cr">${esc(cr)}</p>` : ''}</div>` };
}
// As sharp as the device's canvas allows: 2400 points wide, less for a very tall board.
const scaleFor = h => Math.min(2.4, 15000 / h, Math.sqrt(3.6e7 / (1000 * h)));

// A small PDF: one full picture on each A4 page.
function pdf(pages) {
  const enc = new TextEncoder(), parts = [], off = []; let n = 0; const add = x => { const b = typeof x === 'string' ? enc.encode(x) : x; parts.push(b); n += b.byteLength; }, obj = (i, ...x) => { off[i] = n; add(`${i} 0 obj\n`); x.forEach(add); add('\nendobj\n'); };
  add('%PDF-1.4\n%\u00e2\u00e3\n'); obj(1, '<</Type/Catalog/Pages 2 0 R>>'); obj(2, `<</Type/Pages/Count ${pages.length}/Kids[${pages.map((_, i) => `${3 + i * 3} 0 R`).join(' ')}]>>`);
  pages.forEach((p, i) => { const k = 3 + i * 3, s = `0.969 0.949 0.910 rg 0 0 595 842 re f q ${p.w.toFixed(2)} 0 0 ${p.h.toFixed(2)} ${((595 - p.w) / 2).toFixed(2)} ${(842 - p.top - p.h).toFixed(2)} cm /I Do Q`; obj(k, `<</Type/Page/Parent 2 0 R/MediaBox[0 0 595 842]/Resources<</XObject<</I ${k + 1} 0 R>>>>/Contents ${k + 2} 0 R>>`); obj(k + 1, `<</Type/XObject/Subtype/Image/Width ${p.pw}/Height ${p.ph}/ColorSpace/DeviceRGB/BitsPerComponent 8/Filter/DCTDecode/Length ${p.jpg.byteLength}>>stream\n`, p.jpg, '\nendstream'); obj(k + 2, `<</Length ${s.length}>>stream\n${s}\nendstream`); });
  const x = n, m = off.length; add(`xref\n0 ${m}\n0000000000 65535 f \n${off.slice(1).map(o => String(o).padStart(10, '0') + ' 00000 n \n').join('')}trailer<</Size ${m}/Root 1 0 R>>\nstartxref\n${x}\n%%EOF`); return new Blob(parts, { type: 'application/pdf' });
}
// Where to turn the page: never through a card, if a gap can be found.
export function cuts(h, blocks, page) { const l = [0]; while (h - l.at(-1) > page) { const a = l.at(-1); let y = a + page; while (y > a + page * .35 && blocks.some(([s, e]) => s < y && e > y)) y -= 5; if (y <= a + page * .35) y = a + page; l.push(y); } return [...l, h]; }
async function boardPdf(b) {
  const { html, h, top, cards } = boardHtml(b), s = scaleFor(h), c = await draw(html, h, s), W = 595, page = 1000 * 842 / W, one = h <= page * 1.3, at2 = one ? [0, h] : cuts(h, [[0, top], ...cards.map(k => [top + k.y, top + k.y + k.h])], page), pages = [];
  for (let i = 0; i < at2.length - 1; i++) { const a = at2[i], z = at2[i + 1], k = document.createElement('canvas'); k.width = c.width; k.height = Math.round((z - a) * s); k.getContext('2d').drawImage(c, 0, -Math.round(a * s)); const w = Math.min(W, W * page / (z - a)); pages.push({ jpg: new Uint8Array(await (await toBlob(k, .92)).arrayBuffer()), pw: k.width, ph: k.height, w, h: w * (z - a) / 1000, top: 0 }); }
  return pdf(pages);
}
const slug = s => (s.normalize('NFKD').replace(/[^\w\s-]/g, '').trim().replace(/\s+/g, '-').toLowerCase() || 'vision').slice(0, 40);
let ready = null;
const pageOf = k => k.startsWith('card:') ? cardHtml(card(k.slice(5))) : boardHtml(board(k));
on('v-export', k => { const one = k.startsWith('card:'); if (!(one ? card(k.slice(5)) : board(k))) return false; if (one) { make(k, 'image'); return false; } sheet('Save this board', `<p class="soft">The moodboard is drawn exactly as you arranged it, in the daytime colours.</p><button type="button" class="btn" ${A('v-make', k + ',image')}>${icon('image')}One large image</button><button type="button" class="btn o" ${A('v-make', k + ',pdf')}>${icon('download')}A PDF to print, A4</button><p class="soft sm">To save a single vision, open it and choose “Save this card”.</p>`, null); return false; });
on('v-make', a => { const i = a.lastIndexOf(','); make(a.slice(0, i), a.slice(i + 1)); return false; });
async function make(k, kind) {
  const d = sheet('One moment', '<p class="soft" role="status">Drawing it now.</p>', null), here = d.querySelector('form'); await wait(50);
  try {
    const one = k.startsWith('card:'), name = `${slug(one ? label(card(k.slice(5))) : 'vision-board-' + board(k).name)}.${kind === 'pdf' ? 'pdf' : 'jpg'}`; let blob;
    if (kind === 'pdf') blob = await boardPdf(board(k)); else { const p = pageOf(k); blob = await toBlob(await draw(p.html, p.h, scaleFor(p.h))); }
    if (ready) URL.revokeObjectURL(ready.url); ready = { url: URL.createObjectURL(blob), file: new File([blob], name, { type: blob.type }), name }; if (!here.isConnected || !d.open) return;
    let can = false; try { can = !!navigator.canShare?.({ files: [ready.file] }); } catch { /* no sharing here */ }
    sheet('It is ready', `${kind === 'pdf' ? '<p>Your board, ready to print on A4 paper.</p>' : `<img class="v-big" src="${ready.url}" alt="${esc(name)}">`}<div class="row wrap"><button type="button" class="btn" ${A('v-save')}>${icon('download')}Save</button>${can ? `<button type="button" class="btn o" ${A('v-share')}>Share</button>` : ''}</div>`, null);
  } catch (e) { console.warn('Export failed', e); if (here.isConnected) sheet('That did not work', '<p>This device could not draw it. Close other apps and try again, or save single cards instead.</p>', null); }
}
on('v-save', () => { const a = document.createElement('a'); a.href = ready.url; a.download = ready.name; document.body.append(a); a.click(); a.remove(); toast('Saved to your downloads'); return false; });
on('v-share', () => { navigator.share({ files: [ready.file] }).catch(e => { if (e.name !== 'AbortError') toast('Sharing did not work here. Save it instead.'); }); return false; });
