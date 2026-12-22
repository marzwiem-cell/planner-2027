// The water of the day: a ribbed glass vase whose branch opens, bud by bud, up to the goal.
const TOP = 160, BOT = 286;
const VASE = 'M58 126C60 140 64 144 63 152C58 172 42 190 42 222C42 252 54 274 62 286Q64 290 70 290H110Q116 290 118 286C126 274 138 252 138 222C138 190 122 172 117 152C116 144 120 140 122 126';
// Points of the left wall, to seat each gold mark on the glass.
const cubic = (a, b, c, d) => Array.from({ length: 25 }, (_, i) => { const t = i / 24, u = 1 - t, f = k => u ** 3 * a[k] + 3 * u * u * t * b[k] + 3 * u * t * t * c[k] + t ** 3 * d[k]; return [f(0), f(1)]; });
const WALL = [...cubic([63, 152], [58, 172], [42, 190], [42, 222]), ...cubic([42, 222], [42, 252], [54, 274], [62, 286])];
const wall = y => WALL.reduce((a, p) => Math.abs(p[1] - y) < Math.abs(a[1] - y) ? p : a)[0];
// Where each blossom sits: x, y, size, turn. The order is the order of opening, from the glass upward.
const SPOTS = [[62, 104, .86, -30], [122, 100, .9, 25], [84, 84, 1, 0], [40, 84, .8, -50], [138, 74, .86, 45], [104, 62, 1.05, 12], [62, 58, .95, -20], [32, 54, .74, -45], [124, 42, .9, 30], [88, 34, 1, -6], [54, 28, .78, -28], [106, 14, .74, 14]];
const TWIGS = 'M94 280C98 220 84 170 90 126C94 96 98 66 92 38M90 122C82 108 72 106 62 104M91 116C102 106 112 102 122 100M62 104C54 96 46 90 40 84M122 100C130 92 134 84 138 74M94 88C84 76 72 68 62 58M96 72C108 60 118 50 124 42M62 58C52 58 42 58 32 54M62 58C58 48 56 38 54 28M92 40C96 28 102 20 106 14';
const LEAVES = [[76, 107, -70], [108, 104, 60], [50, 92, -100], [131, 88, 110], [78, 72, -95], [111, 57, 105], [46, 58, -140], [97, 26, 80]];
const petal = '<path d="M0 0C-9 -3 -9 -13 -3 -15.5Q0 -13.5 3 -15.5C9 -13 9 -3 0 0Z" fill="url(#vp)" stroke="#E2C9BF" stroke-width=".5"/>';
const blossom = [0, 72, 144, 216, 288].map(a => `<g transform="rotate(${a})">${petal}</g>`).join('') + [20, 92, 164, 236, 308].map(a => `<g transform="rotate(${a})"><path d="M0 0V-6" stroke="#C9A25E" stroke-width=".7"/><circle cy="-6.5" r="1.1" fill="#C2A66B"/></g>`).join('') + '<circle r="2" fill="#B9C3A5"/>';
const bud = '<path d="M0 3C-5 0 -4.5 -7 0 -10C4.5 -7 5 0 0 3Z" fill="#DDB3AB"/><path d="M0 4C-4 3 -5 -1 -3.5 -4C-1.5 -3 0 0 0 4C0 0 1.5 -3 3.5 -4C5 -1 4 3 0 4Z" fill="#94A57C"/>';
const rib = t => `M${90 + t * 27} 150C${90 + t * 32} 172 ${90 + t * 48} 190 ${90 + t * 48} 222C${90 + t * 48} 252 ${90 + t * 36} 274 ${90 + t * 28} 290`;
export function vase(ml, goal, cup) {
  const r = Math.min(1, ml / goal), y = BOT - (BOT - TOP) * r, cups = Math.ceil(goal / cup), n = Math.min(SPOTS.length, Math.max(5, cups)), open = r >= 1 ? n : Math.floor(r * n + 1e-6);
  const step = Math.ceil(cups / 20), marks = Array.from({ length: Math.floor(cups / step) }, (_, i) => { const q = Math.min(1, (i + 1) * step * cup / goal), my = BOT - (BOT - TOP) * q, x = wall(my) + 3; return `<path d="M${x.toFixed(1)} ${my.toFixed(1)}h${q === 1 ? 17 : 10}" class="${ml >= q * goal ? 'on' : ''}"/>`; }).join('');
  const wave = 'c20-5 40-5 60 0s40 5 60 0 40-5 60 0 40 5 60 0 40-5 60 0 40 5 60 0V160H-160z';
  return `<svg class="vase" viewBox="0 0 180 296" data-ml="${ml}" data-open="${open}" aria-hidden="true"><defs><clipPath id="vc"><path d="${VASE}z"/></clipPath><radialGradient id="vp" gradientUnits="userSpaceOnUse" cx="0" cy="0" r="16"><stop stop-color="#F0CFC7"/><stop offset=".55" stop-color="#FFFAF3"/></radialGradient><linearGradient id="vw" x2="0" y2="1"><stop stop-color="#C9D8C3"/><stop offset="1" stop-color="#93AD98"/></linearGradient><linearGradient id="vg"><stop stop-color="#fff" stop-opacity=".5"/><stop offset=".3" stop-color="#fff" stop-opacity=".05"/><stop offset=".8" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#fff" stop-opacity=".4"/></linearGradient></defs>
  <ellipse cx="96" cy="290" rx="58" ry="5" class="sh"/><path d="${VASE}z" class="gl"/>
  <path d="${TWIGS}" class="tw"/>
  <g clip-path="url(#vc)"><g class="lvl" style="transform:translateY(${ml ? y : BOT + 14}px)"><path class="wv b" d="M-160 0${wave}" fill="#DCE6D6" opacity=".75"/><path class="wv" d="M-130 2${wave}" fill="url(#vw)" opacity=".72"/><g class="rip"><ellipse cx="90" cy="1" rx="10" ry="2"/><ellipse cx="90" cy="1" rx="10" ry="2"/></g></g>
  ${[-.82, -.56, -.28, 0, .28, .56, .82].map(t => `<path d="${rib(t)}" class="rb"/>`).join('')}<rect x="40" y="120" width="100" height="172" fill="url(#vg)"/></g>
  <path class="jet" d="M104 92C104 104 103 120 102 ${Math.max(150, y).toFixed(0)}"/>
  <path d="${VASE}" class="ol"/><ellipse cx="90" cy="126" rx="32" ry="4" class="ol"/><g class="mk">${marks}</g>
  ${LEAVES.map(([x, ly, a]) => `<path transform="translate(${x} ${ly}) rotate(${a})" d="M0 0C-5 -5 -5 -13 0 -18C5 -13 5 -5 0 0Z" class="lv"/>`).join('')}
  ${SPOTS.slice(n).map(([x, ly, , a]) => `<path transform="translate(${x} ${ly + 1}) rotate(${a}) scale(.8)" d="M0 0C-5 -5 -5 -13 0 -18C5 -13 5 -5 0 0Z" class="lv"/>`).join('')}
  ${SPOTS.slice(0, n).map(([x, sy, k, a], i) => `<g transform="translate(${x} ${sy}) rotate(${a}) scale(${k})"><g class="${i < open ? 'fl' : 'bd'}">${i < open ? blossom : bud}</g></g>`).join('')}</svg>`;
}
// A soft line for the hour. During the fast it never speaks of drinking.
const LINES = {
  dawn: ['A little water before the day begins.', 'One cup now, quietly, before dawn.'], fast: ['The branch waits with you until the evening.', 'Nothing to do here for now. The vase will be here this evening.'], night: ['Small sips through the evening are enough.', 'A cup now, another a little later.'],
  morning: ['A first cup, and the branch wakes up with you.', 'Good morning. The first bud is waiting.'], midday: ['A cup beside your notes, perhaps.', 'A small pause, a few sips, then back to your page.'], afternoon: ['One more cup before the next session.', 'The afternoon goes softer with a glass nearby.'], evening: ['Whatever the vase holds tonight is a good thing.', 'A last small cup if you feel like it. No need to catch up.'],
  begun: ['The morning has begun well. The branch agrees.', 'Another cup whenever you like.'],
  full: ['In full bloom. That is all your water for today.', 'Every bud is open. Beautiful.'],
};
export const waterLine = (h, fasting, full, n) => { const k = full ? 'full' : !fasting && h < 11 && n ? 'begun' : fasting ? (h < 5 ? 'dawn' : h < 19 ? 'fast' : 'night') : h < 11 ? 'morning' : h < 15 ? 'midday' : h < 19 ? 'afternoon' : 'evening'; return LINES[k][n % LINES[k].length]; };
