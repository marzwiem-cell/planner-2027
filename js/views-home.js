import * as U from './util.js';
import { S, save, day, editDay, score, PRAYERS, quranPages, quranPer, onPeriod, quranRests, beautyOf, removed, tasksOn, studyOf, course } from './store.js';
import { vase, waterLine } from './vase.js';
import { icon, stem, cat } from './icons.js';
import { empty } from './motifs.js';
import { still } from './alive.js';
import { A, tick, bar, head, sheet, on, toast, field, opts } from './ui.js';
import { TYPES, restReason, inRamadan } from './plan.js';
import { byId } from './courses.js';
import { focusLink } from './views-focus.js';
import { taskRow, previewRow, missed } from './views-study.js';
import { homeLink, stillGoing } from './views-cycle.js';
import { cardsLink } from './train-cards.js';
import { openPaper } from './train-mock.js';
import { backupNote, libraryFiles } from './train-backup.js';
import { wordOf, cheer, reached } from './words.js';
import { quarterNote } from './views-quarter.js';
import { soundChip } from './views-sound.js';
import { sunDown } from './sun.js';
import { homeLibrary } from './lib-views.js';
import { homeCinema } from './cine-views.js';
import { homeVision } from './vision.js';
import { homeHabits } from './views-habits.js';
import { checklist } from './views-check.js';
import { modesNote } from './views-modes.js';
import { gardenLine } from './views-garden.js';
const { esc } = U;
export const eventsOn = d => S.events.filter(e => U.occursOn(e, d)).sort((a, b) => (a.time || '') < (b.time || '') ? -1 : 1);
export const allEvents = () => [...S.events, ...S.settings.exams.map(x => ({ id: 'x-' + x.id, title: x.name + ' examination', date: x.date, cat: 'exam', fixed: true, major: true }))];
export function upcoming(from, n = 60) {
  return allEvents().map(e => ({ e, d: U.nextOccurrence(e, from) })).filter(x => x.d && U.diff(from, x.d) <= n).sort((a, b) => a.d < b.d ? -1 : a.d > b.d ? 1 : 0);
}
export const inDays = n => n === 0 ? 'Today' : n === 1 ? 'Tomorrow' : `In ${n} days`;
export const evRow = (e, d, from) => `<button class="task" style="width:100%" ${e.fixed ? A('go', e.go || 'settings') : A('ev-edit', e.id)}><span class="dot" style="--c:${cat(e)[1]}">${icon(cat(e)[2])}</span><span><span class="t">${esc(e.title)}</span><span class="m">${U.short(d)}${e.time ? ', ' + esc(e.time) : ''}${+e.remind > 0 ? `<span aria-label="Reminder set">${icon('bell')}</span>` : ''}</span></span><span class="tag">${inDays(U.diff(from, d))}</span></button>`;

