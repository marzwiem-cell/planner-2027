// The planner's movement. Every page is complete and usable the moment it is drawn; what happens here only plays on top, so no tap ever waits.
import { S } from './store.js';
import { current } from './themes.js';
const quiet = matchMedia('(prefers-reduced-motion:reduce)'), root = document.documentElement;
const level = () => quiet.matches || S.settings.motion === 'off' ? 'off' : S.settings.motion === 'calm' ? 'calm' : 'full';
export const still = () => level() === 'off';
const EASE = 'cubic-bezier(.25,.8,.3,1)', SPRING = 'cubic-bezier(.3,1.35,.5,1)';
const all = (m, q) => [...m.querySelectorAll(q)];
const rect = e => e.getBoundingClientRect();

/* Things that move by themselves rest when they are off the screen, and when nobody has touched the planner for a minute. */
let idle; const wake = () => { if (root.dataset.idle) delete root.dataset.idle; clearTimeout(idle); idle = setTimeout(() => { root.dataset.idle = '1'; }, 60000); };
for (const e of ['pointerdown', 'keydown', 'scroll']) addEventListener(e, wake, { passive: true }); wake();
const away = new IntersectionObserver(l => l.forEach(x => x.target.classList.toggle('away', !x.isIntersecting)));

/* Cards arrive one after the other, and those further down when they are reached. */
const come = new IntersectionObserver(l => { let i = 0; l.forEach(x => { if (!x.isIntersecting) return; come.unobserve(x.target); arrive(x.target, i++); }); }, { rootMargin: '0px 0px -4% 0px' });
const arrive = (e, i) => { e.classList.remove('wait'); e.style.setProperty('--i', Math.min(i, 6)); e.classList.add('comes'); };
const blocks = e => e.matches('.g,.stack:not(.card),.over,.half') && !e.matches('.card') ? [...e.children].flatMap(blocks) : [e];

/* Numbers roll to their new value. The right figure is in the page from the start. */
const figures = m => all(m, '.pct .num,.num.big,.strip .num').filter(e => !e.id && !e.childElementCount);
function roll(e, was) {
  const now = e.textContent, a = was.padStart(now.length), up = parseFloat(now) >= parseFloat(was) ? 1 : -1;
  if (!/\d/.test(now) || now === was) return;
  e.innerHTML = [...now].map((c, i) => c === a.at(i - now.length) ? c : `<span class="dg" style="--i:${i};--up:${up}">${c === '&' || c === '<' ? '' : c}</span>`).join('');
  setTimeout(() => { if (e.isConnected && e.textContent === now) e.textContent = now; }, 1000);
}

/* Petals: a few around something just done, a slow fall when a day is full. */
const HUES = { winter: ['#DDB9AC', '#E9D5BF', '#C2A66B'], spring: ['#E6AFA8', '#F1CFC8', '#B9C3A5'], summer: ['#EDC58A', '#E8AF92', '#B9C3A5'], autumn: ['#C68A5E', '#D7AB68', '#A3805A'] };
function petal(box, x, y, frames, time, delay = 0, size = 9) {
  const p = document.createElement('i'), h = current().hues || HUES[root.dataset.season] || HUES.winter; p.className = 'petal'; p.style.cssText = `left:${x}px;top:${y}px;width:${size}px;height:${size * .72}px;background:${h[Math.floor(Math.random() * h.length)]}`;
  box.append(p); const a = p.animate(frames, { duration: time, delay, easing: 'ease-out', fill: 'both' }); a.onfinish = a.oncancel = () => p.remove();
}
function burst(e) {
  const r = rect(e), x = r.left + r.width / 2, y = r.top + r.height / 2, q = Math.min(r.width, 60) / 2 + 4, t0 = Math.random() * 6;
  for (let i = 0; i < 6; i++) { const a = t0 + i * Math.PI / 3, d = q + 8 + Math.random() * 8, c = Math.cos(a), s = Math.sin(a); petal(document.body, x - 3, y - 3, [{ transform: `translate(${c * q * .6}px,${s * q * .6}px) rotate(${a}rad) scale(.3)`, opacity: 0 }, { opacity: 1, offset: .25 }, { transform: `translate(${c * d}px,${s * d + 7}px) rotate(${a + 1.6}rad) scale(1)`, opacity: 0 }], 850, i * 14, 7); }
}
function fall(box, n, w, h) {
  for (let i = 0; i < n; i++) { const d = 26 + Math.random() * 50, s = Math.random() < .5 ? -1 : 1, r = Math.random() * 360, x = w * (.06 + .88 * (i + Math.random()) / n);
    petal(box, x, -14, [{ transform: `translate(0,0) rotate(${r}deg)`, opacity: 0 }, { opacity: .85, offset: .12 }, { transform: `translate(${s * d}px,${h * .36}px) rotate(${r + 110}deg) scaleY(.6)`, offset: .36 }, { transform: `translate(${-s * d * .5}px,${h * .7}px) rotate(${r + 200}deg)`, opacity: .8, offset: .7 }, { transform: `translate(${s * d * .6}px,${h + 26}px) rotate(${r + 330}deg) scaleY(.7)`, opacity: 0 }], 4200 + Math.random() * 2400, i * 170, 8 + Math.random() * 5); }
}

