// The dance studio: choose a style and a song, follow the coach on the beat, learn the moves.
import * as U from './util.js';
import { S, save, day, editDay, removed } from './store.js';
import { icon } from './icons.js';
import { A, on, head, field, sheet, toast } from './ui.js';
import * as M from './dance-moves.js';
import * as C from './dance-coach.js';
import * as K from './dance-core.js';
import * as B from './dance-beat.js';
import * as Me from './dance-media.js';
import * as Db from './dance-db.js';
import * as So from './sound.js';
import * as Au from './lib-audio.js';
import { still } from './alive.js';
import * as Ca from './camille.js';
import { session } from './camille-class.js';
const { esc } = U, $ = id => document.getElementById(id), D = () => S.dance, redraw = () => dispatchEvent(new Event('planner:draw'));
// Her place on a page. If this browser cannot show her in 3D, the simple drawn dancer takes over.
let her = null, drawn = false;
const stand = (host, a, b, w, o = {}) => {
  if (her) { if (her.canvas.parentNode !== host) host.replaceChildren(her.canvas); her.draw(a ? C.moment(a, b, w) : C.waiting(o.t), o); return; }
  if (drawn) { let cv = host.querySelector('canvas'); if (!cv) host.replaceChildren(cv = document.createElement('canvas')); const x = a || { id: 'march', u: 0 }, p = M.pose(x.id, x.u); M.paint(cv, b && w > 0 ? M.blend(p, M.pose(b.id, b.u), smooth(Math.min(1, w))) : p, { board: o.board, count: o.count ?? -1 }); return; }
  C.coach().then(x => { her = x; }, () => { drawn = true; });
};
const ring = u => { const f = u % 1; return Math.min(1, f * 2.2); };
const calm = () => still() || matchMedia('(prefers-reduced-motion:reduce)').matches;
const styles = () => `<div class="seg dstyle" role="group" aria-label="Style">${Object.entries(M.STYLES).map(([k, s]) => `<button class="chip" aria-pressed="${D().style === k}" ${A('dc-style', k)}>${s.n}</button>`).join('')}</div>`;
on('dc-style', k => { D().style = k; learn.id = ''; save(); });
// ---- The studio's front page
const row = (s, own) => { const b = K.beatOf(D(), s)?.bpm || s.bpm; return `<div class="dsong"><a class="dplayb" href="#dance-play-${s.id}" aria-label="Dance to ${esc(s.name)}">${icon('play')}</a><a class="t" href="#dance-play-${s.id}" tabindex="-1" aria-hidden="true"><b>${esc(s.name)}</b><span>${esc(s.by || (s.kind === 'file' ? 'From this phone' : s.kind === 'yt' ? 'YouTube' : ''))}</span></a><small>${K.pace(b)}</small>${own ? `<button class="ib" ${A('dc-edit', s.id)} aria-label="Edit ${esc(s.name)}">${icon('edit')}</button>` : ''}</div>`; };
let mood = K.MOODS[0][0], lastAny = '';
on('dc-mood', k => { mood = k; });
on('dc-any', () => { const l = K.FAMOUS.filter(s => s.id !== lastAny), s = l[Math.floor(Math.random() * l.length)]; lastAny = s.id; mood = s.mood; location.hash = `#dance-play-${s.id}`; return false; });
let tab = 'camille'; on('dc-tab', k => { tab = k; });
const tabs = () => `<div class="seg ctabs" role="group" aria-label="What to do">${[['camille', 'A session with Camille'], ['songs', 'Dance to a song']].map(([k, n]) => `<button class="chip" aria-pressed="${tab === k}" ${A('dc-tab', k)}>${n}</button>`).join('')}</div>`;
function studio() {
  const st = M.STYLES[D().style], w = K.week(day, U.today()), songs = tab === 'songs';
  const hero = `<div class="chero"><div class="dfig" data-dance="${songs ? 'hub' : 'camille'}" role="img" aria-label="${songs ? `Camille shows a few steps of ${st.n}` : 'Camille in her atelier, beside the barre and the mirror'}"><p class="soft">Camille is on her way…</p></div><div class="cname"><h1>The atelier</h1><p>with Camille, your dance mentor</p></div></div>${tabs()}`;
  if (!songs) return `<div class="catelier">${hero}<div class="stack">${Ca.welcome()}</div></div>`;
  return `<div class="catelier">${hero}<div class="stack">
  <section class="card"><h2>What do you feel like?</h2><div style="margin:14px 0 10px">${styles()}</div><p class="soft">${st.p}${st.board ? ' No board? Do the same steps on the flat floor.' : ''}</p><a class="lk" href="#dance-learn">${icon('care')}Learn the moves slowly first</a></section>
  <section class="card"><div class="ch"><h2>Famous songs</h2><button class="lk" ${A('dc-any')}>${icon('dice')}Surprise me</button></div><div class="jump dmood" role="group" aria-label="Mood">${K.MOODS.map(([k, n]) => `<button class="chip" aria-pressed="${k === mood}" ${A('dc-mood', k)}>${n}</button>`).join('')}</div><p class="soft sm" style="margin:4px 0 8px">${K.MOODS.find(m => m[0] === mood)[2]}</p>${K.FAMOUS.filter(s => s.mood === mood).map(s => row(s)).join('')}<p class="soft sm" style="margin-top:12px">Played through YouTube.</p></section>
  <section class="card"><div class="ch"><h2>My songs</h2><button class="lk" ${A('dc-add')}>${icon('plus')}Add a song</button></div>${D().own.length ? D().own.map(s => row(s, 1)).join('') : '<p class="soft">Any song you like: a YouTube link, or a music file from your phone.</p>'}</section>
  <section class="card"><div class="ch"><h2>Without internet</h2></div>${K.OURS.map(s => row(s)).join('')}</section>
  ${w ? `<p class="soft" style="text-align:center">${U.hm(w)} of dancing in the last seven days</p>` : ''}
  <p class="soft sm">Wear shoes that hold, keep water close, and leave out any step that hurts. Stop if you feel dizzy or have pain in the chest. ${st.board ? 'The board should be low, 10 to 15 cm, and must not slide.' : ''}</p></div></div>`;
}
export const danceCard = d => { const m = K.danced(day(d)); return `<div class="ch"><h2>Dance studio</h2>${icon('dance')}</div><div class="csay" style="margin-top:12px">${Ca.portrait()}<p class="soft">${m ? `${U.hm(m)} of dancing ${d === U.today() ? 'today' : 'that day'}. Camille noted it.` : 'Camille is in the atelier. A short session with her, or a song you love.'}</p></div><a class="btn s" style="margin-top:14px" href="#dance">${icon('play')}Open the studio</a>`; };
// ---- Adding songs
const songForm = s => field('Name', `<input name="n" maxlength="80" value="${esc(s?.name || '')}" placeholder="Filled in by itself if left empty">`);
on('dc-add', () => { sheet('Add a song', '<p class="soft">From YouTube, or from the music files on your phone.</p>', null, { extra: `<button type="button" class="btn" ${A('dc-link')}>Paste a YouTube link</button><button type="button" class="btn o" ${A('dc-file')}>Choose a music file</button>` }); return false; });
on('dc-link', () => { sheet('A song from YouTube', field('Link', '<input name="u" required inputmode="url" autocomplete="off" placeholder="https://youtu.be/…">') + '<p class="soft sm">For a still picture instead of a clip, look for the song with the word “audio”.</p>' + songForm() + field('Tempo in beats per minute, if you know it', '<input name="b" type="number" inputmode="numeric" min="50" max="220">'), f => {
  const vid = K.videoId(f.u); if (!vid) return 'This does not look like a link to a YouTube video. In YouTube, use Share, then Copy link.'; if (D().own.some(s => s.vid === vid)) return 'This song is already in your list.';
  D().own.unshift({ id: 'o' + U.uid(), name: f.n.trim() || 'My song', by: '', kind: 'yt', vid, bpm: +f.b >= 50 && +f.b <= 220 ? +f.b : 0 }); save(); toast('Song added'); }); return false; });
