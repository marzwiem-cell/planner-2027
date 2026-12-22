// The quarter's bouquet: one flower for each victory, in the colours of its season. The same victories always draw the same bouquet.
const f = n => Math.round(n * 10) / 10, rnd = n => { const x = Math.sin(n * 91.7 + 4.3) * 43758.5453; return x - Math.floor(x); };
// Two petal tones, their shade and a heart for each quarter of the year.
const COL = [['#FFFDF6', '#EAD9CF', '#D9B9AE', '#C2A66B'], ['#F6DDD7', '#FFFDF6', '#DDA9A0', '#C9A65E'], ['#FBEBC4', '#F5D3BA', '#DDB07E', '#A8672F'], ['#EBC39F', '#F1DEAE', '#C48A62', '#7D5A32']];
const MAX = 45;   // beyond this the vase is full, and the count goes on
const petal = (l, w) => `M0 0C${f(-w)} ${f(-l * .3)} ${f(-w * .9)} ${f(-l * .85)} 0 ${f(-l)}C${f(w * .9)} ${f(-l * .85)} ${f(w)} ${f(-l * .3)} 0 0Z`;
const ring = (n, l, w, fill, edge, off = 0) => Array.from({ length: n }, (_, i) => `<path transform="rotate(${f(off + i * 360 / n)})" d="${petal(l, w)}" fill="${fill}" stroke="${edge}" stroke-width=".5"/>`).join('');
const KIND = [
  ([a, b, c, h]) => ring(3, 19, 7.5, b, c, 60) + ring(3, 20, 8, a, c) + Array.from({ length: 6 }, (_, i) => `<path d="M0 0V-8" stroke="#A9B57F" stroke-width=".7" transform="rotate(${30 + i * 60})"/><circle cx="0" cy="-8.5" r="1.2" fill="${h}" transform="rotate(${30 + i * 60})"/>`).join('') + '<circle r="1.8" fill="#C9CF9C"/>',
  ([a, b, c]) => ring(7, 15, 8, b, c) + ring(6, 11.5, 7, a, c, 25) + ring(5, 7.5, 5, b, c, 10) + `<path d="M-2.5 1C-2.5 -3 3 -3 2.500 .5C2 3 -1.5 2.500 -1 .5" fill="none" stroke="${c}" stroke-width=".9"/>`,
  ([a, , c, h]) => ring(11, 14, 3.3, a, c) + `<circle r="4" fill="${h}"/><circle r="2.2" fill="#fff" opacity=".25"/>`,
  ([, b, c, h]) => ring(5, 12.5, 8, b, c) + `<circle r="2.200" fill="${h}"/>` + Array.from({ length: 5 }, (_, i) => `<circle cx="0" cy="-4.500" r=".8" fill="${h}" transform="rotate(${i * 72})"/>`).join(''),
];
export function bouquetOf(q, wins) {
  const s = +q.slice(-1) - 1, pal = COL[s], n = Math.min(MAX, wins), NX = 170, NY = 214, pts = [];
  for (let i = 0; i < n; i++) { const r = i ? 25 * Math.sqrt(i) * (n > 20 ? .86 : 1) : 0, a = i * 2.39996 + s; pts.push([NX + Math.cos(a) * r * 1.02 + (rnd(i + s * 9) - .5) * 7, Math.min(186, 118 + Math.sin(a) * r * .66 + (rnd(i + 70) - .5) * 6), i]); }
  const stem = (x, y) => `M${f(x)} ${f(y)}Q${f(NX + (x - NX) * .42)} ${f((y + NY) / 2 + 8)} ${f(NX + (x - NX) * .1)} ${NY}`;
  // Greenery is there from the first day, so the vase is never sad.
  const green = Array.from({ length: 9 }, (_, i) => { const a = -Math.PI / 2 + (i - 4) * .3, l = 74 + rnd(i + s * 5) * 26 + Math.min(34, n * 1.6), x = NX + Math.cos(a) * l * 1.06, y = NY - 14 + Math.sin(a) * l; let v = ''; for (let k = 1; k < 6; k++) { const t = .32 + k * .13, bx = NX + (x - NX) * t, by = NY + (y - NY) * t, d = a * 57.3 + 90 + (k % 2 ? 48 : -48); v += `<path transform="translate(${f(bx)} ${f(by)}) rotate(${f(d)})" d="${petal(15 - k, 4.3)}" fill="${(i + k) % 2 ? 'var(--sage)' : 'var(--prog)'}"/>`; } return `<path d="M${NX} ${NY}L${f(x)} ${f(y)}" stroke="var(--prog)" stroke-width="1" fill="none"/>${v}`; }).join('');
  const fl = [...pts].sort((a, b) => b[2] - a[2]).map(([x, y, i]) => `<g transform="translate(${f(x)} ${f(y)}) rotate(${f((x - NX) * .35 + rnd(i) * 40 - 20)}) scale(${f(1.12 + rnd(i + 31) * .3)})">${KIND[(i + s) % 4](i % 3 === 2 ? [pal[1], pal[0], pal[2], pal[3]] : pal)}</g>`).join('');
  return `<svg class="qbq" viewBox="0 0 340 300" role="img" aria-label="A bouquet with ${wins} ${wins === 1 ? 'flower' : 'flowers'}">${green}<g fill="none" stroke="var(--prog)" stroke-width="1.100">${pts.map(([x, y]) => `<path d="${stem(x, y)}"/>`).join('')}</g>${fl}<path d="M150 208C155 226 138 238 138 262C138 279 150 285 170 285S202 279 202 262C202 238 185 226 190 208Z" fill="var(--card)" fill-opacity=".72" stroke="var(--gold)" stroke-width="1"/><path d="M141 252Q170 257 199 252" fill="none" stroke="var(--gold)" stroke-opacity=".5"/><path d="M150 209Q170 214 190 209" fill="none" stroke="var(--gold)" stroke-width="1.800"/></svg>`;
}
