// Opening PDF and EPUB files: the two reading libraries are loaded only when needed.
import { shrink } from './lib-api.js';
const at = p => new URL('../vendor/' + p, import.meta.url).href;
let pdfP, epubP;
export const pdfLib = () => pdfP ??= import('../vendor/pdfjs/pdf.js').then(m => { m.GlobalWorkerOptions.workerSrc = at('pdfjs/pdf.worker.js'); return m; }).catch(e => { pdfP = null; throw e; });
const script = src => new Promise((ok, no) => { const s = document.createElement('script'); s.src = src; s.onload = ok; s.onerror = () => { s.remove(); no(new Error('load')); }; document.head.append(s); });
export const epubLib = () => epubP ??= (async () => { await script(at('epub/jszip.js')); await script(at('epub/epub.js')); return window.ePub; })().catch(e => { epubP = null; throw e; });
export class FileError extends Error {}
const SAY = { password: 'This PDF is protected by a password, so it cannot be opened here.', pdf: 'This PDF could not be read. The file may be damaged.', epub: 'This EPUB could not be read. The file may be damaged.', drm: 'This EPUB is locked by its shop (DRM), so it can only be read in that shop\'s own app.', type: 'Only PDF and EPUB files can be added.', empty: 'This file is empty.' };
// The PDF is read in pieces from the device, so a very large one opens without filling the memory.
export async function openPdf(blob) {
  const P = await pdfLib(), range = new P.PDFDataRangeTransport(blob.size, new Uint8Array(await blob.slice(0, 65536).arrayBuffer()));
  range.requestDataRange = (a, b) => blob.slice(a, b).arrayBuffer().then(x => range.onDataRange(a, new Uint8Array(x)));
  try { return await P.getDocument({ range, length: blob.size, disableAutoFetch: true, disableStream: true, isEvalSupported: false, enableXfa: false, cMapUrl: at('pdfjs/cmaps/'), cMapPacked: true, standardFontDataUrl: at('pdfjs/standard_fonts/'), wasmUrl: at('pdfjs/wasm/'), iccUrl: at('pdfjs/iccs/') }).promise; }
  catch (e) { throw new FileError(e?.name === 'PasswordException' ? SAY.password : SAY.pdf); }
}
export async function openEpub(blob) {
  const ePub = await epubLib(), data = await blob.arrayBuffer(); let zip; try { zip = await window.JSZip.loadAsync(data); } catch { throw new FileError(SAY.epub); }
  const enc = await zip.file('META-INF/encryption.xml')?.async('string'); if (zip.file('META-INF/rights.xml') || enc && /EncryptionMethod[^>]+Algorithm="(?!http:\/\/(www\.idpf\.org\/2008\/embedding|ns\.adobe\.com\/pdf\/enc))/.test(enc)) throw new FileError(SAY.drm);
  const book = ePub(); try { await Promise.race([(async () => { await book.open(data, 'binary'); await book.ready; })(), new Promise((_, no) => setTimeout(() => no(new Error('slow')), 30000))]); } catch { try { book.destroy(); } catch { /* already gone */ } throw new FileError(SAY.epub); }
  return book;
}
// What the file says about itself, read from its first bytes rather than from its name.
export async function kindOf(file) { if (!file.size) throw new FileError(SAY.empty); const h = new TextDecoder('latin1').decode(await file.slice(0, 1024).arrayBuffer()); if (h.includes('%PDF-')) return 'pdf'; if (h.startsWith('PK') && (h.includes('application/epub+zip') || /\.epub$/i.test(file.name))) return 'epub'; throw new FileError(SAY.type); }
const nameTitle = n => n.replace(/\.(pdf|epub)$/i, '').replace(/[_]+/g, ' ').replace(/\s+/g, ' ').trim();
export async function peek(file) {
  const type = await kindOf(file), out = { type, title: nameTitle(file.name), authors: [], pages: 0, lang: '', publisher: '', year: '', desc: '', isbn: '', cover: null };
  if (type === 'pdf') {
    const doc = await openPdf(file);
    try {
      out.pages = doc.numPages; const { info } = await doc.getMetadata().catch(() => ({ info: {} })), t = (info?.Title || '').trim();
      if (t.length > 2 && !/^(microsoft word|untitled|document\d*$)|\.(docx?|indd|pdf|qxd|tex|dvi)$/i.test(t)) out.title = t; if ((info?.Author || '').trim().length > 2) out.authors = [info.Author.trim()];
      out.cover = await firstPage(doc).catch(() => null);
    } finally { doc.loadingTask.destroy(); }
  } else {
    const b = await openEpub(file);
    try {
      const m = b.package.metadata || {}; if (m.title?.trim()) out.title = m.title.trim(); if (m.creator?.trim()) out.authors = [m.creator.trim()]; out.lang = (m.language || '').slice(0, 2).toLowerCase(); out.publisher = m.publisher || ''; out.year = (m.pubdate || '').match(/\d{4}/)?.[0] || '';
      out.desc = m.description ? new DOMParser().parseFromString(m.description, 'text/html').body.textContent.trim() : ''; out.isbn = (m.identifier || '').replace(/[^0-9X]/gi, '').match(/^97[89]\d{10}$/)?.[0] || '';
      const u = await b.coverUrl().catch(() => null); if (u) out.cover = await fetch(u).then(r => r.blob()).then(x => shrink(x)).catch(() => null);
    } finally { b.destroy(); }
  }
  return out;
}
async function firstPage(doc) { const p = await doc.getPage(1), v = p.getViewport({ scale: 1 }), vp = p.getViewport({ scale: 480 / v.width }), c = document.createElement('canvas'); c.width = Math.round(vp.width); c.height = Math.round(vp.height); await p.render({ canvas: c, viewport: vp }).promise; return new Promise(ok => c.toBlob(ok, 'image/jpeg', .86)); }
