// A small ZIP writer and reader. Files are added as they are, without loading them whole into memory, so large books fit on a phone.
const T = Uint32Array.from({ length: 256 }, (_, n) => { for (let k = 0; k < 8; k++) n = n & 1 ? 0xEDB88320 ^ n >>> 1 : n >>> 1; return n >>> 0; });
async function crc(blob) { let c = 0xFFFFFFFF; for (let i = 0; i < blob.size; i += 4194304) { const a = new Uint8Array(await blob.slice(i, i + 4194304).arrayBuffer()); for (let j = 0; j < a.length; j++) c = T[(c ^ a[j]) & 255] ^ c >>> 8; } return (c ^ 0xFFFFFFFF) >>> 0; }
const put = (n, list) => { const v = new DataView(new ArrayBuffer(n)); let o = 0; for (const [s, x] of list) { s === 2 ? v.setUint16(o, x, true) : v.setUint32(o, x, true); o += s; } return v.buffer; };
export async function pack(entries) {
  const parts = [], dir = []; let at = 0; const now = new Date(), time = now.getHours() << 11 | now.getMinutes() << 5, date = now.getFullYear() - 1980 << 9 | now.getMonth() + 1 << 5 | now.getDate();
  for (const [name, blob] of entries) {
    const nm = new TextEncoder().encode(name), sum = await crc(blob), mid = [[2, 20], [2, 0x800], [2, 0], [2, time], [2, date], [4, sum], [4, blob.size], [4, blob.size], [2, nm.length], [2, 0]];
    parts.push(put(30, [[4, 0x04034b50], ...mid]), nm, blob); dir.push(put(46, [[4, 0x02014b50], [2, 20], ...mid, [2, 0], [2, 0], [2, 0], [4, 0], [4, at]]), nm); at += 30 + nm.length + blob.size;
    if (at > 4e9) throw new Error('too big');
  }
  const len = dir.reduce((a, x) => a + x.byteLength, 0);
  return new Blob([...parts, ...dir, put(22, [[4, 0x06054b50], [2, 0], [2, 0], [2, entries.length], [2, entries.length], [4, len], [4, at], [2, 0]])], { type: 'application/zip' });
}
export async function unpack(blob) {
  const base = Math.max(0, blob.size - 66000), tail = new DataView(await blob.slice(base).arrayBuffer()); let e = tail.byteLength - 22; while (e >= 0 && tail.getUint32(e, true) !== 0x06054b50) e--;
  if (e < 0) throw new Error('not a zip');
  const n = tail.getUint16(e + 10, true), off = tail.getUint32(e + 16, true), d = new DataView(await blob.slice(off, off + tail.getUint32(e + 12, true)).arrayBuffer()), out = new Map(); let o = 0;
  for (let i = 0; i < n; i++) {
    const how = d.getUint16(o + 10, true), sum = d.getUint32(o + 16, true), len = d.getUint32(o + 20, true), nl = d.getUint16(o + 28, true), at = d.getUint32(o + 42, true), name = new TextDecoder().decode(new Uint8Array(d.buffer, o + 46, nl)); o += 46 + nl + d.getUint16(o + 30, true) + d.getUint16(o + 32, true);
    out.set(name, async type => { const h = new DataView(await blob.slice(at, at + 30).arrayBuffer()), s = at + 30 + h.getUint16(26, true) + h.getUint16(28, true); let b = blob.slice(s, s + len, type); if (how === 8) b = new Blob([await new Response(b.stream().pipeThrough(new DecompressionStream('deflate-raw'))).arrayBuffer()], { type }); if (await crc(b) !== sum) throw new Error('damaged: ' + name); return b; });
  }
  return out;
}
