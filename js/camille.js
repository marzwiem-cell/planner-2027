// With Camille: her welcome, the sessions, the lesson itself, and what is remembered of it.
import * as U from './util.js';
import { S, save, day, editDay } from './store.js';
import { icon } from './icons.js';
import { A, on, toast } from './ui.js';
import * as M from './dance-moves.js';
import * as C from './dance-coach.js';
import * as X from './camille-class.js';
import * as W from './camille-words.js';
import * as Me from './dance-media.js';
import * as So from './sound.js';
import * as Au from './lib-audio.js';
import { still } from './alive.js';
const { esc } = U, $ = id => document.getElementById(id), R = () => S.dance.class, redraw = () => dispatchEvent(new Event('planner:draw')), hour = () => +U.nowTime().slice(0, 2);
const calm = () => still() || matchMedia('(prefers-reduced-motion:reduce)').matches;
// An exam within sixty days: she keeps her sessions short unless asked otherwise.
const near = () => S.settings.exams.some(e => { const n = U.diff(U.today(), e.date); return n >= 0 && n <= 60; });
const len = () => R().len !== 'auto' ? R().len : near() ? 'short' : 'mid', mins = id => X.minutes(id, R().level, len());
export const portrait = (c = '') => `<img class="cpic ${c}" src="icons/camille.webp" width="96" height="96" alt="Camille">`;
const says = (t, c = '') => `<div class="csay ${c}">${portrait()}<p>${t}</p></div>`;
const facts = id => `${mins(id)} min · ${X.LEVELS[R().level]}`;
// ---- Welcome
export function welcome() {
  const c = R(), t = U.today(), songs = Object.values(S.days).some(d => (d.dance || []).some(x => x.y !== 'class')), rec = W.recommend(c, t), s = X.session(rec.id), r = W.record(c, t), up = W.level(c), first = !r.n;
  return `<section class="cwelcome"><h2>${esc(W.greeting(S.settings.name, hour()))}</h2><p class="clead">${W.message(c, t, hour(), { exam: near(), min: day(t).min, songs })}</p>${first ? `<p class="soft">${W.HONEST}</p>` : ''}</section>
  <section class="card ctoday"><p class="ckick">${r.last?.d === t ? 'If you want more' : first ? 'Your first session' : 'Today, I suggest'}</p><h2>${s.n}</h2><p class="soft">${rec.why}</p><p class="cfacts"><span>${icon('timer')}${mins(rec.id)} min</span><span>${X.LEVELS[c.level]}</span><span>${s.g}</span></p><a class="btn" href="#dance-class-${s.id}">${icon('play')}See the session</a></section>
  ${up ? `<section class="card">${says(up.say)}<div class="row wrap" style="margin-top:12px"><button class="btn s" ${A('cm-level', up.to)}>Go to ${X.LEVELS[up.to].toLowerCase()}</button></div></section>` : ''}
  <section class="card"><h2>All sessions</h2><div class="clist">${X.SESSIONS.map(x => { const n = c.done.filter(y => y.s === x.id).length; return `<a href="#dance-class-${x.id}"><span class="t"><b>${x.n}</b><small>${x.g}${n ? ` · done ${n === 1 ? 'once' : n === 2 ? 'twice' : n + ' times'}` : ''}</small></span><small>${mins(x.id)} min</small>${icon('right')}</a>`; }).join('')}</div><h3 class="clab">Level</h3>${levels()}<h3 class="clab">Length</h3>${lengths()}${c.len === 'auto' ? `<p class="soft sm" style="margin-top:8px">${near() ? 'You have an exam coming, so I keep us short. Choose a longer one whenever you like.' : 'I choose the length unless you prefer another.'}</p>` : ''}</section>
  ${r.n ? `<section class="card"><h2>Your practice</h2><div class="cnums"><p><b class="num">${r.n}</b>session${r.n > 1 ? 's' : ''}</p><p><b class="num">${U.hm(r.mins)}</b>together</p><p><b class="num">${r.week}</b>in seven days</p></div>${weeks(c, t)}<p class="soft">${W.reading(c, t)}</p></section>` : ''}
  <section class="card">${says(W.tip(t))}</section>
  <blockquote class="cphil">${W.PHILOSOPHY}<cite>Camille</cite></blockquote>${sources()}`;
}
// Four weeks as small dots: filled on the days with a session. Empty days are only days.
const weeks = (c, t) => { const l = Array.from({ length: 28 }, (_, i) => U.addDays(t, i - 27)), has = new Set(c.done.map(x => x.d)), n = l.filter(d => has.has(d)).length; return `<div class="cdots" role="img" aria-label="${n} day${n === 1 ? '' : 's'} with a session in the last four weeks">${l.map(d => `<i class="${has.has(d) ? 'on' : ''}"></i>`).join('')}</div>`; };
const levels = () => `<div class="seg" role="group" aria-label="Level">${[1, 2, 3].map(l => `<button class="chip" aria-pressed="${R().level === l}" ${A('cm-level', l)}>${X.LEVELS[l]}</button>`).join('')}</div>`;
const lengths = () => `<div class="seg" role="group" aria-label="Length">${[['short', 'Short'], ['mid', 'Medium'], ['long', 'Long']].map(([k, n]) => `<button class="chip" aria-pressed="${len() === k}" ${A('cm-len', k)}>${n}</button>`).join('')}</div>`;
const sources = () => `<details class="csrc"><summary>Where the exercises come from</summary><p class="soft sm">The exercises and their technique follow the sources below. The sessions, their order and Camille’s words were composed for this planner. She is a drawn character with written advice, not a live teacher or a doctor. If you have an injury, are pregnant, or are unsure, ask a professional first.</p><ul>${X.SOURCES.map(([n, u]) => `<li><a href="${u}" target="_blank" rel="noopener noreferrer">${n}</a></li>`).join('')}</ul></details>`;
on('cm-level', l => { R().level = +l; save(); }); on('cm-len', k => { R().len = k; save(); });
on('cm-voice', () => { const c = R(), put = v => { c.voice = v; save(); L ? controls() : redraw(); }; if (c.voice) { put(false); hush(); } else voice().then(v => { if (!v) { toast('This phone has no English voice of its own, so I stay in writing'); return; } put(true); speak(L ? now() : 'I am Camille. Shall we begin?'); }); return false; });
on('cm-music', () => { const c = R(); c.music = !c.music; save(); if (!L) return; music(); controls(); return false; });
const toggles = () => `<button class="btn s o" aria-pressed="${R().voice}" ${A('cm-voice')}>${icon('voice')}Her voice</button><button class="btn s o" aria-pressed="${R().music}" ${A('cm-music')}>${icon('note')}Soft music</button>`;
// ---- Before a session
export function intro(id) {
  const s = X.session(id), l = X.steps(id, R().level, len()), c = R(), n = c.done.filter(x => x.s === id).length, parts = {}; for (const x of l) (parts[x.part.startsWith('Round') ? 'The work' : x.part] ??= new Set()).add(x.ex); const rounds = l.filter(x => x.part.startsWith('Round 2')).length;
  return `<a class="lk" href="#dance">${icon('left')}The atelier</a><div class="cintro"><div class="chero small"><div class="dfig" data-dance="intro" data-id="${id}" role="img" aria-label="Camille shows a movement of this session"><p class="soft">Camille is on her way…</p></div></div><div class="stack">
  <header><p class="ckick">${s.g}</p><h1>${s.n}</h1><p class="clead">${n ? ['', 'You know this one a little already. This time, listen to the transitions.', 'We return to it, and it will be a little different, because you are.'][Math.min(2, n)] : s.goal}</p><p class="soft">${n ? s.goal + ' ' : ''}${s.why}</p><p class="cfacts"><span>${icon('timer')}${mins(id)} min</span><span>${X.LEVELS[c.level]}</span><span>${l.length} movements</span></p></header>
  <div class="cbegin"><a class="btn" href="#dance-go-${id}">${icon('play')}Begin</a>${toggles()}</div>
  <section class="card"><h2>Before we start</h2><p style="margin-top:6px">${s.kit} Keep water close.</p>${l.some(x => x.ex.bar) ? '<p class="soft">The barre can be the back of a heavy chair or a worktop, something that does not slide or tip.</p>' : ''}</section>
  <section class="card"><h2>What we will do</h2>${Object.entries(parts).map(([k, v]) => `<h3 class="clab">${k}${k === 'The work' && rounds ? ', twice' : ''}</h3><ol class="csteps">${[...v].map(e => `<li>${e.n}</li>`).join('')}</ol>`).join('')}</section>
  <section class="card"><h3 class="clab" style="margin-top:0">Level</h3>${levels()}<h3 class="clab">Length</h3>${lengths()}</section>
  <p class="soft sm">Work within comfort and leave out anything that hurts. Stop if you feel dizzy or have pain in the chest.</p></div></div>`;
}
// ---- The figure on the welcome and introduction pages
let her = null, gone = false; const call = () => C.coach().then(x => { her = x; }, () => { gone = true; });
const show = (host, b, o) => { if (her) { if (her.canvas.parentNode !== host) host.replaceChildren(her.canvas); her.draw(b, o); return true; } if (gone) { if (!host.querySelector('.cfull')) host.innerHTML = '<img class="cfull" src="icons/camille.webp" alt="Camille">'; return true; } return false; };
const soft = t => t * t * (3 - 2 * t), idle = t => X.full(C.waiting(t)), pose = (ex, u, t, turn) => { let b; if (ex.move) b = X.full(C.moment({ id: ex.move, u, mir: true })); else { b = X.at(ex, u, C.between); b = { ...b, x3: { ...b.x3, sx: b.x3.sx + .012 * Math.sin(t * 1.4) } }; } return turn ? X.other(b) : b; };
const side = (ex, b) => ex.bar ? Math.sign(b.x3.hold || 1) : -1;
// She waits, breathes, and from time to time lifts her arms.
let loop = 0;
export function figure(host) {
  const me = ++loop, ex = host.dataset.id ? X.EX[X.session(host.dataset.id).m[0]] : X.EX.arms, wait = host.dataset.id ? 2 : 5; let t0 = 0, drawn = 0, woke = performance.now(); if (!her && !gone) call(); const wake = () => { woke = performance.now(); }; addEventListener('pointerdown', wake, { passive: true });
  const tick = t => { if (me !== loop || !host.isConnected) { removeEventListener('pointerdown', wake); return; } requestAnimationFrame(tick); t0 ||= t; if (drawn > 3 && (calm() || t - woke > 9e4) && her?.canvas.clientWidth === drawn) return;
    const s = calm() ? 0 : (t - t0) / 1000, span = wait + ex.c * 1.15, l = s % span, k = l < wait ? 0 : Math.min(1, (l - wait) / 1.2, (span - l) / 1.2), rest = idle(s), b = k > 0 ? C.between(rest, pose(ex, (l - wait) / 1.15, s), soft(k)) : rest, wide = host.clientWidth / host.clientHeight > 1.5;
    const mat = ex.mat ? 1 : 0; if (show(host, b, { t: s, yaw: host.dataset.id ? (ex.yaw || 0) * side(ex, pose(ex, 0, 0)) : -.18 + .1 * Math.sin(s * .21), barre: ex.bar && host.dataset.id ? 1 : 0, mat, down: mat, shot: host.dataset.id ? null : { from: wide ? [.75, 1.36, 3.5] : [.55, 1.36, 4.2], to: [wide ? .1 : .06, 1.06, 0] } })) drawn = drawn < 4 ? drawn + 1 : her?.canvas.clientWidth || 5; };
  requestAnimationFrame(tick);
}
// ---- The lesson
let L = null;
export const isClass = id => /^class-/.test(id || '') && !!X.session(id.slice(6)), isGo = id => /^go-/.test(id || '') && !!X.session(id.slice(3)), holds = id => !!L && `go-${L.id}` === id && !!$('dplay'), busy = () => !!L;
export function goPage(id) {
  const s = X.session(id); return `<div class="dplay cgo" id="dplay"><header class="row"><a class="ib" href="#dance-class-${id}" aria-label="Leave the session">${icon('close')}</a><div class="grow"><b>${s.n}</b><span class="soft sm" id="cwhere"></span></div></header><div class="cline" aria-hidden="true"><i id="cline"></i></div>
  <div class="dstage"><div id="dcv" class="dfig" role="img" aria-label="Camille shows the movement"><p class="soft">Camille is on her way…</p></div><div class="dcue ccue"><p class="ckick" id="cpart"></p><h1 id="dmove" aria-live="polite"></h1><p id="csay"></p><div class="ccount"><b class="num" id="cn"></b><div class="bar"><i id="cbar" style="width:0"></i></div></div></div></div><footer><div id="dfoot"></div></footer></div>`;
}
const voices = () => (window.speechSynthesis?.getVoices() || []).filter(v => /^en/i.test(v.lang) && v.localService);
const voice = async () => { for (let i = 0; i < 15 && !voices().length && window.speechSynthesis; i++) await new Promise(r => setTimeout(r, 100)); const l = voices(); return l.find(v => /female|samantha|serena|karen|moira|sonia|libby|hazel|zira/i.test(v.name)) || l.find(v => /en.GB/i.test(v.lang)) || l[0]; };
let said = 0; async function speak(t) { const n = ++said; if (!R().voice || !t) return; const v = await voice(); if (!v || n !== said) return; speechSynthesis.cancel(); const u = new SpeechSynthesisUtterance(t); u.voice = v; u.lang = v.lang; u.rate = .9; u.pitch = .98; speechSynthesis.speak(u); }
const hush = () => { said++; window.speechSynthesis?.cancel(); };
const step = () => L.l[L.i], now = () => { const { ex } = step(); return L.at === 'rest' ? `Next, ${L.l[L.i + 1]?.ex.n}.` : `${ex.n}. ${ex.how}`; };
const lead = ex => Math.min(17, Math.max(X.LEAD, ex.how.split(' ').length / 2.7 + 2));
export function begin(id) {
  const me = L = { id, l: X.steps(id, R().level, len()), level: R().level, i: 0, at: 'look', t: 0, u: 0, on: true, ms: 0, from: null, mix: 1, last: null, yaw: 0, down: 0, view: 'auto', clock: 0, count: '' }; So.stop(.6); Au.pause(); if (!her && !gone) call(); lock(true); music(); enter('look'); stage($('dcv'), me);
}
// One count of an exercise in seconds. With the music on, it falls on the beat.
const BEAT = 60 / 104, count = ex => L.tune && L.sounding ? ex.s ? ex.s > .7 ? BEAT * 4 / 3 : BEAT : BEAT * 2 : ex.s || 1;
function music() { if (R().music && !L.tune) { const me = L, m = L.tune = Me.tune('jasmine', k => { if (L !== me) return; if (k === 'ready' && L.on) m.play(); else if (k === 'playing') L.sounding = true; else if (k === 'ended') m.again(); else if (k === 'paused') L.sounding = false; else if (k === 'error') L.tune = null; }, .45); } else if (!R().music && L.tune) { L.tune.close(); L.tune = null; L.sounding = false; } }
function enter(at) {
  const { ex, part } = step(); L.at = at; L.t = 0; L.from = L.last; L.mix = 0; if (at !== 'work') L.u = 0; L.half = false; L.tipped = false; L.text = '';
  const nx = L.l[L.i + 1]; $('cpart').textContent = at === 'rest' ? 'A short rest' : part; $('dmove').textContent = at === 'rest' ? 'Breathe' : ex.n; $('cwhere').textContent = `${L.i + 1} of ${L.l.length}`;
  if (at === 'rest') say(`${W.rest(L.i)} Next: ${nx.ex.n}.`); else if (at === 'look') { say(ex.how); speak(now()); } controls();
}
const say = t => { if (L.text !== t) { L.text = t; $('csay').textContent = t; } };
const total = s => s.ex.r[L.level - 1] * s.ex.c * (s.ex.sides ? 2 : 1);   // in counts
function next(back) { if (back) { if (L.t < 3 && L.at !== 'rest' || L.at === 'look') L.i = Math.max(0, L.i - 1); enter('look'); return; } if (L.i + 1 >= L.l.length) return finish(); if (L.at === 'work' && L.l[L.i].part !== 'Warm-up' && L.t > 5) return enter('rest'); L.i++; enter('look'); }
function run(dt) {
  const s = step(), { ex } = s; L.t += dt; L.mix = Math.min(1, L.mix + dt / (ex.mat || L.wasMat ? 1.6 : .9)); const c = count(ex), nCounts = total(s); let part, left;
  if (L.at === 'rest') { const r = X.REST[L.level]; left = r - L.t; part = L.t / r; if (left <= 0) { L.i++; enter('look'); return; } num(`${Math.ceil(left)}`, part, 'seconds of rest'); return; }
  if (L.at === 'look') { const r = lead(ex); L.u += dt / c; left = r - L.t; if (left <= 0 && (ex.move || L.u % ex.c < dt / c * 1.5 || L.t > r + ex.c * c)) { L.u = 0; const from = L.last; enter('work'); L.from = from; if (ex.move) L.mix = 1; return; } num(left > 0 ? `${Math.ceil(left)}` : 'Now', Math.min(1, L.t / r), left > 0 ? 'seconds, watch first' : 'with me'); return; }
  L.ms += dt * 1000; L.u += dt / c; part = L.u / nCounts; if (L.u >= nCounts) { next(); return; }
  const half = ex.sides && L.u >= nCounts / 2; if (half && !L.half) { L.half = true; L.from = L.last; L.mix = 0; speak('Now the other side.'); }
  const rep = Math.floor((ex.sides ? L.u % (nCounts / 2) : L.u) / ex.c) + 1, reps = ex.r[L.level - 1]; if (ex.hold) num(`${Math.ceil(((ex.sides ? nCounts / 2 : nCounts) - (ex.sides ? L.u % (nCounts / 2) : L.u)) * c)}`, part, `seconds${ex.sides ? half ? ', other side' : ', first side' : ''}`); else if (ex.move) num(`${Math.ceil((nCounts - L.u) * c)}`, part, 'seconds'); else num(`${rep} of ${reps}`, part, ex.sides ? half ? 'other side' : 'first side' : '');
  const see = ex.see, k = part < .2 ? ex.how : part < .45 ? see[0] : part < .65 ? see[1] || see[0] : part < .85 && ex.fix ? ex.fix : L.level > 1 && ex.harder ? ex.harder : W.calm(L.i); say(ex.sides && half && part < .58 ? `Now the other side. ${see[0]}` : k); if (part > .3 && !L.tipped) { L.tipped = true; speak(see[0]); }
}
const num = (n, p, w) => { const k = n + w; if (L.count !== k) { L.count = k; $('cn').innerHTML = `${n}${w ? `<small>${w}</small>` : ''}`; } $('cbar').style.width = `${Math.min(100, p * 100).toFixed(1)}%`; const all = (L.i + (L.at === 'work' ? .15 + p * .85 : L.at === 'rest' ? 1 : p * .15)) / L.l.length; $('cline').style.transform = `scaleX(${Math.min(1, all).toFixed(4)})`; };
function controls() {
  const f = $('dfoot'); if (!f || !L || L.done) return; const v = L.view === 'auto' ? !!step().ex.yaw : L.view === 'side'; f.innerHTML = `<div class="cctl"><button class="ib" ${A('cm-back')} aria-label="Again, or the one before">${icon('prev')}</button><button class="btn ${L.on ? 'o' : ''}" ${A('cm-toggle')}>${icon(L.on ? 'pause' : 'play')}${L.on ? 'Pause' : 'Go on'}</button><button class="ib" ${A('cm-next')} aria-label="${L.at === 'look' ? 'I know it, begin' : 'Next'}">${icon('next')}</button></div><div class="ctog"><button class="btn s o" ${A('cm-view')}>${icon('eye')}${v ? 'From the front' : 'From the side'}</button>${toggles()}</div>`;
}
on('cm-toggle', () => { L.on = !L.on; if (L.on) { L.tune?.play(); lock(true); } else { L.tune?.pause(); hush(); lock(false); } controls(); return false; });
on('cm-back', () => { next(true); return false; }); on('cm-next', () => { if (L.at === 'look') { L.u = 0; enter('work'); hush(); } else next(); return false; });
on('cm-view', () => { const v = L.view === 'auto' ? !!step().ex.yaw : L.view === 'side'; L.view = v ? 'front' : 'side'; controls(); return false; });
function stage(host, me) {
  let prev = 0; const tick = t => {
    if (L !== me || !host.isConnected || me.done) return; requestAnimationFrame(tick); const dt = prev ? Math.min(.25, (t - prev) / 1000) : 0; prev = t; if (L.on && (her || gone)) run(dt); if (L !== me || me.done) return;
    const s = step(), { ex } = s, half = ex.sides && L.at === 'work' && L.u >= total(s) / 2, b1 = L.at === 'rest' ? idle(t / 1000) : pose(ex, L.u, t / 1000, half), b = L.from && L.mix < 1 ? C.between(L.from, b1, soft(L.mix)) : b1; L.last = b;
    const k = side(ex, b1), want = L.at === 'rest' ? 0 : L.view === 'front' ? 0 : L.view === 'side' ? k * Math.max(1.15, ex.yaw || 0) : k * (ex.yaw || 0), mat = L.at !== 'rest' && ex.mat ? 1 : 0, e = calm() ? 1 : 1 - Math.exp(-dt * 3.2); L.wasMat = mat || L.wasMat && L.mix < 1; L.yaw += (want - L.yaw) * e; L.down += (mat - L.down) * e;
    show(host, b, { t: t / 1000, yaw: L.yaw, down: L.down, barre: ex.bar && L.at !== 'rest' ? k : 0, mat });
  }; requestAnimationFrame(tick);
}
// ---- After a session
const took = () => Math.max(1, Math.round((L.ms + L.l.reduce((a, s, i) => a + (i < L.i ? X.LEAD * 1000 : 0), 0)) / 6e4));
const note = m => editDay(U.today(), x => { (x.dance ??= []).push({ m, s: X.session(L.id).n, y: 'class', t: U.nowTime() }); });
function finish() {
  const enough = L.ms >= 6e4; L.on = false; hush(); L.tune?.close(); L.tune = null; lock(false); L.done = true; L.f = L.h = ''; if (!enough) { L = null; location.hash = '#dance'; return; }
  const m = L.m = took(); L.rec = { d: U.today(), s: L.id, m, l: L.level, f: '', h: '' }; note(m); const c = R(); c.done.push(L.rec); if (c.done.length > 600) c.done.shift(); L.words = W.closing(c, U.today()); save(); end(); speak(L.words[0]); scrollTo(0, 0);
}
function end() {
  const p = $('dplay'), s = X.session(L.id), r = L.rec, rec = r.f ? W.recommend({ ...R(), done: [...R().done.slice(0, -1), { ...r, d: '2000-01-01' }] }, U.today()) : null, up = r.f && W.level(R()), nx = rec && X.session(rec.id), ch = (l, a, v) => l.map(([k, n]) => `<button class="chip" aria-pressed="${v === k}" ${A(a, k || '-')}>${n}</button>`).join('');
  p.className = 'dplay cend'; p.innerHTML = `<div class="stack"><div class="cface">${portrait('big')}</div><header><p class="ckick">${s.n}, ${U.hm(L.m)}</p><h1>${L.words[0]}</h1>${L.words[1] ? `<p class="soft">${L.words[1]}</p>` : ''}</header>
  <section class="card"><h2>How did it feel?</h2><div class="seg" role="group" aria-label="How did it feel" style="margin-top:12px">${ch(W.FEEL, 'cm-feel', r.f)}</div>${r.f ? `<h3 class="clab">What asked the most of you?</h3><div class="chips" role="group" aria-label="What asked the most">${ch(W.LAST, 'cm-hard', L.h)}</div>` : ''}</section>
  ${r.f ? `<section class="card" aria-live="polite">${says(W.answer(r.f, r.h))}${up ? `<p style="margin-top:12px">${up.say}</p><button class="btn s o" style="margin-top:8px" ${A('cm-up', up.to)}>Go to ${X.LEVELS[up.to].toLowerCase()}</button>` : ''}<h3 class="clab">Next time</h3><p><b>${nx.n}</b> · ${nx.g}</p><p class="soft">${rec.why}</p></section>` : ''}
  <a class="btn" href="#dance">${r.f ? 'Until next time' : 'Finish'}</a></div>`;
}
const refocus = (a, v) => { save(); end(); document.querySelector(`[data-a="${a}"][data-p="${v}"]`)?.focus({ preventScroll: true }); return false; };
on('cm-feel', k => { L.rec.f = k; return refocus('cm-feel', k); }); on('cm-hard', k => { L.h = k === '-' ? '' : k; L.rec.h = L.h; return refocus('cm-hard', k); }); on('cm-up', l => { R().level = +l; save(); end(); toast(`Level: ${X.LEVELS[+l].toLowerCase()}`); return false; });
// Leaving early keeps the minutes, and nothing is said about the rest.
export function leave() { if (!L) return; const l = L; hush(); l.tune?.close(); lock(false); if (!l.done && l.ms >= 9e4) { const m = took(); note(m); toast(`${U.hm(m)} noted. Stopping when you need to is part of the craft.`); } L = null; }
let wl = null; const lock = async v => { try { if (v) { if (!wl || wl.released) wl = await navigator.wakeLock?.request('screen'); if (!L) lock(false); } else { const w = wl; wl = null; await w?.release(); } } catch { /* the screen may dim, nothing else changes */ } };
document.addEventListener('visibilitychange', () => { if (!L || L.done) return; if (document.visibilityState !== 'visible') { if (L.on) { L.on = false; L.tune?.pause(); hush(); controls(); } } });
