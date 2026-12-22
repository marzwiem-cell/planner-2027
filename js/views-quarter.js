// The quarterly keepsake: what was done, what was written, and the victories. It shows only what exists, and never what was missed.
import * as U from './util.js';
import { S, save, day, score, PRAYERS, quranPages, hasData, studyOf } from './store.js';
import { A, on, head, sheet, field, ask, toast } from './ui.js';
import { icon } from './icons.js';
import { garden } from './motifs.js';
import { byId } from './courses.js';
import { L } from './lib-db.js';
import { totals } from './views-finance.js';
import { bouquetOf } from './quarter-art.js';
const { esc } = U, Q = () => S.quarters;
const FIRST = '2027-Q1', M3 = [['January', 'March'], ['April', 'June'], ['July', 'September'], ['October', 'December']];
// December 2026 opens the first chapter, so its first days are not lost.
export const qOf = d => d.startsWith('2026-12') ? FIRST : `${d.slice(0, 4)}-Q${Math.ceil(+d.slice(5, 7) / 3)}`;
const step = (q, n) => { const i = +q.slice(0, 4) * 4 + +q.slice(-1) - 1 + n; return `${Math.floor(i / 4)}-Q${i % 4 + 1}`; };
export const from = q => q === FIRST ? '2026-12-01' : `${q.slice(0, 4)}-${String(+q.slice(-1) * 3 - 2).padStart(2, '0')}-01`;
export const to = q => { const n = step(q, 1); return U.addDays(`${n.slice(0, 4)}-${String(+n.slice(-1) * 3 - 2).padStart(2, '0')}-01`, -1); };
const name = q => `${M3[+q.slice(-1) - 1].join(' to ')} ${q.slice(0, 4)}`, over = q => to(q) < U.today(), now = () => qOf(U.today());
const valid = q => /^\d{4}-Q[1-4]$/.test(q || '') && q >= FIRST && q <= now() ? q : now();
const many = (n, one, more = one + 's') => `${n.toLocaleString('en-GB')} ${n === 1 ? one : more}`;
export const winsIn = (a, b) => Q().wins.filter(w => w.date >= a && w.date <= b).sort((x, y) => x.date < y.date ? -1 : 1);
function facts(q) {
  const a = from(q), b = to(q), inside = d => !!d && d >= a && d <= b, ds = []; for (let d = a; d <= b && d <= U.today(); d = U.addDays(d, 1)) if (hasData(d)) ds.push(d);
  const done = S.tasks.filter(t => t.status === 'done' && inside(t.date)), out = [], put = (n, big, text) => { if (n > 0) out.push([big, text]); };
  const courses = Object.entries(S.courses).filter(([id, c]) => byId[id] && inside(c.studied)).sort((x, y) => x[1].studied < y[1].studied ? -1 : 1).map(([id]) => id);
  const study = U.sum(ds.map(d => studyOf(d).done)), marks = S.mocks.filter(m => inside(m.date)), orals = S.train.oral.filter(o => inside(o.date)), recalls = done.filter(t => t.type === 'recall').length, seen = Object.values(S.train.cards).filter(c => c[1] >= 7).length;
  put(courses.length, courses.length, courses.length === 1 ? 'course finished' : 'courses finished'); put(study >= 30, U.hm(study).replace(/ h \d\d$/, ' h'), 'of focused study');
  put(recalls, recalls, recalls === 1 ? 'revision done' : 'revisions done'); if (q === now()) put(seen, seen, seen === 1 ? 'memory card held for a week or more' : 'memory cards held for a week or more');
  put(marks.length, marks.length, marks.length === 1 ? 'mock paper written' : 'mock papers written'); const best = marks.filter(m => +m.outOf > 0).map(m => m.score / m.outOf * 20).sort((x, y) => y - x)[0]; if (best >= 10) put(1, (Math.round(best * 4) / 4) + '/20', 'your best mock');
  put(orals.length, orals.length, orals.length === 1 ? 'oral practised' : 'orals practised');
  const pr = U.sum(ds.map(d => PRAYERS.filter(([p]) => day(d).prayers[p]).length)), pg = U.sum(ds.map(quranPages)), walk = U.sum(ds.map(d => U.sum(day(d).walks.map(w => w.m)))), part = k => ds.filter(d => (score(d).parts.find(p => p.k === k)?.r || 0) >= 1).length;
  put(pr, pr.toLocaleString('en-GB'), pr === 1 ? 'prayer marked' : 'prayers marked'); put(pg, pg.toLocaleString('en-GB'), pg === 1 ? 'page of Quran' : 'pages of Quran'); put(walk, U.hm(walk), 'of walking');
  const wa = part('water'), be = part('beauty'); put(wa, wa, wa === 1 ? 'day at your water goal' : 'days at your water goal'); put(be, be, be === 1 ? 'day with your full care ritual' : 'days with your full care ritual');
  const books = L.books.filter(x => x.status === 'finished' && inside(x.finished)), pages = U.sum(L.sessions.filter(s => inside(s.date)).map(s => s.pages || 0)); put(books.length, books.length, books.length === 1 ? 'book finished' : 'books finished'); put(pages, pages.toLocaleString('en-GB'), 'pages read in your library');
  const months = [...new Set(Array.from({ length: U.diff(a, b) + 1 }, (_, i) => U.addDays(a, i).slice(0, 7)))]; if (S.fin.on) { const sv = U.sum(months.map(m => totals(m).sav)); put(sv, U.money(sv, S.fin.currency).replace(/\.0+(?= )/, ''), 'put aside'); }
  const lines = [];
  for (const d of Object.keys(S.days).sort()) if (inside(d) && S.days[d].reflect?.trim()) lines.push({ id: 'd:' + d, date: d, label: U.short(d), text: S.days[d].reflect.trim() });
  for (const w of Object.keys(S.weeks).sort()) if (inside(U.addDays(w, 6))) for (const [k, l] of [['well', 'What went well'], ['hard', 'What was difficult'], ['adjust', 'What I wanted to adjust'], ['obs', 'My observations']]) if (S.weeks[w][k]?.trim()) lines.push({ id: `w:${w}:${k}`, date: U.addDays(w, 6), label: `${l}, week of ${U.fmt(w, { day: 'numeric', month: 'short' })}`, text: S.weeks[w][k].trim() });
  lines.sort((x, y) => x.date < y.date ? -1 : 1);
  return { out, courses, books, days: ds, months, lines, wins: winsIn(a, b), exams: S.settings.exams.filter(x => inside(x.date) && x.date < U.today()), aims: (Q().aims[step(q, -1)] || []).map((t, i) => [t, i]).filter(([t]) => t?.trim()) };
}
export const hasPage = q => { const F = facts(q); return !!(F.out.length || F.lines.length || F.wins.length || Q().letters[q]); };
const quote = (l, keep) => `<div class="ql ${Q().keep[l.id] ? 'kept' : ''}"><p class="qt" dir="auto">${esc(l.text)}</p><div class="row sp"><span class="soft sm">${esc(l.label)}</span>${keep ? `<button class="lk noprint" aria-pressed="${!!Q().keep[l.id]}" ${A('q-keep', l.id)}>${icon('bookmark')}${Q().keep[l.id] ? 'Kept' : 'Keep'}</button>` : ''}</div></div>`;
const winRow = (w, edit) => `<li><span class="soft sm">${U.fmt(w.date, { day: 'numeric', month: 'long' })}</span><p dir="auto">${esc(w.text)}</p>${edit ? `<button class="ib noprint" ${A('win-edit', w.id)} aria-label="Change this victory">${icon('edit')}</button>` : ''}</li>`;
const built = F => F.out.length || F.courses.length ? `<section class="card"><div class="ch"><h2>What you built</h2></div><div class="qf">${F.out.map(([n, t]) => `<div><span class="num">${esc(String(n))}</span><span>${t}</span></div>`).join('')}</div>${F.courses.length ? `<p class="qc" lang="fr">${F.courses.map(id => esc(byId[id].title)).join(', ')}</p>` : ''}${F.books.length ? `<p class="qc">${F.books.map(b => `<i dir="auto">${esc(b.title)}</i>`).join(', ')}</p>` : ''}${F.exams.length ? `<p class="qc">${F.exams.map(x => `${esc(x.name)}, ${U.fmt(x.date, { day: 'numeric', month: 'long' })}`).join('. ')}. You came all the way to that day.</p>` : ''}</section>` : '';
const gardens = F => { const l = F.months.map(m => [m, Array.from({ length: U.daysInMonth(...m.split('-').map(Number)) }, (_, i) => { const d = `${m}-${String(i + 1).padStart(2, '0')}`; return [d, hasData(d) ? score(d).pct : 0]; })]).filter(([, x]) => x.some(y => y[1])); return S.settings.garden && l.length ? `<section class="card"><div class="ch"><h2>Your garden</h2></div>${l.map(([m, x]) => `<h3 class="soft">${U.fmt(m + '-01', { month: 'long' })}</h3>${garden(m, x, '')}`).join('')}</section>` : ''; };
const intro = (q, F) => F.wins.length ? `${many(F.wins.length, 'victory', 'victories')}, ${F.wins.length === 1 ? 'one flower' : 'one flower for each'}.` : over(q) ? 'A quiet season, and it still brought you here.' : 'Each victory you add places a flower in this vase.';
const letterCard = q => {
  const l = Q().letters[q];
  if (l && over(q)) return l.open ? `<section class="card gild qlet"><h2>Your letter</h2><p class="soft sm">Written on ${U.fmt(l.date, { day: 'numeric', month: 'long' })}</p><p class="qt" dir="auto">${esc(l.text)}</p></section>` : `<section class="card gild qlet"><h2>A letter is waiting for you</h2><p class="soft">You wrote it on ${U.fmt(l.date, { day: 'numeric', month: 'long' })}, for today.</p><button class="btn" ${A('q-open', q)}>Open my letter</button></section>`;
  if (l) return `<section class="card qlet noprint"><h2>Your letter is sealed</h2><p class="soft">It opens on ${U.fmt(U.addDays(to(q), 1), { day: 'numeric', month: 'long' })}.</p><button class="lk" style="color:var(--soft)" ${A('q-unsend', q)}>Remove it</button></section>`;
  return over(q) ? '' : `<section class="card qlet noprint"><h2>A letter to yourself</h2><p class="soft">Write to the person you will be on ${U.fmt(U.addDays(to(q), 1), { day: 'numeric', month: 'long' })}. It stays sealed until then.</p><button class="btn o" ${A('q-letter', q)}>Write my letter</button></section>`;
};
export function quarterPage(id) {
  if (id === 'book') return bookPage();
  const q = valid(id), F = facts(q), kept = F.lines.filter(l => Q().keep[l.id]), next = step(q, 1), aims = Q().aims[q] || [], came = Q().came[q] || {};
  if (over(q) && Q().seen !== q && q > (Q().seen || '')) { Q().seen = q; save(); }
  return `<a class="lk noprint" href="#review">${icon('left')}Weekly review</a><div class="qhead"><div class="row sp noprint"><a class="ib ${q > FIRST ? '' : 'off'}" ${q > FIRST ? `href="#quarter-${step(q, -1)}"` : 'aria-hidden="true"'} aria-label="Previous quarter">${icon('left')}</a><span class="soft sm">${over(q) ? 'A finished season' : 'The season you are in'}</span><a class="ib ${q < now() ? '' : 'off'}" ${q < now() ? `href="#quarter-${next}"` : 'aria-hidden="true"'} aria-label="Next quarter">${icon('right')}</a></div>${bouquetOf(q, F.wins.length)}<h1>${name(q)}</h1><p class="soft">${intro(q, F)}</p><div class="row wrap noprint" style="justify-content:center"><button class="btn" ${A('win-new', over(q) ? to(q) : '')}>${icon('plus')}Add a victory</button></div></div>
  <div class="g half">${over(q) ? letterCard(q) : ''}${F.wins.length ? `<section class="card"><div class="ch"><h2>Your victories</h2></div><ul class="qw">${F.wins.map(w => winRow(w, true)).join('')}</ul></section>` : ''}${built(F)}
  ${kept.length ? `<section class="card"><div class="ch"><h2>Lines you kept</h2></div>${kept.map(l => quote(l, true)).join('')}</section>` : ''}
  ${F.lines.length > kept.length ? `<section class="card ${kept.length ? 'noprint' : ''}"><div class="ch"><h2>In your own words</h2></div><p class="soft sm noprint" style="margin-bottom:8px">Exactly as you wrote them. Keep the lines you love.</p>${F.lines.filter(l => !Q().keep[l.id]).map((l, i) => i < 4 ? quote(l, true) : '').join('')}${F.lines.length - kept.length > 4 ? `<details><summary class="lk">${F.lines.length - kept.length - 4} more</summary>${F.lines.filter(l => !Q().keep[l.id]).slice(4).map(l => quote(l, true)).join('')}</details>` : ''}</section>` : ''}
  ${gardens(F)}
  ${F.aims.length ? `<section class="card"><div class="ch"><h2>What you wished for</h2></div>${F.aims.map(([t, i]) => `<button class="pt2" aria-pressed="${!!came[i]}" ${A('q-came', q + ',' + i)}><i>${icon('check')}</i><span dir="auto">${esc(t)}</span></button>`).join('')}<p class="soft sm noprint" style="margin-top:8px">Touch one if it came true.</p></section>` : ''}
  <section class="card stack ${aims.some(t => t?.trim()) ? '' : 'noprint'}"><h2>Three intentions for ${M3[+next.slice(-1) - 1].join(' to ')}</h2>${[0, 1, 2].map(i => `<input id="q-a${i}" data-i="aim" data-p="${q},${i}" value="${esc(aims[i])}" aria-label="Intention ${i + 1}" maxlength="140" dir="auto" placeholder="${['I would like to', 'And also', 'Something just for me'][i]}">`).join('')}</section>
  ${over(q) ? '' : letterCard(q)}</div>
  <div class="row wrap noprint" style="margin-top:20px"><button class="btn o" ${A('q-print')}>${icon('download')}Save this page as a PDF</button><a class="btn o" href="#quarter-book">${icon('library')}Your ${now().slice(0, 4)} book</a></div>`;
}
// Four quarters, one after the other, ready to print. Sealed letters stay sealed.
function bookPage() {
  const y = now().slice(0, 4), l = [1, 2, 3, 4].map(n => `${y}-Q${n}`).filter(q => q <= now() && hasPage(q));
  return `<a class="lk noprint" href="#quarter">${icon('left')}This quarter</a><section class="qcover"><p class="soft">${esc(S.settings.name)}</p><h1>${y}</h1><p class="qt">A year in my own words</p></section>` + (l.length ? l.map(q => { const F = facts(q), kept = F.lines.filter(x => Q().keep[x.id]), letter = Q().letters[q]; return `<article class="qchap">${bouquetOf(q, F.wins.length)}<h2 class="qn">${name(q)}</h2>${F.wins.length ? `<section class="card"><h2>Victories</h2><ul class="qw">${F.wins.map(w => winRow(w)).join('')}</ul></section>` : ''}${built(F)}${kept.length ? `<section class="card"><h2>Lines I kept</h2>${kept.map(x => quote(x)).join('')}</section>` : ''}${letter?.open && over(q) ? letterCard(q) : ''}</article>`; }).join('') : '<p class="soft" style="text-align:center">Its first pages will write themselves as you go.</p>') + `<div class="row wrap noprint" style="margin-top:20px;justify-content:center"><button class="btn" ${A('q-print')}>${icon('download')}Save the book as a PDF</button></div><p class="soft sm noprint" style="text-align:center;margin-top:10px">It holds your victories, your figures, the lines you kept and the letters you opened.</p>`;
}
export const title = id => id === 'book' ? 'My book' : name(valid(id));
const winForm = w => field('What are you proud of?', `<textarea name="text" required maxlength="400" dir="auto" placeholder="Big or very small">${esc(w.text)}</textarea>`) + field('When', `<input type="date" name="date" required value="${w.date}" max="${U.today()}">`);
const readWin = f => !f.text.trim() ? 'Write a few words.' : !U.isDate(f.date) || f.date > U.today() ? 'Choose a day up to today.' : null;
on('win-new', d => sheet('A victory', winForm({ text: '', date: U.isDate(d) && d < U.today() ? d : U.today() }), f => { const e = readWin(f); if (e) return e; Q().wins.push({ id: U.uid(), date: f.date, text: f.text.trim() }); save(); toast(['A flower for that one.', 'Kept. You earned it.', 'That deserves its flower.'][Q().wins.length % 3]); }, { save: 'Keep it' }));
on('win-edit', id => { const w = Q().wins.find(x => x.id === id); if (!w) return; sheet('A victory', winForm(w), f => { const e = readWin(f); if (e) return e; w.text = f.text.trim(); w.date = f.date; save(); }, { extra: `<button type="button" class="lk" style="color:var(--red)" ${A('win-del', id)}>${icon('trash')}Delete</button>` }); });
on('win-del', id => { const i = Q().wins.findIndex(x => x.id === id); if (i < 0) return; const [w] = Q().wins.splice(i, 1); save(); document.getElementById('dlg').close(); toast('Victory removed', () => { Q().wins.splice(i, 0, w); save(); dispatchEvent(new Event('planner:draw')); }); });
on('q-keep', id => { const k = Q().keep; if (k[id]) delete k[id]; else k[id] = 1; save(); });
on('q-came', a => { const [q, i] = a.split(','), c = Q().came[q] ??= {}; if (c[i]) delete c[i]; else c[i] = 1; save(); });
on('q-letter', q => sheet('A letter to yourself', field('Dear me,', '<textarea name="text" required maxlength="6000" dir="auto" style="min-height:220px" placeholder="What are you living now? What do you hope? What would you like to remember?"></textarea>') + `<p class="soft sm">Once sealed, it cannot be read or changed before ${U.fmt(U.addDays(to(q), 1), { day: 'numeric', month: 'long' })}.</p>`, f => { if (!f.text.trim()) return 'Write a few words first.'; Q().letters[q] = { text: f.text.trim(), date: U.today() }; save(); toast('Sealed. See you there.'); }, { save: 'Seal it' }));
on('q-open', q => { Q().letters[q].open = true; save(); });
on('q-unsend', q => ask('Remove this letter?', 'It will be gone for good, unread.', 'Remove it', () => { delete Q().letters[q]; save(); }));
on('q-print', () => { document.querySelectorAll('main details').forEach(d => { d.open = true; }); print(); return false; });
export const inputs = { aim: (a, v) => { const [q, i] = a.split(','), l = Q().aims[q] ??= ['', '', '']; l[i] = v; save(); } };
// The Sunday question, inside the weekly review. It can simply be left alone.
export const weekWins = w => { const l = winsIn(w, U.addDays(w, 6)), end = U.addDays(w, 6); return `<section class="card"><div class="ch"><h2>Was there a victory this week?</h2></div>${l.length ? `<ul class="qw">${l.map(x => winRow(x, true)).join('')}</ul>` : '<p class="soft">Only if one comes to mind. A small one counts too.</p>'}<div class="row wrap" style="margin-top:12px"><button class="btn o s" ${A('win-new', end)}>${icon('plus')}Add a victory</button><a class="lk" href="#quarter">See this quarter${icon('right')}</a></div></section>`; };
// Home speaks of it once, when a quarter with something in it has just ended.
export const quarterNote = d => { const q = step(qOf(d), -1); return q >= FIRST && (Q().seen || '') < q && U.diff(to(q), d) <= 21 && hasPage(q) ? `<div class="note"><p>${icon('leaf')} <b>${name(q)} is ready to look back on.</b> ${Q().letters[q] ? 'Your letter is waiting there too.' : 'Your victories and your own words are gathered there.'}</p><a class="btn s" href="#quarter-${q}">Open it</a></div>` : ''; };
