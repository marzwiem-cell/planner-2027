// What a reader leaves in a book: bookmarks drawn like the real ones, soft highlights, and the words looked for in it.
import * as U from './util.js';
import { L } from './lib-db.js';
const { esc } = U;

/* Bookmarks. Each is one small drawing, 48 by 112, that hangs from the top of the page. */
export const LOOKS = { ribbon: ['Silk ribbon', '#385644'], flower: ['Pressed flower', '#D9A59A'], tassel: ['Card with a tassel', '#C2A66B'], jasmine: ['Jasmine posy', '#F4EFDD'], leaf: ['Autumn leaf', '#B9853F'], feather: ['Feather', '#8FA3AB'], clip: ['Brass clip', '#B5934C'], ticket: ['Old ticket', '#C98F7B'], corner: ['Folded corner', '#D8C8A4'] };
const petals = (x, y, n, a, b, f) => Array.from({ length: n }, (_, i) => `<ellipse cx="${x}" cy="${y - b * .82}" rx="${a}" ry="${b}" transform="rotate(${360 / n * i} ${x} ${y})" fill="${f}"/>`).join('');
const buds = [[24, 98], [15, 95], [33, 95], [9, 87], [39, 87], [19, 89], [29, 89], [24, 82], [13, 79], [35, 79], [19, 74], [29, 74]];
const DRAW = {
  ribbon: () => '<path d="M13 0h22v108l-11-11-11 11z" fill="#385644"/><path d="M13 0h5v103l-5 5z" fill="#fff" opacity=".13"/><path d="M31 0h4v108l-4-4z" fill="#000" opacity=".16"/><path d="M16 0v101M32 0v101" stroke="#C2A66B" stroke-width=".9" stroke-dasharray="2.500 2" fill="none"/>',
  flower: () => `<path d="M5 0h38v103a4 4 0 0 1-4 4H9a4 4 0 0 1-4-4z" fill="#FBF5E6" stroke="#C9B37E" stroke-width=".8"/><path d="M8.500 0v102h31V0" fill="none" stroke="#C2A66B" stroke-width=".6" opacity=".7"/><g fill="none" stroke="#6E8060" stroke-width="1.300" stroke-linecap="round"><path d="M25 98c-2-18 0-34-1-56M24 80c-6-1-9-5-10-10M24.500 88c6-1 9-5 10-10"/></g><path d="M14 70c5 1 9 4 10 10-6-1-10-4-10-10zM34.500 78c-5 1-9 4-10 10 6-1 10-4 10-10z" fill="#9DAE86"/>${petals(24, 32, 10, 3.400, 8.500, '#D9A59A')}${petals(24, 32, 10, 1.100, 6.500, '#C58878')}<circle cx="24" cy="32" r="4.200" fill="#C99B45"/><path d="M15 57l18-5 1.500 5-18 5z" fill="#EADFC2" opacity=".85"/>`,
  tassel: () => '<path d="M8 0h32v66l-6 7H14l-6-7z" fill="#EFE4CB" stroke="#B99B5B" stroke-width=".8"/><path d="M11.500 0v64.500l4 5h17l4-5V0" fill="none" stroke="#C2A66B" stroke-width=".9"/><path d="M24 54V14M24 46c-6 0-8-4-8-8 5 0 8 3 8 8zM24 46c6 0 8-4 8-8-5 0-8 3-8 8zM24 33c-5 0-7-4-7-7 4 0 7 3 7 7zM24 33c5 0 7-4 7-7-4 0-7 3-7 7zM24 21c-3-3-3-7 0-11 3 4 3 8 0 11z" fill="#385644" fill-opacity=".8" stroke="#385644" stroke-width=".8"/><circle cx="24" cy="64" r="2" fill="#38352F" opacity=".55"/><path d="M24 64c-3 6 3 8 0 15" fill="none" stroke="#B5934C" stroke-width="1.300"/><circle cx="24" cy="81" r="3.200" fill="#C2A66B"/><path d="M20.500 84h7l3 27h-13z" fill="#C2A66B"/><path d="M20.500 87.500h7" stroke="#8C6F33" stroke-width="1.200"/><path d="M21 90l-2 20M24 90v21M27 90l2 20" stroke="#8C6F33" stroke-width=".7" opacity=".7"/>',
  jasmine: () => `<path d="M24 0v36" stroke="#9A3F3A" stroke-width="1.400"/><path d="M21 14h6l7 58H14z" fill="#7F9168"/><g stroke-width="2.200"><path d="M20.500 20l7.500 2M20 26l8.500 2M19 38l10 2.500" stroke="#9A3F3A"/><path d="M20 23l8 2M19.500 32l9 2.300M18.500 44l11.500 2.500" stroke="#C2A66B"/></g><ellipse cx="24" cy="85" rx="20" ry="17" fill="#8FA077"/>${buds.map(([x, y]) => `<g transform="translate(${x} ${y})"><circle r="6" fill="#FFFDF6"/><path d="M0-5.500V0L5.200 1.700M0 0l3.200 4.500M0 0l-3.200 4.500M0 0l-5.200 1.700" stroke="#DCD3B4" stroke-width=".8" fill="none"/><circle r="1.100" fill="#D9BE74"/></g>`).join('')}`,
  leaf: () => '<path d="M24 0c1 8-1 12 0 22" stroke="#7E5A2B" stroke-width="2" fill="none" stroke-linecap="round"/><path d="M24 18C8 30 4 52 9 74c3 14 9 24 15 34 6-10 12-20 15-34 5-22 1-44-15-56z" fill="#C58F45"/><path d="M24 18C8 30 4 52 9 74c3 14 9 24 15 34z" fill="#fff" opacity=".12"/><g fill="none" stroke="#7E5A2B" stroke-linecap="round"><path d="M24 20v86" stroke-width="1.200"/><path d="M24 36l-11-8M24 36l11-8M24 50L9.500 40M24 50l14.500-10M24 64L8.500 54M24 64l15.500-10M24 78l-13-9M24 78l13-9M24 91l-8-6M24 91l8-6" stroke-width=".7" opacity=".75"/></g><path d="M33 80a4 4 0 0 1 3 6M12 58a3 3 0 0 0 3 4" stroke="#9A5B34" stroke-width="2" fill="none" opacity=".35"/>',
  feather: () => '<path d="M24 0v24" stroke="#CDBF9F" stroke-width="2.200" stroke-linecap="round"/><path d="M24 18c-10 6-13 22-12 42 1 22 6 38 12 50 6-12 11-28 12-50 1-20-2-36-12-42z" fill="#9FB0B6"/><path d="M24 18c-10 6-13 22-12 42 1 22 6 38 12 50z" fill="#fff" opacity=".2"/><path d="M24 80c-5 6-8 0-11-5 3 14 7 26 11 35 4-9 8-21 11-35-3 5-6 11-11 5z" fill="#5E717A" opacity=".55"/><path d="M12 47l6 4-6 1zM36 60l-6 4 6 1z" fill="var(--rb,#F3E9D2)"/><path d="M24 24v84M24 34l-9-6M24 34l9-6M24 44l-11-7M24 44l11-7M24 54l-12-7M24 54l12-7M24 64l-12-7M24 64l12-7M24 74l-11-7M24 74l11-7M24 84l-9-6M24 84l9-6M24 93l-6-5M24 93l6-5" stroke="#EDE8DA" stroke-width=".8" fill="none"/>',
  clip: () => '<g fill="none" stroke="#B5934C" stroke-width="3" stroke-linecap="round"><path d="M15 62V10a9 9 0 0 1 18 0v62a13 13 0 0 1-3 8"/><path d="M21 58V14a3 3 0 0 1 6 0v52"/></g><path d="M16 60V11a8 8 0 0 1 8-8" fill="none" stroke="#EBD7A0" stroke-width="1" stroke-linecap="round"/><path d="M24 108c-11-8-16-14-16-21a8 8 0 0 1 16-3 8 8 0 0 1 16 3c0 7-5 13-16 21z" fill="#B5934C"/><path d="M24 102c-8-6-11-10-11-15a4.500 4.500 0 0 1 5-4" fill="none" stroke="#EBD7A0" stroke-width="1.200" stroke-linecap="round"/><path d="M24 100V88M24 95c-3 0-4-2-4-4 3 0 4 2 4 4zM24 95c3 0 4-2 4-4-3 0-4 2-4 4z" stroke="#7C6128" stroke-width=".9" fill="none"/>',
  ticket: m => { const d = new Date(m?.created || Date.now()), f = o => d.toLocaleDateString('en-GB', { timeZone: U.TZ, ...o }); return `<path d="M6 0h36v24a4 4 0 0 0 0 8v68l-3 4-3-3-3 4-3-4-3 4-3-4-3 4-3-4-3 4-3-4-3 3-3-4V32a4 4 0 0 0 0-8z" fill="#EBCDB6"/><path d="M9.500 0v23M38.500 0v23M9.500 34v62h29V34" fill="none" stroke="#A5614C" stroke-width=".7"/><path d="M9 28h30" stroke="#A5614C" stroke-width=".8" stroke-dasharray="2 2"/><g fill="#8A4A3A" text-anchor="middle" font-family="Cormorant,Georgia,serif" font-weight="600"><text x="24" y="16" font-size="10" font-style="italic">page</text><text x="24" y="58" font-size="24">${f({ day: 'numeric' })}</text><text x="24" y="70" font-size="9.500" letter-spacing="1">${f({ month: 'short' }).toUpperCase().slice(0, 3)}</text></g><g fill="none" stroke="#385644" opacity=".55" transform="rotate(-14 30 82)"><circle cx="30" cy="82" r="9"/><circle cx="30" cy="82" r="6.500" stroke-width=".7"/><path d="M26.500 82h7M30 78.500v7" stroke-width=".8"/></g>`; },
  corner: () => '<path d="M6 20h20l16 16v62H6z" fill="#FFFDF6" stroke="#CDBB91" stroke-width=".9"/><path d="M26 20v16h16z" fill="#DCCBA2" stroke="#BFA974" stroke-width=".9" stroke-linejoin="round"/><path d="M13 48h22M13 56h22M13 64h22M13 72h22M13 80h14" stroke="#CDBB91" stroke-width="1.300"/>',
};
export const drawn = (k, m, c = '') => `<svg class="bm ${c}" viewBox="0 0 48 112" aria-hidden="true">${(DRAW[k] || DRAW.ribbon)(m)}</svg>`;
export const marksOf = (b, f) => (b?.marks || []).filter(m => !f || m.file === f).sort((x, y) => (x.page || x.pct || 0) - (y.page || y.pct || 0));
export const markRow = (m, act) => `<button type="button" class="mkr" ${act}>${drawn(m.look, m)}<span><b dir="auto">${esc(placeOf(m))}</b>${m.note ? `<em dir="auto">${esc(m.note)}</em>` : ''}${m.words ? `<span class="m" dir="auto">${esc(m.words)}…</span>` : ''}<span class="m">${LOOKS[m.look]?.[0] || ''}, left on ${U.short(new Date(m.created).toLocaleDateString('en-CA', { timeZone: U.TZ }))}</span></span></button>`;
export const placeOf = m => m.page ? `Page ${m.page}` : [m.pct ? Math.floor(m.pct) + '%' : '', m.chapter].filter(Boolean).join(', ') || 'The beginning';
// The ones a closed book lets you see, above its cover.
export const peeking = b => marksOf(b).filter(m => m.look !== 'corner').slice(0, 4).map((m, i) => `<i class="pk" style="--n:${i}">${drawn(m.look, m)}</i>`).join('');

