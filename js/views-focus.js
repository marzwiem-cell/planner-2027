import * as U from './util.js';
import { S, save, course, tasksOn, day, editDay } from './store.js';
import { icon, wreath } from './icons.js';
import { A, on, head, sheet, toast, actions } from './ui.js';
import { byId } from './courses.js';
import { title, courseBody } from './views-study.js';
import { isEvening } from './scene.js';
const { esc } = U;
const redraw = () => dispatchEvent(new Event('planner:draw'));

/* Focus: one quiet timer. The clock is worked out from real times, so a locked screen or a closed app does not stop it. */
const LEN = [120, 60, 45, 25];
let len = 120, lock = null, ring = false;
const F = () => S.focus;
const spent = () => { const f = F(); return f ? Math.min(f.len * 60, f.acc + (f.since ? Math.max(0, (Date.now() - f.since) / 1000) : 0)) : 0; };
const clock = s => { s = Math.max(0, Math.ceil(s)); const h = Math.floor(s / 3600), m = Math.floor(s / 60) % 60; return `${h ? h + ':' + String(m).padStart(2, '0') : m}:${String(s % 60).padStart(2, '0')}`; };
const nextTask = () => { const l = tasksOn(U.today()).filter(t => t.status !== 'done'); return l[0]; };
const task = id => S.tasks.find(t => t.id === id);
const awake = async want => { try { if (want && !lock) { lock = await navigator.wakeLock?.request('screen'); lock?.addEventListener('release', () => { lock = null; }); } else if (!want && lock) { await lock.release(); lock = null; } } catch { lock = null; } };
export const focusLink = () => { const f = F(); return f ? `<a class="btn s" href="#focus">${icon('timer')}${f.since ? 'Focus is running' : 'Focus is paused'}</a>` : nextTask() ? `<a class="btn s" href="#focus">${icon('timer')}Start a focus session</a>` : ''; };
export function focusPage() {
  const f = F(), t = f ? task(f.id) : task(pick) || nextTask(), name = f ? f.title : t ? title(t) : 'Free study', left = f ? f.len * 60 - spent() : len * 60;
  if (f && left <= 0) setTimeout(finish);
  return `<div class="focus"><div class="row sp"><a class="ib" href="#home" aria-label="Back to Home">${icon('left')}</a><span class="row" style="gap:2px"><button class="ib" ${A('sound')} aria-label="Nature sounds">${icon('wave')}</button><button class="ib" ${A('eve')} aria-label="Change between day and evening colours">${icon('isha')}</button></span></div>
  <div class="fbody"><p class="soft">${f ? (f.since ? 'Studying' : 'Paused') : 'Next in your plan'}</p><h1 lang="fr">${esc(name)}</h1>
  <div class="ringb big">${wreath(f ? Math.round(100 * spent() / (f.len * 60)) : 0, 'fw', 'Time studied')}<span><span class="num" id="ftime" role="timer">${clock(left)}</span><small>${f ? 'left' : 'of quiet study'}</small></span></div>
  ${f ? `<div class="row wrap" style="justify-content:center"><button class="btn" ${A(f.since ? 'f-pause' : 'f-go')}>${f.since ? 'Pause' : 'Continue'}</button><button class="btn o" ${A('f-end')}>Finish</button></div>${byId[t?.course] ? `<a class="lk" href="#read-${t.course}">${icon('study')}Read the course</a>` : ''}`
    : `<div class="chips" style="justify-content:center" role="group" aria-label="Length">${LEN.map(n => `<button class="chip" aria-pressed="${len === n}" ${A('f-len', n)}>${U.hm(n)}</button>`).join('')}</div><button class="btn" ${A('f-start', t?.id || '')}>Begin</button>${tasksOn(U.today()).filter(x => x.status !== 'done').length > 1 ? `<button class="lk" ${A('f-pick')}>Choose another session</button>` : ''}`}</div><div class="fscene" aria-hidden="true"></div></div>`;
}
let pick = '';
on('f-len', n => { len = +n; });
on('f-pick', () => { sheet('What are you studying?', tasksOn(U.today()).filter(x => x.status !== 'done').map(t => `<button type="button" class="btn o" lang="fr" ${A('f-this', t.id)}>${esc(title(t))}</button>`).join('') + `<button type="button" class="btn o" ${A('f-this', 'free')}>Free study</button>`); });
on('f-this', id => { pick = id; document.getElementById('dlg').close(); });
on('focus-on', id => { pick = id; document.getElementById('dlg').close(); location.hash = 'focus'; });
on('f-start', id => { if (pick === 'free') id = ''; const t = task(id); S.focus = { id, title: t ? title(t) : 'Free study', len, acc: 0, since: Date.now(), date: U.today() }; pick = ''; bell(true); save(); });
on('f-pause', () => { const f = F(); if (!f) return; f.acc = spent(); f.since = 0; save(); });
on('f-go', () => { const f = F(); if (!f) return; f.since = Date.now(); bell(true); save(); });
on('f-end', () => finish());
// A soft bell, made here with two sine tones. It can only sound while the planner is open.
let ac;
export function bell(prime) { try { ac ??= new AudioContext(); ac.resume(); if (prime) return; [[528, 0], [792, .5]].forEach(([hz, d]) => { const o = ac.createOscillator(), g = ac.createGain(), t = ac.currentTime + d; o.frequency.value = hz; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.16, t + .04); g.gain.exponentialRampToValueAtTime(.0001, t + 3); o.connect(g).connect(ac.destination); o.start(t); o.stop(t + 3.1); }); navigator.vibrate?.([200, 120, 200]); } catch { /* silence is fine */ } }
function finish() {
  const f = F(); if (!f || ring) return; ring = true;
  const full = spent() >= f.len * 60, m = Math.round(spent() / 60), d = f.date, t = task(f.id);
  S.focus = null; if (full) bell();
  if (m < 1) { save(); ring = false; toast('Less than a minute, so nothing was recorded'); redraw(); return; }
  if (t) { editDay(d, D => { D.focus = { ...D.focus, [t.id]: (D.focus[t.id] || 0) + m }; }); }
  else { S.tasks.push({ id: 'u' + U.uid(), date: d, slot: 0, n: 999, type: 'custom', title: f.title, mins: m, actual: m, status: 'done', pinned: true, exam: '', course: '' }); save(); }
  ring = false; redraw();
  if (!t || t.status === 'done') { toast(`${U.hm(m)} recorded`); return; }
  const total = day(d).focus[t.id];
  sheet(`${U.hm(m)} recorded`, `<p lang="fr">${esc(title(t))}</p><p class="soft">${total > m ? `${U.hm(total)} in all today, of ` : 'Out of '}${U.hm(t.mins)} planned. Is this session complete?</p>`, null, { extra: `<button type="button" class="btn" ${A('f-done', t.id + ',' + total)}>Yes, mark it done</button><button type="button" class="btn o" ${A('close')}>Not yet</button>` });
}
on('f-done', a => { const [id, m] = a.split(','), t = task(id); document.getElementById('dlg').close(); if (!t || t.status === 'done') return; t.actual = +m; actions.task(id); });
setInterval(() => {
  const f = F(); awake(!!(document.visibilityState === 'visible' && (f?.since && location.hash === '#focus' || location.hash.startsWith('#read-') || location.hash === '#mesbaha')));
  if (!f?.since) return; const left = f.len * 60 - spent(), e = document.getElementById('ftime');
  if (left <= 0) return finish();
  if (e) { e.textContent = clock(left); const p = Math.round(100 * spent() / (f.len * 60)), w = document.getElementById('fw'); if (w && +w.dataset.pct !== p) redraw(); }
}, 1000);

