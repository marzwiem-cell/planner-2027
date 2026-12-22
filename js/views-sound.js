// The window and the small buttons of the nature sounds.
import { S } from './store.js';
import { icon } from './icons.js';
import { A, on, toast } from './ui.js';
import * as So from './sound.js';
const ICON = { auto: 'sabah', garden: 'leaf', night: 'isha', sea: 'wave', rain: 'rain', fire: 'flame', noise: 'noise' };
const bars = '<i class="eq" aria-hidden="true"><b></b><b></b><b></b></i>';
const nameNow = () => So.KINDS[So.real(S.settings.sound.kind)][0];
export const soundChip = () => `<button class="lk snd" data-snd ${A('sound')}>${face()}</button>`;
const face = () => So.playing() ? `${bars}${nameNow()}` : `${icon('wave')}Nature sounds`;
const body = () => { const s = S.settings.sound, p = So.playing(), l = So.left();
  return `<div class="row sp"><h2>Nature sounds</h2><button type="button" class="ib" data-x aria-label="Close">${icon('close')}</button></div><p class="soft">${p ? `${nameNow()} is playing${l ? `, ${l} min left` : ''}` : 'Choose one to begin'}</p>
  <div class="sndl" role="group" aria-label="Sound">${Object.entries(So.KINDS).map(([k, [n, t]]) => `<button type="button" class="sndo" aria-pressed="${p && s.kind === k}" ${A('sound-kind', k)}>${icon(ICON[k])}<span><b>${n}</b><small>${t}</small></span>${p && s.kind === k ? bars : ''}</button>`).join('')}</div>
  <label class="f"><span>Volume</span><input type="range" id="snd-vol" min="0" max="100" value="${Math.round(s.vol * 100)}"></label>
  <div><p class="soft sm" style="margin-bottom:8px">Stop by itself</p><div class="chips">${[[0, 'Never'], [15, '15 min'], [30, '30 min'], [60, '1 h'], [120, '2 h']].map(([n, t]) => `<button type="button" class="chip" aria-pressed="${s.mins === n}" ${A('sound-mins', n)}>${t}</button>`).join('')}</div></div>
  ${p ? `<button type="button" class="btn" ${A('sound-stop')}>Stop the sound</button>` : ''}<p class="soft sm">Made on this phone, so it works offline. It never starts by itself, and it stops when you open the Quran, the adhkar or the mesbaha.</p>`; };
const show = () => { const d = document.getElementById('dlg'); d.innerHTML = `<div class="stack" id="sndw">${body()}</div>`; d.querySelector('[data-x]').onclick = () => d.close(); d.onclick = e => { if (e.target === d) d.close(); }; const v = d.querySelector('#snd-vol'); v.oninput = () => So.setVol(v.value / 100); if (!d.open) d.showModal(); };
const again = () => { if (document.getElementById('sndw') && document.getElementById('dlg').open) { const d = document.getElementById('dlg'), y = d.scrollTop, a = document.activeElement?.dataset; show(); d.scrollTop = y; if (a?.a) d.querySelector(`[data-a="${a.a}"][data-p="${a.p}"]`)?.focus({ preventScroll: true }); } };
on('sound', () => { show(); return false; });
on('sound-kind', k => { if (So.playing() && S.settings.sound.kind === k) So.stop(); else So.setKind(k); return false; });
on('sound-mins', n => { So.setMins(n); return false; });
on('sound-stop', () => { So.stop(); return false; });
const mini = document.createElement('button'); mini.id = 'sndm'; mini.dataset.a = 'sound'; mini.dataset.p = ''; mini.hidden = true; mini.innerHTML = bars; document.body.append(mini);
addEventListener('planner:sound', () => { mini.hidden = !So.playing(); mini.setAttribute('aria-label', `Nature sounds, ${nameNow()} is playing`); document.querySelectorAll('[data-snd]').forEach(e => { e.innerHTML = face(); }); again(); });
// Silence for the Quran, the adhkar and the mesbaha, and while an oral answer is being recorded.
export const quietFor = id => { if (So.playing() && ['quran', 'adhkar-sabah', 'adhkar-masaa', 'mesbaha', 'train-oral'].includes(id)) { So.stop(.8); toast(id === 'train-oral' ? 'The sound has stopped so that you can record' : 'The sound has stopped, for your quiet'); } };
