// The Cinematic Corner, as the rest of the planner sees it.
import { S, save } from './store.js';
import * as D from './cine-db.js';
import { page as pages } from './cine-views.js';
import { inputs, live, fetchFor, renew, records, applyRecords } from './cine-acts.js';
export { homeCinema } from './cine-views.js';
export { nightOn } from './cine-core.js';
export { inputs, live };
export const isOn = () => S.settings.cinema.on;
export const page = id => isOn() ? pages(id) : '<header class="head"><div><h1>Cinematic Corner</h1><p>It is switched off. Nothing in it was removed.</p></div></header><button class="btn" data-a="cn-on" data-p="">Open it again</button>';
export function afterDraw(id = '', here) { if (!here || !isOn() || !D.C.ready) return; const c = document.querySelector('.ltabs [aria-current]'); if (c) { const n = c.parentElement; n.scrollLeft = c.offsetLeft - n.clientWidth / 2 + c.offsetWidth / 2; } fetchFor(id); }
export const start = () => D.load().then(() => { D.redraw(); setTimeout(renew, 4000); });
// Films, journal, collections, movie nights and posters added by hand go into the planner's own backup. The TMDB key never does.
export const forBackup = () => D.C.ready && D.C.ok && (D.C.films.length || D.C.nights.length) ? { cinema: records() } : {};
export const fromBackup = j => applyRecords(j).then(D.redraw);
export const wipe = () => D.empty().then(D.redraw);
export const count = () => D.C.films.length;
export const turnOn = () => { S.settings.cinema.on = true; save(); };
