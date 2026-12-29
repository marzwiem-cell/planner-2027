import * as U from './util.js';
import { S, load, storageOk, onOtherTab } from './store.js';
import { icon } from './icons.js';
import { actions, on, toast, A } from './ui.js';
import { applyLight, isEvening } from './scene.js';
import { season } from './motifs.js';
import { lightNow, sunDown } from './sun.js';
import * as Al from './alive.js';
import { hang } from './air.js';
import { quietFor, soundChip } from './views-sound.js';
import * as H from './views-home.js';
import * as St from './views-study.js';
import * as C from './views-calendar.js';
import * as K from './views-care.js';
import * as F from './views-finance.js';
import * as R from './views-review.js';
import * as Fo from './views-focus.js';
import * as Q from './views-read.js';
import * as Cy from './views-cycle.js';
import * as Se from './views-settings.js';
import * as Lib from './lib.js';
import * as Cine from './cine.js';
import * as Tr from './train.js';
import * as Qu from './views-quarter.js';
import * as Vi from './vision.js';
import * as Wi from './wish.js';
import * as Gr from './groceries.js';
import * as Ch from './views-check.js';
import * as Mo from './views-modes.js';
import * as Ga from './views-garden.js';
import * as Da from './dance.js';
const VIEWS = { home: ['Home', 'home', H.home], study: ['Study', 'study', St.study], garden: ['Study garden', 'leaf', Ga.gardenPage], calendar: ['Calendar', 'calendar', C.calendar], habits: ['Habits', 'habits', K.habits], spiritual: ['Spiritual', 'spiritual', K.spiritual], care: ['Health and beauty', 'health', K.care], dance: ['Dance studio', 'dance', () => Da.page('')], cycle: ['My cycle', 'cycle', Cy.cycle], finances: ['Finances', 'finance', F.finance], review: ['Weekly review', 'review', R.review], library: ['Library', 'library', Lib.page], cinema: ['Cinematic Corner', 'cinema', Cine.page], vision: ['Vision Board', 'vision', () => Vi.visionPage('')], wishlist: ['Wishlist', 'wishlist', Wi.wishlist], groceries: ['Groceries', 'groceries', Gr.groceries], modes: ['Modes', 'modes', Mo.modes], settings: ['Settings', 'settings', Se.settings] };
// Reading pages that belong to the Spiritual view.
const READ = { mesbaha: ['Mesbaha', Q.mesbahaPage], quran: ['Quran', Q.quranPage], 'adhkar-sabah': ['Adhkar Sabah', () => Q.adhkarPage('sabah')], 'adhkar-masaa': ['Adhkar Masaa', () => Q.adhkarPage('masaa')] };
const INPUTS = { ...H.inputs, ...St.inputs, ...K.inputs, ...F.inputs, ...R.inputs, ...Q.inputs, ...Cy.inputs, ...Se.inputs, ...Lib.inputs, ...Cine.inputs, ...Tr.inputs, ...Qu.inputs, ...Vi.inputs, ...Wi.inputs, ...Gr.inputs, ...Fo.inputs, ...Ch.inputs };
const LIVE = ['cq', 'notes', 'cnotes', 'well', 'rev', 'reflect', 'aim', 'f-goal', ...Lib.live, ...Cine.live, ...Vi.live, ...Wi.live, ...Gr.live, ...Ch.live];   // saved while typing, without redrawing the page
const $ = id => document.getElementById(id);
const route = () => { const h = location.hash.slice(1) || 'home'; return h.startsWith('library-') ? ['library', h.slice(8)] : h.startsWith('cinema-') ? ['cinema', h.slice(7)] : h.startsWith('vision-') ? ['vision', h.slice(7)] : h.startsWith('course-') ? ['study', h.slice(7)] : h === 'focus' || h.startsWith('read-') || h.startsWith('train-') ? ['study', h] : h === 'quarter' || h.startsWith('quarter-') ? ['review', h] : h.startsWith('dance-') ? ['dance', h.slice(6)] : h.startsWith('wishlist-') ? ['wishlist'] : READ[h] ? ['spiritual', h] : [VIEWS[h] ? h : 'home']; };
let last = '', levels = {}, updated = false, bars = [], pressed = '';
const opened2 = new Set();   // folded days the user has opened on this page
function draw() {
  const [v, id] = route(), lib = v === 'library'; if (lib && Lib.holds(id)) return;   // an open book is never redrawn
  if (v === 'dance' && Da.holds(id)) return; Da.leave();   // nor is a song being danced
  const key = v + (id || ''), same = key === last, y = scrollY, f = document.activeElement, fid = same && f?.id, selr = fid && f.selectionStart !== undefined ? (() => { try { return [f.selectionStart, f.selectionEnd]; } catch { return null; } })() : null;
  const fa = same && f?.dataset?.a ? [f.dataset.a, f.dataset.p] : null;
  applyLight(S.settings.evening, season(U.today()), S.settings.theme);
  const tr = !lib && id?.startsWith('train-') ? id.slice(6) : ''; if (tr !== 'cards') Tr.leaveCards();
  document.body.classList.toggle('full', id === 'focus' || !!id?.startsWith('read-') || lib && Lib.isReader(id) || !!Tr.full(tr) || v === 'dance' && Da.isPlay(id));
  if (!same) { K.resetDay(); Q.leaveAdhkar(); }
  const m = $('main'), al = Al.before(m, same), act = pressed; bars = same ? [...m.querySelectorAll('.bar i')].map(x => x.style.width) : []; if (!same) opened2.clear(); m.classList.toggle('enter', !same);
  m.innerHTML = (updated ? `<div class="note"><p><b>New course pages and improvements are ready.</b></p><button class="btn s" ${A('update')}>Update now</button></div>` : '') + (storageOk ? '' : '<div class="note"><p><b>This browser is not saving your data.</b> Private browsing or full storage can cause this. Save a backup in Settings before closing.</p></div>') + (lib ? Lib.page(id) : v === 'cinema' ? Cine.page(id) : READ[id] ? READ[id][1]() : id === 'focus' ? Fo.focusPage() : id?.startsWith('read-') ? Fo.readPage(id.slice(5)) : tr ? Tr.page(tr) : v === 'review' && id ? Qu.quarterPage(id.slice(8)) : v === 'vision' && id ? Vi.visionPage(id) : v === 'dance' ? Da.page(id) : id ? St.coursePage(id) : VIEWS[v][2]());
  document.title = (!lib && READ[id]?.[0] || tr && Tr.title(tr) || v === 'review' && id && Qu.title(id.slice(8)) || v === 'vision' && id && Vi.title(id) || v === 'dance' && Da.title(id) || VIEWS[v][0]) + ' · Planner 2027';
  $('side').innerHTML = `<div class="brand">Planner<i>2027</i></div>` + Object.entries(VIEWS).filter(([k]) => k === 'cinema' ? Cine.isOn() : k !== 'library' || Lib.isOn() && S.settings.library.nav !== 'off').map(([k, x]) => `<a href="#${k}" ${k === v ? 'aria-current="page"' : ''}>${icon(x[1])}${x[0]}</a>`).join('');
  const main4 = ['home', 'study', 'calendar', 'spiritual', ...(Lib.shows('bar') ? ['library'] : [])]; $('tab').classList.toggle('six', main4.length > 4);
  $('tab').innerHTML = main4.map(k => `<a href="#${k}" ${k === v ? 'aria-current="page"' : ''}>${icon(VIEWS[k][1])}${VIEWS[k][0]}</a>`).join('') + `<button ${A('more')} ${main4.includes(v) ? '' : 'aria-current="page"'}>${icon('more')}More</button>`;
  // Water and the day's stem move from where they were to where they are now.
  const lv = m.querySelector('.lvl'), wr = m.querySelector('.day-stem');
  if (lv) { const to = lv.style.transform; if (levels.w && levels.w !== to) { lv.style.transform = levels.w; lv.getBoundingClientRect(); lv.style.transform = to; } levels.w = to; }
  const vs = m.querySelector('.vase'); if (vs) { const [was, open] = levels.v?.k === `${id}` ? levels.v.n : [Infinity, Infinity], ml = +vs.dataset.ml, now = +vs.dataset.open; if (ml > was) { vs.classList.add('pour'); [...vs.querySelectorAll('.fl')].slice(open).forEach(x => x.classList.add('opens')); } levels.v = { k: `${id}`, n: [ml, now] }; }
  if (wr) { const lf = [...wr.querySelectorAll('.lf')], arc = wr.querySelector('.arc'), to = arc.getAttribute('stroke-dasharray'), n = lf.filter(x => x.classList.contains('on')).length, [was, from] = levels.r ?? [0, '0 500']; if (from !== to) { lf.forEach((x, i) => x.classList.toggle('on', i < was)); arc.setAttribute('stroke-dasharray', from); wr.getBoundingClientRect(); arc.setAttribute('stroke-dasharray', to); lf.forEach((x, i) => x.classList.toggle('on', i < n)); } levels.r = [n, to]; }
  const nb = [...m.querySelectorAll('.bar i')]; if (nb.length === bars.length) nb.forEach((x, i) => { const to = x.style.width; if (to !== bars[i]) { x.style.width = bars[i]; x.getBoundingClientRect(); x.style.width = to; } });
  m.querySelectorAll('details.day').forEach(x => { if (opened2.has(x.dataset.k)) x.open = true; x.addEventListener('toggle', () => opened2[x.open ? 'add' : 'delete'](x.dataset.k)); });
  // A small answer to the thing just ticked, once.
  if (pressed) { const e = [...m.querySelectorAll('[aria-pressed=true]')].find(x => x.dataset.a + ' ' + x.dataset.p === pressed); if (e?.matches('.tick,.sy,.chip,.cupb,.en button,.feel button') && !e.closest('.seg')) e.classList.add('pop'); pressed = ''; }
  if (same) { scrollTo(0, y); const e = fid ? $(fid) : fa ? [...m.querySelectorAll(`[data-a="${fa[0]}"]`)].find(x => x.dataset.p === fa[1]) : null; if (e) { e.focus({ preventScroll: true }); if (selr) try { e.setSelectionRange(...selr); } catch { /* not a text field */ } } } else scrollTo(0, 0);
  last = key; St.afterDraw(); Q.strandDraw(); Fo.afterDraw(); Lib.afterDraw(id, lib); Cine.afterDraw(id, v === 'cinema'); Tr.afterDraw(); if (v === 'vision') Vi.afterDraw(id); if (v === 'wishlist') Wi.afterDraw(); if (v === 'groceries') Gr.afterDraw(); if (v === 'garden') Ga.afterDraw(); if (v === 'dance') Da.afterDraw(id);
  if (!same) { quietFor(id); Lib.quiet(id); }
  const reading = document.body.classList.contains('full') || v === 'study' && !!id && !tr || v === 'vision' && !!id || ['quran', 'adhkar-sabah', 'adhkar-masaa'].includes(id); document.documentElement.dataset.page = reading ? 'still' : '';
  Al.after(m, al, { same, v, id, pressed: act, reading, pct: +m.querySelector('.day-stem')?.dataset.pct || 0 });
}
document.addEventListener('click', async e => {
  const b = e.target.closest('[data-a]'); if (!b || b.disabled) { if (e.target.closest('dialog a[href^="#"]')) $('dlg').close(); return; }
  if (b.type !== 'submit') e.preventDefault();
  // A click elsewhere commits the field being typed in first.
  pressed = b.dataset.a + ' ' + b.dataset.p;
  const r = await actions[b.dataset.a]?.(b.dataset.p, b, e); if (r !== false) draw();
});
const commit = (el, live) => { const k = el.dataset?.i; if (!k || !INPUTS[k]) return; const r = INPUTS[k](el.dataset.p, el.value, el); if (!live && !LIVE.includes(k) && r !== false) setTimeout(draw); };
document.addEventListener('change', e => commit(e.target));
document.addEventListener('input', e => { if (LIVE.includes(e.target.dataset?.i)) commit(e.target, true); });
document.addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.matches('input.bare')) e.target.blur(); });
$('dlg').addEventListener('close', () => setTimeout(draw));
on('go', h => { location.hash = h; }); 
on('more', () => { const d = $('dlg'); d.innerHTML = `<h2>More</h2><div class="sym" style="--n:3;margin-top:16px">${['garden', 'habits', 'care', 'dance', 'cycle', 'finances', 'review', ...(Lib.shows('more') ? ['library'] : []), ...(Cine.isOn() ? ['cinema'] : []), 'vision', 'wishlist', 'groceries', 'modes', 'settings'].map(k => `<a class="sy" style="color:inherit;text-decoration:none" href="#${k}">${icon(VIEWS[k][1])}${VIEWS[k][0]}</a>`).join('')}</div><div style="margin-top:14px">${soundChip()}</div><h3 style="margin:14px 0 9px">Evening colours</h3><div class="chips">${[['auto', 'After sunset'], ['on', 'Always'], ['off', 'Never']].map(([k, l]) => `<button class="chip" aria-pressed="${S.settings.evening === k}" ${A('eve-set', k)}>${l}</button>`).join('')}</div>`; d.onclick = e => { if (e.target === d) d.close(); }; d.showModal(); return false; });
addEventListener('hashchange', draw); addEventListener('planner:draw', draw); onOtherTab(draw);
const nowKey = () => U.today() + U.nowTime().slice(0, 2) + lightNow() + sunDown();
let seen = nowKey();
// The sky moves on every minute without touching the page; the page is drawn again when the hour or the light changes.
const fresh = () => { const n = nowKey(), dusk = n !== seen && isEvening(S.settings.evening) !== document.documentElement.hasAttribute('data-eve') && !Al.still() && document.visibilityState === 'visible';
  if (dusk && document.startViewTransition) { document.startViewTransition(() => turn(n)); return; } turn(n); };