/* Highlights are journal entries that also carry a colour and their exact place. */
export const TINTS = { honey: ['Honey', '226,178,74'], rose: ['Rose', '217,140,128'], sage: ['Sage', '143,170,112'], mist: ['Mist blue', '126,164,186'] };
export const tintOf = n => TINTS[n.tint] ? n.tint : 'honey';
export const isMarked = n => !!(n.loc?.cfi?.includes(',') || n.loc?.rects?.length);
export const lit = (b, f) => L.notes.filter(n => n.book === b && n.loc?.file === f && isMarked(n));

// Pieces of one line become one stroke of the pen.
export const lines = l => { const out = []; for (const q of l) { if (q.width < 1 || q.height < 2) continue; const p = out.at(-1); if (p && Math.abs(p.top - q.top) < q.height * .5 && q.left <= p.right + q.height && q.right >= p.left) { p.left = Math.min(p.left, q.left); p.right = Math.max(p.right, q.right); p.top = Math.min(p.top, q.top); p.bottom = Math.max(p.bottom, q.bottom); } else out.push({ left: q.left, top: q.top, right: q.right, bottom: q.bottom }); } return out; };

/* Records from outside get their right shape. */
const str = (x, n) => typeof x === 'string' ? x.slice(0, n) : '', cfiOk = c => typeof c === 'string' && c.startsWith('epubcfi('), pos = x => Math.max(0, +x || 0);
export const tidyMarks = l => (Array.isArray(l) ? l : []).filter(m => m && /^[\w-]{1,60}$/.test(m.id) && (cfiOk(m.cfi) || pos(m.page))).map(m => ({ id: m.id, look: LOOKS[m.look] ? m.look : 'ribbon', file: str(m.file, 60), size: pos(m.size), page: pos(m.page), cfi: cfiOk(m.cfi) ? m.cfi : '', pct: pos(m.pct), chapter: str(m.chapter, 200), words: str(m.words, 200), note: str(m.note, 600), created: pos(m.created) || Date.now() }));
export const tidyLoc = l => !l || typeof l !== 'object' || !/^[\w-]{1,60}$/.test(l.file) ? null : { file: l.file, ...(pos(l.size) ? { size: pos(l.size) } : {}), ...(cfiOk(l.cfi) ? { cfi: l.cfi } : {}), ...(pos(l.page) ? { page: pos(l.page) } : {}), ...(Array.isArray(l.rects) ? { rects: l.rects.filter(r => Array.isArray(r) && r.length === 4).map(r => r.map(x => +x || 0)) } : {}) };
export const tidyPace = p => p && pos(p.c) && pos(p.s) ? { c: pos(p.c), s: pos(p.s) } : null;
// The same file uploaded again takes back what was left in it, when its first copy is gone from the book.
export const adopt = (b, f, notes) => { const lost = x => x && x.size === f.size && !b.files.some(y => y.id === x.file && y.id !== f.id); return { marks: (b.marks || []).map(m => lost(m) ? { ...m, file: f.id } : m), notes: notes.filter(n => n.book === b.id && n.loc && lost(n.loc)).map(n => ({ ...n, loc: { ...n.loc, file: f.id } })) }; };

