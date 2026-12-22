// Arranging the moodboard by touch, mouse or keyboard. The board is 1000 units wide on every screen, so an arrangement looks the same on phone and computer.
import * as U from './util.js';
import { save } from './store.js';
import { on, toast } from './ui.js';
import { V, card, cur, cardsOf, neat, face, tallness } from './vision-core.js';
import { redraw } from './vision-db.js';
let arr = false, sel = '';
export const arranging = () => arr, selected = () => sel;
export const stopArranging = () => { arr = false; sel = ''; };
const snap = n => Math.round(n / 10) * 10;
function hold(c) { c.w = U.clamp(snap(c.w), 160, 1000); c.h = U.clamp(snap(c.h), 120, 1800); c.x = U.clamp(snap(c.x), 0, 1000 - c.w); c.y = Math.max(0, snap(c.y)); }
on('v-arr', () => { arr = !arr; sel = ''; });
on('v-sel', id => { sel = id; });
on('v-neat', () => { const l = cardsOf(cur().id), was = l.map(c => [c, c.x, c.y, c.w, c.h]); neat(l); save(); toast('Tidied', () => { was.forEach(([c, x, y, w, h]) => Object.assign(card(c.id) || {}, { x, y, w, h })); save(); redraw(); }); });
const order = (id, front) => { const l = V().cards, i = l.findIndex(c => c.id === id); if (i < 0) return; const [c] = l.splice(i, 1); front ? l.push(c) : l.unshift(c); save(); };
on('v-front', id => order(id, true)); on('v-back', id => order(id, false));
document.addEventListener('keydown', e => {
  const b = e.target.closest?.('.v-free.arr .vc'), d = { ArrowLeft: [-10, 0], ArrowRight: [10, 0], ArrowUp: [0, -10], ArrowDown: [0, 10] }[e.key]; if (!b || !d) return; e.preventDefault();
  const c = card(b.dataset.id); if (!c) return; sel = c.id; if (e.shiftKey) { c.w += d[0]; c.h += d[1]; } else { c.x += d[0]; c.y += d[1]; } hold(c); save(); redraw();
});
// A finger scrolls the page until a card is chosen; the chosen card then follows it. A mouse can drag any card at once.
document.addEventListener('pointerdown', e => {
  const b = e.target.closest?.('.v-free.arr .vc'); if (!b || e.button || !e.isPrimary || !(b.classList.contains('sel') || e.pointerType === 'mouse')) return;
  const c = card(b.dataset.id), area = b.closest('.v-area'); if (!c) return; const u = area.clientWidth / 1000, size = !!e.target.closest('.v-size'), was = { x: c.x, y: c.y, w: c.w, h: c.h }, x0 = e.clientX, y0 = e.clientY + scrollY; let x = x0, y = e.clientY, moved = false, run = true;
  const step = () => {
    if (!run) return;
    if (!moved && Math.hypot(x - x0, y + scrollY - y0) > 5) { moved = true; b.classList.add('held'); }
    if (moved) {
      const low = innerHeight - (innerWidth < 861 ? 170 : 60), v = y < 70 ? y - 70 : y > low ? y - low : 0; if (v) scrollBy({ top: v / 5, behavior: 'instant' });
      const dx = (x - x0) / u, dy = (y + scrollY - y0) / u; if (size) { c.w = was.w + dx; c.h = was.h + dy; if (c.x + c.w > 1000) c.w = 1000 - c.x; } else { c.x = was.x + dx; c.y = was.y + dy; } hold(c);
      b.style.left = c.x / 10 + '%'; b.style.width = c.w / 10 + '%'; b.style.top = c.y / 10 + 'cqw'; b.style.height = c.h / 10 + 'cqw'; area.style.height = Math.max(parseFloat(area.style.height), tallness(cardsOf(c.board)) / 10) + 'cqw';
      if (size) { const h = b.querySelector('.v-size'), s = b.querySelector('.v-seal'); b.innerHTML = face(c); if (s) b.append(s); if (h) b.append(h); }
    }
    requestAnimationFrame(step);
  };
  const move = m => { if (m.pointerId === e.pointerId) { x = m.clientX; y = m.clientY; } };
  const end = m => { if (m.pointerId !== e.pointerId) return; run = false; removeEventListener('pointermove', move); removeEventListener('pointerup', end); removeEventListener('pointercancel', end); if (!moved) return; sel = c.id; if (m.type === 'pointercancel') Object.assign(c, was); else save(); redraw(); };
  addEventListener('pointermove', move); addEventListener('pointerup', end); addEventListener('pointercancel', end); step();
});
