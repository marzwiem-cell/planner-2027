// What an audio file says about itself: its kind, title, author, number, cover and chapters. Only small pieces of the file are read.
const view = async (f, a, n) => new DataView(await f.slice(a, a + n).arrayBuffer()), str = (v, a, n, enc = 'latin1') => new TextDecoder(enc).decode(new Uint8Array(v.buffer, v.byteOffset + a, Math.max(0, Math.min(n, v.byteLength - a))));
export const MIME = { mp3: 'audio/mpeg', mp4: 'audio/mp4', aac: 'audio/aac', ogg: 'audio/ogg', flac: 'audio/flac', wav: 'audio/wav', webm: 'audio/webm' };
export const NAMES = /\.(mp3|m4a|m4b|mp4|aac|ogg|oga|opus|flac|wav|webm)$/i;
// From the first bytes, not from the name. 'locked' is a file its shop has closed, 'other' a sound no browser plays.
export async function soundKind(f) {
  if (f.size < 16) return ''; const v = await view(f, 0, 16), s = str(v, 0, 16), b = v.getUint16(0);
  if (s.startsWith('ID3') || (b & 0xFFE0) === 0xFFE0 && (b & 6)) return 'mp3'; if ((b & 0xFFF6) === 0xFFF0) return 'aac';
  if (s.slice(4, 8) === 'ftyp') return /^(aax|aaxc|M4P)/.test(s.slice(8, 12)) ? 'locked' : 'mp4'; if (v.getUint32(4) === 0x57907536) return 'locked';
  if (s.startsWith('OggS')) return 'ogg'; if (s.startsWith('fLaC')) return 'flac'; if (s.startsWith('RIFF') && s.slice(8, 12) === 'WAVE') return 'wav'; if (v.getUint32(0) === 0x1A45DFA3) return 'webm';
  if (v.getUint32(0) === 0x3026B275 || s.startsWith('FORM')) return 'other'; return '';
}
const clean = s => s.replace(/\0+$/, '').split('\0')[0].trim(), first = s => parseInt(s, 10) || 0;
function text(v, a, n) { const e = v.getUint8(a); if (e === 1 || e === 2) { const be = e === 2 || v.getUint16(a + 1) === 0xFEFF, skip = e === 1 && [0xFEFF, 0xFFFE].includes(v.getUint16(a + 1)) ? 3 : 1; return clean(str(v, a + skip, n - skip, be ? 'utf-16be' : 'utf-16le')); } return clean(str(v, a + 1, n - 1, e === 3 ? 'utf-8' : 'latin1')); }
const safe7 = (v, a) => v.getUint8(a) << 21 | v.getUint8(a + 1) << 14 | v.getUint8(a + 2) << 7 | v.getUint8(a + 3);
async function id3(f, out) {
  const h = await view(f, 0, 10); if (str(h, 0, 3) !== 'ID3') return; const ver = h.getUint8(3), size = safe7(h, 6); let v = await view(f, 10, Math.min(size, 12e6));
  if (h.getUint8(5) & 128 && ver < 4) { const a = new Uint8Array(v.buffer), b = new Uint8Array(a.length); let n = 0; for (let i = 0; i < a.length; i++) { b[n++] = a[i]; if (a[i] === 255 && a[i + 1] === 0) i++; } v = new DataView(b.buffer, 0, n); }
  const L = ver === 2 ? 3 : 4, H = ver === 2 ? 6 : 10, len = a => ver === 2 ? v.getUint8(a + 3) << 16 | v.getUint16(a + 4) : ver === 4 ? safe7(v, a + 4) : v.getUint32(a + 4), T = { TIT2: 'title', TT2: 'title', TPE1: 'artist', TP1: 'artist', TPE2: 'band', TP2: 'band', TALB: 'album', TAL: 'album' };
  const walk = (a, end, on) => { while (a + H < end && a + H < v.byteLength) { const id = str(v, a, L), n = len(a); if (!/^[A-Z0-9]+$/.test(id) || n < 1 || a + H + n > v.byteLength) return; on(id, a + H, n); a += H + n; } };
  walk(h.getUint8(5) & 64 && ver > 2 ? (ver === 4 ? safe7(v, 0) : v.getUint32(0) + 4) : 0, v.byteLength, (id, a, n) => {
    if (T[id]) out[T[id]] = text(v, a, n); else if (id === 'TRCK' || id === 'TRK') out.track = first(text(v, a, n)); else if (id === 'TPOS' || id === 'TPA') out.disc = first(text(v, a, n));
    else if ((id === 'APIC' || id === 'PIC') && !out.cover) { const e = v.getUint8(a), z = ver === 2 ? a + 4 : a + 2 + str(v, a + 1, 60).indexOf('\0'); let p = z + 1; const wide = e === 1 || e === 2; while (p < a + n && (v.getUint8(p) || wide && v.getUint8(p + 1))) p += wide ? 2 : 1; p += wide ? 2 : 1; if (p < a + n) out.cover = new Blob([new Uint8Array(v.buffer, v.byteOffset + p, a + n - p)]); }
    else if (id === 'CHAP') { const z = a + str(v, a, n).indexOf('\0') + 1; let name = ''; walk(z + 16, a + n, (i, b, m) => { if (i === 'TIT2') name = text(v, b, m); }); (out.chapters ??= []).push([v.getUint32(z) / 1000, name]); }
  });
}
// The boxes of an MP4 file, one level at a time.
async function* boxes(f, a, end) { while (a + 8 <= end) { const h = await view(f, a, 16); if (h.byteLength < 8) return; let n = h.getUint32(0), p = 8; if (n === 1 && h.byteLength === 16) { n = Number(h.getBigUint64(8)); p = 16; } if (!n) n = end - a; if (n < p) return; yield { t: str(h, 4, 4), a: a + p, end: Math.min(end, a + n) }; a += n; } }
const find = async (f, b, ...path) => { for (const t of path) { let hit = null; for await (const x of boxes(f, b.a + (b.t === 'meta' ? 4 : 0), b.end)) if (x.t === t) { hit = x; break; } if (!hit) return null; b = hit; } return b; };
async function mp4(f, out) {
  const all = { t: '', a: 0, end: f.size }, moov = await find(f, all, 'moov'); if (!moov) return;
  const ilst = await find(f, moov, 'udta', 'meta', 'ilst'); if (ilst) for await (const x of boxes(f, ilst.a, ilst.end)) { const d = await find(f, x, 'data'); if (!d || d.end - d.a > 12e6) continue; const v = await view(f, d.a + 8, d.end - d.a - 8), k = { '©nam': 'title', '©ART': 'artist', aART: 'band', '©alb': 'album' }[x.t]; if (k) out[k] = str(v, 0, v.byteLength, 'utf-8').trim(); else if (x.t === 'trkn' && v.byteLength > 3) out.track = v.getUint16(2); else if (x.t === 'disk' && v.byteLength > 3) out.disc = v.getUint16(2); else if (x.t === 'covr') out.cover = new Blob([v]); }
  const chpl = await find(f, moov, 'udta', 'chpl'); if (chpl) { const v = await view(f, chpl.a, Math.min(2e6, chpl.end - chpl.a)); let p = v.getUint8(0) ? 8 : 4; const n = v.getUint8(p++); out.chapters = []; for (let i = 0; i < n && p + 9 <= v.byteLength; i++) { const m = v.getUint8(p + 8); out.chapters.push([Number(v.getBigUint64(p)) / 1e7, str(v, p + 9, m, 'utf-8')]); p += 9 + m; } }
  if (!out.chapters || out.chapters.length === 255) await chapterTrack(f, moov, out).catch(() => {});
}
// Apple's way of keeping chapters: a small track of titles, named by the sound track.
async function chapterTrack(f, moov, out) {
  const traks = []; for await (const x of boxes(f, moov.a, moov.end)) if (x.t === 'trak') traks.push(x); let want = 0; const ids = [];
  for (const t of traks) { const k = await find(f, t, 'tkhd'), v = await view(f, k.a, 24); ids.push(v.getUint32(v.getUint8(0) ? 20 : 12)); const c = await find(f, t, 'tref', 'chap'); if (c) want = (await view(f, c.a, 4)).getUint32(0); }
  const t = traks[ids.indexOf(want)]; if (!want || !t) return; const md = await find(f, t, 'mdia', 'mdhd'), mv = await view(f, md.a, 28), scale = mv.getUint32(mv.getUint8(0) ? 20 : 12), stbl = await find(f, t, 'mdia', 'minf', 'stbl'), box = async n => { const b = await find(f, stbl, n); return b && view(f, b.a, Math.min(4e6, b.end - b.a)); };
  const [stts, stsz, stsc, stco, co64] = [await box('stts'), await box('stsz'), await box('stsc'), await box('stco'), await box('co64')], n = Math.min(2000, stsz.getUint32(8)), same = stsz.getUint32(4), times = []; let at = 0;
  for (let i = 0; i < stts.getUint32(4); i++) for (let k = 0; k < stts.getUint32(8 + i * 8) && times.length < n; k++) { times.push(at / scale); at += stts.getUint32(12 + i * 8); }
  const cv = stco || co64, chunks = cv.getUint32(4), runs = stsc.getUint32(4), list = []; let s = 0, r = 0;
  for (let c = 0; c < chunks && s < n; c++) { while (r + 1 < runs && stsc.getUint32(8 + (r + 1) * 12) <= c + 1) r++; let p = stco ? stco.getUint32(8 + c * 4) : Number(co64.getBigUint64(8 + c * 8)); for (let k = 0; k < stsc.getUint32(12 + r * 12) && s < n; k++, s++) { const z = same || stsz.getUint32(12 + s * 4), v = await view(f, p, Math.min(z, 1000)), m = v.getUint16(0), wide = m > 1 && v.getUint16(2) === 0xFEFF; list.push([times[s], str(v, wide ? 4 : 2, wide ? m - 2 : m, wide ? 'utf-16be' : 'utf-8')]); p += z; } }
  if (list.length) out.chapters = list;
}
export async function tags(f, kind) {
  const out = { title: '', artist: '', band: '', album: '', track: 0, disc: 0, cover: null, chapters: null }; try { if (kind === 'mp3') await id3(f, out); else if (kind === 'mp4') await mp4(f, out); } catch (e) { console.warn('Tags not read', e); }
  out.chapters = (out.chapters || []).filter(c => c[0] >= 0).sort((a, b) => a[0] - b[0]).slice(0, 1000); if (out.chapters.length < 2) out.chapters = null; return out;
}
// Its length, which also proves that this device can play it.
export const lengthOf = blob => new Promise((ok, no) => {
  const e = new Audio(), u = URL.createObjectURL(blob), end = (f, x) => { clearTimeout(t); e.onloadedmetadata = e.ondurationchange = e.onerror = null; e.removeAttribute('src'); e.load(); URL.revokeObjectURL(u); f(x); }, t = setTimeout(() => end(no, new Error('slow')), 20000);
  e.preload = 'metadata'; e.onerror = () => end(no, new Error('unplayable')); e.onloadedmetadata = () => { if (Number.isFinite(e.duration)) end(ok, e.duration); else { e.ondurationchange = () => Number.isFinite(e.duration) && end(ok, e.duration); e.currentTime = 1e7; } }; e.src = u;
});
