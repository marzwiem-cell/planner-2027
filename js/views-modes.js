// The page where the mode is chosen. Each choice shows its real colours and flowers, by day on the left and by evening on the right.
import * as U from './util.js';
import { S, save } from './store.js';
import { A, head, on, toast } from './ui.js';
import { icon } from './icons.js';
import { still } from './alive.js';
import { bouquet } from './scene.js';
import { MODES, modeOf, trim, terrace } from './themes.js';
import { season } from './motifs.js';
const nameOf = id => MODES.find(m => m.id === id).name;
export const modeName = () => S.settings.theme === 'daily' ? `A different one each day, today ${nameOf(modeOf('daily'))}` : nameOf(modeOf(S.settings.theme));
const q = s => s.replace(/"/g, '&quot;');
const half = (id, eve) => `<span class="mhalf" data-theme="${id}" ${eve ? 'data-eve' : ''} style="--trim:${q(trim(id, eve))}${id === 'sidi' ? ';--terrace:' + q(terrace(eve)) : ''}"><i class="mart" style="background-image:${q(bouquet(season(U.today()), eve, id))}"></i><span class="mdots"><i style="background:var(--green)"></i><i style="background:var(--prog)"></i><i style="background:var(--gold)"></i><i style="background:var(--card)"></i></span></span>`;
export function modes() {
  if (!S.settings.modesSeen) { S.settings.modesSeen = true; save(); }
  const c = S.settings.theme, sel = c === 'daily' ? c : modeOf(c);
  return head('Modes', 'Dress the planner to suit your mood. Only the look changes, never what you have written.', '', 'modes') + `<div class="mgrid">${MODES.map(m => `<button class="mode" aria-pressed="${sel === m.id}" ${A('mode', m.id)}><span class="mprev">${half(m.id, false)}${half(m.id, true)}</span><span class="mtext"><span><b>${m.name}</b><small>${m.line}</small></span><span class="mck">${icon('check')}</span></span></button>`).join('')}
  <button class="mode" aria-pressed="${sel === 'daily'}" ${A('mode', 'daily')}><span class="mprev strips">${MODES.map(m => `<i data-theme="${m.id}" style="--trim:${q(trim(m.id, false))}"></i>`).join('')}</span><span class="mtext"><span><b>Surprise me</b><small>A different mode each morning.${sel === 'daily' ? ` Today it is ${nameOf(modeOf('daily'))}.` : ''}</small></span><span class="mck">${icon('check')}</span></span></button></div>
  <p class="soft sm" style="margin-top:18px">The left of each picture is the day, the right is the evening. When the evening begins is your choice in <a href="#settings">Settings</a>.</p>`;
}
const redraw = () => dispatchEvent(new Event('planner:draw'));
on('mode', id => {
  S.settings.theme = id; save(); toast(id === 'daily' ? `Today: ${nameOf(modeOf(id))}` : `${nameOf(id)} is on`);
  if (still() || !document.startViewTransition) return true;
  document.startViewTransition(redraw); return false;
});
on('modes-later', () => { S.settings.modesSeen = true; save(); });
// Said once on Home, until the page has been opened or the note put away.
export const modesNote = () => S.settings.modesSeen || !S.settings.welcomed ? '' : `<div class="note mnew"><span class="mprev strips" aria-hidden="true">${MODES.map(m => `<i data-theme="${m.id}" style="--trim:${q(trim(m.id, false))}"></i>`).join('')}</span><p><b>Your planner has a new wardrobe.</b> Five new modes are waiting, from leopard and burgundy to pumpkin spice.</p><span class="row wrap"><a class="btn s" href="#modes">Try them on</a><button class="btn o s" ${A('modes-later')}>Later</button></span></div>`;
