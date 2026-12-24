// Where the sun and the moon are, worked out here from the date and the chosen city. Nothing is asked of any service, and no location is read.
import { S } from './store.js';
import { skyIn } from './themes.js';
export const CITIES = { tunis: ['Tunis', 36.81, 10.18], bizerte: ['Bizerte', 37.27, 9.87], nabeul: ['Nabeul', 36.45, 10.73], sousse: ['Sousse', 35.83, 10.64], monastir: ['Monastir', 35.78, 10.83], mahdia: ['Mahdia', 35.5, 11.06], kairouan: ['Kairouan', 35.68, 10.1], kef: ['Le Kef', 36.18, 8.71], kasserine: ['Kasserine', 35.17, 8.83], sfax: ['Sfax', 34.74, 10.76], gafsa: ['Gafsa', 34.42, 8.78], tozeur: ['Tozeur', 33.92, 8.13], gabes: ['Gabès', 33.88, 10.1], djerba: ['Djerba', 33.81, 10.85], medenine: ['Médenine', 33.35, 10.5], tataouine: ['Tataouine', 32.93, 10.45] };
const RAD = Math.PI / 180, DAY = 864e5, sin = a => Math.sin(a * RAD), cos = a => Math.cos(a * RAD);
const place = () => CITIES[S.settings.city] || CITIES.tunis;
// Declination of the sun, and the moment it stands highest on that day (the usual low-precision almanac formulas, good to about a minute).
function solar(ms, lon) {
  const n = (ms - Date.UTC(2000, 0, 1, 12)) / DAY, L = 280.46 + .9856474 * n, g = 357.528 + .9856003 * n, l = L + 1.915 * sin(g) + .02 * sin(2 * g), e = 23.439 - 4e-7 * n;
  const ra = Math.atan2(cos(e) * sin(l), cos(l)) / RAD, dec = Math.asin(sin(e) * sin(l)) / RAD, eq = ((L - ra + 180) % 360 + 360) % 360 - 180;   // degrees, 4 minutes each
  return { dec, noon: 720 - 4 * (lon + eq) };   // minutes after midnight UTC
}
// Height of the sun above the horizon, in degrees, and whether it is still climbing.
export function sunNow(ms = Date.now()) {
  const [, lat, lon] = place(), { dec, noon } = solar(ms, lon), h = (((ms % DAY) / 6e4 - noon) / 4 + 540) % 360 - 180;
  return { alt: Math.asin(sin(lat) * sin(dec) + cos(lat) * cos(dec) * cos(h)) / RAD, rising: h < 0 };
}
// Sunrise and sunset of the day that holds this moment. The -0.833 allows for the air bending the light and for the sun's own size.
export function sunTimes(ms = Date.now()) {
  const [, lat, lon] = place(), mid = Math.floor((ms + lon / 15 * 36e5) / DAY) * DAY, at = side => { let t = mid + DAY / 2; for (let i = 0; i < 3; i++) { const { dec, noon } = solar(t, lon); t = mid + (noon + side * 4 * Math.acos((sin(-.833) - sin(lat) * sin(dec)) / (cos(lat) * cos(dec))) / RAD) * 6e4; } return t; };
  return { rise: at(-1), set: at(1) };
}
// After sunset, or before sunrise.
export const sunDown = (ms = Date.now()) => { const { rise, set } = sunTimes(ms); return ms < rise || ms > set; };
export const cityName = () => place()[0];
export const clockOf = ms => { const d = new Date(ms); return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`; };
// The four lights of the drawings. Evening colours begin once the sun is 4 degrees down, some twenty minutes after sunset, and end as long before sunrise.
export const lightNow = (ms = Date.now()) => { const { alt, rising } = sunNow(ms); return alt < -4 ? 'night' : rising ? alt < 12 ? 'dawn' : 'day' : alt < 14 ? 'golden' : 'day'; };

// The sky of the welcome card: two colours that slide through these steps with the height of the sun. All are pale enough for the text on them.
const AM = [[-4, '#E9D3CF', '#F0DEC9'], [0, '#F0D3C4', '#F5E3CD'], [6, '#F3E0CD', '#F4EAD9'], [14, '#EFEADD', '#F2EBDC'], [40, '#E9EBDF', '#F3EDDF']];
const PM = [[-4, '#E3CDCB', '#EFD6BF'], [0, '#F0CFB9', '#F6E2C8'], [6, '#F2DCC0', '#F5E8D2'], [14, '#F1E8D6', '#F3EADA'], [40, '#E9EBDF', '#F3EDDF']];
const NIGHT = [[-18, '#262327', '#332A22'], [-10, '#2D272B', '#382C24'], [-4, '#3B2E30', '#43322A']];
const mix = (a, b, t) => '#' + [1, 3, 5].map(i => Math.round(parseInt(a.slice(i, i + 2), 16) * (1 - t) + parseInt(b.slice(i, i + 2), 16) * t).toString(16).padStart(2, '0')).join('');
const along = (T, x) => { if (x <= T[0][0]) return T[0].slice(1); for (let i = 1; i < T.length; i++) if (x <= T[i][0]) { const [a, b] = [T[i - 1], T[i]], t = (x - a[0]) / (b[0] - a[0]); return [mix(a[1], b[1], t), mix(a[2], b[2], t)]; } return T.at(-1).slice(1); };
// The moon as it really is tonight, from new to full and back.
export const moonAge = (ms = Date.now()) => (((ms - Date.UTC(2000, 0, 6, 18, 14)) / DAY / 29.530588853) % 1 + 1) % 1;
function moon(p) {
  const k = Math.cos(2 * Math.PI * p), r = 9, rx = Math.abs(k) * r, wax = p < .5, lit = `M10 1A9 9 0 0 ${wax ? 1 : 0} 10 19A${rx.toFixed(2)} 9 0 0 ${(k > 0) === wax ? 0 : 1} 10 1Z`;
  return `url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20"><circle cx="10" cy="10" r="9" fill="#F0E4C8" opacity=".12"/><path d="${lit}" fill="#F0E4C8"/></svg>`)}")`;
}
let was = '';
// Sets the colours of the sky and the place of the sun or moon. Called every minute; the style sheet makes each step a slow fade.
export function paintSky(eve, ms = Date.now()) {
  const { alt, rising } = sunNow(ms), r = document.documentElement.style, { rise, set } = sunTimes(ms), up = !eve;
  const [a, b] = skyIn(eve ? along(NIGHT, Math.min(alt, -4)) : along(rising ? AM : PM, Math.max(alt, -4)), eve);
  // Day: from the left at sunrise to the right at sunset. Night: the same path, from one sunset to the next sunrise.
  const len = up ? set - rise : DAY - (set - rise), from = up ? rise : ms > set ? set : set - DAY, q = Math.max(0, Math.min(1, (ms - from) / len)), arc = Math.sin(Math.PI * q);
  const key = [a, b, q.toFixed(3), eve].join(); if (key === was) return; was = key;
  r.setProperty('--sky1', a); r.setProperty('--sky2', b); r.setProperty('--ox', q.toFixed(3)); r.setProperty('--oy', (1 - arc).toFixed(3));
  r.setProperty('--od', eve ? 1 : Math.max(0, Math.min(1, (alt + 4) / 4)).toFixed(2)); r.setProperty('--orb', eve ? moon(moonAge(ms)) : 'none');
}
