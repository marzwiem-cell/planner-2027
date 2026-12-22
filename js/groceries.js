// The grocery list: written by hand, ticked in the store, and it works without a connection.
import * as U from './util.js';
import { S, save } from './store.js';
import { A, on, head, toast, opts, field, sheet, closeSheet } from './ui.js';
import { icon } from './icons.js';
import { empty } from './motifs.js';
import { editRows } from './wish-edit.js';
import { addTx } from './views-finance.js';
const { esc } = U, G = () => S.groc, redraw = () => dispatchEvent(new Event('planner:draw'));
let typed = '';
const plain = s => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/\s+/g, ' ').trim(), same = (a, b) => plain(a) === plain(b);
// "2 kg tomatoes", "6 eggs", "milk x2". The amount is kept as written.
const UNIT = 'kg|g|gr|l|ml|cl|packs?|packets?|boxes|box|bottles?|cans?|bags?|jars?|paquets?|bouteilles?|boites?|boîtes?|sachets?|pots?|pieces?|pièces?';
export function parse(s) {
  s = s.replace(/\s+/g, ' ').trim(); let m;
  if ((m = s.match(new RegExp(`^(\\d+(?:[.,/]\\d+)?\\s?(?:${UNIT}))\\s+(?:of |de |d['’])?(.+)$`, 'i'))) || (m = s.match(/^(\d+(?:[.,/]\d+)?)\s+(.+)$/))) return { qty: m[1], name: m[2] };
  if ((m = s.match(/^(.+?)\s+[x×]\s?(\d+)$/i))) return { qty: m[2], name: m[1] };
  if ((m = s.match(new RegExp(`^(.+?)\\s+(\\d+(?:[.,/]\\d+)?\\s?(?:${UNIT}))$`, 'i')))) return { qty: m[2], name: m[1] };
  return { qty: '', name: s };
}
// A first guess at the aisle, in English and French. A correction is remembered and always wins.
const GUESS = [
  ['frozen', 'frozen|surgele[a-z]*|glace|ice cream|glacons?'],
  ['house', 'detergent|lessive|javel|bleach|sponges?|eponges?|bin bags?|sacs? poubelle|foil|aluminium|dish ?soap|liquide vaisselle|bulbs?|ampoules?|batter(?:y|ies)|piles|napkins?|serviettes en papier|paper towels?|essuie.tout|candles?|bougies?|softener|adoucissant'],
  ['hygiene', 'shampoo|shampooing|conditioner|apres.shampooing|soap|savon|toothpaste|dentifrice|toothbrush|brosse a dents|deodorant|cotton|coton|tissues?|mouchoirs?|toilet paper|papier toilette|pads|tampons?|razors?|rasoirs?|shower gel|gel douche|sunscreen|wipes|lingettes'],
  ['pantry', 'tomato paste|concentre de tomate|coconut milk|lait de coco|peanut butter|beurre de cacahuetes?|chocolate|chocolat'],
  ['drinks', 'water|eau|juice|jus|coffee|cafe|tea|^the$|the vert|soda|cola|lemonade|citronnade'],
  ['dairy', 'milk|lait|yog(?:h)?urts?|yaourts?|cheese|fromage|butter|beurre|cream|creme|eggs?|oeufs?|ricotta|mozzarella|gruyere|leben|raib'],
  ['meat', 'chicken|poulet|meat|viande|beef|boeuf|lamb|agneau|turkey|dinde|escalopes?|fish|poissons?|tuna steak|salmon|saumon|shrimps?|crevettes?|merguez|minced|sardines? fraiches?'],
  ['bakery', 'bread|pain|baguettes?|croissants?|tabouna|toast|brioche|cakes?|gateaux?|pita'],
  ['pantry', 'pasta|pates?|spaghetti|macaroni|rice|riz|couscous|flour|farine|sugar|sucre|salt|sel|pepper|poivre|oil|huile|olive oil|vinegar|vinaigre|harissa|tuna|thon|canned|conserves?|honey|miel|jam|confiture|cereals?|cereales|oats|avoine|biscuits?|cookies|chips|nuts|almonds?|amandes?|walnuts?|noix|dates|dattes|spices?|epices|cumin|cinnamon|cannelle|lentils?|lentilles?|chickpeas?|pois chiches|beans|semolina|semoule|yeast|levure|vanilla|vanille|ketchup|mayonnaise|mustard|moutarde|olives?|mloukhia'],
  ['fresh', 'tomato(?:es)?|tomates?|potato(?:es)?|pommes? de terre|onions?|oignons?|garlic|ail|carrots?|carottes?|cucumbers?|concombres?|lettuce|laitue|salade|salad|spinach|epinards?|zucchini|courgettes?|eggplants?|aubergines?|bell peppers?|poivrons?|piments?|mushrooms?|champignons?|apples?|pommes?|bananas?|bananes?|oranges?|lemons?|citrons?|strawberr(?:y|ies)|fraises?|grapes?|raisins?|avocado(?:s|es)?|avocats?|fruits?|vegetables?|legumes?|parsley|persil|mint|menthe|coriander|coriandre|pears?|poires?|kiwis?|clementines?|mandarines?|broccoli|brocolis?|cabbage|chou|fennel|fenouil|artichokes?|artichauts?|pumpkin|citrouille|potiron|celery|celeri|ginger|gingembre|pomegranates?|grenades?|melon|watermelon|pasteque'],
].map(([k, r]) => [k, new RegExp(`(?:^|[^a-z])(?:${r})(?![a-z])`)]);
export function aisleOf(name) {
  const known = G().usual.find(u => same(u.name, name)); if (known) return known.aisle;
  const n = plain(name).replace(/œ/g, 'oe'), k = GUESS.find(([, r]) => r.test(n))?.[0]; return k && G().aisles.some(a => a.id === k) ? k : 'other';
}
const remember = (name, aisle, more = 0) => { const u = G().usual.find(x => same(x.name, name)); if (u) { u.aisle = aisle; u.n += more; } else G().usual.push({ name, aisle, n: 1 }); };
export function add(text) {
  let n = 0;
  for (const part of text.split(/[\n;]+|,(?!\d)|(?<!\d),/)) {
    const p = parse(part); if (!p.name) continue; p.name = p.name.slice(0, 80); n++;
    const old = G().items.find(x => same(x.name, p.name)), aisle = old?.aisle || aisleOf(p.name);
    if (old) { if (old.done) { old.done = false; old.qty = p.qty; } else if (p.qty) old.qty = p.qty; } else G().items.push({ id: U.uid(), ...p, aisle, done: false });
    if (!old || old.done) remember(p.name, aisle, 1);
  }
  if (n) save(); return n;
}
const row = x => `<div class="task g-row ${x.done ? 'done' : ''}"><button class="g-hit" aria-pressed="${x.done}" ${A('g-tick', x.id)}><span class="tick" aria-hidden="true">${icon('check')}</span><span class="t" dir="auto">${esc(x.name)}</span>${x.qty ? `<span class="tag n">${esc(x.qty)}</span>` : ''}</button><button class="ib" ${A('g-edit', x.id)} aria-label="Change ${esc(x.name)}">${icon('edit')}</button></div>`;
export function groceries() {
  const l = G().items, todo = l.filter(x => !x.done), got = l.filter(x => x.done), again = G().usual.filter(u => !l.some(x => same(x.name, u.name))).sort((a, b) => b.n - a.n).slice(0, 14);
  return head('Groceries', todo.length ? `${todo.length} ${todo.length === 1 ? 'thing' : 'things'} to pick up.` : got.length ? 'Everything is in the basket.' : 'Write it here, tick it in the store.', '', 'groceries') + `<form class="card g-add" id="g-form"><label for="gq" class="soft sm">What do you need? Several at once is fine, with commas.</label><div class="row"><input id="gq" data-i="gq" maxlength="600" enterkeyhint="done" autocomplete="off" dir="auto" placeholder="2 kg tomatoes, milk, bread" value="${esc(typed)}"><button class="btn" type="submit" aria-label="Add">${icon('plus')}</button></div></form>` +
  (again.length ? `<section class="g-again"><div class="ch"><h3>Add again</h3><button class="lk" ${A('g-usual')}>Edit</button></div><div class="chips">${again.map(u => `<button class="chip" ${A('g-again', u.name)} dir="auto">${icon('plus')}${esc(u.name)}</button>`).join('')}</div></section>` : '') +
  `<section class="card">${todo.length ? G().aisles.map(a => [a, todo.filter(x => x.aisle === a.id)]).filter(x => x[1].length).map(([a, xs]) => `<div class="g-aisle"><h3 dir="auto">${esc(a.name)}</h3>${xs.map(row).join('')}</div>`).join('') : empty(got.length ? 'All done. Well shopped.' : 'Your list is empty.', 'cup')}</section>` +
  (got.length ? `<section class="card g-got"><div class="ch"><h2>In the basket</h2><button class="btn o s" ${A('g-clear')}>Finish shopping</button></div>${got.map(row).join('')}</section>` : '') +
  `<div class="row wrap g-end">${todo.length ? `<button class="btn o s" ${A('g-send')}>${icon('share')}Send the list</button>` : ''}<button class="lk" ${A('g-aisles')}>Edit aisles</button></div>`;
}
export function afterDraw() { const f = document.getElementById('g-form'); f.onsubmit = e => { e.preventDefault(); const q = f.querySelector('input'), v = q.value; typed = ''; q.value = ''; if (add(v)) redraw(); document.getElementById('gq').focus(); };
  // A list copied from a message has one thing per line; a one-line field would run them together.
  f.querySelector('input').onpaste = e => { const t = e.clipboardData?.getData('text') || ''; if (!/\n/.test(t.trim())) return; e.preventDefault(); const i = e.target; i.setRangeText(t.trim().split(/\s*\n\s*/).map(x => x.replace(/^[-•*]\s*/, '')).join(', '), i.selectionStart, i.selectionEnd, 'end'); typed = i.value; }; }
