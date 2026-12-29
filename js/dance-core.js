// The dance studio's songs and what it remembers. Plain rules, no page here.
import { addDays, isDate, sum } from './util.js';
// Famous songs, from the artists' own channels on YouTube, in the uploads that show a still cover rather than a clip where there is one (checked on 29 December 2026).
// Tempos read on karaoke-version.com the same day; "about" marks a recording whose tempo moves a little. No tempo: the taps find it.
export const MOODS = [['shore', 'Our shores', 'From Oran to Cairo. Shoulders first.'], ['world', 'Round the world', 'Johannesburg, Abidjan, Bombay, Brussels.'], ['latin', 'Latin night', 'Hips loose, windows open.'], ['disco', 'Disco ball', 'Best danced badly and with conviction.'], ['eighties', 'Leg warmers', 'Aerobics, as it was meant in 1984.'], ['now', 'Loud and new', 'The ones you already know by heart.']];
export const FAMOUS = Object.entries({
  shore: [['yalili', 'Ya Lili', 'Balti, Hamouda', 'cX8NKrUYad8', 92], ['didi', 'Didi', 'Khaled', '0wKDpjXcIUE', 99.08], ['daqat', '3 Daqat', 'Abu, Yousra', 'CxU84oELVyQ', 118], ['rayah', 'Ya Rayah', 'Rachid Taha', 'L8CDJhfcB1c', 101.04], ['vie', 'C’est la vie', 'Khaled', 'hToD6-5wJ_0', 130], ['salma', 'Salma ya Salama', 'Dalida', 'wZWE3QAgn50', 158, 1]],
  world: [['jeru', 'Jerusalema', 'Master KG, Nomcebo Zikode', 'wKgkoe3LeGo', 124, 1], ['waka', 'Waka Waka', 'Shakira, Freshlyground', 'Z_slTWayFK0', 127], ['magic', 'Magic in the Air', 'Magic System, Chawki', 'a8q8sg6LLHg', 128], ['chaiyya', 'Chaiyya Chaiyya', 'Sukhwinder Singh, Sapna Awasthi', '9MX-QejdVaQ', 90, 1], ['alors', 'Alors on danse', 'Stromae', 'gUbeQ7eb3nc', 120], ['calm', 'Calm Down', 'Rema, Selena Gomez', 'DKrelwjugQA', 107]],
  latin: [['suave', 'Suavemente', 'Elvis Crespo', 'I7HEkmFLsvs', 124, 1], ['vivir', 'Vivir mi vida', 'Marc Anthony', 'kMNPv_HXffQ', 105], ['carnaval', 'La vida es un carnaval', 'Celia Cruz', 'U9GpCX2GYhQ', 104, 1], ['kuduro', 'Danza Kuduro', 'Don Omar, Lucenzo', 'BbWY-avjDto', 130], ['bamboleo', 'Bamboleo', 'Gipsy Kings', 'ZKfHt-AVR48', 119, 1], ['lambada', 'Lambada', 'Kaoma', 'WMT5XzXFhUs', 118.05], ['sofia', 'Sofia', 'Alvaro Soler', 'kqN_-OAGa28', 128], ['macarena', 'Macarena', 'Los del Río', 'e5QEwE5Em24', 103, 1], ['sway', 'Sway', 'Michael Bublé', 'a90tZJHBklk', 126]],
  disco: [['laissez', 'Laissez-moi danser', 'Dalida', 'Ov7PDOA_FYA', 134, 1], ['september', 'September', 'Earth, Wind & Fire', '3cKtSlsYVEU', 126, 1], ['queen', 'Dancing Queen', 'ABBA', 'YkLLcIKhJ64', 101, 1], ['survive', 'I Will Survive', 'Gloria Gaynor', 'nXMPx4DDVWM', 116, 1], ['alex', 'Alexandrie Alexandra', 'Claude François', 'ZRaOzXS1slI', 126.93], ['murder', 'Murder on the Dancefloor', 'Sophie Ellis-Bextor', 'RCtTDJgxPDA', 117.29]],
  eighties: [['flash', 'Flashdance, What a Feeling', 'Irene Cara', '9HSxzkt0rTM', 123.8], ['physical', 'Physical', 'Olivia Newton-John', '-pJnLxpU9JI', 124.32], ['conga', 'Conga', 'Gloria Estefan, Miami Sound Machine', '5SXX-pWzOY8', 122, 1], ['girls', 'Girls Just Want to Have Fun', 'Cyndi Lauper', 'gvLMhpzYic0', 120.41], ['wham', 'Wake Me Up Before You Go-Go', 'Wham!', 'R14lGgHgVJM', 162.77]],
  now: [['feeling', 'Can’t Stop the Feeling', 'Justin Timberlake', 'YxRothF-QE4', 113], ['levit', 'Levitating', 'Dua Lipa', 'OsfAnsMY21M', 103], ['uptown', 'Uptown Funk', 'Mark Ronson, Bruno Mars', '7Ya2U8XN_Zw', 115], ['shake', 'Shake It Off', 'Taylor Swift', 'fnVNr2Ep9Ns', 160], ['blind', 'Blinding Lights', 'The Weeknd', 'J7p4bzqLvCw', 171], ['gotta', 'I Gotta Feeling', 'Black Eyed Peas', 'hs_yk24ghzA', 128], ['monkey', 'Dance Monkey', 'Tones and I', '0Yy9YzdmTJA', 98, 1]],
}).flatMap(([mood, l]) => l.map(([id, name, by, vid, bpm, about]) => ({ id, name, by, kind: 'yt', vid, bpm, about, mood })));
export const OURS = [['cancan', 'Can-can', 'Offenbach’s melody, with a dance beat', 128], ['jasmine', 'Jasmine night', 'A slow Latin sway', 104], ['rooftop', 'Rooftop disco', 'Bright and steady', 118]].map(([id, name, by, bpm]) => ({ id, name, by, kind: 'tune', bpm, t0: 0 }));
const classDefaults = () => ({ level: 1, len: 'auto', done: [], voice: false, music: false });   // the sessions with Camille
export const danceDefaults = () => ({ style: 'latin', ok: false, view: 'mix', beat: {}, own: [], class: classDefaults() });
const obj = x => x && typeof x === 'object' && !Array.isArray(x), VID = /^[\w-]{11}$/, beatOk = b => obj(b) && b.bpm > 40 && b.bpm < 250 && isFinite(b.t0);
export function fixDance(D) {
  if (!['latin', 'aero', 'step'].includes(D.style)) D.style = 'latin'; if (!['mix', 'front', 'back'].includes(D.view)) D.view = 'mix';
  const seen = new Set(); D.own = D.own.filter(s => obj(s) && /^o[\w-]+$/.test(s.id) && !seen.has(s.id) && seen.add(s.id) && typeof s.name === 'string' && (s.kind === 'file' || s.kind === 'yt' && VID.test(s.vid))).map(s => ({ id: s.id, name: s.name.slice(0, 80) || 'My song', by: typeof s.by === 'string' ? s.by : '', kind: s.kind, ...(s.kind === 'yt' ? { vid: s.vid } : {}), bpm: s.bpm > 40 && s.bpm < 250 ? +s.bpm : 0 }));
  const c = D.class = { ...classDefaults(), ...(obj(D.class) ? D.class : {}) }; if (![1, 2, 3].includes(c.level)) c.level = 1; if (!['auto', 'short', 'mid', 'long'].includes(c.len)) c.len = 'auto'; c.voice = c.voice === true; c.music = c.music === true;
  c.done = (Array.isArray(c.done) ? c.done : []).filter(x => obj(x) && /^\d{4}-\d\d-\d\d$/.test(x.d) && /^[a-z]+$/.test(x.s) && x.m > 0).map(x => ({ d: x.d, s: x.s, m: Math.min(180, Math.round(x.m)) || 1, l: [1, 2, 3].includes(x.l) ? x.l : 1, f: ['e', 'r', 'h'].includes(x.f) ? x.f : '', h: ['posture', 'balance', 'strength', 'supple', 'rhythm'].includes(x.h) ? x.h : '' }));
  for (const k in D.beat) if (!beatOk(D.beat[k])) delete D.beat[k];
}
export const find = (D, id) => FAMOUS.find(s => s.id === id) || OURS.find(s => s.id === id) || D.own.find(s => s.id === id);
export const beatOf = (D, s) => s.kind === 'tune' ? { bpm: s.bpm, t0: 0 } : (b => b && (!s.mood || b.v === s.vid) ? b : null)(D.beat[s.id]);   // a beat found on another recording of the song does not fit this one
export const pace = b => !b ? '' : b < 106 ? 'Gentle' : b < 121 ? 'Lively' : 'Fast';
// The eleven letters that name a video, from any kind of YouTube link.
export function videoId(link) {
  const t = String(link).trim(); if (VID.test(t)) return t; let u; try { u = new URL(/^https?:/i.test(t) ? t : 'https://' + t); } catch { return ''; }
  const h = u.hostname.replace(/^(www|m|music)\./, ''), p = u.pathname.split('/').filter(Boolean); if (!['youtu.be', 'youtube.com', 'youtube-nocookie.com'].includes(h)) return '';
  const v = h === 'youtu.be' ? p[0] : ['shorts', 'embed', 'live', 'v'].includes(p[0]) ? p[1] : u.searchParams.get('v'); return VID.test(v || '') ? v : '';
}
export const danced = D => sum((Array.isArray(D.dance) ? D.dance : []).map(x => +x.m || 0));
export const week = (dayOf, d) => sum(Array.from({ length: 7 }, (_, i) => danced(dayOf(addDays(d, -i)))));
