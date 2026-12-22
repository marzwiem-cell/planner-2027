import * as U from './util.js';
import { S, save, day, editDay, PRAYERS, quranPages, quranPer } from './store.js';
import { icon } from './icons.js';
import { A, on, head, opts, toast } from './ui.js';
const { esc } = U;
// Texts are stored with the app and read from the offline copy. Nothing is sent anywhere.
const data = {}, wait = {};
const READINGS = [['hafs', 'Hafs'], ['qalun', 'Qalun']];
const FILES = { adhkar: 'data/adhkar.json', hafs: 'data/quran/hafs.json', qalun: 'data/quran/qalun.json' };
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
const list = k => data.adhkar.items.filter(i => i.when === 0 || i.when === WHEN[k][1]);
const said = (D, k, i) => Math.min(i.n, D.dhikr[k]?.[i.id] || 0);
export function adhkarPage(k) {
  const d = U.today(), D = day(d), [name, , part] = WHEN[k];
  if (!get('adhkar') || data.adhkar.error) return head(name, '', back) + pending('adhkar', 'adhkar');
  const L = list(k), done = L.filter(i => said(D, k, i) >= i.n).length;
  return head(name, `${L.length} ${part} remembrances. Tap a card each time you say it.`, `<div class="row">${back}${sizes}</div>`) + `<div class="reader">
  <p class="soft" role="status" style="margin-bottom:12px">${D.adhkar[k] ? 'Done for today.' : `${done} of ${L.length} complete`}</p>
  ${L.map(i => { const c = said(D, k, i), full = c >= i.n; return `<article class="dhikr ${full ? 'ok' : ''}" id="z${i.id}">${i.title ? `<h2>${esc(i.title)}</h2>` : ''}
    <button class="${i.q ? 'quran' : 'ar'}" lang="ar" dir="rtl" style="font-size:${px()}px" ${A('say', `${k},${i.id}`)}>${esc(i.q || i.t).replace(/\n/g, '<br>')}</button>
    <div class="row sp"><button class="cnt" ${A('say', `${k},${i.id}`)} aria-label="${full ? 'Complete' : `Said ${c} of ${i.n}`}">${full ? icon('check') + 'Complete' : `<b class="num">${c}</b> of ${i.n}`}</button><span class="row gap8">${i.n > 9 && !full ? `<button class="lk" ${A('say-all', `${k},${i.id}`)}>Mark complete</button>` : ''}${c ? `<button class="lk" ${A('say-undo', `${k},${i.id}`)}>${icon('undo')}Restart</button>` : ''}</span></div>
    ${i.note ? `<p class="soft sm">${esc(i.note)}</p>` : ''}<details><summary>Source</summary><p lang="ar" dir="rtl">${esc(i.src)}</p></details></article>`; }).join('')}
  <button class="btn ${D.adhkar[k] ? 'o' : ''}" ${A('adhkar', d + ',' + k)}>${D.adhkar[k] ? 'Undo done for today' : 'Mark as done for today'}</button>
  <p class="soft sm" style="margin-top:18px">Text from <a href="https://github.com/Seen-Arabic/Morning-And-Evening-Adhkar-DB" target="_blank" rel="noopener noreferrer">Hisn al-Muslim, Said al-Qahtani</a> (MIT licence). Quran verses come from the King Fahd Complex text, reading of Hafs. In a few evening lines the vowels were completed from the hadith text of the same collection and from sunnah.com.</p></div>`;
}
const put = (a, f) => { const [k, id] = a.split(','), i = list(k).find(x => x.id === +id), d = U.today(); let full = false;
  editDay(d, D => { const was = said(D, k, i); D.dhikr = { ...D.dhikr, [k]: { ...D.dhikr[k], [id]: f(was, i.n) } }; full = said(D, k, i) >= i.n && was < i.n; if (full && !D.adhkar[k] && list(k).every(x => said(D, k, x) >= x.n)) { D.adhkar = { ...D.adhkar, [k]: true }; toast(`${WHEN[k][0]} done`); } });
  if (full) { const n = list(k)[list(k).indexOf(i) + 1]; if (n) setTimeout(() => document.getElementById('z' + n.id)?.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion:reduce)').matches ? 'auto' : 'smooth', block: 'center' }), 60); } };
on('say', a => put(a, (c, n) => Math.min(n, c + 1))); on('say-all', a => put(a, (c, n) => n)); on('say-undo', a => put(a, () => 0));

/* Quran, one printed page of the Madinah mushaf at a time */
const PAGES = 604, page = () => U.clamp(Math.round(+S.read.page) || 1, 1, PAGES);
const last = (starts, p) => starts.reduce((a, x, i) => x <= p ? i : a, 0);
export const readLink = () => `<a class="btn s" href="#quran">${icon('quran')}${S.read.page > 1 ? 'Continue at page ' + page() : 'Open the Quran'}</a>`;
export function quranPage() {
  const r = S.read.reading === 'qalun' ? 'qalun' : 'hafs', q = get(r), d = U.today(), D = day(d);
  const pick = `<div class="chips" role="group" aria-label="Reading">${READINGS.map(([k, n]) => `<button class="chip" aria-pressed="${r === k}" ${A('reading', k)}>${n}</button>`).join('')}</div>`;
  if (!q || q.error) return head('Quran', '', back) + pick + pending(r, 'Quran');
  const p = page(), su = last(q.surahs, p), jz = last(q.juz, p) + 1;
  const nav = `<div class="row sp qnav"><button class="btn o s" ${A('qgo', p + 1)} ${p === PAGES ? 'disabled' : ''}>${icon('left')}Next</button><span>Page ${p}</span><button class="btn o s" ${A('qgo', p - 1)} ${p === 1 ? 'disabled' : ''}>Previous${icon('right')}</button></div>`;
  return head('Quran', `${esc(q.names[su][1])}, juz ${jz}`, `<div class="row">${back}${sizes}</div>`) + `<div class="reader">
  <div class="qpick">${pick}<label class="f">Surah<select id="q-surah" data-i="qsurah">${opts(q.names.map((n, i) => [i, `${i + 1}. ${n[1]}`]), su)}</select></label><label class="f">Juz<select id="q-juz" data-i="qjuz">${opts(q.juz.map((_, i) => [i, i + 1]), jz - 1)}</select></label><label class="f">Page<input type="number" id="q-page" data-i="qpage" min="1" max="${PAGES}" value="${p}"></label></div>
  ${nav}<article class="mushaf quran ${r}" lang="ar" dir="rtl" style="font-size:${px()}px" id="mushaf">${q.pages[p - 1].split('\n').map(l => l[0] === '#' ? `<h2>سورة ${esc(q.names[+l.slice(1) - 1][0])}</h2>` : '*~'.includes(l[0]) ? `<p class="bas">${esc(l.slice(2))}</p>` : `<p>${esc(l)}</p>`).join('')}</article>${nav}
  <section class="card" style="margin-top:20px"><div class="ch"><h2>Read today</h2><span class="soft">${quranPages(d)} of ${5 * quranPer(d)} pages</span></div><div class="sym">${PRAYERS.map(([k, n]) => `<button class="sy qr" aria-pressed="${!!D.quran[k]}" ${A('quran', d + ',' + k)} aria-label="${quranPer(d)} Quran pages with ${n}">${icon('quran')}${n}</button>`).join('')}</div></section>
  <p class="soft sm" style="margin-top:18px">Text and font: King Fahd Glorious Quran Printing Complex, ${r === 'hafs' ? 'reading of Hafs' : 'reading of Qalun'}, 604 pages as in the Madinah mushaf. Page data: <a href="https://github.com/quran-ws/quran-text" target="_blank" rel="noopener noreferrer">quran-text by quran-ws</a>, CC BY 4.0, rearranged by page with every word and sign unchanged.</p></div>`;
}
const goto = n => { S.read.page = U.clamp(Math.round(+n) || 1, 1, PAGES); save(); };
const top = () => setTimeout(() => { const e = document.querySelector('.qnav'); if (e) scrollTo(0, Math.max(0, e.getBoundingClientRect().top + scrollY - 12)); }, 30);
on('qgo', n => { goto(n); top(); });
on('reading', k => { S.read.reading = k; save(); });
// Swipe like a printed mushaf: to the right for the next page.
let x0 = null, y0 = 0;
document.addEventListener('touchstart', e => { const t = e.touches[0]; x0 = e.touches.length === 1 && e.target.closest?.('#mushaf') ? t.clientX : null; y0 = t.clientY; }, { passive: true });
document.addEventListener('touchend', e => { if (x0 === null) return; const t = e.changedTouches[0], dx = t.clientX - x0, dy = t.clientY - y0; x0 = null; if (Math.abs(dx) < 60 || Math.abs(dx) < 2 * Math.abs(dy)) return; const n = page() + (dx > 0 ? 1 : -1); if (n < 1 || n > PAGES) return; goto(n); dispatchEvent(new Event('planner:draw')); top(); }, { passive: true });
export const inputs = { qsurah: (_, v) => goto(data[S.read.reading]?.surahs[+v]), qjuz: (_, v) => goto(data[S.read.reading]?.juz[+v]), qpage: (_, v) => goto(v) };