const ORDER = ['home', 'study', 'garden', 'calendar', 'spiritual', 'library', 'habits', 'care', 'cycle', 'finances', 'review', 'vision', 'wishlist', 'groceries', 'modes', 'settings'];
let lastV = '', lastId = '', fell = -1e9, full = null;
// What the page looked like just before it is drawn again.
export function before(m, same) {
  if (still()) return null;
  return { nav: (e => e && rect(e))(document.querySelector('nav.tab [aria-current] .i')), arcs: same && all(m, '.glance button').map(b => b.querySelector('circle+circle')?.getAttribute('stroke-dasharray') || '0 139'), figs: same && figures(m).map(e => e.textContent), segs: same && all(m, '.seg').map(s => { const c = s.querySelector('[aria-pressed=true]'); return c && rect(c); }) };
}
// Called at the end of each drawing.
export function after(m, b, { same, v, id, pressed, reading, pct }) {
  root.dataset.motion = level(); m.style.setProperty('--t', (performance.now() / 1000).toFixed(2));
  away.disconnect(); all(m, '.hero,.vb').forEach(e => away.observe(e)); come.disconnect();
  const was = full; full = v === 'home' && !id ? pct : full;
  if (!b) { lastV = v; lastId = id; return; }
  const h = innerHeight, on = document.querySelector('nav.tab [aria-current] .i');
  if (!same) {
    const o = ORDER.indexOf(v) - ORDER.indexOf(lastV), d = lastV ? o || (id ? 1 : 0) - (lastId ? 1 : 0) : 0;
    m.style.setProperty('--dx', Math.sign(d) * 18 + 'px');
    // Pages made for reading open at once and stay still.
    if (!reading) { let i = 0; [...m.children].flatMap(blocks).forEach(e => { if (rect(e).top < h) arrive(e, i++); else { e.classList.add('wait'); come.observe(e); } }); }
    figures(m).filter(e => e.matches('.pct *,.strip *')).forEach(e => roll(e, ''));
    all(m, '.glance circle+circle').forEach((e, i) => e.animate({ strokeDasharray: ['0 139', e.getAttribute('stroke-dasharray')] }, { duration: 900, delay: 180 + i * 70, easing: EASE, fill: 'backwards' }));
    if (on && b.nav?.width && lastV && lastV !== v) glide(on, b.nav);
    const hero = m.querySelector('.hero'); if (hero && level() === 'full' && performance.now() - fell > 6e5) { fell = performance.now(); fall(hero.querySelector('.sky'), 5, hero.clientWidth, hero.clientHeight); }
  } else {
    const f = figures(m); if (f.length === b.figs.length) f.forEach((e, i) => roll(e, b.figs[i]));
    const g = all(m, '.glance button'); if (g.length === b.arcs.length) g.forEach((x, i) => { const e = x.querySelector('circle+circle'), to = e?.getAttribute('stroke-dasharray'); if (e && to !== b.arcs[i]) { e.animate({ strokeDasharray: [b.arcs[i], to] }, { duration: 800, easing: EASE }); if (x.matches('.full')) x.classList.add('won'); } });
    all(m, '.seg').forEach((s, i) => { const c = s.querySelector('[aria-pressed=true]'), a = b.segs[i], r = c && rect(c); if (!a || !r || !r.width || Math.abs(a.left - r.left) < 2 || Math.abs(a.top - r.top) > 200) return; c.classList.add('slid'); c.animate({ transform: [`translateX(${a.left - r.left}px) scaleX(${a.width / r.width})`, 'none'] }, { duration: 340, easing: EASE, pseudoElement: '::before' }).onfinish = () => c.classList.remove('slid'); });
    const [act, arg] = pressed.split(' ');
    if (['stab', 'cal-mode'].includes(act)) { const l = [...m.children], k = l.findIndex(e => e.querySelector('.seg') || e.matches('.seg')); m.style.setProperty('--dx', '0px'); l.slice(k + 1).flatMap(blocks).filter(e => rect(e).top < h).forEach(arrive); }
    if (['cal-move', 'fmove'].includes(act)) all(m, '.cal,.wk,.led').forEach(e => e.animate({ transform: [`translateX(${+arg * 26}px)`, 'none'], opacity: [.2, 1] }, { duration: 320, easing: EASE }));
    if (act === 'ses-done') all(m, '.gild .ses,.gild .task,.gild .kind').forEach((e, i) => arrive(e, i));
    if (act === 'q-open') all(m, '.qlet').forEach(e => e.classList.add('unfold'));
    const t = pressed && all(m, '.pop')[0]; if (t && t.matches('.tick,button.sy:not(.qr)')) burst(t);
    if (v === 'home' && was !== null && was < 100 && pct === 100) fall(document.body, 16, innerWidth, h);
  }
  lastV = v; lastId = id;
}
function glide(to, a) {
  const nav = to.closest('nav'), r = rect(to), n = rect(nav), p = document.createElement('i'); p.className = 'pillg'; p.style.cssText = `left:${r.left - n.left}px;top:${r.top - n.top}px;width:${r.width}px;height:${r.height}px`; nav.prepend(p); nav.classList.add('gliding');
  p.animate({ transform: [`translateX(${a.left - r.left}px)`, 'none'] }, { duration: 380, easing: EASE }).onfinish = () => { p.remove(); nav.classList.remove('gliding'); };
  to.animate({ transform: ['scale(.86)', 'none'] }, { duration: 420, easing: SPRING });
}
// A folded part opens smoothly when a finger opens it, never when the page is simply drawn again.
document.addEventListener('click', e => { const d = e.target.closest?.('summary')?.parentElement; if (d) d.classList.add('mv'); }, true);
