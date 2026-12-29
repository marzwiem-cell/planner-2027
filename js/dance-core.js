// The dance studio's songs and what it remembers. Plain rules, no page here.
import { addDays, isDate, sum } from './util.js';
// Famous songs, by the artists' own videos on YouTube. Tempos read on karaoke-version.com on 29 December 2026; "about" marks a recording whose tempo moves a little.
export const FAMOUS = [
  ['waka', 'Waka Waka', 'Shakira', 'pRpeEdMmmQ0', 127], ['yalili', 'Ya Lili', 'Balti, Hamouda', 'IJHPpTYtIqk', 92], ['vie', 'C’est la vie', 'Khaled', '5dWeeUIZFgA', 130], ['magic', 'Magic in the Air', 'Magic System, Chawki', 'BAkqJT_sMKQ', 128],
  ['feeling', 'Can’t Stop the Feeling', 'Justin Timberlake', 'ru0K8uYEZWw', 113], ['vivir', 'Vivir mi vida', 'Marc Anthony', 'kMNPv_HXffQ', 105], ['levit', 'Levitating', 'Dua Lipa', 'WHuBW3qKm9g', 103], ['sofia', 'Sofia', 'Alvaro Soler', 'qaZ0oAh4evU', 128],
  ['macarena', 'Macarena', 'Los del Río', 'zWaymcVmJ-A', 103, 1], ['uptown', 'Uptown Funk', 'Mark Ronson, Bruno Mars', 'OPf0YbXqDm0', 115], ['gotta', 'I Gotta Feeling', 'Black Eyed Peas', 'uSD4vsh1zDA', 128], ['monkey', 'Dance Monkey', 'Tones and I', 'q0hyYWKXF0Q', 98, 1],
].map(([id, name, by, vid, bpm, about]) => ({ id, name, by, kind: 'yt', vid, bpm, about }));
export const OURS = [['cancan', 'Can-can', 'Offenbach’s melody, with a dance beat', 128], ['jasmine', 'Jasmine night', 'A slow Latin sway', 104], ['rooftop', 'Rooftop disco', 'Bright and steady', 118]].map(([id, name, by, bpm]) => ({ id, name, by, kind: 'tune', bpm, t0: 0 }));
export const danceDefaults = () => ({ style: 'latin', ok: false, beat: {}, own: [] });
const obj = x => x && typeof x === 'object' && !Array.isArray(x), VID = /^[\w-]{11}$/, beatOk = b => obj(b) && b.bpm > 40 && b.bpm < 250 && isFinite(b.t0);
export function fixDance(D) {
  if (!['latin', 'aero', 'step'].includes(D.style)) D.style = 'latin';
  const seen = new Set(); D.own = D.own.filter(s => obj(s) && /^o[\w-]+$/.test(s.id) && !seen.has(s.id) && seen.add(s.id) && typeof s.name === 'string' && (s.kind === 'file' || s.kind === 'yt' && VID.test(s.vid))).map(s => ({ id: s.id, name: s.name.slice(0, 80) || 'My song', by: typeof s.by === 'string' ? s.by : '', kind: s.kind, ...(s.kind === 'yt' ? { vid: s.vid } : {}), bpm: s.bpm > 40 && s.bpm < 250 ? +s.bpm : 0 }));
  for (const k in D.beat) if (!beatOk(D.beat[k])) delete D.beat[k];
}
export const find = (D, id) => FAMOUS.find(s => s.id === id) || OURS.find(s => s.id === id) || D.own.find(s => s.id === id);
export const beatOf = (D, s) => s.kind === 'tune' ? { bpm: s.bpm, t0: 0 } : D.beat[s.id] || null;
export const pace = b => !b ? '' : b < 106 ? 'Gentle' : b < 121 ? 'Lively' : 'Fast';
// The eleven letters that name a video, from any kind of YouTube link.
export function videoId(link) {
  const t = String(link).trim(); if (VID.test(t)) return t; let u; try { u = new URL(/^https?:/i.test(t) ? t : 'https://' + t); } catch { return ''; }
  const h = u.hostname.replace(/^(www|m|music)\./, ''), p = u.pathname.split('/').filter(Boolean); if (!['youtu.be', 'youtube.com', 'youtube-nocookie.com'].includes(h)) return '';
  const v = h === 'youtu.be' ? p[0] : ['shorts', 'embed', 'live', 'v'].includes(p[0]) ? p[1] : u.searchParams.get('v'); return VID.test(v || '') ? v : '';
}
export const danced = D => sum((Array.isArray(D.dance) ? D.dance : []).map(x => +x.m || 0));
export const week = (dayOf, d) => sum(Array.from({ length: 7 }, (_, i) => danced(dayOf(addDays(d, -i)))));