on('dc-file', () => { const i = document.createElement('input'); i.type = 'file'; i.accept = 'audio/*,.mp3,.m4a,.ogg,.opus,.wav,.flac'; i.onchange = () => i.files[0] && take(i.files[0]); i.click(); return false; });
async function take(f) {
  const d = sheet('Listening for the beat', '<p class="soft" role="status">The planner is finding the tempo of your song. This stays on your phone and takes a few seconds.</p>', null), id = 'o' + U.uid(); let r = null, pcm;
  try { pcm = await new OfflineAudioContext(1, 1, 22050).decodeAudioData(await f.arrayBuffer()); } catch { sheet('This file cannot be played', '<p>The browser could not open it as music. An MP3 or M4A file usually works. Songs saved inside Spotify, Anghami or YouTube are locked to those apps.</p>', null); return; }
  if (pcm.duration < 30) { sheet('This is very short', '<p>Choose a song of at least 30 seconds.</p>', null); return; }
  try { const a = pcm.getChannelData(0); let mono = a; if (pcm.numberOfChannels > 1) { const b = pcm.getChannelData(1); mono = a.map((x, i) => (x + b[i]) / 2); } r = await B.detect(mono.length > 22050 * 420 ? mono.subarray(0, 22050 * 420) : mono, 22050); } catch { r = null; }
  try { await Db.put(id, new Blob([f], { type: f.type || 'audio/mpeg' })); } catch { sheet('There is no room for this song', '<p>The phone’s storage for the planner is full, so the song was not kept.</p>', null); return; }
  const sure = r && r.sure > 4.5; D().own.unshift({ id, name: f.name.replace(/\.[^.]+$/, '').replace(/_/g, ' ').slice(0, 80) || 'My song', by: '', kind: 'file', bpm: sure ? r.bpm : 0 }); if (sure) D().beat[id] = { bpm: r.bpm, t0: r.t0 }; save(); if (d.open) d.close(); redraw(); toast(sure ? `Added, ${Math.round(r.bpm)} beats a minute` : 'Added. You will tap its beat the first time.');
}
on('dc-edit', id => { const s = K.find(D(), id); if (!s) return; sheet('Edit song', songForm(s), f => { if (f.n.trim()) s.name = f.n.trim(); save(); }, { extra: `<button type="button" class="btn q" ${A('dc-del', id)}>Remove</button>` }); return false; });
on('dc-del', id => { const i = D().own.findIndex(s => s.id === id); if (i < 0) return; const [s] = D().own.splice(i, 1), b = D().beat[id]; delete D().beat[id]; save(); $('dlg').close(); const t = setTimeout(() => s.kind === 'file' && Db.drop(id), 7000); toast('Song removed', () => { clearTimeout(t); D().own.splice(i, 0, s); if (b) D().beat[id] = b; save(); redraw(); }); });
// ---- Learning the moves, slowly and without music
const learn = { id: '', slow: true, run: null, view: 'front' }, SIDES = { front: ['Facing you', 0], side: ['From the side', 1.25], back: ['From behind', Math.PI] };
const list = () => { const s = M.STYLES[D().style]; return [...new Set([...s.warm, ...s.main, s.cool])]; };
function learnPage() {
  const l = list(), id = l.includes(learn.id) ? learn.id : learn.id = l[0], m = M.MOVES[id], run = learn.run ?? !calm();
  return `<a class="lk" href="#dance">${icon('left')}Dance studio</a>` + head('Learn the moves', 'Follow her as you would a mirror: she moves to the same side of the room as you.') + `<div class="stack dlearn">${styles()}<div class="jump" role="group" aria-label="Moves">${l.map(k => `<button class="chip" aria-pressed="${k === id}" ${A('dc-move', k)}>${M.MOVES[k].n}</button>`).join('')}</div>
  <section class="card"><h2>${m.n}</h2><p style="margin:8px 0 4px">${m.how}</p><div class="dfig tall" data-dance="learn" role="img" aria-label="${esc(m.n)}. ${esc(m.how)}"><p class="soft">Camille is on her way…</p></div>${dots(M.keys(id).length > 4 ? 8 : 4)}<div class="row wrap" style="margin-top:14px"><button class="btn s o" ${A('dc-run')}>${icon(run ? 'pause' : 'play')}${run ? 'Pause' : 'Show me'}</button><button class="btn s o" aria-pressed="${learn.slow}" ${A('dc-slow')}>Slowly</button></div><div class="jump" role="group" aria-label="See her" style="margin-top:12px">${Object.entries(SIDES).map(([k, x]) => `<button class="chip" aria-pressed="${learn.view === k}" ${A('dc-side', k)}>${x[0]}</button>`).join('')}</div></section></div>`;
}
const dots = n => `<div class="ddots" aria-hidden="true">${Array.from({ length: n }, (_, i) => `<i>${i + 1}</i>`).join('')}</div>`;
on('dc-move', k => { learn.id = k; learn.run = true; }); on('dc-side', k => { learn.view = k; }); on('dc-slow', () => { learn.slow = !learn.slow; }); on('dc-run', () => { learn.run = !(learn.run ?? !calm()); });
const lit = (box, c) => { const l = box?.children; if (l && box.dataset.c !== `${c}`) { box.dataset.c = c; for (let i = 0; i < l.length; i++) l[i].classList.toggle('on', i === c); } };
// One drawing loop for whichever dancer is on the page. It ends by itself when the page changes.
let loopId = 0, seen = 0;
function figure(cv) {
  const me = ++loopId, kind = cv.dataset.dance; let u = 0, prev = 0, settled = 0, touched = performance.now(); const s = M.STYLES[D().style], show = [...s.warm, ...s.main.slice(0, 4)], wake = () => { touched = performance.now(); };
  if (kind === 'hub') addEventListener('pointerdown', wake, { passive: true });
  let yaw = seen, ready = false;
  const one = t => { const o = { t: t / 1000, count: u % 1, beat: ring(u) };
    if (kind === 'learn') { const m = M.MOVES[learn.id], to = SIDES[learn.view][1]; yaw = seen = Math.abs(to - yaw) < .01 || calm() ? to : yaw + (to - yaw) * .09; stand(cv, { id: learn.id, u, mir: yaw < 1.6 }, null, 0, { ...o, yaw, board: m.board }); lit(cv.parentElement.querySelector('.ddots'), Math.floor(u) % (M.keys(learn.id).length > 4 ? 8 : 4)); }
    else { const i = Math.floor(u / 8) % show.length, l = u % 8, a = show[i], b = show[(i + 1) % show.length], turn = .75 * Math.sin(u * Math.PI / 16); stand(cv, { id: a, u: l, mir: true }, { id: b, u: l - 8, mir: true }, l - 7, { ...o, board: s.board, yaw: s.board ? 0 : turn, cam: s.board ? -turn * .7 : 0 }); } };
  const tick = t => { if (me !== loopId || !cv.isConnected) { removeEventListener('pointerdown', wake); return; } const dt = prev ? Math.min(.1, (t - prev) / 1000) : 0; prev = t;
    const go = kind === 'learn' ? learn.run ?? !calm() : !calm() && t - touched < 6e4; if (go) u += dt * (kind === 'learn' ? learn.slow ? 1.05 : 1.9 : 1.75); const swing = kind === 'learn' && Math.abs(yaw - SIDES[learn.view][1]) > .001; if (go || swing || !ready) { one(t); ready = !!(her || drawn) && cv.querySelector('canvas') && ++settled > 2; } requestAnimationFrame(tick); };
  requestAnimationFrame(tick); addEventListener('resize', function r() { if (me !== loopId) removeEventListener('resize', r); else settled = 0, ready = false; });
}
const smooth = t => t * t * (3 - 2 * t);
// ---- Dancing
let P = null;   // the song being danced: { id, s, media, beat, taps, ... }
const isSong = id => !!id?.startsWith('play-') && !!K.find(D(), id.slice(5));
export const isPlay = id => isSong(id) || Ca.isGo(id);
export const holds = id => !!P && `play-${P.id}` === id && !!$('dplay') || Ca.holds(id);
export const busy = () => !!P || Ca.busy();
const WHY = c => c === 'offline' ? ['No connection', 'Famous songs need the internet. The studio’s own tunes and your music files play without it.'] : c === 'late' ? ['YouTube is not answering', 'The connection may be slow. Try again in a moment, or dance to a tune that needs no internet.'] : c === 101 || c === 150 || c === 153 ? ['This song cannot play here', 'YouTube or the artist does not allow this video inside other apps, or not in your country. Another video of the same song often works.'] : c === 100 || c === 2 ? ['This video is gone', 'It was removed from YouTube, or the link is not right.'] : c === 'gone' ? ['The music file is not on this phone', 'Music files stay on the phone where they were added. Remove this song and add the file again.'] : ['This song did not start', 'Something went wrong while playing it. You can try again or choose another.'];
function playPage(id) {
  tab = 'songs';
  const s = K.find(D(), id), st = M.STYLES[D().style];
  if (s.kind === 'yt' && !D().ok) return `<div class="dask"><a class="ib" href="#dance" aria-label="Back to the studio">${icon('close')}</a><section class="card stack"><h2>Songs come from YouTube</h2><p>The famous songs are not inside the planner. They play in YouTube’s own small player, in a corner of the dancing page. YouTube does not allow hiding it, so most songs here show only a still album cover instead of a clip.</p><p>When you open one, YouTube sees that this device is playing that song, and may show an advert or keep its own cookies. It also sees your planner’s web address, but nothing you write in the planner.</p><p class="soft">It is free, needs no account, and uses your internet connection as any video does.</p><div class="row wrap"><button class="btn" ${A('dc-ok')}>Play with YouTube</button><a class="btn o" href="#dance">Not now</a></div></section></div>`;
  return `<div class="dplay ${s.kind === 'yt' ? 'yt' : ''}" id="dplay"><header class="row"><a class="ib" href="#dance" aria-label="Leave the song">${icon('close')}</a><div class="grow"><b>${esc(s.name)}</b><span class="soft sm">${st.n}</span></div><button class="chip" id="dhalf" aria-pressed="false" ${A('dc-half')}>Half speed</button></header>
  <div class="dstage"><div id="dcv" class="dfig" role="img" aria-label="Camille shows each move on the beat"><p class="soft">Camille is on her way…</p></div><div class="dcue"><h1 id="dmove" aria-live="polite"></h1><p id="dnext"></p>${dots(8)}</div></div>
  <footer>${s.kind === 'yt' ? '<div class="dyt" id="dyt"></div>' : ''}<div id="dfoot"></div></footer></div>`;
}
on('dc-ok', () => { D().ok = true; save(); });
const foot = h => { const f = $('dfoot'); if (f && P.foot !== h) { P.foot = h; f.innerHTML = h; const pad = $('dpad'); if (pad) { pad.onpointerdown = e => { e.preventDefault(); tap(e.timeStamp); }; pad.onclick = e => { if (!e.detail) tap(e.timeStamp); }; } } };
const VIEW = { mix: 'She turns', front: 'Facing you', back: 'From behind' };
on('dc-view', () => { const k = Object.keys(VIEW); D().view = k[(k.indexOf(D().view) + 1) % 3]; save(); controls(); return false; });
const need = () => P.s.bpm && P.mode !== 'free' ? 8 : 24;
function controls() {
  if (!P) return; if (P.done) return foot(done());
  if (P.err !== undefined) { const [a, b] = WHY(P.err); return foot(`<div class="dmsg" role="alert"><b>${a}</b><p>${b}</p><div class="row wrap"><button class="btn s" ${A('dc-retry')}>Try again</button><a class="btn s o" href="#dance">Another song</a></div></div>`); }
  const play = `<button class="btn ${P.on ? 'o' : ''}" ${A('dc-toggle')} ${P.ready ? '' : 'disabled'}>${icon(P.on ? 'pause' : 'play')}${P.ready ? P.on ? 'Pause' : 'Play' : 'Getting ready'}</button>`;
  if (P.mode) return foot(`<div class="dtap"><p>${P.uneven ? '<b>Almost.</b> Those taps were a little uneven. Try once more, on the drum.' : P.on ? P.mode === 'free' || !P.s.bpm ? 'Tap on every beat, as if you were clapping, for about fifteen seconds.' : 'Tap on every beat, as if you were clapping. Once is enough, the planner remembers.' : '<b>Teach her the beat.</b> Start the song, listen, then tap along.'}</p>${P.on ? `<button class="dpad" id="dpad"><b>Tap</b><span id="dn">${P.taps.length} of ${need()}</span></button>` : play}<button class="lk" ${A(P.beat ? 'dc-keep' : 'dc-skip')}>${P.beat ? 'Keep the beat as it was' : P.s.bpm ? 'Skip, just dance' : 'Skip, I will follow roughly'}</button></div>`);
  foot(`<div class="row dctl">${play}${P.s.kind === 'tune' ? '' : `<button class="btn o" ${A('dc-tap')}>Off the beat?</button>`}<button class="btn o dv" ${A('dc-view')} aria-label="How she stands: ${VIEW[D().view]}">${icon('eye')}${VIEW[D().view]}</button></div>`);
}
const PRAISE = ['Beautiful. You moved, and that counts.', 'That was lovely. Drink some water.', 'Your heart thanks you, and so do your shoulders.', 'One song, and the day already feels lighter.', 'You danced. Nothing to add.'];
const done = () => { const m = mins(), d = U.today(), w = !removed('walk', d) && !day(d).walkRest; return `<div class="dmsg"><b class="num">${m ? U.hm(m) + ' of dancing' : 'The song is over'}</b><p>${PRAISE[Math.floor(Date.now() / 6e4) % PRAISE.length]}</p><div class="row wrap"><button class="btn s" ${A('dc-again')}>Dance again</button><a class="btn s o" href="#dance">Another song</a>${m && w ? P.walked ? `<span class="soft sm">Added to your walking minutes</span>` : `<button class="btn s o" ${A('dc-walk', m)}>Count it as walking</button>` : ''}</div></div>`; };
const mins = () => P.ms >= 45e3 ? Math.max(1, Math.round(P.ms / 6e4)) : 0;
// Dancing time is written once, when the song ends or the page is left.
function note() { const m = P && !P.noted ? mins() : 0; if (m) { editDay(U.today(), x => { (x.dance ??= []).push({ m, s: P.s.name, y: D().style, t: U.nowTime() }); }); P.noted = true; } return m; }
on('dc-walk', m => { if (P.walked) return false; P.walked = true; editDay(U.today(), x => x.walks.push({ m: +m, t: U.nowTime() })); controls(); return false; });
on('dc-toggle', () => { P.on ? P.media.pause() : P.media.play(); return false; });
on('dc-again', () => { P.done = false; P.noted = false; P.walked = false; P.ms = 0; P.media.again(); controls(); return false; });
on('dc-retry', () => { const id = P.id; leave(); start(id); return false; });
on('dc-tap', () => { P.mode = 'fix'; P.taps = []; P.uneven = false; controls(); return false; });
on('dc-keep', () => { P.mode = ''; controls(); return false; });
on('dc-skip', () => { P.beat = { bpm: P.s.bpm || 110, t0: P.media.now() }; P.mode = ''; P.plan = null; controls(); return false; });   // not saved, so she asks again next time
on('dc-half', () => { P.half = !P.half; P.plan = null; $('dhalf').setAttribute('aria-pressed', P.half); return false; });
function tap(ms) {
  if (!P?.on || !P.mode) return; const t = P.media.now(ms), l = P.taps; if (l.length && (t - l.at(-1) > 2.5 || t < l.at(-1))) l.length = 0; if (l.length && t - l.at(-1) < .15) return; l.push(t); P.uneven = false;
  const n = need(), e = $('dn'), pad = $('dpad'); if (e) e.textContent = `${l.length} of ${n}`; pad?.classList.remove('hit'); void pad?.offsetWidth; pad?.classList.add('hit'); navigator.vibrate?.(12);
  if (l.length < n) return; const r = B.fitTaps(l, P.beat?.bpm || P.s.bpm || 0); l.length = 0;
  if (!r) { P.uneven = true; if (P.mode === 'fix') P.mode = 'free'; else if (P.s.bpm && P.tries++) P.mode = 'free'; controls(); return; }
  P.beat = P.beat && P.saved ? B.refine(P.beat, r) : r; P.saved = true; D().beat[P.id] = { ...P.beat, ...(P.s.kind === 'yt' ? { v: P.s.vid } : {}) }; if (P.s.id[0] === 'o' && !P.s.bpm && D().own.includes(P.s)) P.s.bpm = P.beat.bpm; save(); P.mode = ''; P.plan = null; controls(); toast('On the beat. She will remember this song.');
}
async function start(id) {
  const s = K.find(D(), id), me = P = { id, s, on: false, ready: false, beat: K.beatOf(D(), s), taps: [], tries: 0, ms: 0, half: false, mode: '', foot: '' }; P.saved = !!P.beat; if (!P.beat) P.mode = 'learn'; if ((P.beat?.bpm || s.bpm) >= 150) { P.half = true; $('dhalf').setAttribute('aria-pressed', 'true'); }
  So.stop(.6); Au.pause(); controls(); stage($('dcv'), me);
  const tell = (k, x) => { if (P !== me) return;
    if (k === 'title') { if (s.name === 'My song' && s.kind === 'yt') { s.name = x.slice(0, 80); save(); const b = document.querySelector('#dplay header b'); if (b) b.textContent = s.name; } return; }
    if (k === 'ready') P.ready = true; else if (k === 'playing') { P.on = P.ready = true; P.done = false; delete P.err; lock(true); } else if (k === 'paused' || k === 'wait') { P.on = false; P.taps.length = 0; if (k === 'paused') lock(false); } else if (k === 'ended') { P.on = false; P.done = true; note(); lock(false); } else if (k === 'error') { P.on = false; P.err = x; }
    controls(); };
  if (s.kind === 'yt') { if (!navigator.onLine) return tell('error', 'offline'); P.media = Me.youtube($('dyt'), s.vid, tell); }
  else if (s.kind === 'tune') P.media = Me.tune(id, tell);
  else { const b = await Db.get(id); if (P !== me) return; if (!b) return tell('error', 'gone'); P.media = Me.file(b, tell); }
}
export function leave() { Ca.leave(); if (!P) return; const m = note(), p = P; P = null; p.media?.close(); lock(false); if (m) toast(`${U.hm(m)} of dancing, noted`); }
let wl = null; const lock = async v => { try { if (v) { if (!wl || wl.released) wl = await navigator.wakeLock?.request('screen'); if (!P) lock(false); } else { const w = wl; wl = null; await w?.release(); } } catch { /* the screen may dim, nothing else changes */ } };
document.addEventListener('visibilitychange', () => { if (!P) return; if (document.visibilityState === 'visible') { if (P.on) lock(true); } else if (P.s.kind !== 'yt') P.media?.pause(); });
// Where in the dance a moment of the song is.
function plan() {
  const { bpm, t0 } = P.beat, step = 60 / bpm * (P.half ? 2 : 1), dur = P.media.dur(), o = t0 - Math.floor(t0 / (step * 8)) * step * 8, n = Math.max(1, Math.floor((dur - o) / (step * M.BLOCK))) || 12; return { step, o, dur, list: M.order(D().style, n) };
}
function stage(host, me) {
  let prev = 0, name = '', next = ''; const board = M.STYLES[D().style].board, title = $('dmove'), sub = $('dnext'), dd = document.querySelector('#dplay .ddots');
  const say = (a, b) => { if (a !== name) { name = a; title.textContent = a; } if (b !== next) { next = b; sub.textContent = b; } };
  const tick = t => {
    if (P !== me || !host.isConnected) return; requestAnimationFrame(tick); const dt = prev ? t - prev : 0; prev = t;
    const back = D().view === 'back', o = { t: t / 1000, board, yaw: back ? Math.PI : 0 };
    if (!P.beat || !P.media || P.mode === 'learn' || P.done) { stand(host, null, null, 0, o); say(P.done ? '' : 'Listen first', P.on ? 'Find the beat with your hand' : ''); sub.classList.remove('soon'); lit(dd, -1); return; }
    if (!P.plan || Math.abs(P.plan.dur - P.media.dur()) > 1) P.plan = plan(); if (P.on && dt < 500) P.ms += dt;
    const { step, o: from, list } = P.plan, u = Math.max(0, (P.media.now() - from) / step), k = Math.min(list.length - 1, Math.floor(u / M.BLOCK)), l = u - k * M.BLOCK, c = Math.floor(l), next = list[k + 1];
    // What she does now and on the next count: when they differ, the last count leads over.
    const at = n => { const last = k < list.length - 1 && n >= M.BLOCK, f = C.facing(D().view, last ? k + 1 : k, last ? n - M.BLOCK : n, board); return { ...f, id: f.id || (last ? next : list[k]), u: u % 32 }; }, now = at(l), a = at(c), b = at(c + 1), turn = a.id !== b.id || a.mir !== b.mir;
    stand(host, a, turn ? b : null, turn ? l - c : 0, { ...o, yaw: now.yaw, cam: now.cam || 0, count: P.on ? u % 1 : -1, beat: P.on ? ring(u) : -1 });
    const soon = next && next !== list[k] && l >= M.BLOCK - 8, cue = now.cue || (soon ? `Next: ${M.MOVES[next].n}` : ''); say(now.name || M.MOVES[list[k]].n, cue); sub.classList.toggle('soon', !!cue); lit(dd, P.on ? Math.floor(u) % 8 : -1);
  };
  requestAnimationFrame(tick);
}
// ---- What the app asks for
export const page = id => isSong(id) ? playPage(id.slice(5)) : Ca.isGo(id) ? Ca.goPage(id.slice(3)) : Ca.isClass(id) ? Ca.intro(id.slice(6)) : id === 'learn' ? learnPage() : studio();
export const title = id => isSong(id) ? K.find(D(), id.slice(5)).name : Ca.isGo(id) || Ca.isClass(id) ? session(id.replace(/^\w+-/, '')).n : id === 'learn' ? 'Learn the moves' : 'Dance studio';
export function afterDraw(id) { if (isSong(id)) { if (!P && $('dplay')) start(id.slice(5)); return; } if (Ca.isGo(id)) { if (!Ca.busy() && $('dplay')) Ca.begin(id.slice(3)); return; } const cv = document.querySelector('[data-dance]'); if (cv) ['camille', 'intro'].includes(cv.dataset.dance) ? Ca.figure(cv) : figure(cv); const on = document.querySelector('.jump [aria-pressed=true]'); if (on) on.parentElement.scrollLeft = on.offsetLeft - on.parentElement.offsetLeft - 40; }
export const wipe = () => { try { indexedDB.deleteDatabase('planner2027-dance'); } catch { /* nothing kept */ } };