export const prayerCards = (d, quran = true, prayers = true) => { const D = day(d), rest = prayers && onPeriod(d), tiles = PRAYERS.map(([k, n]) => `<button class="sy" aria-pressed="${!!D.prayers[k]}" ${A('pray', d + ',' + k)}>${icon(k)}${n}</button>`).join(''); return `${rest ? `<div class="restp">${icon('cycle')}<p><b>Prayers are resting.</b> Nothing is missed and nothing is counted.</p></div><details class="day" data-k="pray" style="margin-bottom:9px"><summary class="lk" style="padding:0">Mark a prayer all the same</summary><div class="sym arch" style="padding:8px 0 0">${tiles}</div></details>` : ''}<div class="sym arch">${rest || !prayers ? '' : tiles}${quran ? PRAYERS.map(([k, n]) => `<button class="sy qr" aria-pressed="${!!D.quran[k]}" ${A('quran', d + ',' + k)} aria-label="${quranPer(d)} Quran pages with ${n}">${icon('quran')}${quranPer(d)} p.</button>`).join('') : ''}</div>`; };
export const adhkar = d => { const D = day(d); return `<div class="sym wide" style="--n:2;margin-top:9px">${[['sabah', 'Sabah'], ['masaa', 'Masaa']].map(([k, n]) => `<button class="sy" aria-pressed="${!!D.adhkar[k]}" ${A('adhkar', d + ',' + k)} aria-label="Adhkar ${n}">${icon(k)}<span>Adhkar<br>${n}</span></button>`).join('')}${[['sabah', 'Read sabah'], ['masaa', 'Read masaa']].map(([k, n]) => `<a class="lk" style="justify-content:center" href="#adhkar-${k}">${n}${icon('right')}</a>`).join('')}</div>`; };
const beadsLink = `<a class="lk" href="#mesbaha">${icon('mesbaha')}Mesbaha</a>`;
const CUPS = { 150: ['cup', 'Cup'], 200: ['tumbler', 'Glass'], 250: ['bottle', 'Bottle'] };
export const waterCard = d => {
  const D = day(d), ml = U.sum(D.water.map(w => w.ml)), s = S.settings, own = !CUPS[s.cup], size = (on2, act, ic, name, v) => `<button class="cupb" aria-pressed="${on2}" ${act}><span>${icon(ic)}</span>${name}<small>${v}</small></button>`;
  return `<div class="ch"><h2>Water</h2><span class="soft sm">Goal ${s.water} ml</span></div><div class="water"><button class="vb" ${A('water', d)} aria-label="Add ${s.cup} ml. ${ml} of ${s.water} ml so far">${vase(ml, s.water, s.cup)}</button><div class="stack" style="gap:10px"><div><span class="num big">${ml}</span> <span class="soft">ml</span><div class="soft sm">${Math.round(100 * ml / s.water)}% of today's goal</div></div>${d === U.today() || ml >= s.water ? `<p class="kind">${waterLine(+U.nowTime().slice(0, 2), inRamadan(s, d), ml >= s.water, D.water.length)}</p>` : ''}<button class="btn" ${A('water', d)}>${icon('plus')}${s.cup} ml</button><button class="lk" ${A('water-undo', d)} ${D.water.length ? '' : 'disabled style="opacity:.4"'}>${icon('undo')}Undo last</button></div></div><div class="cups" role="group" aria-label="Cup size">${Object.entries(CUPS).map(([n, [ic, name]]) => size(s.cup === +n, A('cup', n), ic, name, n + ' ml')).join('')}${size(own, A('cup-custom'), 'drop', 'My size', own ? s.cup + ' ml' : 'Choose')}</div>`;
};
const STILL = ['You listened to your body, and that is care too.', 'Nothing is missed. The path will be there another day.', 'Let your legs be still and your mind wander instead.', 'A quiet day is a good day too.'];
export const walkCard = d => {
  const D = day(d), m = U.sum(D.walks.map(w => w.m)), goal = D.min ? S.settings.min.walk : S.settings.walk;
  if (D.walkRest) return `<div class="ch"><h2>${D.min ? 'Gentle movement' : 'Walking'}</h2>${icon('walk')}</div><div class="restp">${icon('leaf')}<p><b>Resting from walking ${d === U.today() ? 'today' : 'that day'}.</b> ${STILL[Math.round(Date.parse(d) / 864e5) % STILL.length]}${m ? ` Your ${m} minutes are kept.` : ''}</p></div><button class="lk" ${A('walk-rest', d)}>${icon('undo')}Bring walking back</button>`;
  return `<div class="ch"><h2>${D.min ? 'Gentle movement' : 'Walking'}</h2>${icon('walk')}</div><p style="margin-bottom:9px"><span class="num big">${m}</span> <span class="soft">of ${goal} min</span></p>${bar(m / goal, 'go')}<div class="chips" style="margin-top:14px">${[5, 10, 20, 30].map(n => `<button class="chip" ${A('walk', d + ',' + n)}>+${n} min</button>`).join('')}<button class="chip" ${A('walk-custom', d)}>Other</button>${D.walks.length ? `<button class="lk" ${A('walk-undo', d)}>${icon('undo')}Undo</button>` : ''}</div>${m < goal ? `<button class="lk" style="margin-top:8px" ${A('walk-rest', d)}>${icon('leaf')}${d === U.today() ? 'Rest from walking today' : 'It was a rest day'}</button>` : ''}`;
};
const ICONS = ['cleanser', 'serum', 'moisturizer', 'sunscreen', 'exfoliant'];
const careIcon = i => icon(ICONS.includes(i[0]) ? i[0] : i[0].startsWith('exf') ? 'exfoliant' : 'care');
export const careTiles = (d, k, list, n) => `<div class="sym" style="--n:${n}">${list.map(i => `<button class="sy" aria-pressed="${!!day(d)[k][i[0]]}" ${A('care', [d, k, i[0]].join())}>${careIcon(i)}${esc(i[1])}</button>`).join('')}</div>`;
export const beautyCard = d => {
  const b = beautyOf(d), blk = (k, t, list) => list.length ? `<h3 style="margin:14px 0 9px">${t}</h3>${careTiles(d, k, list, k === 'weekly' ? 2 : 4)}` : '';
  return blk('am', 'Morning', b.am) + blk('pm', 'Evening', b.pm) + blk('weekly', 'This evening, once a week', b.weekly);
};
export const minToggle = d => { const m = day(d).min; return `<button class="btn o s minb" aria-pressed="${m}" ${A('minday', d)}>${icon('leaf')}${m ? 'Back to full day' : 'Minimum Day'}</button>`; };

