// Original artwork for the home screen: a sprig of baby's breath in a glass vase, its shadow in window light.
// The light follows the hour in Tunis. Drawn from a fixed seed, so it is always the same bouquet.
function rng(a) { return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
function bouquet() {
  const r = rng(27), stems = [], buds = [];
  const grow = (x, y, a, len, depth) => {
    const bend = a + (r() - .5) * .35, x2 = x + Math.cos(bend) * len, y2 = y + Math.sin(bend) * len, cx = x + Math.cos(a) * len * .55, cy = y + Math.sin(a) * len * .55;
    stems.push(`M${x.toFixed(1)} ${y.toFixed(1)}Q${cx.toFixed(1)} ${cy.toFixed(1)} ${x2.toFixed(1)} ${y2.toFixed(1)}`);
    if (depth === 0 || (depth < 2 && r() < .2)) { buds.push([x2, y2, 2.2 + r() * 2.6]); return; }
    const n = depth > 2 ? 2 : 2 + (r() < .55 ? 1 : 0);
    for (let i = 0; i < n; i++) grow(x2, y2, bend + (i - (n - 1) / 2) * (.52 + r() * .28), len * (.62 + r() * .16), depth - 1);
  };
  for (const a of [-2.25, -1.95, -1.68, -1.42, -1.12]) grow(300 + (a + 1.6) * 12, 262, a, 78 + r() * 16, 4);
  return { s: stems.join(''), b: buds };
}
let B;
const LIGHT = {
  dawn: { wall: ['#E6D8CD', '#CDB9AE'], pane: '#FBE9DA', sh: '#8F7469', bud: '#FFF9F2', stem: '#7E7C5E', desk: '#D9C6B9', po: .85 },
  day: { wall: ['#EAE2D1', '#D2C6B0'], pane: '#FFFAEC', sh: '#95876D', bud: '#FFFFFA', stem: '#76795A', desk: '#E0D5C1', po: .95 },
  golden: { wall: ['#DDBF9C', '#B88F6C'], pane: '#FBE0B0', sh: '#7E573A', bud: '#FFF1DA', stem: '#6B6241', desk: '#CDA47F', po: .9 },
  night: { wall: ['#2C4636', '#1B3125'], pane: '#5B6D50', sh: '#12231A', bud: '#E9DDBF', stem: '#7D8761', desk: '#1A2D22', po: .45 },
};
export const hourLight = h => h >= 5 && h < 9 ? 'dawn' : h >= 9 && h < 16 ? 'day' : h >= 16 && h < 19 ? 'golden' : 'night';
export function scene(k) {
  B ??= bouquet(); const L = LIGHT[k], night = k === 'night';
  const plant = (c, w, o) => `<path d="${B.s}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" opacity="${o}"/>`;
  const buds = (c, m, o = 1) => `<g fill="${c}" opacity="${o}">${B.b.map(([x, y, q]) => `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${(q * m).toFixed(1)}"/>`).join('')}</g>`;
  const vase = 'M284 252c4 22-24 44-24 82 0 22 14 32 40 32s40-10 40-32c0-38-28-60-24-82z';
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 860 400"><defs><linearGradient id="w" x1="0" y1="0" x2="1" y2="1"><stop stop-color="${L.wall[0]}"/><stop offset="1" stop-color="${L.wall[1]}"/></linearGradient><filter id="b" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="5"/></filter><filter id="s" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="2.2"/></filter><radialGradient id="c"><stop stop-color="#F6CE86" stop-opacity=".75"/><stop offset="1" stop-color="#F6CE86" stop-opacity="0"/></radialGradient><linearGradient id="f" x1="0" x2="1"><stop stop-color="#fff"  stop-opacity="0"/><stop offset=".28" stop-color="#fff"/></linearGradient><linearGradient id="g" x2="0" y2="1"><stop stop-color="#000"/><stop offset=".22" stop-color="#000" stop-opacity="0"/></linearGradient><mask id="m"><rect width="860" height="400" fill="url(#f)"/><rect width="860" height="400" fill="url(#g)"/></mask></defs>
  <g mask="url(#m)"><rect width="860" height="400" fill="url(#w)"/>
  <g filter="url(#b)" fill="${L.pane}" opacity="${L.po}"><path d="M110 50 230 14V150L110 188zM246 9 376-30V104L246 145zM110 205 230 167V306L110 346zM246 162 376 121V258L246 301z"/></g>
  <g transform="translate(-150 2) skewX(4)" filter="url(#s)" opacity="${night ? .5 : .5}">${plant(L.sh, 2, 1)}${buds(L.sh, 1.35)}<path d="${vase}" fill="${L.sh}" opacity=".55"/></g>
  <path d="M0 352H860V400H0z" fill="${L.desk}"/>
  <g transform="translate(72 4)">${plant(L.stem, 1.1, .9)}${buds(L.bud, 1.05)}${buds(L.stem, .3, .16)}<path d="${vase}" fill="#fff" fill-opacity="${night ? .1 : .3}" stroke="${night ? '#A9B79B' : '#fff'}" stroke-opacity=".8" stroke-width="1.3"/><path d="M266 326c18 6 50 6 68 0 6 28-8 38-34 38s-40-12-34-38z" fill="#fff" fill-opacity="${night ? .08 : .25}"/><path d="M290 254c-4 30-6 70-10 104M300 254c0 34 2 70 2 106M309 254c4 30 8 66 12 98" stroke="${L.stem}" stroke-width="1.1" fill="none" opacity=".7"/></g>
  <g transform="translate(150 0)">${[[508, 356, 100, 14], [516, 343, 88, 13], [506, 331, 82, 12]].map(([x, y, w, h], i) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="2" fill="${night ? ['#54684F', '#8D8367', '#3E5745'][i] : ['#F4ECDC', '#9BA98B', '#E9D9C6'][i]}"/><path d="M${x + 12} ${y + h / 2}h${w * .4}" stroke="${night ? '#1B3125' : '#6C6250'}" stroke-opacity=".5"/>`).join('')}</g>
  ${night || k === 'golden' ? `<circle cx="696" cy="298" r="95" fill="url(#c)"/><rect x="682" y="306" width="28" height="25" rx="3" fill="#F3E3C3" opacity=".9"/><path d="M696 306v-5" stroke="#5b4630"/><path d="M696 302c-6-6-1-11 0-17 3 6 6 11 0 17z" fill="#FBD88C"/>` : ''}</g></svg>`;
  return `url("data:image/svg+xml,${encodeURIComponent(svg)}")`;
}
export function applyLight(h) {
  const k = hourLight(h), r = document.documentElement; if (r.dataset.light === k) return;
  r.dataset.light = k; r.style.setProperty('--scene', scene(k)); r.style.setProperty('--wall', LIGHT[k].wall[0]);
}
