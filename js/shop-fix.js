// The shape of the wishlist and of the groceries, and their repair when a backup is old or partial. No imports, so the store can use it.
export const wishDefaults = () => ({ cats: [['beauty', 'Beauty'], ['clothes', 'Clothes'], ['accessories', 'Accessories'], ['electronics', 'Electronics'], ['home', 'Home'], ['other', 'Other']].map(([id, name]) => ({ id, name })), items: [], shops: [], helper: '' });
export const grocDefaults = () => ({ aisles: [['fresh', 'Fruit and vegetables'], ['bakery', 'Bakery'], ['meat', 'Meat and fish'], ['dairy', 'Dairy and eggs'], ['pantry', 'Pantry'], ['frozen', 'Frozen'], ['drinks', 'Drinks'], ['house', 'Home and cleaning'], ['hygiene', 'Hygiene'], ['other', 'Other']].map(([id, name]) => ({ id, name })), items: [], usual: [] });
const obj = x => x && typeof x === 'object' && !Array.isArray(x), str = x => typeof x === 'string' ? x : '', withId = x => obj(x) && typeof x.id === 'string' && x.id, list = x => Array.isArray(x) ? x : [];
export const blankWish = () => ({ name: '', cat: '', link: '', price: null, cur: '', size: '', note: '', desc: '', fav: false, imgs: [], got: '', at: '', fin: '' });
export function fixWish(w) {
  w.cats = w.cats.filter(withId).map(c => ({ id: c.id, name: str(c.name) || 'Category' })); w.shops = w.shops.filter(s => withId(s) && str(s.site)).map(s => ({ id: s.id, name: str(s.name) || s.site, site: s.site }));
  w.helper = /^https:\/\/[^\s]+$/.test(str(w.helper)) ? w.helper : '';
  w.items = w.items.filter(withId).map(x => ({ ...blankWish(), ...x, name: str(x.name), link: str(x.link), cur: str(x.cur), size: str(x.size), note: str(x.note), desc: str(x.desc), got: str(x.got), at: str(x.at), fin: str(x.fin), cat: w.cats.some(c => c.id === x.cat) ? x.cat : '', price: +x.price > 0 && isFinite(x.price) ? +x.price : null, imgs: list(x.imgs).filter(withId) }));
  return w;
}
export function fixGroc(g) {
  g.aisles = g.aisles.filter(withId).map(a => ({ id: a.id, name: str(a.name) || 'Aisle' })); if (!g.aisles.some(a => a.id === 'other')) g.aisles.push({ id: 'other', name: 'Other' });
  const at = id => g.aisles.some(a => a.id === id) ? id : 'other';
  g.items = g.items.filter(x => withId(x) && str(x.name)).map(x => ({ id: x.id, name: x.name, qty: str(x.qty), aisle: at(x.aisle), done: !!x.done }));
  g.usual = g.usual.filter(x => obj(x) && str(x.name)).map(x => ({ name: x.name, aisle: at(x.aisle), n: +x.n || 1 }));
  return g;
}