/* Looking for words: accents, vowel signs, capitals and curly quotes make no difference. */
export function fold(s) {
  let t = ''; const at = []; let sp = true;
  for (let i = 0; i < s.length; i++) { const c = s.charCodeAt(i); let x = s[i]; if (/\s/.test(x)) { if (sp) continue; x = ' '; sp = true; } else { sp = false; if (c < 128) x = x.toLowerCase(); else { x = x.normalize('NFKD').replace(/[\p{M}\u0640\u00ad]/gu, '').toLowerCase().replace(/[‘’]/g, "'").replace(/[“”«»]/g, '"').replace(/\u0649/g, '\u064a'); if (!x) continue; } } for (const y of x) { t += y; at.push(i); } }
  return { t, at };
}
const LIMIT = 200, BLOCK = 'p,div,li,h1,h2,h3,h4,h5,h6,blockquote,td,th,dd,dt,section,article,body,figcaption,pre';
export const snip = (s, a, b) => { const l = Math.max(0, a - 48), r = Math.min(s.length, b + 70), c = x => esc(x.replace(/[\s\u0001]+/g, ' ')); return `${l ? '…' : ''}${c(s.slice(l, a))}<mark>${c(s.slice(a, b))}</mark>${c(s.slice(b, r))}${r < s.length ? '…' : ''}`; };
export function* hits(text, q) { const { t, at } = fold(text), k = fold(q).t.trim(); if (!k) return; for (let i = t.indexOf(k); i >= 0; i = t.indexOf(k, i + k.length)) yield [at[i], at[i + k.length - 1] + 1]; }
export async function findEpub(bk, q, on, going) {
  let n = 0; const all = bk.spine.spineItems;
  for (const it of all) {
    if (!going()) return n; try { await it.load(bk.load.bind(bk)); } catch { continue; } const doc = it.document, body = doc?.querySelector('body'); if (!body) continue;
    const w = doc.createTreeWalker(body, 4), parts = []; let s = '', was = null; for (let x = w.nextNode(); x; x = w.nextNode()) { if (x.parentNode.closest?.('script,style')) continue; const b = x.parentNode.closest?.(BLOCK); if (was && b !== was) s += '\u0001'; was = b; parts.push([s.length, x]); s += x.data; }
    const spot = i => { let a = 0, z = parts.length - 1; while (a < z) { const m = a + z + 1 >> 1; parts[m][0] <= i ? a = m : z = m - 1; } return [parts[a][1], Math.min(i - parts[a][0], parts[a][1].length)]; }, out = [];
    for (const [a, b] of hits(s, q)) { const r = doc.createRange(), [x, i] = spot(a), [y, j] = spot(b - 1); r.setStart(x, i); r.setEnd(y, Math.min(j + 1, y.length)); try { out.push({ cfi: it.cfiFromRange(r), idx: it.index, html: snip(s, a, b) }); } catch { continue; } if (++n >= LIMIT) break; }
    it.unload(); on(out, (it.index + 1) / all.length); if (n >= LIMIT) return n; await new Promise(r => setTimeout(r));
  }
  return n;
}
export async function findPdf(doc, q, on, going) {
  let n = 0; for (let p = 1; p <= doc.numPages; p++) { if (!going()) return n; const c = await (await doc.getPage(p)).getTextContent(), s = c.items.map(x => (x.str || '') + (x.hasEOL ? ' ' : '')).join(''), out = []; for (const [a, b] of hits(s, q)) { out.push({ page: p, html: snip(s, a, b) }); if (++n >= LIMIT) break; } on(out, p / doc.numPages); if (n >= LIMIT) return n; }
  return n;
}

