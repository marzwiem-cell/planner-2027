// The page turn: a sheet of paper that lifts at its corner, follows the finger and folds over to show the page beneath.
// The page that arrives (or comes back) is a still copy laid over the open book, cut along the fold; the fold is the line halfway between the corner and where the finger has carried it.
const NS = 'http://www.w3.org/2000/svg', path = l => l.map(p => p.map(x => x.toFixed(1)).join(',')).join(' ');
// The part of a shape on one side of a line through m with normal n.
const cut = (l, m, n, side) => { const d = p => ((p[0] - m[0]) * n[0] + (p[1] - m[1]) * n[1]) * side, out = []; l.forEach((a, i) => { const b = l[(i + 1) % l.length], x = d(a), y = d(b); if (x >= 0) out.push(a); if (x >= 0 !== y >= 0) { const k = x / (x - y); out.push([a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k]); } }); return out; };
// The under page stays in place between turns: a framed copy of a book would load again if it were moved.
export const under = room => { let b = room.querySelector(':scope>.leaf'); if (!b) { b = document.createElement('div'); b.className = 'leaf'; b.setAttribute('aria-hidden', 'true'); b.innerHTML = '<div class="under"><p dir="auto"></p><div class="fill"></div></div>'; room.append(b); } return b; };
let ids = 0;
export function leaf(room, { dir, rtl, fill, low, head }) {
  const W = room.clientWidth, H = room.clientHeight, flip = rtl ? -1 : 1, X = x => rtl ? W - x : x, C = [W, low ? H : 0], page = [[0, 0], [W, 0], [W, H], [0, H]], id = 'lf' + ++ids;
  const box = under(room), sheet = box.firstChild; box.insertAdjacentHTML('beforeend', `<svg width="${W}" height="${H}"><defs><linearGradient id="${id}a" gradientUnits="userSpaceOnUse"><stop offset="0" class="s" stop-opacity=".26"/><stop offset=".14" class="s" stop-opacity=".06"/><stop offset=".3" class="l" stop-opacity=".2"/><stop offset=".62" class="l" stop-opacity="0"/><stop offset="1" class="s" stop-opacity=".09"/></linearGradient><linearGradient id="${id}b" gradientUnits="userSpaceOnUse"><stop offset="0" class="s" stop-opacity=".3"/><stop offset="1" class="s" stop-opacity="0"/></linearGradient></defs><polygon class="cast" fill="url(#${id}b)"/><g class="edge"><polygon stroke-width="16" stroke-opacity=".035"/><polygon stroke-width="9" stroke-opacity=".05"/><polygon stroke-width="4" stroke-opacity=".07"/></g><polygon class="back"/><polygon fill="url(#${id}a)"/></svg>`);
  const svg = box.lastChild, [ga, gb] = svg.querySelectorAll('linearGradient'), [cast, e1, e2, e3, back, shade] = svg.querySelectorAll('polygon'); sheet.querySelector('p').textContent = head || ''; const undo = fill?.(sheet.querySelector('.fill')); box.classList.add('on');
  const line = (g, a, b) => { g.setAttribute('x1', X(a[0])); g.setAttribute('y1', a[1]); g.setAttribute('x2', X(b[0])); g.setAttribute('y2', b[1]); }, put = (e, l) => e.setAttribute('points', path(l.map(([x, y]) => [X(x), y])));
  let P = dir > 0 ? [W - 1, C[1]] : [-W, C[1]];
  const draw = p => {
    P = p; let n = [C[0] - p[0], C[1] - p[1]]; const len = Math.hypot(...n) || 1; n = n.map(x => x / len); const m = [(C[0] + p[0]) / 2, (C[1] + p[1]) / 2];
    const off = cut(page, m, n, 1), on = cut(page, m, n, -1), fold = off.map(([x, y]) => { const k = 2 * ((x - m[0]) * n[0] + (y - m[1]) * n[1]); return [x - k * n[0], y - k * n[1]]; }), wide = Math.min(len / 2, W), sh = Math.min(70, 14 + len / 9);
    const show = dir > 0 ? off : on; sheet.style.clipPath = show.length > 2 ? `polygon(${show.map(([x, y]) => `${X(x).toFixed(1)}px ${y.toFixed(1)}px`).join(',')})` : 'polygon(0 0,0 0,0 0)';
    [e1, e2, e3, back, shade].forEach(e => put(e, fold)); put(cast, cut(off, [m[0] + n[0] * sh, m[1] + n[1] * sh], n, -1)); line(ga, m, [m[0] - n[0] * wide, m[1] - n[1] * wide]); line(gb, m, [m[0] + n[0] * sh, m[1] + n[1] * sh]);
  };
  draw(P); let raf = 0, end = null;
  // Carries the corner on to its rest, along a small arc, slowing down as paper does.
  const glide = (over, ms) => new Promise(ok => {
    const from = P, to = over === dir > 0 ? [-W * 1.02, C[1]] : [W, C[1]], t0 = performance.now(), rise = (low ? -1 : 1) * Math.min(H * .1, Math.abs(to[0] - from[0]) * .1), time = Math.max(160, ms * Math.min(1, Math.abs(to[0] - from[0]) / (2 * W) + .25)); end = () => { cancelAnimationFrame(raf); end = null; draw(to); ok(); };
    const step = t => { const k = Math.min(1, Math.max(0, (t - t0) / time)), e = 1 - (1 - k) ** 2.4; if (k === 1) { end(); return; } draw([from[0] + (to[0] - from[0]) * e, from[1] + (to[1] - from[1]) * e + rise * Math.sin(Math.PI * e)]); raf = requestAnimationFrame(step); }; raf = requestAnimationFrame(step);
  });
  return {
    // How far the finger has gone, in pixels, seen from where it first touched.
    drag: (dx, dy) => { dx *= flip; const x = dir > 0 ? Math.min(W - 2, W + dx * 1.9) : Math.max(-W, -W + dx * 1.9), k = Math.min(1, Math.max(0, (W - x) / (2 * W))); draw([Math.max(-W * 1.02, Math.min(W - 2, x)), C[1] + (low ? -1 : 1) * (Math.sin(Math.PI * k) * H * .1 + Math.min(H * .22, Math.max(-H * .05, (low ? -dy : dy) * .5)))]); },
    glide, finish: () => end?.(), gone: () => { cancelAnimationFrame(raf); box.classList.remove('on'); svg.remove(); undo?.(); },
  };
}
