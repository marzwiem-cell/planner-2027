// Oral training: a case, ten minutes, a recording that never leaves this device.
import * as U from './util.js';
import { S, save, course } from './store.js';
import { A, on, head, toast, opts, field, ask } from './ui.js';
import { icon } from './icons.js';
import { cheer } from './words.js';
import { COURSES, byId } from './courses.js';
import { DATA, allCases, inline, loaded } from './train-data.js';
import { bell } from './views-focus.js';
const { esc } = U, LEN = 600, redraw = () => dispatchEvent(new Event('planner:draw'));
export const OUTLINE = ['Anamnèse', 'Examen clinique', 'Biologie', 'Diagnostic suspecté', 'Imagerie, endoscopie', 'Diagnostic retenu', 'Décision chirurgicale', 'Préparation à l’intervention', 'Technique opératoire', 'Suites simples, critères de sortie', 'Complications non spécifiques, puis spécifiques : prévention et prise en charge', 'Toute pièce adressée en anatomopathologie', 'Revue en consultation'];
// Recordings have their own small database. They are too large for the planner's data and its backup file.
const DB = 'planner2027-voice';
const db = () => new Promise((ok, no) => { const r = indexedDB.open(DB, 1); r.onupgradeneeded = () => r.result.createObjectStore('rec'); r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); });
const tx = async (mode, fn) => { const d = await db(); try { return await new Promise((ok, no) => { const t = d.transaction('rec', mode), q = fn(t.objectStore('rec')); t.oncomplete = () => ok(q?.result); t.onerror = t.onabort = () => no(t.error); }); } finally { d.close(); } };
export const clearVoices = () => tx('readwrite', s => s.clear()).catch(() => {});
let st = null;             // { stage: 'ready' | 'run', c, since, rec, chunks, stream }
let view = '', url = '', have = null, pick = '', fold = true;
export const busy = () => st?.stage === 'run';
const log = () => S.train.oral, item = id => allCases().find(c => c.id === id);
const clock = s => `${Math.floor(Math.max(0, s) / 60)}:${String(Math.max(0, Math.floor(s)) % 60).padStart(2, '0')}`;
// Surprise: a case from a course already started if there is one, among those practised least.
function draw1() {
  const l = allCases(), known = l.filter(c => course(c.course).status !== 'new'), pool = (known.length > 2 ? known : l).filter(c => c.id !== st?.c.id), n = c => log().filter(x => x.c === c.id).length, low = Math.min(...pool.map(n)), best = pool.filter(c => n(c) === low);
  return best[Math.floor(Math.random() * best.length)];
}
const outline = (ticks, id) => `<ol class="outl" lang="fr">${OUTLINE.map((x, i) => `<li>${id ? `<button class="pt2" aria-pressed="${ticks.includes(i)}" ${A('oral-tick', id + ',' + i)}><i>${icon('check')}</i><span>${x}</span></button>` : x}</li>`).join('')}</ol>`;
export function oralPage() {
  if (st?.stage === 'run') { const left = LEN - (Date.now() - st.since) / 1000; return `<div class="tfull"><div class="row sp"><span class="soft sm">${st.rec ? '<i class="recd"></i>Recording on this phone' : 'No recording'}</span><button class="lk" ${A('oral-fold')}>${fold ? 'Show my outline' : 'Hide my outline'}</button></div><p class="num tbig" id="otime" role="timer">${clock(left)}</p><article class="tcase" lang="fr"><p>${inline(st.c.q)}</p></article>${fold ? '' : outline([])}<button class="btn" ${A('oral-end')}>I have finished</button><button class="lk" style="justify-content:center;color:var(--soft)" ${A('oral-drop')}>Stop and keep nothing</button></div>`; }
  if (st) return `<button class="lk" ${A('oral-back')}>${icon('left')}Oral training</button><section class="card paper" lang="fr"><h1 class="pk">Cas clinique, à développer en 10 minutes</h1><p class="vig">${inline(st.c.q)}</p></section><div class="stack" style="margin-top:16px;max-width:760px"><p class="soft">Read it once, breathe, then speak as if the jury were in front of you.</p><div class="row wrap"><button class="btn" ${A('oral-start', 'rec')}>${mic}Record and begin</button><button class="btn o" ${A('oral-start', '')}>Begin without recording</button><button class="lk" ${A('oral-new')}>Another case</button></div></div>`;
  const e = view && log().find(x => x.id === view); if (e) return after(e);
  const l = log().slice().reverse();
  return `<a class="lk" href="#study">${icon('left')}Study</a>` + head('Oral training', 'A case, ten minutes, your outline. Listen to yourself afterwards.') + `<div class="g half"><section class="card stack gild"><h2>A new case</h2><p class="soft">The title stays hidden, so you have to find the diagnosis yourself.</p><button class="btn" ${A('oral-new')} ${allCases().length ? '' : 'disabled'}>Surprise me</button>${field('Or choose a course', `<select id="opick" data-i="opick">${opts([['', 'Choose'], ...COURSES.filter(c => DATA[c.id]?.cases.length).map(c => [c.id, c.title])], '')}</select>`)}<p class="soft sm">Recordings stay on this phone. They are not sent anywhere and are not part of the backup file.</p></section>
  <section class="card"><div class="ch"><h2>Your outline</h2></div>${outline([])}</section>
  <section class="card"><div class="ch"><h2>Past orals</h2></div>${l.map(x => `<div class="task" style="grid-template-columns:1fr auto"><button class="t" style="text-align:left" ${A('oral-open', x.id)}><span lang="fr">${esc(byId[item(x.c)?.course || x.c.split('/')[0]]?.title || 'Case')}</span><span class="m">${U.short(x.date)}, ${clock(x.sec)}${x.steps.length ? `, ${x.steps.length} of ${OUTLINE.length} steps` : ''}${x.rec ? ', recorded' : ''}</span></button><button class="ib" ${A('oral-del', x.id)} aria-label="Delete this oral">${icon('trash')}</button></div>`).join('') || '<p class="soft">Your first one will appear here.</p>'}</section></div>`;
}
function after(e) {
  const c = item(e.c);
  if (e.rec && have !== e.id) load(e.id);
  return `<button class="lk" ${A('oral-back')}>${icon('left')}Oral training</button>` + head(`<span lang="fr">${esc(byId[e.c.split('/')[0]]?.title)}</span>`, `${U.short(e.date)}, ${clock(e.sec)} spoken.`) +
  `<div class="g half"><div class="stack">${e.rec ? `<section class="card"><div class="ch"><h2>Your recording</h2></div>${have === e.id ? url ? `<audio id="oaud" controls src="${url}" style="width:100%"></audio><button class="lk" ${A('oral-delrec', e.id)}>${icon('trash')}Delete the recording only</button>` : '<p class="soft">This recording is not on this device.</p>' : '<p class="soft">Opening it.</p>'}</section>` : ''}<section class="card"><div class="ch"><h2>What did you cover?</h2><span class="soft sm">${e.steps.length} of ${OUTLINE.length}</span></div>${outline(e.steps, e.id)}</section></div>
  <section class="card" lang="fr"><p class="pk" style="text-align:left">Cas clinique</p><p class="vig" style="text-align:left;margin-bottom:14px">${c ? inline(c.q) : ''}</p><h2>Réponse proposée</h2><div class="md">${c ? c.a.map(x => `<p>${inline(x)}</p>`).join('') : ''}</div><a class="lk" lang="en" href="#course-${e.c.split('/')[0]}">${icon('study')}Open the course, with its sources</a><p class="soft sm" lang="en" style="margin-top:8px">The patient and the findings are invented for training.</p></section></div>`;
}
async function load(id) { have = id; if (url) URL.revokeObjectURL(url); url = ''; try { const b = await tx('readonly', s => s.get(id)); if (b) url = URL.createObjectURL(b); } catch { /* shown as not on this device */ } if (view === id) redraw(); }
// Recordings made by the browser do not carry their length; asking for the end once makes the slider work.
export function afterDraw() { const a = document.getElementById('oaud'); if (a && !a.dataset.ok) { a.dataset.ok = 1; a.addEventListener('loadedmetadata', () => { if (a.duration === Infinity) { a.addEventListener('timeupdate', () => { a.currentTime = 0; }, { once: true }); a.currentTime = 1e7; } }, { once: true }); } }
export const mic = '<svg class="i" viewBox="0 0 24 24" aria-hidden="true"><rect x="9" y="3.5" width="6" height="11" rx="3"/><path d="M5.5 11.5a6.5 6.5 0 0 0 13 0M12 18v3M9 21h6"/></svg>';
on('oral-new', () => { const c = draw1(); if (c) st = { stage: 'ready', c }; view = ''; scrollTo(0, 0); });
on('oral-back', () => { st = null; view = ''; });
on('oral-fold', () => { fold = !fold; });
on('oral-open', id => { view = id; scrollTo(0, 0); });
let lock = null; const awake = async w => { try { if (w) lock = await navigator.wakeLock?.request('screen'); else { await lock?.release(); lock = null; } } catch { lock = null; } };
on('oral-start', async how => {
  let rec = null, stream = null; const chunks = [], c = st.c;
  if (how) {
    try {
      stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      rec = new MediaRecorder(stream, { audioBitsPerSecond: 32000 }); rec.ondataavailable = e => e.data.size && chunks.push(e.data); rec.start(5000);
    } catch { stream?.getTracks().forEach(t => t.stop()); toast('The microphone is not available. Allow it for this app, or begin without recording.'); return; }
  }
  bell(true); st = { stage: 'run', c, since: Date.now(), rec, chunks, stream, warned: 0 }; clearInterval(beat); beat = setInterval(tick, 500); fold = true; awake(true); scrollTo(0, 0);
});
const stopRec = async s => { awake(false); if (s.rec && s.rec.state !== 'inactive') await new Promise(ok => { s.rec.onstop = ok; s.rec.stop(); }); s.stream?.getTracks().forEach(t => t.stop()); return s.chunks.length ? new Blob(s.chunks, { type: s.rec.mimeType || 'audio/webm' }) : null; };
async function end() {
  const s = st; if (s?.stage !== 'run') return; st = null; const sec = Math.min(LEN + 20, Math.round((Date.now() - s.since) / 1000)), blob = await stopRec(s), id = U.uid(); let kept = false;
  if (blob) try { await tx('readwrite', x => x.put(blob, id)); kept = true; } catch { toast('There was no room to keep the recording.'); }
  log().push({ id, c: s.c.id, date: U.today(), sec, steps: [], rec: kept }); save(); view = id; have = null; scrollTo(0, 0); if (kept || !blob) cheer('hard'); redraw();
}
on('oral-end', async () => { await end(); });
on('oral-drop', async () => { const s = st; st = null; await stopRec(s); });
on('oral-tick', a => { const [id, i] = a.split(','), e = log().find(x => x.id === id); if (!e) return; e.steps = e.steps.includes(+i) ? e.steps.filter(x => x !== +i) : [...e.steps, +i]; save(); });
const forget = id => tx('readwrite', s => s.delete(id)).catch(() => {});
on('oral-delrec', id => ask('Delete the recording?', 'Your ticks and the case stay. The sound cannot be brought back.', 'Delete', () => { forget(id); const e = log().find(x => x.id === id); if (e) e.rec = false; have = null; save(); }));
on('oral-del', id => ask('Delete this oral?', 'The recording and your ticks are removed from this phone.', 'Delete', () => { forget(id); S.train.oral = log().filter(x => x.id !== id); save(); }));
export const inputs = { opick: (_, v) => { const l = DATA[v]?.cases; if (!l?.length) return false; const n = c => log().filter(x => x.c === c.id).length; st = { stage: 'ready', c: [...l].sort((a, b) => n(a) - n(b))[0] }; view = ''; scrollTo(0, 0); } };
let beat = null;
function tick() {
  if (st?.stage !== 'run') { clearInterval(beat); beat = null; return; } const left = LEN - (Date.now() - st.since) / 1000, e = document.getElementById('otime'); if (e) e.textContent = clock(left);
  if (left <= 60 && st.warned < 1) { st.warned = 1; navigator.vibrate?.(120); toast('One minute left.'); }
  if (left <= 0 && st.warned < 2) { st.warned = 2; bell(); toast('Ten minutes. Finish your sentence.'); }
  if (left <= -20) end();
}
