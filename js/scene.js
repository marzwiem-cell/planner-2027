// Original artwork for the home screen: lilies, small roses and baby's breath in a glass vase, their shadow in window light.
// The light follows the real sun. Drawn from a fixed seed, so it is always the same bouquet.
import { lightNow, paintSky } from './sun.js';
import { life, wallIn, dress, current, setMode, modeOf } from './themes.js';
function rng(a) { return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
const f1 = n => n.toFixed(1), VX = 372, VY = 246;   // mouth of the vase
function sprigs(k = 1) {   // k below 1 gathers the sprays closer together
  const r = rng(11), stems = [], buds = [];
  const grow = (x, y, a, len, depth) => {
    const bend = a + (r() - .5) * .3, x2 = x + Math.cos(bend) * len, y2 = y + Math.sin(bend) * len;
    stems.push(`M${f1(x)} ${f1(y)}Q${f1(x + Math.cos(a) * len * .55)} ${f1(y + Math.sin(a) * len * .55)} ${f1(x2)} ${f1(y2)}`);
    if (depth === 0) { buds.push([x2, y2, 1.5 + r() * 1.5, r() * 72]); return; }
    const n = depth > 1 ? 2 : 3;
    for (let i = 0; i < n; i++) grow(x2, y2, bend + (i - (n - 1) / 2) * (.46 + r() * .24), len * (.55 + r() * .14), depth - 1);
  };
  for (const [a, l] of [[-2.72, 42], [-2.42, 44], [-2.02, 38], [-1.2, 40], [-.8, 42], [-.42, 38]]) grow(VX + (a + 1.57) * 5, VY, (a + 1.57) * k - 1.57, l, 3);
  return { s: stems.join(''), b: buds };
}
// Baby's breath as one piece, for the modes that use it.
const spray = (B, stem, bud, edge, w) => `<path d="${B.s}" fill="none" stroke="${stem}" stroke-width="${w}" stroke-linecap="round"/><g fill="${bud}" stroke="${edge}" stroke-width=".4">${B.b.map(([x, y, q]) => `<circle cx="${f1(x)}" cy="${f1(y)}" r="${f1(q)}"/>`).join('')}</g>`;
const at = (x, y, rot, s, body) => `<g transform="translate(${x} ${y}) rotate(${rot}) scale(${s})">${body}</g>`;
// Six petals in two rings of three, the back ring first, each folded towards the viewer by its own amount.
const PETAL = 'M0 0C5 -9 17 -15 29 -10C35 -7 39 -3 43 2C36 3 33 7 27 9C17 13 5 9 0 0Z';
const lily = () => {
  const p = (a, sx, sy, g) => `<g transform="rotate(${a}) scale(${sx} ${sy})"><path d="${PETAL}" fill="url(#${g})" stroke="url(#le)" stroke-width=".7"/><path d="M4 0C14 -3 26 -3 38 1M7 2C15 2 22 3 29 4M8 -3C15 -7 22 -8 28 -6" fill="none" stroke="#B9AE8C" stroke-width=".55" opacity=".6"/></g>`;
  const st = [-128, -106, -86, -64, -44, -22].map((a, i) => { const l = 17 + (i % 3) * 3, x = Math.cos(a * Math.PI / 180) * l, y = Math.sin(a * Math.PI / 180) * l; return `<path d="M0 0Q${f1(x * .4 + 2)} ${f1(y * .7)} ${f1(x)} ${f1(y)}" stroke="#C9CC9A" stroke-width="1" fill="none"/><ellipse cx="${f1(x)}" cy="${f1(y)}" rx="2.7" ry="1.25" transform="rotate(${a + 80} ${f1(x)} ${f1(y)})" fill="#A8672F"/>`; }).join('');
  return p(-90, .92, .95, 'lb') + p(28, .86, .9, 'lb') + p(152, .86, .9, 'lb') + p(-32, 1, 1.05, 'lf') + p(-148, 1, 1.05, 'lf') + p(90, .72, 1.1, 'lf') + `<circle r="5" fill="#C8CF95" opacity=".75"/>` + st + `<path d="M0 0Q2 -12 5 -24" stroke="#DDE0B4" stroke-width="1.5" fill="none"/><circle cx="5" cy="-24.5" r="2" fill="#8E9A62"/>`;
};
const bud0 = `<path d="M0 0C-7 -9 -7 -26 0 -37C7 -26 7 -9 0 0Z" fill="url(#lf)" stroke="url(#le)" stroke-width=".7"/><path d="M0 -1C-2 -12 -2 -24 0 -36M0 -1C3 -12 3 -20 2 -29" stroke="#A9B085" stroke-width=".7" fill="none"/><path d="M-3 0C-4 -5 -3 -8 0 -11C3 -8 4 -5 3 0Z" fill="#9DAA78"/>`;
const rose = `<circle r="11" fill="url(#ro)"/><path d="M-11 0C-12 -9 -3 -13 4 -11C12 -9 13 1 9 6C5 12 -5 12 -9 7C-12 3 -10 -1 -11 0Z" fill="url(#ro)" stroke="#A8716B" stroke-width=".5"/><path d="M-7 4C-9 -4 -3 -9 3 -8C9 -6 9 1 5 5C1 8 -4 7 -5 3C-6 -2 -2 -5 1 -4C5 -3 5 1 2 3C0 4 -2 2 -1 0" fill="none" stroke="#9B625D" stroke-width=".9" stroke-linecap="round" opacity=".75"/><path d="M-10 3C-6 11 5 12 9 5" fill="none" stroke="#F3D9D0" stroke-width=".8" opacity=".8"/>`;
const leafy = (pts, c) => pts.map(([x, y, a, s]) => `<path transform="translate(${x} ${y}) rotate(${a}) scale(${s})" d="M0 0C5 -8 15 -9 23 -2C15 6 6 6 0 0Z" fill="${c}"/><path transform="translate(${x} ${y}) rotate(${a}) scale(${s})" d="M0 0C8 -2 15 -3 22 -2" stroke="#fff" stroke-opacity=".28" stroke-width=".8" fill="none"/>`).join('');
const LEAVES = [[352, 238, 200, 1.15], [340, 226, 218, .9], [392, 238, -20, 1.15], [405, 226, -38, .95], [360, 246, 160, 1], [385, 247, 22, 1], [330, 236, 172, .8], [420, 233, 5, .85], [366, 214, -112, .9], [381, 212, -66, .9]];
let B, T;
const LIGHT = {
  dawn: { wall: ['#EBDCD0', '#D3BEB1'], pane: '#FFEFE0', sh: '#8F7469', bud: '#FFFBF5', stem: '#7E8260', leaf: '#93A184', desk: '#DCC8BA', po: .9 },
  day: { wall: ['#F1EADB', '#DDD3BF'], pane: '#FFFBEF', sh: '#95876D', bud: '#FFFFFC', stem: '#74805A', leaf: '#8E9F7D', desk: '#E3D8C5', po: .95 },
  golden: { wall: ['#E6CBA8', '#C49A74'], pane: '#FFE7B8', sh: '#7E573A', bud: '#FFF6E6', stem: '#6F6C44', leaf: '#8A8F62', desk: '#D2AA84', po: .92 },
  night: { wall: ['#332A22', '#241E19'], pane: '#6A4C33', sh: '#120C08', bud: '#F3E3C6', stem: '#87865F', leaf: '#6C7455', desk: '#2B1F17', po: .5 },
};
export function scene(k) {
  B ??= sprigs(); const night = k === 'night', L = { ...LIGHT[k], wall: wallIn(LIGHT[k].wall, night) }, id = current().id, warm = night || k === 'golden';
  const blossom = ([x, y, q, a]) => q < 2.1 ? `<circle cx="${f1(x)}" cy="${f1(y)}" r="${f1(q)}"/>` : `<g transform="translate(${f1(x)} ${f1(y)}) rotate(${f1(a)}) scale(${f1(q / 2.2)})">${[0, 72, 144, 216, 288].map(d => `<ellipse cx="2" rx="1.9" ry="1.4" transform="rotate(${d})"/>`).join('')}</g>`;
  const buds = B.b.map(blossom).join(''), eyes = B.b.filter(b => b[2] >= 2.1).map(([x, y]) => `<circle cx="${f1(x)}" cy="${f1(y)}" r=".8"/>`).join('');
  const vase = 'M352 244C357 262 338 276 338 300C338 314 350 319 372 319S406 314 406 300C406 276 387 262 392 244Z';
  const flowers = at(345, 206, -24, .82, lily()) + at(402, 203, 20, .8, lily()) + at(374, 186, 3, .72, lily()) + at(322, 228, -58, .62, bud0) + at(428, 222, 60, .62, bud0) + at(371, 225, 0, .92, rose) + at(388, 235, 30, .7, rose) + at(352, 236, -30, .72, rose);
  const shade = `<path d="${B.s}" fill="none" stroke="${L.sh}" stroke-width="1.6"/><g fill="${L.sh}">${B.b.map(([x, y, q]) => `<circle cx="${f1(x)}" cy="${f1(y)}" r="${f1(q * 1.4)}"/>`).join('')}<circle cx="345" cy="206" r="24"/><circle cx="402" cy="203" r="23"/><circle cx="374" cy="188" r="21"/><path d="${vase}" opacity=".7"/></g>`;
  const own = life(id, night, spray(B, L.stem, L.bud, 'none', .9), lily(), bud0); if (own) L.desk = wallIn([L.desk, L.desk], night)[1];
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 -44 460 380" preserveAspectRatio="xMaxYMax slice"><defs><linearGradient id="w" x2="1" y2="1"><stop stop-color="${L.wall[0]}"/><stop offset=".45" stop-color="${L.wall[0]}"/><stop offset="1" stop-color="${L.wall[1]}"/></linearGradient><linearGradient id="d" x2="0" y2="1"><stop stop-color="${L.desk}"/><stop offset="1" stop-color="${L.wall[1]}"/></linearGradient>
  <radialGradient id="lf" gradientUnits="userSpaceOnUse" cx="0" cy="0" r="44"><stop stop-color="#DCE0B2"/><stop offset=".3" stop-color="#FBF8EA"/><stop offset="1" stop-color="${L.bud}"/></radialGradient><radialGradient id="lb" gradientUnits="userSpaceOnUse" cx="0" cy="0" r="44"><stop stop-color="#C9CE9C"/><stop offset=".4" stop-color="#EFE9D6"/><stop offset="1" stop-color="${night ? '#E2D0B0' : '#FAF5E8'}"/></radialGradient><linearGradient id="le"><stop stop-color="#A7A27D"/><stop offset="1" stop-color="#C2B596"/></linearGradient>
  <radialGradient id="ro" cx=".45" cy=".4" r=".7"><stop stop-color="#C98F87"/><stop offset=".6" stop-color="#DBAEA4"/><stop offset="1" stop-color="#E9CBC0"/></radialGradient><radialGradient id="c"><stop stop-color="#F9CF85" stop-opacity=".8"/><stop offset=".45" stop-color="#F3B868" stop-opacity=".28"/><stop offset="1" stop-color="#F3B868" stop-opacity="0"/></radialGradient><linearGradient id="gl" x2="1"><stop stop-color="#fff" stop-opacity=".5"/><stop offset=".35" stop-color="#fff" stop-opacity=".1"/><stop offset="1" stop-color="#fff" stop-opacity=".34"/></linearGradient>
  <filter id="b" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="5"/></filter><filter id="s" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="2.4"/></filter></defs>
  <rect y="-44" width="460" height="380" fill="url(#w)"/>
  <g filter="url(#b)" fill="${L.pane}" opacity="${L.po}"><path d="M196 118 288 92V188L196 216zM300 88 404 58V156L300 184zM196 230 288 203V286L196 312zM300 199 404 170V262L300 290z"/></g>
  <g transform="translate(-112 6) skewX(3)" filter="url(#s)" opacity="${night ? .55 : .3}">${shade}</g>
  <path d="M0 302H460V336H0z" fill="url(#d)"/>${warm ? '<ellipse cx="431" cy="280" rx="100" ry="86" fill="url(#c)"/>' : ''}
  <ellipse cx="376" cy="319" rx="42" ry="4.5" fill="${L.sh}" opacity=".35" filter="url(#s)"/>
  ${own ? own[1] + own[0] : `<path d="M368 246C364 270 362 290 360 312M372 246C373 272 372 292 374 314M377 246C382 270 384 290 386 311M364 248C370 272 378 292 380 312" stroke="${L.stem}" stroke-width="1.5" fill="none" opacity=".8"/>
  <path d="${B.s}" fill="none" stroke="${L.stem}" stroke-width=".9" stroke-linecap="round"/>${leafy(LEAVES, L.leaf)}<g fill="${L.bud}">${buds}</g><g fill="#C9A65E">${eyes}</g>
  <path d="M345 206Q356 226 369 247M402 203Q388 226 375 247M374 186Q372 216 372 247M322 228Q344 236 366 248M428 222Q402 234 378 248" stroke="${L.stem}" stroke-width="1.5" fill="none"/>${flowers}
  <path d="${vase}" fill="url(#gl)" stroke="${night ? '#C9B48A' : '#fff'}" stroke-opacity=".85" stroke-width="1.2"/><path d="M341 288C352 292 392 292 403 288C408 306 402 316 372 316S336 306 341 288Z" fill="#fff" fill-opacity="${night ? .1 : .28}"/><path d="M352 244.5Q372 249 392 244.5" stroke="#C6A15B" stroke-width="1.6" fill="none"/><path d="M346 290C344 300 347 308 352 312" stroke="#fff" stroke-width="2" stroke-linecap="round" fill="none" opacity=".6"/>`}
  ${own ? '' : warm ? '<g transform="translate(143 0)"><path d="M277 318V287Q288 283 299 287V318Q288 322 277 318Z" fill="#F4E4C6"/><ellipse cx="288" cy="287" rx="11" ry="2.6" fill="#FFF3D6"/><path d="M288 287v-6" stroke="#5B4630" stroke-width="1.2"/><path d="M288 283C281 276 286 270 288 261C292 270 295 276 288 283Z" fill="#FFD98A"/><path d="M288 282C285 278 287 275 288 271C290 275 291 278 288 282Z" fill="#FFF7DC"/><path d="M274 318Q288 324 302 318" stroke="#C6A15B" stroke-width="1.6" fill="none"/></g>' : ''}</svg>`;
  return `url("data:image/svg+xml,${encodeURIComponent(svg)}")`;
}
// The bouquet alone, lighter and without a background, for the welcome card. Its roses and leaves turn with the season.
const SEASON = { winter: ['#E9DDD0', '#D9C4B6', '#C3A797', '#94A28A'], spring: ['#F3DDD6', '#E8C6BE', '#CF9F97', '#9DB08B'], summer: ['#F8E6CB', '#F0D1AC', '#D9AC80', '#8EA27A'], autumn: ['#EBCBAE', '#D9A885', '#B77F5F', '#A39A6C'] };
export function bouquet(s, night, id = current().id) {
  T ??= sprigs(.7); const own = life(id, night, spray(T, night ? '#9A9A73' : '#8A9670', night ? '#F1E4CB' : '#FFFEFA', night ? '#7B705A' : '#C9BFA6', .7), lily(), bud0); const [r1, r2, r3, lf] = SEASON[s], stem = night ? '#9A9A73' : '#8A9670', bud = night ? '#F1E4CB' : '#FFFEFA', edge = night ? '#7B705A' : '#C9BFA6';
  const dots = T.b.map(([x, y, q]) => `<circle cx="${f1(x)}" cy="${f1(y)}" r="${f1(q * .9)}"/>`).join('');
  const vase = 'M356 246C360 262 344 276 344 299C344 313 354 318 372 318S400 313 400 299C400 276 384 262 388 246Z';
  const flowers = at(350, 212, -26, .62, lily()) + at(393, 205, 22, .64, lily()) + at(330, 232, -60, .5, bud0) + at(417, 226, 60, .5, bud0) + at(371, 228, 0, .72, rose);
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="280 145 172 178"><defs><radialGradient id="lf" gradientUnits="userSpaceOnUse" cx="0" cy="0" r="44"><stop stop-color="#DCE0B2"/><stop offset=".3" stop-color="#FBF8EA"/><stop offset="1" stop-color="${bud}"/></radialGradient><radialGradient id="lb" gradientUnits="userSpaceOnUse" cx="0" cy="0" r="44"><stop stop-color="#C9CE9C"/><stop offset=".4" stop-color="#EFE9D6"/><stop offset="1" stop-color="#F7F0E0"/></radialGradient><linearGradient id="le"><stop stop-color="#A7A27D"/><stop offset="1" stop-color="#C2B596"/></linearGradient><radialGradient id="ro" cx=".45" cy=".4" r=".7"><stop stop-color="${r3}"/><stop offset=".6" stop-color="${r2}"/><stop offset="1" stop-color="${r1}"/></radialGradient></defs>
  ${own ? own[1] + own[0] : `<path d="M369 246C366 272 364 290 362 310M372 246C373 272 372 292 374 312M376 246C380 270 382 290 384 309" stroke="${stem}" stroke-width="1.2" fill="none" opacity=".7"/><path d="${T.s}" fill="none" stroke="${stem}" stroke-width=".7" stroke-linecap="round" opacity=".85"/>${leafy(LEAVES.filter((_, i) => i !== 6 && i !== 7).map(([x, y, a, k]) => [x, y, a, k * .82]), lf)}<g fill="${bud}" stroke="${edge}" stroke-width=".4">${dots}</g>
  <path d="M350 212Q360 230 370 247M393 205Q382 228 375 247M330 232Q348 238 367 248M417 226Q396 236 377 248" stroke="${stem}" stroke-width="1.2" fill="none"/>${flowers}<path d="${vase}" fill="#fff" fill-opacity="${night ? .08 : .3}" stroke="${night ? '#B9A67E' : '#C9BC9F'}" stroke-width="1"/><path d="M346.500 288C356 291 388 291 397.500 288" stroke="${night ? '#B9A67E' : '#CFC4AA'}" stroke-width=".8" fill="none"/><path d="M356 246.300Q372 250 388 246.300" stroke="#C2A66B" stroke-width="1.3" fill="none"/>`}</svg>`;
  return `url("data:image/svg+xml,${encodeURIComponent(svg)}")`;
}
// Evening colours: always, never, or with the sun, from dusk to dawn.
export const isEvening = mode => mode === 'on' || (mode !== 'off' && lightNow() === 'night');
export function applyLight(mode, s = 'winter', choice = 'ivory') {
  const id = modeOf(choice), eve = isEvening(mode), now = lightNow(), k = eve ? 'night' : now === 'night' ? 'golden' : now, r = document.documentElement; setMode(id); paintSky(eve);
  if (r.dataset.light === k && r.dataset.season === s && r.dataset.theme === id && r.hasAttribute('data-eve') === eve) return;
  dress(id, eve);
  r.dataset.light = k; r.dataset.season = s; r.style.setProperty('--bouquet', bouquet(s, eve)); r.toggleAttribute('data-eve', eve); r.style.setProperty('--scene', scene(k)); r.style.setProperty('--wall', wallIn(LIGHT[k].wall, eve)[0]);
  document.querySelector('meta[name=theme-color]')?.setAttribute('content', current().bg[eve ? 1 : 0]);
}
