// Book details from Open Library and Google Books. These are descriptions of books, never the books themselves.
import { L, cached, remember } from './lib-db.js';
const OL = 'https://openlibrary.org', CV = 'https://covers.openlibrary.org/b/id/', GB = 'https://www.googleapis.com/books/v1/volumes';
const TO2 = { eng: 'en', fre: 'fr', fra: 'fr', ara: 'ar', spa: 'es', ita: 'it', ger: 'de', deu: 'de', por: 'pt', tur: 'tr', rus: 'ru', per: 'fa', jpn: 'ja', chi: 'zh', dut: 'nl', lat: 'la', pol: 'pl', heb: 'he', gre: 'el', swe: 'sv' };
const TO3 = { en: 'eng', fr: 'fre', ar: 'ara', es: 'spa', it: 'ita', de: 'ger', pt: 'por', tr: 'tur', ru: 'rus', fa: 'per', ja: 'jpn', zh: 'chi' };
export const cleanIsbn = s => { const x = String(s || '').replace(/[^0-9Xx]/g, '').toUpperCase(); return /^(\d{13}|\d{9}[\dX])$/.test(x) ? x : ''; };
const year = s => String(s || '').match(/\b(1[0-9]{3}|20[0-9]{2})\b/)?.[0] || '';
const text = h => h ? new DOMParser().parseFromString(String(h).replace(/<br\s*\/?>|<\/p>/gi, '\n'), 'text/html').body.textContent.trim() : '';
const https = u => { const x = String(u || '').replace(/^http:/, 'https:'); return x.startsWith('https://') ? x : ''; };
export const olCover = (id, s = 'M') => id > 0 ? `${CV}${id}-${s}.jpg?default=false` : '';
// Open Library asks for no more than one request a second. Requests wait their turn here.
let turn = Promise.resolve(), lastAt = 0;
const wait = () => turn = turn.then(async () => { const w = lastAt + 1050 - Date.now(); if (w > 0) await new Promise(r => setTimeout(r, w)); lastAt = Date.now(); });
class ApiError extends Error { constructor(kind) { super(kind); this.kind = kind; } }
async function get(url, { ol = false, keep = url, again = ol } = {}) {
  const hit = await cached(keep); if (hit) return hit;
  if (!navigator.onLine) throw new ApiError('offline');
  if (ol) await wait();
  let r; try { r = await fetch(url, { signal: AbortSignal.timeout?.(20000), referrerPolicy: ol ? 'no-referrer' : 'origin', credentials: 'omit' }); } catch { if (again) return get(url, { ol, keep, again: false }); throw new ApiError('unreachable'); }   // one more try: the catalogue sometimes drops a request
  if (!r.ok && again && r.status >= 500) return get(url, { ol, keep, again: false });
  if (!r.ok) throw new ApiError(r.status === 429 ? 'busy' : r.status === 404 ? 'missing' : r.status === 400 || r.status === 403 ? 'refused' : 'unreachable');
  const j = await r.json().catch(() => { throw new ApiError('unreachable'); }); remember(keep, j); return j;
}
const solr = s => s.replace(/[+\-&|!(){}[\]^"~*?:\\/]/g, ' ').replace(/\b(AND|OR|NOT|TO)\b/g, x => x.toLowerCase()).replace(/\s+/g, ' ').trim();

const FIELDS = 'key,title,subtitle,author_name,first_publish_year,cover_i,number_of_pages_median,language,edition_count,ebook_access,ia,subject';
async function searchOL({ q, mode, f }, page) {
  const isbn = cleanIsbn(q), w = solr(q), parts = [mode === 'isbn' ? `isbn:${isbn}` : mode === 'title' ? `title:(${w})` : mode === 'author' ? `author:(${w})` : mode === 'subject' ? `subject:(${w})` : isbn ? `isbn:${isbn}` : w];
  if (f.lang) parts.push('language:' + (TO3[f.lang] || f.lang)); if (solr(f.author)) parts.push(`author:(${solr(f.author)})`); if (solr(f.cat)) parts.push(`subject:(${solr(f.cat)})`);
  if (f.y1 || f.y2) parts.push(`first_publish_year:[${+f.y1 || '*'} TO ${+f.y2 || '*'}]`);
  const j = await get(`${OL}/search.json?${new URLSearchParams({ q: parts.join(' '), fields: FIELDS, limit: 20, page })}`, { ol: true });
  return { total: j.numFound ?? j.num_found ?? 0, list: (j.docs || []).filter(d => d.title && d.title !== '__None__').map(d => ({
    src: 'ol', key: d.key, title: d.title || 'Untitled', subtitle: d.subtitle || '', authors: d.author_name || [], year: d.first_publish_year ? String(d.first_publish_year) : '', first: true, publisher: '', isbn: isbn || '', cover: olCover(d.cover_i), pages: 0, about: d.number_of_pages_median || 0, langs: [...new Set((d.language || []).map(x => TO2[x] || x))], lang: d.language?.length === 1 ? TO2[d.language[0]] || d.language[0] : '', cats: (d.subject || []).slice(0, 6), desc: '', url: OL + d.key, editions: d.edition_count || 0,
    links: d.ia?.length && ['public', 'borrowable'].includes(d.ebook_access) ? [{ kind: d.ebook_access === 'public' ? 'free' : 'borrow', label: d.ebook_access === 'public' ? 'Read free on the Internet Archive' : 'Borrow from the Internet Archive', url: `https://archive.org/details/${encodeURIComponent(d.ia[0])}` }] : [],
  })) };
}
async function searchGB({ q, mode, f }, page) {
  const isbn = cleanIsbn(q), t = q.replace(/["+:]/g, ' ').trim(), parts = [mode === 'isbn' || isbn ? `isbn:${isbn}` : mode === 'title' ? `intitle:${t}` : mode === 'author' ? `inauthor:${t}` : mode === 'subject' ? `subject:${t}` : t];
  if (f.author) parts.push(`inauthor:${f.author.replace(/["+:]/g, ' ')}`); if (f.cat) parts.push(`subject:${f.cat.replace(/["+:]/g, ' ')}`);
  const p = { q: parts.join(' '), maxResults: 20, startIndex: (page - 1) * 20, printType: 'books' }; if (f.lang) p.langRestrict = f.lang;
  const keep = `${GB}?${new URLSearchParams(p)}`; if (L.key) p.key = L.key;
  const j = await get(`${GB}?${new URLSearchParams(p)}`, { keep });
  return { total: j.totalItems || 0, list: (j.items || []).map(({ id, volumeInfo: v = {}, accessInfo: a = {} }) => {
    const ids = Object.fromEntries((v.industryIdentifiers || []).map(x => [x.type, x.identifier])), links = [], read = https(a.webReaderLink || v.previewLink);
    if (read && a.viewability === 'ALL_PAGES') links.push({ kind: 'free', label: 'Read in full on Google Books', url: read }); else if (read && a.viewability === 'PARTIAL') links.push({ kind: 'preview', label: 'Preview on Google Books', url: read });
    return { src: 'gb', key: id, title: v.title || 'Untitled', subtitle: v.subtitle || '', authors: v.authors || [], year: year(v.publishedDate), publisher: v.publisher || '', isbn: ids.ISBN_13 || ids.ISBN_10 || '', cover: https(v.imageLinks?.thumbnail).replace('&edge=curl', ''), pages: v.pageCount || 0, langs: v.language ? [v.language] : [], lang: v.language || '', cats: v.categories || [], desc: text(v.description), url: `https://books.google.com/books?id=${encodeURIComponent(id)}`, editions: 1, links };
  }).filter(r => (!f.y1 || +r.year >= +f.y1) && (!f.y2 || r.year && +r.year <= +f.y2)) };
}
// Both sources at once. One of them failing is reported beside what the other found.
export async function search(s, page = 1) {
  const jobs = [searchOL(s, page)]; if (L.prefs.google) jobs.push(searchGB(s, page));
  const got = await Promise.allSettled(jobs), list = [], seen = new Set(), errs = {};
  got.forEach((g, i) => { const src = i ? 'gb' : 'ol'; if (g.status === 'rejected') { errs[src] = g.reason.kind || 'unreachable'; return; } for (const r of g.value.list) { const k = r.src + r.key; if (!seen.has(k)) { seen.add(k); list.push(r); } } });
  return { list, errs, more: got.some(g => g.status === 'fulfilled' && g.value.total > page * 20) };
}
// Free audiobooks: the recordings of LibriVox, kept at the Internet Archive.
const IA = 'https://archive.org', SAYS = { en: 'eng OR English', fr: 'fre OR fra OR French', ar: 'ara OR Arabic', es: 'spa OR Spanish', it: 'ita OR Italian', de: 'ger OR deu OR German', pt: 'por OR Portuguese', tr: 'tur OR Turkish', ru: 'rus OR Russian', fa: 'per OR fas OR Persian', ja: 'jpn OR Japanese', zh: 'chi OR zho OR Chinese' }, tongue = x => { const s = String([x].flat()[0] || ''); return TO2[s] || Object.keys(SAYS).find(k => SAYS[k].split(' OR ').includes(s)) || (/^[a-z]{2,3}$/.test(s) ? s : ''); };
const secsOf = t => /^[\d:.]+$/.test(t || '') ? String(t).split(':').reduce((a, x) => a * 60 + +x, 0) : 0;
export async function searchAudio({ q, mode, f }, page = 1) {
  const w = solr(q), part = { title: 'title', author: 'creator', subject: 'subject' }[mode], parts = ['collection:librivoxaudio', 'mediatype:audio']; if (w) parts.push(part ? `${part}:(${w})` : `(${w})`); if (f.lang) parts.push(`language:(${SAYS[f.lang] || f.lang})`); if (solr(f.author)) parts.push(`creator:(${solr(f.author)})`);
  const p = new URLSearchParams({ q: parts.join(' AND '), rows: 20, page, output: 'json' }); ['identifier', 'title', 'creator', 'language', 'runtime'].forEach(x => p.append('fl[]', x)); p.append('sort[]', 'downloads desc');
  try { const j = await get(`${IA}/advancedsearch.php?${p}`, { ol: true }); return { errs: {}, more: (j.response?.numFound || 0) > page * 20, list: (j.response?.docs || []).filter(d => d.title && /^[\w.-]+$/.test(d.identifier)).map(d => ({ src: 'lv', key: d.identifier, title: String([d.title].flat()[0]), authors: [d.creator || []].flat().map(String), lang: tongue(d.language), secs: secsOf(d.runtime), cover: `${IA}/services/img/${d.identifier}`, url: `${IA}/details/${d.identifier}` })) }; }
  catch (e) { return { errs: { lv: e.kind || 'unreachable' }, more: false, list: [] }; }
}
// Its parts, in the small size meant for phones, or the only size there is.
export async function recording(id) {
  const j = await get(`${IA}/metadata/${encodeURIComponent(id)}`, { ol: true }), all = (j.files || []).filter(x => /\.mp3$/i.test(x.name)), small = all.filter(x => x.format === '64Kbps MP3'), list = small.length ? small : all.filter(x => /VBR/.test(x.format)).length ? all.filter(x => /VBR/.test(x.format)) : all, no = x => parseInt(x.track, 10) || 0, given = list.every(no) && new Set(list.map(no)).size === list.length, by = new Intl.Collator('en', { numeric: true });
  return { desc: text([j.metadata?.description || ''].flat().join('\n')), tracks: list.sort((a, b) => given ? no(a) - no(b) : by.compare(a.name, b.name)).map(x => ({ n: x.name, t: String(x.title || all.find(y => y.name === x.original)?.title || x.name.replace(/(_64kb)?\.mp3$/i, '').replace(/_+/g, ' ')), s: Math.round(secsOf(x.length)), z: +x.size || 0 })) };
}
// The editions of an Open Library work, and its description.
export async function editions(r, offset = 0) {
  const j = await get(`${OL}${r.key}/editions.json?limit=50&offset=${offset}`, { ol: true });
  return { total: j.size || 0, list: (j.entries || []).map(e => ({ key: e.key, title: e.title || r.title, subtitle: e.subtitle || '', publisher: (e.publishers || [])[0] || '', year: year(e.publish_date), pages: +e.number_of_pages || 0, isbn: (e.isbn_13 || [])[0] || (e.isbn_10 || [])[0] || '', isbns: [...(e.isbn_13 || []), ...(e.isbn_10 || [])], lang: (e.languages || []).map(l => l.key.split('/').pop()).map(x => TO2[x] || x)[0] || '', cover: olCover((e.covers || [])[0]), form: e.physical_format || '', edition: e.edition_name || '', url: OL + e.key })) };
}
export async function describe(r) { const j = await get(`${OL}${r.key}.json`, { ol: true }); return text(typeof j.description === 'string' ? j.description : j.description?.value).replace(/\(\[source\][\s\S]*$/i, '').trim(); }
export const WHY = { offline: 'You are offline. Searching needs a connection.', unreachable: 'could not be reached just now', busy: 'has reached its shared daily limit', refused: 'refused the request', missing: 'has no record for this' };
// A small copy of a cover, so it still shows without a connection. Some sources do not allow copying: then the picture is only shown online.
export async function shrink(blob, w = 480) { const im = await createImageBitmap(blob), k = Math.min(1, w / im.width); if (im.width < 20) throw new Error('blank'); const c = document.createElement('canvas'); c.width = Math.round(im.width * k); c.height = Math.round(im.height * k); const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.drawImage(im, 0, 0, c.width, c.height); return new Promise((ok, no) => c.toBlob(b => b ? ok(b) : no(new Error('blank')), 'image/jpeg', .86)); }
export async function fetchCover(url) { for (const u of new Set([url.replace('-M.jpg', '-L.jpg'), url])) try { const r = await fetch(u, { mode: 'cors', credentials: 'omit' }); if (r.ok) return await shrink(await r.blob()); } catch { /* try the smaller one */ } return null; }