/* Reading pace, in characters a second, measured from pages really read. Without enough of them there is no estimate. */
export function pace(b, more) {
  const own = { c: (b?.pace?.c || 0) + (more?.c || 0), s: (b?.pace?.s || 0) + (more?.s || 0) }; if (own.s >= 180) return own.c / own.s;
  const l = L.books.filter(x => x.pace && x.id !== b?.id && (x.lang === 'ar') === (b?.lang === 'ar')), s = U.sum(l.map(x => x.pace.s)) + own.s; return s >= 600 ? (U.sum(l.map(x => x.pace.c)) + own.c) / s : 0;
}
export const about = s => { const m = Math.round(s / 60); return m < 1 ? 'Less than a minute' : 'About ' + U.hm(m < 60 ? m : Math.round(m / 5) * 5); };

/* Page style */
export const FONTS = { literata: ['Literata', 'Literata'], lora: ['Lora', 'Lora'], atkinson: ['Atkinson', 'Atkinson'], own: ['The book\'s own', ''] };
export const LEADS = { close: ['Close', 1.42], calm: ['Calm', 1.65], airy: ['Airy', 1.95] }, SIDES = { slim: 'Slim', calm: 'Calm', wide: 'Wide' };
const files = { literata: ['literata', 'literata-italic'], lora: ['lora', 'lora-italic'], atkinson: ['atkinson', 'atkinson-italic'] }, kept = {};
const grab = u => kept[u] ??= fetch(new URL(u, import.meta.url)).then(r => { if (!r.ok) throw 0; return r.arrayBuffer(); }).catch(() => { delete kept[u]; return null; });
// The letters are fetched before the text is laid out, so a page never shifts under the eyes.
export async function letters(k, arabic) { const l = arabic ? k === 'own' ? [] : [['Amiri', '../fonts/amiri-arabic-400-normal.woff2', 'normal', '400']] : (files[k] || []).map((f, i) => [FONTS[k][1], `../vendor/fonts/${f}.woff2`, i ? 'italic' : 'normal', '200 900']); return (await Promise.all(l.map(async ([n, u, style, weight]) => [n, await grab(u), { style, weight }]))).filter(x => x[1]); }