/* Evening colours */
export const eveNow = () => isEvening(S.settings.evening);
on('eve', () => { S.settings.evening = eveNow() ? 'off' : 'on'; save(); });
on('eve-set', k => { S.settings.evening = k; save(); });

/* Reading view: the course alone on the page, at a comfortable size, opening where it was left */
const kids = () => [...document.querySelectorAll('#rd > *')];
let shown = '', saveT;
export function readPage(id) {
  const c = byId[id], b = c && courseBody(id);
  if (!c || b === false) return head('Page not ready yet', '', '<a class="btn o" href="#study">Back to Study</a>');
  return `<div class="rbar"><i id="rprog"></i><a class="ib" href="#course-${id}" aria-label="Close the reading view">${icon('close')}</a><button class="rsec" lang="fr" ${A('r-toc', id)}><b>${esc(c.title)}</b><span id="rsec">Contents</span></button><button class="ib" ${A('r-size', -1)} aria-label="Smaller text"><span style="font-size:15px">A</span></button><button class="ib" ${A('r-size', 1)} aria-label="Larger text"><span style="font-size:23px">A</span></button><button class="ib" ${A('eve')} aria-label="Change between day and evening colours">${icon('isha')}</button></div>
  <article class="md rd" lang="fr" id="rd" style="font-size:${U.clamp(+S.read.text || 18, 14, 28)}px">${b ? b.html : '<p class="soft">…</p>'}</article>`;
}
const barH = 66, firstSeen = k => k.findIndex(e => e.getBoundingClientRect().bottom > barH + 6);
const toBlock = (i, off = 0) => { const e = kids()[i]; if (e) scrollTo(0, Math.max(0, e.getBoundingClientRect().top + scrollY - barH - 8 + off * e.offsetHeight)); };
on('r-size', n => { const i = firstSeen(kids()); S.read.text = U.clamp((+S.read.text || 18) + +n, 14, 28); save(); setTimeout(() => toBlock(i)); });
on('r-toc', id => { sheet('Contents', courseBody(id)?.toc.map((h, i) => `<button type="button" class="lk" style="text-align:left" lang="fr" ${A('r-jump', i + 1)}>${esc(h)}</button>`).join('')); return false; });
// Closing the contents redraws the page, so the jump waits for that redraw.
let aim = '';
on('r-jump', n => { aim = 's' + n; document.getElementById('dlg').close(); return false; });
const rid = () => location.hash.startsWith('#read-') ? location.hash.slice(6) : '';
const where = () => { const k = kids(), i = firstSeen(k), s = k.slice(0, i + 1).filter(e => e.tagName === 'H2').pop(), max = document.documentElement.scrollHeight - innerHeight, e = document.getElementById('rsec'), p = document.getElementById('rprog'); if (e && s) e.textContent = s.textContent; if (p) p.style.width = (max > 0 ? Math.min(100, 100 * scrollY / max) : 0) + '%'; return { i, s: s?.textContent || '', off: k[i] ? Math.max(0, Math.min(.95, (barH + 8 - k[i].getBoundingClientRect().top) / (k[i].offsetHeight || 1))) : 0 }; };
export function afterDraw() {
  const id = rid(); if (shown !== id) shown = '';
  if (!id || !kids().length || !courseBody(id)) return;
  if (shown !== id) { shown = id; const p = course(id).place; if (p?.i > 0) setTimeout(() => { toBlock(p.i, p.off); where(); }, 30); }
  if (aim) { toBlock(kids().findIndex(e => e.id === aim)); aim = ''; }
  setTimeout(where, 40);
}
addEventListener('scroll', () => { const id = rid(); if (!id || shown !== id) return; const w = where(); clearTimeout(saveT); saveT = setTimeout(() => { if (rid() === id && w.i >= 0) { S.courses[id] = { ...course(id), place: { i: w.i, off: +w.off.toFixed(2), s: w.s } }; save(); } }, 500); }, { passive: true });
