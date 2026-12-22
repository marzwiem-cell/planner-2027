import * as U from './util.js';
import { S, save, tasksOn } from './store.js';
import { empty } from './motifs.js';
import { icon, cat, EVENT_CATS } from './icons.js';
import { A, head, sheet, on, toast, field, opts, download } from './ui.js';
import { eventsOn, evRow, upcoming, strip } from './views-home.js';
import { nightOn } from './cine.js';
import { restReason, inRamadan } from './plan.js';
import { taskRow, previewRow, title as courseTitle } from './views-study.js';
const { esc } = U;
let mode = 'month', cur = null, sel = null;
const ex = d => S.settings.exams.filter(e => e.date === d).map(e => ({ id: 'x', title: e.name + ' examination', cat: 'exam', fixed: true }));
const all = d => [...ex(d), ...eventsOn(d), ...nightOn(d)];
const chip = e => `<span class="ev" style="--c:${cat(e)[1]}">${icon(cat(e)[2])}<span>${e.time ? esc(e.time) + ' ' : ''}${esc(e.title)}</span></span>`;
const agenda = d => { const l = all(d), t = tasksOn(d), r = restReason(S.settings, S.events, d); return `<section class="card"><div class="ch"><h2>${U.fmt(d)}</h2></div>${r || inRamadan(S.settings, d) ? `<p class="soft sm" style="margin-bottom:8px">${[r && esc(r), inRamadan(S.settings, d) && 'Ramadan, expected dates'].filter(Boolean).join('. ')}</p>` : ''}${l.map(e => evRow(e, d, d).replace(/<span class="tag">.*?<\/span><\/button>/, `<span class="tag n">${cat(e)[0]}</span></button>`)).join('')}${t.length ? `<h3 style="margin:14px 0 4px">Study</h3>${t.map(x => d > U.today() ? previewRow(x) : taskRow(x)).join('')}` : ''}${!l.length && !t.length ? empty('A free day.') : ''}<button class="btn s" style="margin-top:14px" ${A('ev-new', d)}>${icon('plus')}Add an event</button></section>`; };
export function calendar() {
  const t = U.today(); cur ??= t; sel ??= t;
  const [y, m] = cur.split('-').map(Number), first = `${cur.slice(0, 7)}-01`;
  const title = mode === 'month' ? U.fmt(cur, { month: 'long', year: 'numeric' }) : mode === 'week' ? `${U.fmt(U.weekStart(cur), { day: 'numeric', month: 'short' })} to ${U.fmt(U.addDays(U.weekStart(cur), 6), { day: 'numeric', month: 'short', year: 'numeric' })}` : mode === 'day' ? U.fmt(cur, { day: 'numeric', month: 'long', year: 'numeric' }) : 'Upcoming';
  const nav = mode === 'list' ? `<h2>Upcoming</h2>` : `<div class="row gap8"><button class="ib" ${A('cal-move', -1)} aria-label="Previous">${icon('left')}</button><h2>${title}</h2><button class="ib" ${A('cal-move', 1)} aria-label="Next">${icon('right')}</button><button class="lk" ${A('cal-today')}>Today</button></div>`;
  let body = '';
  if (mode === 'month') {
    const st = U.weekStart(first), n = Math.ceil((U.dow(first) + U.daysInMonth(y, m)) / 7) * 7;
    body = `<div class="g g2"><div class="cal">${U.DOW.map(d => `<div class="dn">${d.slice(0, 3)}</div>`).join('')}${Array.from({ length: n }, (_, i) => { const d = U.addDays(st, i), l = all(d); return `<button class="cd ${d.slice(0, 7) === cur.slice(0, 7) ? '' : 'out'} ${d === t ? 'now' : ''} ${d === sel ? 'sel' : ''} ${restReason(S.settings, S.events, d) ? 'rest' : ''}" ${A('cal-day', d)} aria-label="${U.fmt(d)}${l.length ? ', ' + l.length + ' events' : ''}"><b>${+d.slice(8)}</b><span class="evs">${l.slice(0, 3).map(chip).join('')}</span>${l.length > 3 ? `<span class="more soft">${l.length - 3} more</span>` : ''}</button>`; }).join('')}</div><div>${agenda(sel)}</div></div>`;
  } else if (mode === 'week') body = `<div class="wk card">${[0, 1, 2, 3, 4, 5, 6].map(i => { const d = U.addDays(U.weekStart(cur), i), k = tasksOn(d); return `<section class="${d === t ? 'today' : ''}"><button class="wd" ${A('cal-open', d)} aria-label="${U.fmt(d)}"><span>${U.fmt(d, { weekday: 'short' })}</span><b>${+d.slice(8)}</b></button>${all(d).map(e => `<button style="width:100%" ${e.fixed ? A('go', e.go || 'settings') : A('ev-edit', e.id)}>${chip(e)}</button>`).join('')}<div class="st">${k.length ? `<b style="font-weight:550">${U.hm(U.sum(k.map(x => x.mins)))} of study</b>${[...new Set(k.map(courseTitle))].slice(0, 3).map(x => `<span lang="fr">${esc(x)}</span>`).join('')}` : esc(restReason(S.settings, S.events, d)) || 'Free'}</div></section>`; }).join('')}</div>`;
  else if (mode === 'day') body = `<div style="max-width:760px">${agenda(cur)}</div>`;
  else { const l = upcoming(t, 366); body = `<section class="card" style="max-width:760px">${l.map(x => evRow(x.e, x.d, t)).join('') || empty('No dates yet. Add your first one.', 'cup')}</section>`; }
  return head('Calendar', 'Birthdays, appointments, exams and everything between.', '', 'calendar') + strip(t) + `<div class="ch" style="flex-wrap:wrap;margin-top:18px">${nav}<div class="seg">${[['month', 'Month'], ['week', 'Week'], ['day', 'Day'], ['list', 'Upcoming']].map(([k, l]) => `<button class="chip" aria-pressed="${mode === k}" ${A('cal-mode', k)}>${l}</button>`).join('')}</div></div>${body}<div class="row wrap" style="margin-top:18px">${mode === 'week' || mode === 'list' ? `<button class="btn" ${A('ev-new', sel)}>${icon('plus')}Add an event</button>` : ''}<button class="btn o" ${A('ics')}>Send to phone calendar</button></div>`;
}
on('cal-mode', k => { mode = k; if (k !== 'month') cur = sel; }); on('cal-day', d => { sel = d; if (d.slice(0, 7) !== cur.slice(0, 7)) cur = d; });
on('cal-open', d => { mode = 'day'; cur = sel = d; }); on('cal-today', () => { cur = sel = U.today(); });
on('cal-move', n => { n = +n; if (mode === 'month') { let [y, m] = cur.split('-').map(Number); m += n; if (m < 1) { m = 12; y--; } if (m > 12) { m = 1; y++; } cur = `${y}-${String(m).padStart(2, '0')}-01`; } else { cur = U.addDays(cur, mode === 'week' ? 7 * n : n); sel = cur; } });
const form = e => field('Title', `<input name="title" required maxlength="120" value="${esc(e.title)}">`) +
  `<div class="row">${field('Date', `<input type="date" name="date" required value="${e.date}">`)}${field('Time, if any', `<input type="time" name="time" value="${esc(e.time)}">`)}</div>` +
  field('Category', `<select name="cat">${opts(Object.entries(EVENT_CATS).map(([k, v]) => [k, v[0]]), e.cat)}</select>`) +
  `<div class="row">${field('Repeats', `<select name="repeat">${opts([['none', 'Never'], ['daily', 'Every day'], ['weekly', 'Every week'], ['monthly', 'Every month'], ['yearly', 'Every year']], e.repeat || 'none')}</select>`)}${field('Remind me', `<select name="remind">${opts([['', 'No reminder'], [0, 'On the day'], [1, '1 day before'], [3, '3 days before'], [7, '1 week before'], [14, '2 weeks before'], [30, '1 month before']], e.remind ?? '')}</select>`)}</div>` +
  `<div class="row">${field('Last day, for a trip', `<input type="date" name="end" value="${e.end || ''}">`)}${field('Stop repeating after', `<input type="date" name="until" value="${e.until || ''}">`)}</div><label class="c"><input type="checkbox" name="noStudy" ${e.noStudy ? 'checked' : ''}> Keep this day free of study</label>` + field('Notes', `<textarea name="notes" maxlength="2000">${esc(e.notes)}</textarea>`);
