import * as U from './util.js';
import { S, save, day, editDay, PRAYERS, quranPages, quranPer } from './store.js';
import { icon } from './icons.js';
import { A, on, head, opts, toast } from './ui.js';
const { esc } = U;
// Texts are stored with the app and read from the offline copy. Nothing is sent anywhere.
const data = {}, wait = {};
const FILES = { adhkar: 'data/adhkar.json', qalun: 'data/quran/qalun.json' };
function get(k) {
  if (data[k]) return data[k];
  wait[k] ??= fetch(FILES[k]).then(r => { if (!r.ok) throw 0; return r.json(); }).then(j => { data[k] = j; }).catch(() => { data[k] = { error: true }; }).then(() => dispatchEvent(new Event('planner:draw')));
  return null;
}
const pending = (k, what) => data[k]?.error ? `<div class="note"><p><b>The ${what} could not be opened.</b> Connect to the internet once, and it will stay on this device after that.</p><button class="btn s" ${A('read-retry', k)}>Try again</button></div>` : `<p class="soft">Opening the ${what}.</p>`;
on('read-retry', k => { delete data[k]; delete wait[k]; });
const back = `<a class="lk" href="#spiritual">${icon('left')}Spiritual</a>`;
const sizes = `<div class="row gap8" role="group" aria-label="Text size"><button class="ib" ${A('read-size', -1)} aria-label="Smaller text"><span style="font-size:15px">A</span></button><button class="ib" ${A('read-size', 1)} aria-label="Larger text"><span style="font-size:23px">A</span></button></div>`;
on('read-size', n => { S.read.size = U.clamp(S.read.size + 2 * n, 20, 48); save(); });
const px = () => U.clamp(+S.read.size || 28, 20, 48);