const turn = n => { applyLight(S.settings.evening, season(U.today()), S.settings.theme); if (n !== seen && !$('dlg').open && !document.activeElement?.matches('input,textarea,select')) { seen = n; draw(); } };
document.addEventListener('visibilitychange', () => document.visibilityState === 'visible' && fresh()); setInterval(fresh, 60000);
matchMedia('(min-width:861px)').addEventListener('change', draw);
on('l-on', Lib.turnOn); on('cn-on', Cine.turnOn);
load(); St.ensurePlan(); hang(); draw(); Lib.start(); Cine.start(); Vi.tidy();
navigator.storage?.persist?.().catch(() => {});
// A new version takes over by itself. Reload at once when nothing is in progress, otherwise offer a button.
const opened = Date.now(); let touched = false;
addEventListener('pointerdown', () => { touched = true; }, { once: true }); addEventListener('keydown', () => { touched = true; }, { once: true });
on('update', () => { location.reload(); return false; });
if ('serviceWorker' in navigator) {
  const had = !!navigator.serviceWorker.controller;
  navigator.serviceWorker.addEventListener('controllerchange', () => {
    if (!had || updated) return; updated = true;
    if (Tr.busy() || Da.busy()) return; if (document.visibilityState === 'hidden' || (!touched && Date.now() - opened < 30000)) location.reload(); else if (!$('dlg').open) draw();
  });
  navigator.serviceWorker.register('sw.js', { updateViaCache: 'none' }).then(reg => {
    let last = Date.now(); const look = () => { last = Date.now(); return reg.update(); };
    document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible' && Date.now() - last > 9e5) look().catch(() => {}); });
    on('check-update', async () => { toast('Checking for updates'); try { await look(); if (!reg.installing && !updated) toast('You have the latest version'); else if (!updated) toast('Downloading the update'); } catch { toast('No connection. Try again when you are online.'); } return false; });
  }).catch(() => {});
}
