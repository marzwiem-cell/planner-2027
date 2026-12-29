// Line drawings that give each section its own character, and two pictures made from the planner's data: the bookshelf and the garden.
import { esc } from './util.js';
const star = (x, y, r) => { const p = (k, a0) => Array.from({ length: 4 }, (_, i) => { const a = a0 + i * Math.PI / 2; return `${(x + k * Math.cos(a)).toFixed(1)} ${(y + k * Math.sin(a)).toFixed(1)}`; }).join('L'); return `M${p(r, Math.PI / 4)}ZM${p(r, 0)}Z`; };
const M = {
  study: '<path d="M8 70V34a38 38 0 0 1 76 0v36M4 70h84M14 70V35a32 32 0 0 1 64 0v35M14 42h64"/><path class="f" d="M20 70V49h6v21zM36 70V46h5v24zM57 70V48h7v22z"/><path d="M20 70V49h6v21M29 70V52h5v18M36 70V46h5v24M46 70l5-21 5 1.2L51 70M57 70V48h7v22M67 70V51h5v19M30 34h9M41 34h12M41 34v-7h12v7"/>',
  calendar: '<path d="M14 16h56v52H14zM14 30h56M26 10v11M58 10v11M58 68l12-12H58z"/><path class="f" d="M34 40h9v9h-9z"/><path d="M22 40h9v9h-9zM34 40h9v9h-9zM46 40h9v9h-9zM22 52h9v9h-9zM34 52h9v9h-9z"/><path class="g" d="M70 28c8-2 14-8 14-17-8 1-13 7-14 17zM70 28c3-6 7-10 11-13"/>',
  spiritual: `<path class="f" d="${star(48, 39, 13)}"/><path d="${star(48, 39, 34)}${star(48, 39, 25)}${star(48, 39, 13)}"/><circle cx="48" cy="39" r="4.5"/>`,
  dance: '<path d="M34 14v36M34 14l32-6v36"/><ellipse class="f" cx="27" cy="52" rx="8" ry="6"/><ellipse cx="27" cy="52" rx="8" ry="6"/><ellipse class="f" cx="59" cy="46" rx="8" ry="6"/><ellipse cx="59" cy="46" rx="8" ry="6"/><path d="M34 22l32-6"/><path class="g" d="M14 70c16-6 34 4 62-3M22 66c-4-3-5-7-3-11 4 3 5 7 3 11zM52 68c0-5 3-8 8-9 0 5-3 8-8 9z"/>',
  care: '<path d="M22 34h22v30a5 5 0 0 1-5 5H27a5 5 0 0 1-5-5zM27 34v-7h12v7M30.5 27V14a2.5 2.5 0 0 1 5 0v13"/><path class="f" d="M22 48h22v16a5 5 0 0 1-5 5H27a5 5 0 0 1-5-5z"/><path d="M50 52h28v12a5 5 0 0 1-5 5H55a5 5 0 0 1-5-5zM52 45h24v7H52z"/><path class="g" d="M64 45c0-13 4-22 13-30M66 34c-6 0-9-3-10-8 6 0 9 3 10 8zM68 27c5 1 9-1 12-5-5-2-10-1-12 5zM72 21c-3-4-2-8 0-11 3 3 3 7 0 11z"/>',
  habits: '<path d="M10 69h74"/><path class="g" d="M28 69V38M28 56c-8 0-12-4-13-10 8 0 12 4 13 10zM28 49c7 0 11-3 12-9-7 0-11 3-12 9zM56 69V26M56 58c-8 0-12-4-13-10 8 0 12 4 13 10zM56 48c8 0 12-4 13-10-8 0-12 4-13 10zM76 69V50"/><circle class="f" cx="56" cy="19" r="7"/><path d="M56 26c-5 0-8-4-7-9 3 0 5 1 7 4 2-3 4-4 7-4 1 5-2 9-7 9zM56 21v-8M28 38c-4 0-6-3-5-7 2 0 4 1 5 3 1-2 3-3 5-3 1 4-1 7-5 7zM76 50c-3 0-4-3-4-5 2 0 3 1 4 2 1-1 2-2 4-2 0 2-1 5-4 5z"/>',
  garden: '<path d="M6 69h80M46 69V42M22 69V50M70 69V46"/><path class="f" d="M46 42c-7-2-12-8-11-15 4 0 8 2 11 6 3-4 7-6 11-6 1 7-4 13-11 15z"/><path d="M46 42c-7-2-12-8-11-15 4 0 8 2 11 6 3-4 7-6 11-6 1 7-4 13-11 15zM46 33c-3-5-3-11 0-16 3 5 3 11 0 16zM22 50c-5-1-8-5-7-10 3 0 5 1 7 4 2-3 4-4 7-4 1 5-2 9-7 10zM70 46c-5-1-8-5-7-10 3 0 5 1 7 4 2-3 4-4 7-4 1 5-2 9-7 10z"/><path class="g" d="M46 62c-8 0-12-4-13-9 8 0 12 3 13 9zM46 56c8 0 12-4 13-9-8 0-12 3-13 9zM22 66c-5 0-8-2-9-6 5 0 8 2 9 6zM70 64c5 0 8-2 9-6-5 0-8 2-9 6z"/>',
  review: '<path d="M16 14h38l10 10v45H16zM54 14v10h10M24 34h30M24 43h30M24 52h18"/><path class="g" d="M48 62C54 44 66 28 84 18c-1 17-13 31-30 37M48 62c8-13 18-24 29-34"/>',
  cycle: '<path d="M62 48A27 27 0 1 1 38 9a22 22 0 0 0 24 39z"/><path class="f" d="M62 48A27 27 0 0 1 14 52c14 10 34 9 48-4z"/><path class="g" d="M60 72C74 60 80 42 76 22M77 32c-7-2-10-7-9-13 6 1 10 6 9 13zM79 42c6-3 8-8 6-14-6 3-8 8-6 14zM74 54c-7 0-11-4-12-10 7 0 11 4 12 10z"/>',
  finance: '<path d="M8 66h76M14 66V50h10v16M32 66V40h10v26M50 66V45h10v21M68 66V28h10v38"/><path class="g" d="M14 38l20-12 18 6 24-18"/>',
  library: '<path d="M46 30c-8-6-20-8-34-7v36c14-1 26 1 34 7 8-6 20-8 34-7V23c-14-1-26 1-34 7zM46 30v36"/><path class="f" d="M52 32c7-4 15-5 24-5v28c-9 0-17 1-24 5z"/><path d="M18 32c8 0 15 1 21 4M18 40c8 0 15 1 21 4M18 48c8 0 15 1 21 4"/><path class="g" d="M46 30c0-10 4-18 12-24M50 17c-6 0-9-3-10-8 6 0 9 3 10 8zM54 11c5 1 9-1 11-5-5-2-9-1-11 5z"/>',
  cinema: '<path d="M10 30h50v36H10zM10 30 7 19l50-10 3 11zM19 17l6 10M33 14l6 10M46 11l6 10"/><path class="f" d="M28 40l16 8-16 8z"/><path d="M28 40l16 8-16 8z"/><path class="g" d="M66 66c2-16 6-28 18-38M70 50c-6-1-9-5-9-10 6 0 9 4 9 10zM76 39c7 0 10-3 11-8-6-1-10 2-11 8z"/>',
  wishlist: '<path d="M20 30h40l4 38H16zM30 36V24a10 10 0 0 1 20 0v12"/><path class="f" d="M40 60c-7-5-10-8-10-12a5 5 0 0 1 10-2 5 5 0 0 1 10 2c0 4-3 7-10 12z"/><path d="M40 60c-7-5-10-8-10-12a5 5 0 0 1 10-2 5 5 0 0 1 10 2c0 4-3 7-10 12z"/><path class="g" d="M60 30c2-10 8-17 20-20M66 20c-5-1-8-4-8-9 6 0 9 4 8 9zM74 13c4 3 9 2 12-2-5-3-9-2-12 2z"/>',
  groceries: '<path d="M12 38h64l-7 30H19zM26 38l12-20M62 38 50 18M32 46v14M44 46v14M56 46v14"/><path class="f" d="M20 38c0-9 5-14 12-14s12 5 12 14z"/><path class="g" d="M54 38c0-12 4-20 14-27M58 26c-5 0-8-3-9-8 6 0 9 3 9 8zM64 17c6 1 10-1 12-6-6-2-10 0-12 6z"/>',
  modes: '<path d="M46 12a29 29 0 1 0 0 58c5 0 7-3 7-6 0-5-4-6-4-10 0-3 3-5 6-5h9a11 11 0 0 0 11-11C75 23 62 12 46 12z"/><circle class="f" cx="31" cy="40" r="5"/><circle cx="31" cy="40" r="5"/><circle cx="40" cy="26" r="5"/><circle class="f" cx="57" cy="27" r="5"/><circle cx="57" cy="27" r="5"/><path class="g" d="M66 72c0-10 5-18 16-22M70 60c-5-1-8-4-8-8 5 0 8 3 8 8z"/>',
  settings: '<path d="M14 24h64M14 40h64M14 56h64"/><circle cx="58" cy="24" r="5" class="f"/><circle cx="58" cy="24" r="5"/><circle cx="30" cy="40" r="5"/><circle cx="46" cy="56" r="5"/>',
};
// Every line gets the same length on paper, so the drawing can trace itself when a page opens.
const pen = s => s.replace(/<(path|circle)(?! class="f")/g, '<$1 pathLength="1"');
export const motif = k => M[k] ? `<svg class="motif" viewBox="0 0 92 78" aria-hidden="true">${pen(M[k])}</svg>` : '';
const EMPTY = {
  leaf: '<path class="f" d="M10 36C10 20 20 10 36 10c0 16-10 26-26 26z"/><path d="M10 36C10 20 20 10 36 10c0 16-10 26-26 26zM6 40l18-18"/>',
  page: '<path d="M11 6h17l8 8v26H11zM28 6v8h8M17 22h13M17 28h13M17 34h7"/>',
  ticket: '<path class="f" d="M27 12h12v7a4 4 0 0 0 0 8v7H27z"/><path d="M5 12h34v7a4 4 0 0 0 0 8v7H5v-7a4 4 0 0 0 0-8zM27 12v4M27 20v6M27 30v4M11 20h10M11 26h7"/>',
  cup: '<path class="f" d="M9 22h22v6c0 6-4 10-11 10S9 34 9 28z"/><path d="M9 18h22v10c0 6-4 10-11 10S9 34 9 28zM31 21h3a5 5 0 0 1 0 10h-3.5M15 13c0-3 3-3 3-6M23 13c0-3 3-3 3-6M6 42h28"/>',
};
// A blank place, said kindly.
export const empty = (text, k = 'leaf') => `<div class="empty"><svg viewBox="0 0 46 46" aria-hidden="true">${pen(EMPTY[k])}</svg><p>${text}</p></div>`;
const rnd = n => { const x = Math.sin(n * 127.1 + 11.7) * 43758.5453; return x - Math.floor(x); };