export function mealsRow(d) { const D = day(d); return `<div class="sym" style="--n:3">${[['b', 'Breakfast'], ['l', 'Lunch'], ['d', 'Dinner']].map(([k, n]) => `<button class="sy qr" aria-pressed="${!!D.meals[k]}" ${A('meal', d + ',' + k)}>${n}</button>`).join('')}</div>`; }

function reminders(d) {
  const out = [];
  for (const e of allEvents()) { if (e.fixed) continue; const n = +(e.remind ?? 0); if (!(n > 0)) continue; const o = U.nextOccurrence(e, e.cat === 'birthday' ? d : U.addDays(d, 1), 32); if (o && U.diff(d, o) <= n) out.push([e, o]); }
  return out.sort((a, b) => a[1] < b[1] ? -1 : 1);
}
export function home() {
  const d = U.today(), D = day(d), s = S.settings, sc = score(d), st = studyOf(d), h = +U.nowTime().slice(0, 2);
  const greet = h < 5 ? 'Good night' : h < 12 ? 'Good morning' : h < 18 && !sunDown() ? 'Good afternoon' : 'Good evening';
  const rest = restReason(s, S.events, d), tk = tasksOn(d), miss = missed(), up = upcoming(d, 120), ev = eventsOn(d), rem = reminders(d);
  // Status lines are labels: no full stop, and a date never breaks across lines.
  const line = D.min ? 'A gentle day, these few things are enough' : rest ? `${esc(rest)}, no study planned` : d < s.studyStart ? `Your study plan opens <span class="nw">${U.short(s.studyStart)}</span>` : st.planned ? `${U.hm(st.planned)} of study planned${st.done ? `, ${U.hm(st.done)} completed` : ''}` : 'No study planned today';
  const nx = tk.length ? '' : S.tasks.filter(t => t.status !== 'done' && t.date > d).map(t => t.date).sort()[0];
  const t3 = [0, 1, 2].map(i => D.top3[i] || { t: '', done: false }), wide = matchMedia('(min-width:861px)').matches;
  const top3 = `<section class="card"><div class="ch"><h2>Three priorities</h2></div>${t3.map((t, i) => `<div class="task ${t.done ? 'done' : ''}">${tick(t.done, 'top3', d + ',' + i, 'Priority ' + (i + 1) + ' done')}<input class="bare" id="top${i}" data-i="top3" data-p="${d},${i}" value="${esc(t.t)}" placeholder="${['What matters most today?', 'And then?', 'If there is room'][i]}" maxlength="120" aria-label="Priority ${i + 1}"></div>`).join('')}</section>`;
  const study = `<section class="card gild"><div class="ch"><h2>${tk.length ? "Today's study" : 'Next study day'}</h2><a href="#study">Open planner</a></div>${tk.length ? `<div>${s.homeList ? sessions(d, tk, D.min) : oneSession(d, tk, D.min)}</div>` : `<p class="soft">${nx ? U.fmt(nx) : 'No sessions planned'}</p>${nx && rest ? '<p class="soft">Enjoy the time off until then.</p>' : ''}${nx === U.addDays(d, 1) ? tasksOn(nx).slice(0, 3).map(previewRow).join('') : ''}`}${S.focus || tk.some(t => t.status !== 'done') ? `<div style="margin-top:${s.homeList ? 14 : 9}px">${s.homeList ? focusLink() : focusLink().replace('class="btn', 'style="width:100%" class="btn o')}</div>` : ''}${rest || D.min ? '' : cardsLink(d)}${gardenLine(d)}</section>`;
  const coming = `<section class="card"><div class="ch"><h2>Coming up</h2><a href="#calendar">Calendar</a></div>${ev.map(e => evRow(e, d, d)).join('')}${up.filter(x => x.d > d && x.e.cat !== 'exam').slice(0, wide ? 5 : 3).map(x => evRow(x.e, x.d, d)).join('') || (ev.length ? '' : empty('No dates yet. Birthdays and appointments will appear here.', 'cup'))}<button class="lk" ${A('ev-new', d)}>${icon('plus')}Add a date</button></section>`;
  const on2 = k => !removed(k, d), pq = on2('prayers') || on2('quran'), beads = on2('adhkar') && !D.min;
  const prayer = !pq && !beads ? '' : `<section class="card anchor" id="h-prayer"><div class="ch"><h2>${on2('prayers') ? on2('quran') ? 'Prayer and Quran' : 'Prayer' : on2('quran') ? 'Quran' : 'Adhkar'}</h2><a href="#spiritual">${on2('quran') ? `${quranPages(d)}${quranRests(d) ? '' : ` of ${5 * quranPer(d)}`} pages` : 'Open'}</a></div>${pq ? prayerCards(d, on2('quran'), on2('prayers')) : ''}<div class="row sp"><a class="lk" href="#quran">Read the Quran, page ${S.read.page}${icon('right')}</a>${beadsLink}</div>${beads ? adhkar(d) : ''}</section>`;
  const care = !on2('beauty') ? '' : `<section class="card anchor" id="h-care"><div class="ch"><h2>${D.min ? 'Basic care' : 'Care ritual'}</h2><a href="#care">Open</a></div>${beautyCard(d)}</section>`;
  const water = !on2('water') ? '' : `<section class="card anchor" id="h-water">${waterCard(d)}</section>`, walk = !on2('walk') ? '' : `<section class="card anchor" id="h-walk">${walkCard(d)}</section>`, meals = D.min ? `<section class="card"><div class="ch"><h2>Regular meals</h2></div>${mealsRow(d)}</section>` : '';
  const reading = homeLibrary(d) + homeCinema(d);
  const notes = `<section class="card"><div class="ch"><h2>Journal</h2><button class="lk" ${A('win-new')}>${icon('plus')}Add a victory</button></div>${s.reflect ? field(promptOf(d), `<textarea id="reflect" data-i="reflect" data-p="${d}" style="min-height:76px">${esc(D.reflect)}</textarea>`) + '<div style="height:14px"></div>' : ''}${field('Notes', `<textarea id="notes" data-i="notes" data-p="${d}" placeholder="A thought, a detail, something to remember">${esc(D.notes)}</textarea>`)}</section>`;
  const over = strip(d) + glance(d, sc);
  return `<section class="hero"><i class="sky" aria-hidden="true"><i class="orb"></i></i><p class="date">${U.fmt(d, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}</p><h1>${greet}${s.name ? ',<br>' + esc(s.name) : ''}</h1><i class="bouquet" aria-hidden="true"></i>
  <div class="hb ${D.min ? 'min' : ''}"><button class="pct" ${A('score', d)} aria-label="Today ${sc.pct}%. See how it is calculated"><span class="num">${sc.pct}%</span><small>of today</small></button>${minToggle(d)}${stem(sc.pct)}<p>${line}</p></div></section>
  ${!s.welcomed ? `<div class="note"><p><b>Welcome.</b> Import your starter file to add your name and important dates, or begin with an empty planner.</p><span class="row wrap"><button class="btn s" ${A('import')}>Import a file</button><button class="btn o s" ${A('welcome')}>Set up by hand</button></span></div>` : ''}
  ${modesNote()}<div class="over">${over}</div>
  ${s.kind ? `<div class="word"><p>${esc(wordOf(d, !!rest))}</p>${homeLink(d)}</div>` : ''}
  <div class="snd-row">${soundChip()}</div>
  ${rem.map(([e, o]) => `<div class="note"><p>${icon('bell')} <b>${esc(e.title)}</b> is ${inDays(U.diff(d, o)).toLowerCase()}, ${U.short(o)}.</p></div>`).join('')}
  ${miss.length ? `<div class="note"><p><b>${U.hm(U.sum(miss.map(t => t.mins)))} of earlier study is still open.</b> The planner can spread it over the coming days, keeping each day at its normal length.</p><span class="row wrap"><button class="btn s" ${A('redistribute')}>Spread it out</button><button class="btn o s" ${A('go', 'train-behind')}>See it first</button></span></div>` : ''}
  ${openPaper()}${quarterNote(d)}${backupNote(d, libraryFiles())}${stillGoing(d)}${wide ? `<div class="g g2"><div class="stack">${study + prayer + care}</div><div class="stack">${top3 + checklist(d) + coming + reading + homeHabits(d) + water + walk + meals + notes + homeVision(d)}</div></div>` : `<div class="stack">${top3 + checklist(d) + study + coming + reading + prayer + homeHabits(d) + water + walk + meals + care + notes + homeVision(d)}</div>`}`;
}
const PROMPTS = ['What went well today?', 'What did I learn?', 'What would I like to improve tomorrow?'];
export const promptOf = d => PROMPTS[Math.round(Date.parse(d + 'T00:00:00Z') / 864e5) % 3];
// Only the first exam to come. The next one takes its place the day after.
export const strip = d => { const l = S.settings.exams.filter(e => e.date >= d).sort((a, b) => a.date < b.date ? -1 : 1).slice(0, 1); return l.length ? `<nav class="strip" aria-label="Next examination">${l.map(e => { const n = U.diff(d, e.date); return `<a href="#study"><span class="num">${n || 'Today'}</span><span><small>${!n ? 'is the day of' : n === 1 ? 'day to' : 'days to'}</small><b>${esc(e.name)}</b></span><small>${U.short(e.date)}</small></a>`; }).join('')}</nav>` : ''; };
// The last three numbers centre each drawing and bring it to the same optical size: middle x, middle y, scale.
const GL = [['prayers', 'Prayers', 'spiritual', 'h-prayer', 12, 11.5, .9], ['quran', 'Quran', 'quran', 'h-prayer', 12, 12.4, .92], ['water', 'Water', 'glass', 'h-water', 12, 12.2, 1.02], ['walk', 'Walk', 'walk', 'h-walk', 12.2, 11.9, .98], ['beauty', 'Care', 'care', 'h-care', 12, 12.2, .97]];
const even = (ic, x, y, k) => icon(ic).replace(/(<svg[^>]*>)(.*)(<\/svg>)/, `$1<g transform="translate(12 12) scale(${k}) translate(${-x} ${-y})">$2</g>$3`);
const glance = (d, sc) => { const l = GL.filter(([k]) => !removed(k, d)); return l.length ? `<div class="glance" style="grid-template-columns:repeat(${l.length},minmax(0,1fr))" role="group" aria-label="Habits at a glance">${l.map(([k, l, ic, id, ...fit]) => { const p = sc.parts.find(x => x.k === k), r = p ? p.r : 0, off = k === 'prayers' && onPeriod(d) || k === 'quran' && quranRests(d) || k === 'walk' && day(d).walkRest, full = !off && r >= 1; return `<button ${A('glance', id)} ${off ? 'class="off"' : full ? 'class="full"' : ''} aria-label="${l}, ${off ? 'resting' : Math.round(r * 100) + '%'}"><span><svg viewBox="0 0 50 50" width="50" height="50" aria-hidden="true"><circle cx="25" cy="25" r="22"/>${r && !full ? `<circle cx="25" cy="25" r="22" stroke-dasharray="${(138.2 * r).toFixed(1)} 139"/>` : ''}</svg>${even(ic, ...fit)}</span>${l}</button>`; }).join('')}</div>` : ''; };
on('glance', id => { document.getElementById(id)?.scrollIntoView({ behavior: still() ? 'auto' : 'smooth', block: 'start' }); return false; });
// Only the session to do now. The next one appears when it is done.
function oneSession(d, tk, min) {
  const ses = inRamadan(S.settings, d) ? S.settings.ramadan.sessions : S.settings.sessions, by = {}; tk.forEach(t => (by[t.slot] ??= []).push(t));
  let used = 0; const all = Object.entries(by).filter(([, l]) => { const aside = min && used >= S.settings.min.study; used += U.sum(l.map(t => t.mins)); return !aside; }), done = l => l.every(t => t.status === 'done'), n = all.filter(([, l]) => done(l)).length, cur = all.find(([, l]) => !done(l));
  const steps = all.length > 1 ? `<div class="steps" role="img" aria-label="${n} of ${all.length} sessions done">${all.map(x => `<i class="${done(x[1]) ? 'on' : x === cur ? 'cur' : ''}"></i>`).join('')}</div>` : '';
  if (!cur) { const l = [...new Set(tk.filter(t => ['learn', 'deepen'].includes(t.type) && t.status === 'done').map(t => t.course))].filter(id => byId[id]);
    return `${steps}<p class="kind">${min ? 'That is enough for today. Rest well.' : 'Your study day is complete. The rest is yours.'}</p>${l.length ? `<p class="soft sm">If you like, note how well you know today's courses, from 1 to 5. It decides how soon they return.</p>${l.map(id => `<div class="task pre"><div class="en"><span class="t" lang="fr" style="margin-bottom:8px">${esc(byId[id].title)}</span><div class="row gap8">${[1, 2, 3, 4, 5].map(k => `<button aria-pressed="${course(id).mastery >= k}" ${A('mastery', id + ',' + k)} aria-label="${esc(byId[id].title)}, ${k} of 5">${k}</button>`).join('')}</div></div></div>`).join('')}` : ''}`; }
  const [slot, l] = cur;
  return `${steps}<div class="ses"><b>${['First session', 'Second session', 'Third session'][slot] || 'Extra'}</b><span>${ses[slot] ? ses[slot].join(' to ') : ''}</span></div>${l.filter(t => t.status !== 'done').map(previewRow).join('')}<button class="btn" style="width:100%;margin-top:12px" ${A('ses-done', d + ',' + slot)}>${icon('check')}Session done</button>`;
}
export function sessions(d, tk, min) {
  const ses = (inRamadan(S.settings, d) ? S.settings.ramadan.sessions : S.settings.sessions), by = {};
  tk.forEach(t => (by[t.slot] ??= []).push(t));
  let used = 0;
  return Object.entries(by).map(([i, l], ix) => { const aside = min && used >= S.settings.min.study; used += U.sum(l.map(t => t.mins)); return `<div style="${aside ? 'opacity:.5' : ''}"><div class="ses"><b>${['First session', 'Second session', 'Third session'][i] || 'Extra'}</b><span>${aside ? 'Set aside today' : ses[i] ? ses[i].join(' to ') : ''}</span></div>${l.map(t => taskRow(t)).join('')}</div>`; }).join('');
}

const tog = (name, key) => on(name, a => { const [d, k] = a.split(','); editDay(d, D => { D[key][k] = !D[key][k]; }); });
tog('meal', 'meals');
const all5 = d => PRAYERS.every(([k]) => day(d).prayers[k]), pagesOk = d => !quranRests(d) && quranPages(d) >= 5 * quranPer(d), ml = d => U.sum(day(d).water.map(w => w.ml)) >= S.settings.water, walked = d => U.sum(day(d).walks.map(w => w.m)) >= (day(d).min ? S.settings.min.walk : S.settings.walk);
on('pray', a => { const [d, k] = a.split(','), b = all5(d); editDay(d, D => { D.prayers[k] = !D.prayers[k]; }); reached('prayers', b, all5(d)); });
on('adhkar', a => { const [d, k] = a.split(','); editDay(d, D => { D.adhkar[k] = !D.adhkar[k]; }); if (day(d).adhkar[k]) cheer('adhkar'); });
on('quran', a => { const [d, k] = a.split(','), b = pagesOk(d); editDay(d, D => { D.quran[k] = D.quran[k] ? 0 : quranPer(d); }); reached('quran', b, pagesOk(d)); });
on('care', a => { const [d, g, k] = a.split(','), full = () => beautyOf(d)[g].every(i => day(d)[g][i[0]]), b = full(); editDay(d, D => { D[g][k] = !D[g][k]; }); reached('care', b, full()); });
on('water', d => { const cup = S.settings.cup, b = ml(d); editDay(d, D => D.water.push({ ml: cup, t: U.nowTime() })); reached('water', b, ml(d)); });
on('water-undo', d => editDay(d, D => D.water.pop()));
on('cup', n => { S.settings.cup = +n; save(); });
on('cup-custom', () => sheet('Cup size', field('Millilitres', `<input name="n" type="number" inputmode="numeric" min="30" max="1500" value="${S.settings.cup}" required>`), f => { S.settings.cup = U.clamp(Math.round(+f.n), 30, 1500); save(); }));
on('walk', a => { const [d, n] = a.split(','), b = walked(d); editDay(d, D => D.walks.push({ m: +n, t: U.nowTime() })); reached('walk', b, walked(d)); });
on('walk-rest', d => editDay(d, D => { D.walkRest = !D.walkRest; }));
on('walk-undo', d => editDay(d, D => D.walks.pop()));
on('walk-custom', d => sheet('Record a walk', field('Minutes', '<input name="n" type="number" inputmode="numeric" min="1" max="600" required>'), f => { if (!(+f.n > 0)) return 'Enter the number of minutes.'; const b = walked(d); editDay(d, D => D.walks.push({ m: Math.round(+f.n), t: U.nowTime() })); reached('walk', b, walked(d)); }));
on('minday', d => { editDay(d, D => { D.min = !D.min; }); toast(day(d).min ? 'Minimum Day is on. This is enough for today.' : 'Your full day is back.'); });
on('top3', a => { const [d, i] = a.split(','); editDay(d, D => { for (let j = 0; j < 3; j++) D.top3[j] ??= { t: '', done: false }; if (D.top3[i].t) D.top3[i].done = !D.top3[i].done; }); const l = day(d).top3.filter(t => t.t); if (day(d).top3[i].done) cheer(l.length > 1 && l.every(t => t.done) ? 'top3all' : 'top3'); });
on('welcome', () => sheet('Your planner', field('Your name', `<input name="name" maxlength="40" value="${esc(S.settings.name)}" autocomplete="given-name">`), f => { S.settings.name = f.name.trim(); S.settings.welcomed = true; save(); }));
on('score', d => { const sc = score(d); sheet(`${sc.pct}% of today`, `<p class="soft">Each part counts by its weight. Anything not scheduled today is left out, so it never lowers the figure.</p><div class="scroll"><table><thead><tr><th>Part</th><th class="r">Done</th><th class="r">Weight</th></tr></thead><tbody>${sc.parts.map(p => `<tr><td>${esc(p.label)}</td><td class="r">${p.unit === 'min' ? U.hm(p.done) + ' of ' + U.hm(p.total) : p.done + ' of ' + p.total + (p.unit ? ' ' + esc(p.unit) : '')}</td><td class="r">${p.w}</td></tr>`).join('')}</tbody></table></div><a class="lk" href="#settings">Change the weights in Settings</a>`); });
export const inputs = {
  top3: (a, v) => { const [d, i] = a.split(','); editDay(d, D => { for (let j = 0; j < 3; j++) D.top3[j] ??= { t: '', done: false }; D.top3[i] = { t: v.trim(), done: v.trim() ? D.top3[i].done : false }; }); },
  notes: (d, v) => editDay(d, D => { D.notes = v; }), reflect: (d, v) => editDay(d, D => { D.reflect = v; }),
};
