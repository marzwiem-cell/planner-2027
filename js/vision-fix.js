// The shape of the vision board's data, and its repair when a backup is old or partial. No imports, so the store can use it.
export const CATS = [['Career & Education', '#385644'], ['Home & Lifestyle', '#A9825A'], ['Travel & Experiences', '#6F8F9C'], ['Style & Beauty', '#C08F88'], ['Health & Wellbeing', '#8FA07B'], ['Financial Freedom', '#C2A66B'], ['Spiritual Growth', '#7F7395'], ['Creativity & Personal Growth', '#B9785A']];
export const visionDefaults = () => ({ motto: '', view: 'free', cur: '', home: false, cats: CATS.map(([name, color], i) => ({ id: 'c' + (i + 1), name, color })), boards: [{ id: 'y2027', name: '2027', kind: 'year', archived: false, reflect: {} }, { id: 'long', name: 'Long-term vision', kind: 'long', archived: false, reflect: {} }], cards: [], feel: [] });
const obj = x => x && typeof x === 'object' && !Array.isArray(x), str = x => typeof x === 'string' ? x : '', num = (x, a, b, d) => Number.isFinite(+x) && x !== null && x !== '' ? Math.min(b, Math.max(a, +x)) : d;
const hex = c => /^#[0-9a-f]{6}$/i.test(c) ? c : '#8FA07B', withId = x => obj(x) && typeof x.id === 'string' && x.id;
export function fixVision(v) {
  v.cats = v.cats.filter(withId).map(c => ({ ...c, name: str(c.name), color: hex(c.color) }));
  v.boards = v.boards.filter(withId).map(b => ({ ...b, name: str(b.name) || 'Board', kind: b.kind === 'long' ? 'long' : 'year', archived: !!b.archived, reflect: obj(b.reflect) ? b.reflect : {} }));
  if (!v.boards.length) v.boards = visionDefaults().boards;
  v.cards = v.cards.filter(withId).map(c => ({ ...blankCard(), ...c, board: v.boards.some(b => b.id === c.board) ? c.board : v.boards[0].id, steps: Array.isArray(c.steps) ? c.steps.filter(obj) : [], w: num(c.w, 160, 1000, 470), h: num(c.h, 120, 1800, 470), x: num(c.x, 0, 840, 20), y: num(c.y, 0, 60000, 20),
    imgs: (Array.isArray(c.imgs) ? c.imgs : []).filter(withId).map(m => ({ ...m, r: num(m.r, .05, 20, 1), cx: num(m.cx, 0, 1, .5), cy: num(m.cy, 0, 1, .5), z: num(m.z, 1, 4, 1) })) }));
  v.feel = v.feel.filter(withId).map(f => ({ ...f, text: str(f.text) }));
  return v;
}
export const blankCard = () => ({ board: '', title: '', desc: '', quote: '', cat: '', year: '', date: '', notes: '', goal: '', steps: [], link: '', prio: false, status: 'dreaming', done: '', look: 'full', tone: 'ivory', imgs: [], x: 20, y: 20, w: 470, h: 470 });
