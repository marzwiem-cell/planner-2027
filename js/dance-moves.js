// The dancer: her moves, written as steps on counts, and a small drawn figure seen from behind, used where the coach (dance-coach.js) cannot be shown.
// A step is [foot, x, z, more]. x runs to her right, z runs forward, in metres. more: y height of the foot, t only touches (weight stays on the other foot), h how high the foot travels, a arms, k heel down and toes up.
const R = (x, z = 0, o = {}) => ['R', x, z, o], L = (x, z = 0, o = {}) => ['L', x, z, o], flip = c => c && [c[0] === 'R' ? 'L' : 'R', -c[1], c[2], c[3]], both = l => [...l, ...l.map(flip)];
const B = .15, BZ = .46;   // the step board: how high, and how far in front its middle is
export const MOVES = {
  march: { n: 'March', how: 'Walk on the spot, right then left. Lift the knees softly and let the arms swing.', c: both([R(.11, 0, { h: .26, a: 'swing' })]) },
  touch: { n: 'Step touch', how: 'Step to the right, bring the left foot in to touch. Then the same to the left.', c: both([R(.36, 0, { a: 'open' }), L(.15, 0, { t: 1, a: 'clap' })]) },
  merengue: { n: 'Merengue', how: 'Small marching steps, knees soft. Let the hips follow each step from side to side.', hip: .085, c: both([R(.13, 0, { h: .07, a: 'bent' })]) },
  side: { n: 'Side salsa', how: 'Step right, rock back onto the left, bring the right foot home, and clap. Then to the left.', hip: .05, c: both([R(.4, 0, { a: 'open' }), L(-.11, 0, { h: .05, a: 'bent' }), R(.11, 0, { a: 'bent' }), [null, 0, 0, { a: 'clap' }]]) },
  mambo: { n: 'Mambo', how: 'Rock forward on the right, back onto the left, bring the right foot home, and wait one count. Then the other side.', hip: .04, c: both([R(.12, .36, { a: 'swing' }), L(-.11, 0, { h: .05, a: 'bent' }), R(.11, 0, { a: 'bent' }), [null, 0, 0, { a: 'bent' }]]) },
  cumbia: { n: 'Cumbia', how: 'The right foot steps back behind you, the left steps on the spot, the right opens to the side, and wait. Then the other side.', hip: .05, c: both([R(-.02, -.32, { a: 'swing' }), L(-.13, 0, { h: .05, a: 'bent' }), R(.24, 0, { a: 'open' }), [null, 0, 0, { a: 'open' }]]) },
  sway: { n: 'Sway', how: 'Feet apart. Send the weight right, then left, with the arms floating above you.', hip: .07, c: both([R(.27, 0, { h: 0, a: 'waveR' })]) },
  heel: { n: 'Heel taps', how: 'Right heel forward, bring it back, left heel forward, bring it back. Push the hands forward with each heel.', c: both([R(.2, .36, { t: 1, k: 1, a: 'push' }), R(.11, 0, { a: 'bent' })]) },
  curl: { n: 'Leg curls', how: 'Step wide to the right and bring the left heel up behind you. Then to the left. Pull the elbows back each time.', c: both([R(.32, 0, { a: 'push' }), L(.06, -.3, { y: .42, t: 1, a: 'pull' })]) },
  knee: { n: 'Knee lifts', how: 'Step on the right foot and lift the left knee in front. Then the other side. Hands come down to meet the knee.', c: both([R(.2, 0, { a: 'up' }), L(-.04, .3, { y: .4, t: 1, a: 'down' })]) },
  vine: { n: 'Grapevine', how: 'Side, behind, side, touch. Four counts to the right, then four to the left.', c: both([R(-.02, 0, { a: 'open' }), L(.12, -.24, { a: 'bent' }), R(.46, 0, { a: 'open' }), L(.27, 0, { t: 1, a: 'clap' })]) },
  jack: { n: 'Soft jacks', how: 'A jumping jack without the jump. Tap right out with the arms up, bring it in, then tap left out.', c: both([R(.42, 0, { t: 1, a: 'high' }), R(.11, 0, { a: 'low' })]) },
  vee: { n: 'V step', how: 'Right foot forward and out, left foot forward and out, then right home, left home. You draw a V on the floor.', c: [R(.36, .36, { a: 'highR' }), L(-.36, .36, { a: 'high' }), R(.11, 0, { a: 'bent' }), L(-.11, 0, { a: 'low' })] },
  taps: { n: 'Toe taps', how: 'Touch the board with the right toes, bring the foot down, then the left. The weight stays on the floor.', board: 1, c: both([R(.11, BZ - .12, { y: B, t: 1, a: 'bent' }), R(.11, 0, { a: 'low' })]) },
  basic: { n: 'Basic step', how: 'Up right, up left, down right, down left. Put the whole foot on the board each time.', board: 1, c: [R(.12, BZ, { y: B, a: 'swing' }), L(-.12, BZ, { y: B, a: 'swing' }), R(.12, 0, { a: 'swing' }), L(-.12, 0, { a: 'swing' })] },
  vboard: { n: 'V step, on the board', how: 'Up wide right, up wide left, then down to the middle, right and left.', board: 1, c: [R(.36, BZ, { y: B, a: 'highR' }), L(-.36, BZ, { y: B, a: 'high' }), R(.12, 0, { a: 'bent' }), L(-.12, 0, { a: 'low' })] },
  kneeup: { n: 'Knee up', how: 'Up right, lift the left knee, down left, down right. Then start with the left.', board: 1, c: both([R(.08, BZ, { y: B, a: 'bent' }), L(-.1, BZ + .28, { y: B + .42, t: 1, a: 'up' }), L(-.12, 0, { a: 'bent' }), R(.12, 0, { a: 'low' })]) },
  curlup: { n: 'Leg curl up', how: 'Up right, bring the left heel up behind you, down left, down right. Then start with the left.', board: 1, c: both([R(.1, BZ, { y: B, a: 'push' }), L(-.1, BZ - .32, { y: B + .42, t: 1, a: 'pull' }), L(-.12, 0, { a: 'bent' }), R(.12, 0, { a: 'low' })]) },
  sidelift: { n: 'Side lift', how: 'Up right, lift the left leg out to the side, down left, down right. Then start with the left.', board: 1, c: both([R(.08, BZ, { y: B, a: 'bent' }), L(-.5, BZ, { y: B + .24, t: 1, a: 'wide' }), L(-.12, 0, { a: 'bent' }), R(.12, 0, { a: 'low' })]) },
};
export const STYLES = {
  latin: { n: 'Latin dance', p: 'Merengue, salsa and cumbia steps, in the spirit of a Zumba class.', warm: ['touch', 'merengue'], main: ['side', 'mambo', 'cumbia', 'heel', 'merengue', 'vine'], cool: 'sway' },
  aero: { n: 'Aerobics', p: 'Bright, simple steps with nothing to jump.', warm: ['march', 'touch'], main: ['heel', 'curl', 'knee', 'vine', 'vee', 'jack'], cool: 'touch' },
  step: { n: 'Step', p: 'Up and down a low board, with the arms.', board: 1, warm: ['march', 'taps'], main: ['basic', 'vboard', 'kneeup', 'curlup', 'sidelift', 'basic'], cool: 'march' },
};
export const BLOCK = 32;   // counts spent on one move: four times eight
// The order of the moves for a song of n blocks: two easy ones, then moves in pairs that come back so they can be learned, and a calm end.
export function order(style, n) {
  const s = STYLES[style], out = [...s.warm]; let i = 0;
  while (out.length < n) { const a = s.main[i % s.main.length], b = s.main[(i + 1) % s.main.length]; out.push(a, b, a, b); i += 2; }
  const l = out.slice(0, Math.max(1, n)); if (n > 2) l[n - 1] = s.cool; return l;
}
// Arms: where each hand goes, measured from the middle of the shoulders. [right hand, left hand]
const same = (x, y, z) => [[x, y, z], [-x, y, z]];
const ARMS = { low: same(.24, -.48, .06), bent: same(.27, -.24, .2), open: same(.52, -.08, .08), wide: same(.56, 0, .02), clap: same(.025, -.06, .34), push: same(.14, -.04, .46), pull: same(.27, -.2, -.1), up: same(.2, .42, .1), down: same(.13, -.34, .3), high: same(.36, .42, .02) };
const arms = (a, foot) => a === 'swing' ? (foot === 'R' ? [[.24, -.4, -.14], [-.2, -.16, .3]] : [[.2, -.16, .3], [-.24, -.4, -.14]]) : a === 'waveR' ? (foot === 'R' ? [[.4, .36, .02], [.02, .47, .04]] : [[-.02, .47, .04], [-.4, .36, .02]]) : a === 'highR' ? (foot === 'R' ? [[.36, .42, .02], [-.27, -.24, .2]] : [[.27, -.24, .2], [-.36, .42, .02]]) : ARMS[a] || ARMS.low;
const mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t), ease = t => t * t * (3 - 2 * t);
// Every count of a move as a finished position, going round once first so that the last count leads into the first.
const cache = {};
export function keys(id) {
  if (cache[id]) return cache[id];
  const m = MOVES[id], f = { R: { p: [.11, 0, 0] }, L: { p: [-.11, 0, 0] } }; let w = 'L', out = [], hands = ARMS.low;
  for (let r = 0; r < 2; r++) { out = []; for (const [foot, x, z, o] of m.c) {
    if (foot) { f[foot] = { p: [x, o.y || 0, z], k: o.k, air: !!o.t && (o.y || 0) > .3 }; if (!o.t) w = foot; }
    if (o.a) hands = arms(o.a, foot || w);
    const a = f[w].p, b = f[w === 'R' ? 'L' : 'R'].p, s = foot && o.t ? .86 : .62;
    out.push({ R: f.R, L: f.L, foot, h: o.h ?? .07, w, hands, x: a[0] * s + b[0] * (1 - s), z: a[2] * s + b[2] * (1 - s), hip: (m.hip || .015) * (w === 'R' ? 1 : -1) });
  } }
  return cache[id] = out;
}
const TH = .43, SH = .42, UA = .27, FA = .27, len = v => Math.hypot(...v), sub = (a, b) => a.map((x, i) => x - b[i]);
// Where the knee or the elbow goes, given both ends of the limb and the way it should point.
function joint(a, b, l1, l2, pole) {
  let d = sub(b, a), n = len(d) || .001; const m = Math.min(n, (l1 + l2) * .999); d = d.map(x => x / n);
  const c = (l1 * l1 - l2 * l2 + m * m) / (2 * m), h = Math.sqrt(Math.max(0, l1 * l1 - c * c)), dot = pole.reduce((s, x, i) => s + x * d[i], 0); let q = pole.map((x, i) => x - dot * d[i]); const ql = len(q) || 1; q = q.map(x => x / ql);
  return [a.map((x, i) => x + d[i] * c + q[i] * h), a.map((x, i) => x + d[i] * m)];
}
// The whole body at one moment. u counts steps from the start of the move and may have a fraction; from is the move before, while one leads into the next.
export function pose(id, u, from) {
  const K = keys(id), n = K.length, i = Math.floor(u), t = u - i, at = k => K[((k % n) + n) % n], a = i < 0 || (from && i === -1) ? at(i) : at(i), next = at(i + 1);
  // The foot leaves after the beat and lands exactly on the next one.
  const e = ease(Math.min(1, Math.max(0, (t - .22) / .78))), foot = k => {
    const p = a[k], q = next[k], s = mix(p.p, q.p, e), up = Math.sin(Math.PI * e), go = next.foot === k; if (go) { const lo = Math.max(p.p[1], q.p[1]); s[1] += up * (q.air || p.air ? .03 : next.h + (lo > 0 && p.p[1] !== q.p[1] ? .07 : 0)); }
    return { p: s, k: (p.k ? 1 - e : 0) + (q.k ? e : 0), air: (p.air ? 1 - e : 0) + (q.air ? e : 0), toe: go ? up : 0 }; };
  const fR = foot('R'), fL = foot('L'), x = a.x + (next.x - a.x) * e, z = a.z + (next.z - a.z) * e, hip = a.hip + (next.hip - a.hip) * e;
  const hx = x + hip, hz = z - .01, reach = f => { const d = Math.hypot(f.p[0] - hx, f.p[2] - hz); return f.p[1] + .07 + Math.sqrt(Math.max(.2, .842 ** 2 - d * d)); };
  const wR = (a.w === 'R' ? 1 - e : 0) + (next.w === 'R' ? e : 0), free = (f, w) => reach(f) + .3 * f.air + .3 * f.toe + .07 * (1 - w), top = Math.min(free(fR, wR), free(fL, 1 - wR)), bounce = .028 * (Math.cos(2 * Math.PI * t) * .5 + .5), hy = top - .012 - bounce;
  const hipR = [hx + .095, hy + hip * .25, hz], hipL = [hx - .095, hy - hip * .25, hz], sx = x + hip * .25, sh = [sx, hy + .47, hz + .02 + (a.w === next.w ? 0 : .01)], sR = [sx + .165, sh[1] - .012, sh[2]], sL = [sx - .165, sh[1] - .012, sh[2]];
  const hands = [0, 1].map(k => { const g = mix(a.hands[k], next.hands[k], e); return [sh[0] + g[0], sh[1] + g[1], sh[2] + g[2]]; });
  const leg = (h, f, s) => { const ank = [f.p[0], f.p[1] + .07, f.p[2]], [kn, an] = joint(h, ank, TH, SH, [.12 * s, .1, 1]); return { hip: h, kn, an, f }; };
  const arm = (s, h, k) => { const [el, ha] = joint(s, h, UA, FA, [.55 * k, -.7, -.35]); return { s, el, ha }; };
  return { legR: leg(hipR, fR, 1), legL: leg(hipL, fL, -1), armR: arm(sR, hands[0], 1), armL: arm(sL, hands[1], -1), hips: [hx, hy, hz], sh, hipR, hipL, sR, sL, lean: hip };
}
// Two poses blended, so one move flows into the next.
export function blend(p, q, t) { const go = (a, b) => typeof a === 'number' ? a + (b - a) * t : Array.isArray(a) ? a.map((x, i) => go(x, b[i])) : Object.fromEntries(Object.keys(a).map(k => [k, go(a[k] || 0, b[k] || 0)])); return go(p, q); }
// Drawing. Colours come from the page, so she follows every mode and the evening.
export function paint(cv, p, { board = 0, count = -1 } = {}) {
  const dpr = Math.min(2.5, devicePixelRatio || 1), W = cv.clientWidth, H = cv.clientHeight; if (!W || !H) return;
  if (cv.width !== Math.round(W * dpr) || cv.height !== Math.round(H * dpr)) { cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr); }
  const g = cv.getContext('2d'), st = getComputedStyle(cv), col = n => st.getPropertyValue(n).trim() || '#888'; g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, W, H); g.lineCap = g.lineJoin = 'round';
  const S = Math.min(H / 2.22, W / 1.72), cy = Math.cos(.42), sy = Math.sin(.42), cp = Math.cos(.3), sp = Math.sin(.3);
  const pr = ([x, y, z]) => { const X = x * cy + z * sy, Z = -x * sy + z * cy, k = 1 / (1 + Z * .1); return [W / 2 + (X - .06) * S * k, H * .885 - (y * cp + Z * sp) * S * k, Z, k]; };
  const line = (a, b, w0, w1, c) => { const p0 = pr(a), p1 = pr(b), dx = p1[0] - p0[0], dy = p1[1] - p0[1], n = Math.hypot(dx, dy) || 1, r0 = w0 * S / 2, r1 = w1 * S / 2, nx = -dy / n, ny = dx / n; g.fillStyle = c; g.beginPath(); g.arc(p0[0], p0[1], r0, 0, 7); g.fill(); g.beginPath(); g.arc(p1[0], p1[1], r1, 0, 7); g.fill(); g.beginPath(); g.moveTo(p0[0] + nx * r0, p0[1] + ny * r0); g.lineTo(p1[0] + nx * r1, p1[1] + ny * r1); g.lineTo(p1[0] - nx * r1, p1[1] - ny * r1); g.lineTo(p0[0] - nx * r0, p0[1] - ny * r0); g.fill(); };
  const poly = (pts, c, stroke) => { g.beginPath(); pts.forEach((q, i) => { const a = pr(q); i ? g.lineTo(a[0], a[1]) : g.moveTo(a[0], a[1]); }); g.closePath(); if (c) { g.fillStyle = c; g.fill(); } if (stroke) { g.strokeStyle = stroke; g.lineWidth = 1; g.stroke(); } };
  const skin = col('--dc-skin'), topc = col('--dc-top'), leg = col('--dc-leg'), leg2 = col('--dc-leg2'), hair = col('--dc-hair'), shR = col('--dc-right'), shL = col('--dc-left'), floor = col('--dc-floor');
  // A round rug on the floor, and a ring that breathes on the beat.
  const ring = (r, fill, stroke, w = 1) => { g.beginPath(); for (let i = 0; i <= 48; i++) { const a = pr([Math.cos(i / 48 * 2 * Math.PI) * r, 0, .12 + Math.sin(i / 48 * 2 * Math.PI) * r]); i ? g.lineTo(a[0], a[1]) : g.moveTo(a[0], a[1]); } g.closePath(); if (fill) { g.fillStyle = fill; g.fill(); } if (stroke) { g.strokeStyle = stroke; g.lineWidth = w; g.stroke(); } };
  ring(.8, floor); ring(.74, null, col('--dc-line')); if (count >= 0) { g.globalAlpha = (1 - count) * .8; ring(.8 + count * .05, null, col('--dc-ring'), 2.5); g.globalAlpha = 1; }
  if (board) { const w = .54, d = .17, z = .46, y = .15; poly([[-w, y, z - d], [w, y, z - d], [w, y, z + d], [-w, y, z + d]], col('--dc-board'), col('--dc-line')); poly([[-w, y, z - d], [w, y, z - d], [w, 0, z - d], [-w, 0, z - d]], col('--dc-board2')); poly([[w, y, z - d], [w, y, z + d], [w, 0, z + d], [w, 0, z - d]], col('--dc-board2'), col('--dc-line')); }
  g.globalAlpha = .16; g.fillStyle = hair; for (const f of [p.legR.f, p.legL.f]) { const on = board && f.p[2] > .27 ? .15 : 0, a = pr([f.p[0], on, f.p[2] + .04]); g.beginPath(); g.ellipse(a[0], a[1], S * .1, S * .038, 0, 0, 7); g.fill(); } g.globalAlpha = 1;
  const parts = [], add = (z, fn) => parts.push([z, fn]), mid = (...l) => l.reduce((s, q) => s + pr(q)[2], 0) / l.length;
  for (const [k, l, c, sc] of [['R', p.legR, leg, shR], ['L', p.legL, leg2, shL]]) {
    const s = k === 'R' ? 1 : -1, f = l.f, back = f.air > .3 && l.an[2] < l.hip[2] - .1 ? f.air : 0, up = f.k * .1 - (f.toe * .05), heel = [l.an[0], l.an[1] - .045, l.an[2] - .035], toe = back ? [l.an[0], l.an[1] + .0, l.an[2] - .13] : [l.an[0] + .025 * s, l.an[1] - .045 + up - f.air * .07, l.an[2] + .13];
    add(mid(l.hip, l.kn), () => line(l.hip, l.kn, .155, .105, c)); add(mid(l.kn, l.an), () => { line(l.kn, l.an, .102, .062, c); line(l.an, heel, .062, .06, sc); line(heel, toe, .07, .06, sc); });
  }
  for (const a of [p.armR, p.armL]) add(mid(a.s, a.el, a.ha) + (a.ha[2] - a.s[2]) * .8, () => { line(a.s, a.el, .078, .062, topc); line(a.el, a.ha, .056, .04, skin); const h = pr(a.ha); g.fillStyle = skin; g.beginPath(); g.arc(h[0], h[1], .036 * S, 0, 7); g.fill(); });
  const spine = t => mix(p.hips, p.sh, t), neck = [p.sh[0], p.sh[1] + .07, p.sh[2] + .01], head = [p.sh[0] + p.lean * .1, p.sh[1] + .2, p.sh[2] + .03];
  add(Math.min(mid(p.hips, p.sh), mid(p.legR.hip, p.legR.kn), mid(p.legL.hip, p.legL.kn)) - .001, () => { const sh = pr(p.sh), hp = pr(p.hips), wa = pr(spine(.46)), sR = pr(p.sR), sL = pr(p.sL), hR = pr([p.hipR[0] + .075, p.hipR[1] - .035, p.hips[2]]), hL = pr([p.hipL[0] - .075, p.hipL[1] - .035, p.hips[2]]), ww = .118 * S; line(p.sh, neck, .08, .07, skin);
    g.fillStyle = topc; g.beginPath(); g.moveTo(sL[0] - .03 * S, sL[1] + .012 * S); g.quadraticCurveTo(sL[0], sL[1] - .035 * S, sh[0] - .05 * S, sh[1] - .03 * S); g.quadraticCurveTo(sh[0], sh[1] + .01 * S, sh[0] + .05 * S, sh[1] - .03 * S); g.quadraticCurveTo(sR[0], sR[1] - .035 * S, sR[0] + .03 * S, sR[1] + .012 * S); g.quadraticCurveTo(wa[0] + ww * 1.28, wa[1] - .12 * S, wa[0] + ww, wa[1]); g.quadraticCurveTo(wa[0] + ww * 1.04, wa[1] + .1 * S, hR[0], hR[1]); g.quadraticCurveTo(hp[0], hp[1] + .1 * S, hL[0], hL[1]); g.quadraticCurveTo(wa[0] - ww * 1.04, wa[1] + .1 * S, wa[0] - ww, wa[1]); g.quadraticCurveTo(wa[0] - ww * 1.28, wa[1] - .12 * S, sL[0] - .03 * S, sL[1] + .012 * S); g.fill();
    g.strokeStyle = col('--dc-ring'); g.lineWidth = Math.max(1.5, .014 * S); g.beginPath(); g.moveTo(wa[0] - ww * .98, wa[1] + .02 * S); g.quadraticCurveTo(wa[0], wa[1] + .055 * S, wa[0] + ww * .98, wa[1] + .02 * S); g.stroke(); });
  add(mid(head) - .06, () => { const h = pr(head), r = .098 * S; g.fillStyle = skin; g.beginPath(); g.ellipse(h[0], h[1] + r * .22, r * .84, r * .95, 0, 0, 7); g.fill(); g.fillStyle = hair; g.beginPath(); g.ellipse(h[0], h[1] - r * .06, r * .98, r * 1.04, 0, 0, 7); g.fill(); g.beginPath(); g.arc(h[0], h[1] - r * 1.12, r * .5, 0, 7); g.fill(); g.strokeStyle = col('--dc-ring'); g.lineWidth = Math.max(1.5, .016 * S); g.beginPath(); g.ellipse(h[0], h[1] - r * .76, r * .42, r * .14, 0, 0, 7); g.stroke(); });
  parts.sort((a, b) => b[0] - a[0]).forEach(x => x[1]());
}