const read = f => { if (!f.title.trim()) return 'Give the event a title.'; if (!U.isDate(f.date)) return 'Choose a valid date.'; if (f.end && f.end < f.date) return 'The last day is before the first.'; if (f.until && f.until < f.date) return 'The repeat stops before the event begins.'; return { ...f, title: f.title.trim(), noStudy: !!f.noStudy }; };
const saved = (e, before) => { save(); sel = e.date; if (e.noStudy || before?.noStudy) toast('Saved. Use “Rebuild my plan” in Settings to move study off that day.'); else toast('Saved'); };
on('ev-new', d => { const s = sheet('New event', form({ title: '', date: d || U.today(), time: '', cat: 'personal', notes: '' }), f => { const r = read(f); if (typeof r === 'string') return r; const e = { id: U.uid(), ...r }; S.events.push(e); saved(e); });
  s.querySelector('[name=cat]').onchange = x => { if (['birthday', 'anniversary'].includes(x.target.value)) { s.querySelector('[name=repeat]').value = 'yearly'; s.querySelector('[name=remind]').value = '7'; } }; });
on('ev-edit', id => { const e = S.events.find(x => x.id === id); if (!e) return; sheet('Edit event', form(e), f => { const r = read(f); if (typeof r === 'string') return r; const b = { ...e }; Object.assign(e, r); saved(e, b); }, { extra: `<button type="button" class="btn q" ${A('ev-del', id)}>Delete</button>` }); });
on('ev-del', id => { const b = S.events; S.events = b.filter(e => e.id !== id); save(); document.getElementById('dlg').close(); toast('Event deleted', () => { S.events = b; save(); dispatchEvent(new Event('planner:draw')); }); });
on('ics', () => {
  const q = s => String(s || '').replace(/([\\;,])/g, '\\$1').replace(/\n/g, '\\n'), c = d => d.replace(/-/g, ''), out = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Planner 2027//EN'], stamp = new Date().toISOString().replace(/[-:]|\.\d+/g, '');
  for (const e of [...S.events, ...S.settings.exams.map(x => ({ id: 'exam-' + x.id, title: x.name + ' examination', date: x.date, remind: 7 }))]) {
    out.push('BEGIN:VEVENT', `UID:${e.id}@planner2027`, `DTSTAMP:${stamp}`, `SUMMARY:${q(e.title)}`);
    // Tunisia is UTC+1 all year, so timed events are written in UTC.
    if (e.time) { const z = new Date(`${e.date}T${e.time}:00+01:00`), f = x => x.toISOString().replace(/[-:]|\.\d+/g, ''); out.push(`DTSTART:${f(z)}`, `DTEND:${f(new Date(+z + 36e5))}`); } else out.push(`DTSTART;VALUE=DATE:${c(e.date)}`, `DTEND;VALUE=DATE:${c(U.addDays(e.end || e.date, 1))}`);
    if (e.repeat && e.repeat !== 'none') out.push(`RRULE:FREQ=${e.repeat.toUpperCase()}${e.until ? ';UNTIL=' + c(e.until) + (e.time ? 'T235959Z' : '') : ''}`);
    if (e.notes) out.push(`DESCRIPTION:${q(e.notes)}`);
    // A birthday rings at each step from its first reminder to the day itself.
    if (e.remind !== '' && e.remind !== undefined) for (const n of e.cat === 'birthday' ? [...new Set([+e.remind, 7, 3, 1, 0])].filter(n => n <= +e.remind) : [+e.remind]) out.push('BEGIN:VALARM', 'ACTION:DISPLAY', `DESCRIPTION:${q(e.title)}`, `TRIGGER:${e.time ? `-P${n}D` : n ? `-P${n - 1}DT15H` : 'PT9H'}`, 'END:VALARM');
    out.push('END:VEVENT');
  }
  out.push('END:VCALENDAR'); download('planner-dates.ics', out.join('\r\n'), 'text/calendar'); toast('Calendar file saved. Open it to add your dates with their alarms.'); return false;
});