export const live = ['gq'];
export const inputs = { gq: (_, v) => { typed = v; return false; } };
const find = id => G().items.find(x => x.id === id);
on('g-tick', id => { const x = find(id); x.done = !x.done; save(); });
on('g-again', n => { add(n.replace(/,/g, ' ')); });
on('g-edit', id => { const x = find(id); sheet('Change', field('Name', `<input name="name" maxlength="80" required dir="auto" value="${esc(x.name)}">`) + field('How much', `<input name="qty" maxlength="30" dir="auto" value="${esc(x.qty)}">`) + field('Aisle', `<select name="aisle">${opts(G().aisles.map(a => [a.id, a.name]), x.aisle)}</select>`), f => { if (!f.name.trim()) return 'Write a name.'; const u = G().usual.find(y => same(y.name, x.name)); if (u && !same(f.name, x.name)) G().usual = G().usual.filter(y => y !== u); Object.assign(x, { name: f.name.trim(), qty: f.qty.trim(), aisle: f.aisle }); remember(x.name, x.aisle); save(); }, { extra: `<button type="button" class="btn q" ${A('g-del', id)}>Remove</button>` }); return false; });
on('g-del', id => { const was = G().items; G().items = was.filter(x => x.id !== id); save(); closeSheet(); toast('Removed', () => { G().items = was; save(); redraw(); }); });
on('g-clear', () => {
  const was = G().items; G().items = was.filter(x => !x.done); save(); const undo = () => { G().items = was; save(); redraw(); };
  toast('Basket cleared', undo); if (S.fin.on) { sheet('Shopping finished', '<p>Would you like to record what you paid?</p>', () => { setTimeout(() => addTx({ cat: S.fin.cats.includes('Food') ? 'Food' : S.fin.cats[0], note: 'Groceries' }), 60); }, { save: 'Record it', extra: `<button type="button" class="btn o" ${A('g-skip')}>Not now</button>` }); }
});
on('g-skip', () => { closeSheet(); return false; });
on('g-aisles', () => { editRows('Aisles', G().aisles, l => { if (!l.some(a => a.id === 'other')) l.push({ id: 'other', name: 'Other' }); G().aisles = l; for (const x of [...G().items, ...G().usual]) if (!l.some(a => a.id === x.aisle)) x.aisle = 'other'; save(); }, 'Put them in the order of your store. Clear a name to remove an aisle; what was in it moves to the last one, Other.', 'other'); return false; });
on('g-usual', () => { sheet('Things you buy again', G().usual.slice().sort((a, b) => b.n - a.n).map(u => `<div class="row sp"><span dir="auto">${esc(u.name)}</span><button type="button" class="ib" ${A('g-forget', u.name)} aria-label="Forget ${esc(u.name)}">${icon('close')}</button></div>`).join(''), null); return false; });
on('g-forget', (n, b) => { G().usual = G().usual.filter(u => u.name !== n); save(); b.closest('.row').remove(); return false; });
on('g-send', async () => { const txt = G().aisles.map(a => [a.name, G().items.filter(x => !x.done && x.aisle === a.id)]).filter(x => x[1].length).map(([a, l]) => `${a}\n${l.map(x => `- ${x.name}${x.qty ? ` (${x.qty})` : ''}`).join('\n')}`).join('\n\n');
  try { if (navigator.share) await navigator.share({ text: txt }); else { await navigator.clipboard.writeText(txt); toast('List copied'); } } catch (e) { if (e.name !== 'AbortError') toast('Sending did not work here.'); } return false; });
