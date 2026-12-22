// Study material for the training pages: one file per finished course (summary, cards, oral case), and the mock papers.
import { esc } from './util.js';
import { COURSES } from './courses.js';
export const DATA = {};              // course id -> { sum, cards: [{ id, course, q, a }], cases: [{ id, course, q, a: [] }] }
export let PAPERS = [], loaded = false;
// French spacing: a sign never starts a line, and a comparison stays with its figure.
const tie = s => s.replace(/ ([:;?!»%])/g, '\u00a0$1').replace(/« /g, '«\u00a0').replace(/([<>≤≥]) (?=\d)/g, '$1\u00a0');
export const inline = s => esc(tie(s)).replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>').replace(/\*(.+?)\*/g, '<em>$1</em>');
export function parse(id, txt) {
  const part = {}; let k = '';
  for (const l of txt.replace(/\r/g, '').split('\n')) { const m = l.match(/^## (.+)/); if (m) part[k = m[1].trim()] = []; else if (k) part[k].push(l); }
  const qa = l => { const out = []; for (const x of l || []) { const t = x.trim(); let m; if ((m = t.match(/^\? \[([\w-]+)\] (.+)/))) out.push({ id: `${id}/${m[1]}`, course: id, q: m[2], a: [] }); else if (t.startsWith('! ') && out.length) out.at(-1).a.push(t.slice(2)); } return out; };
  return { sum: (part.Essentiel || []).join('\n').trim(), cards: qa(part.Cartes), cases: qa(part.Cas) };
}
const get = async u => { const r = await fetch(u); if (!r.ok) throw new Error(u); return r; };
// Everything is read once. A file that is missing only hides its own course.
export const ready = (async () => {
  await Promise.allSettled([
    (async () => { const ids = await (await get('data/train/index.json')).json(); await Promise.allSettled(ids.map(async id => { DATA[id] = parse(id, await (await get(`data/train/${id}.md`)).text()); })); })(),
    (async () => { PAPERS = (await (await get('data/train/mocks.json')).json()).papers; })(),
  ]);
  loaded = true;
  const h = location.hash, typing = document.activeElement?.matches('input,textarea,select');
  if (!document.getElementById('dlg')?.open && !typing && (/^#(train|study|course)/.test(h) || h === '#home' || !h)) dispatchEvent(new Event('planner:draw'));
})();
export const allCards = () => COURSES.flatMap(c => DATA[c.id]?.cards || []);
export const allCases = () => COURSES.flatMap(c => DATA[c.id]?.cases || []);