// One book for each course. It takes its place on the shelf in colour once studied.
export function shelf(list, label) {
  let x = 2; const n = list.length, w = 296 / n, H = 66;
  return `<svg class="shelf" viewBox="0 0 300 70" preserveAspectRatio="none" role="img" aria-label="${esc(label)}">${list.map(([title, color, state], i) => {
    const h = 40 + rnd(i) * 20, bw = w * (.76 + rnd(i + 50) * .2), y = H - h, s = `<g><title>${esc(title)}</title><rect class="bk" x="${x.toFixed(2)}" y="${y.toFixed(1)}" width="${bw.toFixed(2)}" height="${h.toFixed(1)}" rx=".5" fill="${state ? color : 'var(--card)'}" fill-opacity="${state === 1 ? .4 : 1}"/>${state === 2 ? `<path class="bd2" d="M${x.toFixed(2)} ${(y + 5).toFixed(1)}h${bw.toFixed(2)}M${x.toFixed(2)} ${(y + h - 7).toFixed(1)}h${bw.toFixed(2)}"/>` : ''}</g>`; x += w; return s; }).join('')}<path class="wood" d="M0 66.6h300"/></svg>`;
}

export const season = d => { const m = +d.slice(5, 7); return m < 3 || m === 12 ? 'winter' : m < 6 ? 'spring' : m < 9 ? 'summer' : 'autumn'; };
const BLOOM = { winter: ['#FBF6EA', '#DCC9BC'], spring: ['#F3DAD5', '#FBF6EA'], summer: ['#F6E6B8', '#F1D3BC'], autumn: ['#DDB391', '#E9D3A2'] };
// The month as a small garden: one stem a day. It grows with what was done, and a quiet day is simply bare ground.
export function garden(month, days, today) {
  const n = days.length, W = 340, G = 126, col = BLOOM[season(month + '-01')]; let s = '';
  days.forEach(([d, pct], i) => {
    const x = 10 + i * (W - 20) / (n - 1), a = rnd(i + 3), lean = (rnd(i + 40) - .5) * 12, soil = `<circle cx="${x.toFixed(1)}" cy="${G + 5}" r="${d === today ? 2.2 : 1}" fill="${d === today ? 'var(--gold)' : 'var(--tk)'}"/>`;
    if (!pct) { s += soil; return; }
    const h = 16 + (a * 46 + 30) * Math.min(1, pct / 85), tx = x + lean, ty = G - h, leaf = (t, side) => { const lx = x + lean * t * t, ly = G - h * t, k = side * (5 + 3 * a); return `<path d="M${lx.toFixed(1)} ${ly.toFixed(1)}q${k} -1 ${k * 1.3} -7q${-k} 1 ${-k * 1.3} 7z" fill="var(--sage)"/>`; };
    const c = col[i % 2]; let top;
    if (pct >= 70) top = i % 3 ? [0, 72, 144, 216, 288].map(r => `<ellipse cx="${tx.toFixed(1)}" cy="${(ty - 4.2).toFixed(1)}" rx="2.7" ry="4.3" transform="rotate(${r + a * 60} ${tx.toFixed(1)} ${ty.toFixed(1)})" fill="${c}" stroke="#B9A98A" stroke-width=".45"/>`).join('') + `<circle cx="${tx.toFixed(1)}" cy="${ty.toFixed(1)}" r="1.8" fill="var(--gold)"/>` : `<path d="M${tx.toFixed(1)} ${ty.toFixed(1)}c-6 -1 -7 -8 -5 -12c2 1 4 2 5 5c1 -3 3 -4 5 -5c2 4 1 11 -5 12z" fill="${c}" stroke="#B9A98A" stroke-width=".5"/>`;
    else top = pct >= 35 ? `<path d="M${tx.toFixed(1)} ${(ty + 1).toFixed(1)}c-3.4 -2 -3 -7 0 -9.500c3 2.500 3.400 7.500 0 9.500z" fill="${c}" stroke="#B9A98A" stroke-width=".5"/>` : leaf(.98, 1) + leaf(.98, -1);
    s += `<g><title>${+d.slice(8)}: ${pct}%</title><path d="M${x.toFixed(1)} ${G}q0 ${(-h * .55).toFixed(1)} ${lean.toFixed(1)} ${(-h).toFixed(1)}" fill="none" stroke="var(--prog)" stroke-width="1.1" stroke-linecap="round"/>${leaf(.38, i % 2 ? 1 : -1)}${pct >= 35 ? leaf(.62, i % 2 ? -1 : 1) : ''}${top}</g>` + soil;
  });
  const grown = days.filter(x => x[1]).length;
  return `<svg class="garden" viewBox="0 0 ${W} 136" role="img" aria-label="Garden of the month, ${grown} ${grown === 1 ? 'day has' : 'days have'} grown"><path d="M4 ${G}Q90 ${G - 3} 170 ${G}T336 ${G}" fill="none" stroke="var(--gold)" stroke-width=".8"/>${s}</svg>`;
}
