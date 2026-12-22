// The library, as the rest of the planner sees it.
import { S, save } from './store.js';
import * as D from './lib-db.js';
import { page as lib } from './lib-views.js';
import { readerPage, mount, leave, isReader, holds } from './lib-reader.js';
import { inputs as fields, live, showSpace, records, applyRecords } from './lib-acts.js';
import { inputs as voice } from './lib-voice.js';
const inputs = { ...fields, ...voice };
import * as Au from './lib-audio.js';
export const quiet = Au.quiet;
export { homeLibrary } from './lib-views.js';
export { inputs, live, holds, isReader };
export const isOn = () => S.settings.library.on;
export const shows = where => isOn() && S.settings.library.nav === where;
export const page = id => !isOn() ? lib('') && offPage() : isReader(id) && D.L.ready ? readerPage(id) : lib(id);
const offPage = () => '<header class="head"><div><h1>Library</h1><p>Your library is switched off. Nothing in it was removed.</p></div></header><button class="btn" data-a="l-on" data-p="">Open my library again</button>';
export function afterDraw(id, here) {
  if (here && isReader(id) && D.L.ready && isOn()) mount(id); else leave(); Au.afterDraw();
  if (!here) return; const c = document.querySelector('.ltabs [aria-current]'); if (c) { const n = c.parentElement; n.scrollLeft = c.offsetLeft - n.clientWidth / 2 + c.offsetWidth / 2; } if (id === 'options') showSpace();
}
export const start = () => D.load().then(D.redraw);
// The planner's own backup carries the library's records, never the book files.
export const forBackup = () => D.L.ready && D.L.ok && (D.L.books.length || D.L.notes.length) ? { library: records() } : {};
export const fromBackup = j => applyRecords(j).then(D.redraw);
export const wipe = () => D.emptyLibrary().then(D.redraw);
export const count = () => D.L.books.length;
export const turnOn = () => { S.settings.library.on = true; save(); };