/* Adhkar */
const WHEN = { sabah: ['Adhkar Sabah', 1, 'morning'], masaa: ['Adhkar Masaa', 2, 'evening'] };
// Five a day: three from the best known and two from the others, moving on by date. The same date always gives the same five.
const LONG = [1, 29];   // an opening formula, and one whose narration is disputed in its own source note: only in the full collection
const whole = k => data.adhkar.items.filter(i => i.when === 0 || i.when === WHEN[k][1]);
let every = false;
export function five(k, d) {
  const L = whole(k), core = data.adhkar.core.map(c => L.find(i => [c].flat().includes(i.id))), rest = L.filter(i => !core.includes(i) && i.n < 100 && !LONG.includes(i.id)), n = Math.round(Date.parse(d + 'T00:00:00Z') / 864e5) + (k === 'masaa' ? 1 : 0);
  const pick = [0, 1, 2].map(j => core[(3 * n + j) % core.length]).concat([0, 1].map(j => rest[(2 * n + j) % rest.length]));
  return L.filter(i => pick.includes(i));
}
const list = k => every ? whole(k) : five(k, U.today());
const said = (D, k, i) => Math.min(i.n, D.dhikr[k]?.[i.id] || 0);
export function adhkarPage(k) {
  const d = U.today(), D = day(d), [name, , part] = WHEN[k];
  if (!get('adhkar') || data.adhkar.error) return head(name, '', back) + pending('adhkar', 'adhkar');
  const L = list(k), done = L.filter(i => said(D, k, i) >= i.n).length;
  return head(name, every ? `The whole ${part} collection, ${L.length} remembrances.` : `Five for this ${part}. Tap a card each time you say it.`, `<div class="row">${back}${sizes}</div>`) + `<div class="reader">
  <p class="soft" role="status" style="margin-bottom:12px">${D.adhkar[k] ? 'Done for today.' : `${done} of ${L.length} complete`}</p>
  ${L.map(i => { const c = said(D, k, i), full = c >= i.n; return `<article class="dhikr ${full ? 'ok' : ''}" id="z${i.id}">${i.title ? `<h2>${esc(i.title)}</h2>` : ''}
    <button class="${i.q ? 'quran qalun' : 'ar'}" lang="ar" dir="rtl" style="font-size:${px()}px" ${A('say', `${k},${i.id}`)}>${esc(i.q || i.t).replace(/\n/g, '<br>')}</button>
    <div class="row sp"><button class="cnt" ${A('say', `${k},${i.id}`)} aria-label="${full ? 'Complete' : `Said ${c} of ${i.n}`}">${full ? icon('check') + 'Complete' : `<b class="num">${c}</b> of ${i.n}`}</button><span class="row gap8">${i.n > 9 && !full ? `<button class="lk" ${A('say-all', `${k},${i.id}`)}>Mark complete</button>` : ''}${c ? `<button class="lk" ${A('say-undo', `${k},${i.id}`)}>${icon('undo')}Restart</button>` : ''}</span></div>
    ${i.note ? `<p class="soft sm">${esc(i.note)}</p>` : ''}<details><summary>Source</summary><p lang="ar" dir="rtl">${esc(i.src)}</p></details></article>`; }).join('')}
  <button class="btn ${D.adhkar[k] ? 'o' : ''}" ${A('adhkar', d + ',' + k)}>${D.adhkar[k] ? 'Undo done for today' : 'Mark as done for today'}</button>
  <button class="lk" style="margin-top:10px" ${A('adhkar-all')}>${every ? 'Back to today\'s five' : 'See the whole collection'}</button>
  <p class="soft sm" style="margin-top:18px">Text from <a href="https://github.com/Seen-Arabic/Morning-And-Evening-Adhkar-DB" target="_blank" rel="noopener noreferrer">Hisn al-Muslim, Said al-Qahtani</a> (MIT licence). Quran verses come from the King Fahd Complex text, reading of Qalun. In a few evening lines the vowels were completed from the hadith text of the same collection and from sunnah.com.</p></div>`;
}
const put = (a, f) => { const [k, id] = a.split(','), i = list(k).find(x => x.id === +id), d = U.today(); let full = false;
  editDay(d, D => { const was = said(D, k, i); D.dhikr = { ...D.dhikr, [k]: { ...D.dhikr[k], [id]: f(was, i.n) } }; full = said(D, k, i) >= i.n && was < i.n; if (full && !D.adhkar[k] && five(k, d).every(x => said(D, k, x) >= x.n)) { D.adhkar = { ...D.adhkar, [k]: true }; toast(`${WHEN[k][0]} done`); } });
  if (full) { const n = list(k)[list(k).indexOf(i) + 1]; if (n) setTimeout(() => document.getElementById('z' + n.id)?.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion:reduce)').matches ? 'auto' : 'smooth', block: 'center' }), 60); } };
on('say', a => put(a, (c, n) => Math.min(n, c + 1))); on('say-all', a => put(a, (c, n) => n)); on('say-undo', a => put(a, () => 0));

on('adhkar-all', () => { every = !every; setTimeout(() => scrollTo(0, 0)); });
export const leaveAdhkar = () => { every = false; };

/* Quran, one printed page of the Madinah mushaf at a time */
const PAGES = 604, page = () => U.clamp(Math.round(+S.read.page) || 1, 1, PAGES);
const last = (starts, p) => starts.reduce((a, x, i) => x <= p ? i : a, 0);
export const readLink = () => `<a class="btn s" href="#quran">${icon('quran')}${S.read.page > 1 ? 'Continue at page ' + page() : 'Open the Quran'}</a>`;
export function quranPage() {
  const r = 'qalun', q = get(r), d = U.today(), D = day(d);
  if (!q || q.error) return head('Quran', '', back) + pending(r, 'Quran');
  const p = page(), su = last(q.surahs, p), jz = last(q.juz, p) + 1;
  const nav = `<div class="row sp qnav"><button class="btn o s" ${A('qgo', p + 1)} ${p === PAGES ? 'disabled' : ''}>${icon('left')}Next</button><span>Page ${p}</span><button class="btn o s" ${A('qgo', p - 1)} ${p === 1 ? 'disabled' : ''}>Previous${icon('right')}</button></div>`;
  return head('Quran', `${esc(q.names[su][1])}, juz ${jz}`, `<div class="row">${back}${sizes}</div>`) + `<div class="reader">
  <div class="qpick"><label class="f">Surah<select id="q-surah" data-i="qsurah">${opts(q.names.map((n, i) => [i, `${i + 1}. ${n[1]}`]), su)}</select></label><label class="f">Juz<select id="q-juz" data-i="qjuz">${opts(q.juz.map((_, i) => [i, i + 1]), jz - 1)}</select></label><label class="f">Page<input type="number" id="q-page" data-i="qpage" min="1" max="${PAGES}" value="${p}"></label></div>
  ${nav}<article class="mushaf quran ${r}" lang="ar" dir="rtl" style="font-size:${px()}px" id="mushaf">${q.pages[p - 1].split('\n').map(l => l[0] === '#' ? `<h2>سورة ${esc(q.names[+l.slice(1) - 1][0])}</h2>` : '*~'.includes(l[0]) ? `<p class="bas">${esc(l.slice(2))}</p>` : `<p>${esc(l)}</p>`).join('')}</article>${nav}
  <section class="card" style="margin-top:20px"><div class="ch"><h2>Read today</h2><span class="soft">${quranPages(d)} of ${5 * quranPer(d)} pages</span></div><div class="sym">${PRAYERS.map(([k, n]) => `<button class="sy qr" aria-pressed="${!!D.quran[k]}" ${A('quran', d + ',' + k)} aria-label="${quranPer(d)} Quran pages with ${n}">${icon('quran')}${n}</button>`).join('')}</div></section>
  <p class="soft sm" style="margin-top:18px">Text and font: King Fahd Glorious Quran Printing Complex, reading of Qalun, 604 pages as in the Madinah mushaf. Page data: <a href="https://github.com/quran-ws/quran-text" target="_blank" rel="noopener noreferrer">quran-text by quran-ws</a>, CC BY 4.0, rearranged by page with every word and sign unchanged.</p></div>`;
}
const goto = n => { S.read.page = U.clamp(Math.round(+n) || 1, 1, PAGES); save(); };
const top = () => setTimeout(() => { const e = document.querySelector('.qnav'); if (e) scrollTo(0, Math.max(0, e.getBoundingClientRect().top + scrollY - 12)); }, 30);
on('qgo', n => { goto(n); top(); });
// Swipe like a printed mushaf: to the right for the next page.
let x0 = null, y0 = 0;
document.addEventListener('touchstart', e => { const t = e.touches[0]; x0 = e.touches.length === 1 && e.target.closest?.('#mushaf') ? t.clientX : null; y0 = t.clientY; }, { passive: true });
document.addEventListener('touchend', e => { if (x0 === null) return; const t = e.changedTouches[0], dx = t.clientX - x0, dy = t.clientY - y0; x0 = null; if (Math.abs(dx) < 60 || Math.abs(dx) < 2 * Math.abs(dy)) return; const n = page() + (dx > 0 ? 1 : -1); if (n < 1 || n > PAGES) return; goto(n); dispatchEvent(new Event('planner:draw')); top(); }, { passive: true });
export const inputs = { qsurah: (_, v) => goto(data.qalun?.surahs[+v]), qjuz: (_, v) => goto(data.qalun?.juz[+v]), qpage: (_, v) => goto(v) };

/* Mesbaha: a counter of its own. It never changes the day's percentage. */
const T = [
  ['istighfar', 'Istighfar', 'أَسْتَغْفِرُ اللَّهَ وَأَتُوبُ إِلَيْهِ', 100, 'Al-Bukhari 6307 and Muslim 2702'],
  ['tasbih', 'Tasbih', 'سُبْحَانَ اللَّهِ', 33, 'Muslim 597, 33 times after each prayer. Muslim 2698, 100 times'],
  ['tahmid', 'Tahmid', 'الْحَمْدُ لِلَّهِ', 33, 'Muslim 597, 33 times after each prayer'],
  ['takbir', 'Takbir', 'اللَّهُ أَكْبَرُ', 33, 'Muslim 597, 33 times after each prayer'],
  ['bihamdih', 'Subhan Allah wa bihamdih', 'سُبْحَانَ اللَّهِ وَبِحَمْدِهِ', 100, 'Muslim 2692, 100 times'],
  ['tahlil', 'Tahlil', 'لاَ إِلَهَ إِلاَّ اللَّهُ، وَحْدَهُ لاَ شَرِيكَ لَهُ، لَهُ الْمُلْكُ وَلَهُ الْحَمْدُ وَهُوَ عَلَى كُلِّ شَيْءٍ قَدِيرٌ', 100, 'Al-Bukhari 3293 and Muslim 2691, 100 times'],
  ['salawat', 'Salawat', 'اللَّهُمَّ صَلِّ وَسَلِّمْ عَلَى نَبِيِّنَا مُحَمَّدٍ', 0, 'No fixed number is set here'],
];
const M = () => S.mesbaha, now = () => T.find(t => t[0] === M().cur) || T[0], goal = t => M().goal[t[0]] ?? t[3], N = 33;
const count = t => M().n[t[0]] || 0, lit = (c, g) => g ? Math.floor(N * c / g + 1e-9) : c ? (c - 1) % N + 1 : 0;
const beads = Array.from({ length: N }, (_, i) => { const a = (i + 1) * 2 * Math.PI / (N + 1) + Math.PI / 2; return `<circle class="bd" cx="${(110 + 92 * Math.cos(a)).toFixed(1)}" cy="${(104 + 92 * Math.sin(a)).toFixed(1)}" r="7.6"/>`; }).join('');
const strand = `<svg viewBox="0 0 220 286" aria-hidden="true"><defs><radialGradient id="bp" cx=".35" cy=".3" r=".8"><stop stop-color="#fff"/><stop offset=".55" stop-color="#F3E9DC"/><stop offset="1" stop-color="#CDB9A2"/></radialGradient><radialGradient id="bg" cx=".35" cy=".3" r=".8"><stop stop-color="#FFF3CF"/><stop offset=".45" stop-color="#D9B871"/><stop offset="1" stop-color="#94703A"/></radialGradient></defs>
  <circle cx="110" cy="104" r="92" class="cord"/>${beads}<path d="M110 196v10" class="cord"/><path d="M110 197c7 0 9 7 7 14l-3 15h-8l-3-15c-2-7 0-14 7-14z" fill="url(#bg)"/><circle cx="110" cy="231" r="5" fill="url(#bg)"/><path d="M103 238h14l5 38q-12 6-24 0z" class="tas"/><path d="M106 242l-3 35M110 242v37M114 242l3 35" class="tl"/><rect x="102" y="235" width="16" height="6" rx="3" fill="url(#bg)"/></svg>`;
const words = (t, c, g) => [g ? c >= g ? 'Complete' : `of ${g}` : 'counted', `${day(U.today()).tasbih[t[0]] || 0} today`];
export function mesbahaPage() {
  const t = now(), c = count(t), g = goal(t), [w, d] = words(t, c, g);
  return head('Mesbaha', 'Tap anywhere on the beads to count.', back) + `<div class="mesb"><div class="chips" role="group" aria-label="Remembrance">${T.map(x => `<button class="chip" aria-pressed="${x === t}" ${A('mes-pick', x[0])}>${x[1]}</button>`).join('')}</div>
  <section class="card gild mcard"><p class="ar" lang="ar" dir="rtl">${t[2]}</p>
  <button class="mbtn" id="mbtn" ${A('mes-tap')} aria-label="Count, ${c}">${strand}<span class="mnum"><b class="num" id="mn">${c}</b><small id="mw">${w}</small></span></button>
  <p class="soft" id="md" role="status" aria-live="off">${d}</p>
  <div class="row" style="justify-content:center"><button class="btn o s" ${A('mes-back')}>${icon('undo')}One back</button><button class="btn o s" ${A('mes-zero')}>Start again</button></div></section>
  <div class="chips" style="justify-content:center;margin:18px 0 10px" role="group" aria-label="Round">${[33, 100, 0].map(n => `<button class="chip" aria-pressed="${g === n}" ${A('mes-goal', n)}>${n || 'No limit'}</button>`).join('')}</div>
  <p class="soft sm" style="text-align:center">${t[4]}. This counter does not change your daily percentage.</p></div>`;
}
// Counting updates the beads directly, so quick taps stay quick.
export function strandDraw() {
  const b = document.getElementById('mbtn'); if (!b) return; const t = now(), c = count(t), g = goal(t), k = lit(c, g), [w, d] = words(t, c, g);
  b.querySelectorAll('.bd').forEach((x, i) => { x.classList.toggle('on', i < k); x.classList.toggle('last', i === k - 1); });
  b.classList.toggle('full', !!g && c >= g); b.setAttribute('aria-label', `Count, ${c}`);
  document.getElementById('mn').textContent = c; document.getElementById('mw').textContent = w; document.getElementById('md').textContent = d;
}
const add = n => { const t = now(), g = goal(t), c = count(t), d = U.today(); if (n < 0 && !c) return c;
  const to = n > 0 && g && c >= g ? 1 : c + n; M().n[t[0]] = to;
  editDay(d, D => { D.tasbih[t[0]] = Math.max(0, (D.tasbih[t[0]] || 0) + n); }); strandDraw(); return to; };
on('mes-tap', () => { const c = add(1), g = goal(now()); try { navigator.vibrate?.(g && c === g ? [70, 60, 120] : 12); } catch { /* no vibration */ } return false; });
on('mes-back', () => { add(-1); return false; });
on('mes-zero', () => { M().n[now()[0]] = 0; save(); strandDraw(); return false; });
on('mes-pick', k => { M().cur = k; save(); });
on('mes-goal', n => { const k = now()[0]; M().goal[k] = +n; M().n[k] = 0; save(); });
