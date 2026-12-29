// What Camille says, and how she decides. Written by hand, chosen by rules from what is saved on this device. No live AI, nothing is sent anywhere.
import { diff, hm } from './util.js';
import { SESSIONS, session } from './camille-class.js';
const pickBy = (l, n) => l[((n % l.length) + l.length) % l.length], num = d => [...d].reduce((a, c) => (a * 31 + c.charCodeAt(0)) % 9973, 7);
export const PHILOSOPHY = 'Movement is not merely exercise. It is the art of becoming more comfortable, confident and graceful in your own body.';
export const HONEST = 'I cannot see you, so I tell you what usually goes wrong and how to put it right. You tell me how it felt, and I choose the next session from that.';
export const LAST = [['posture', 'Standing tall', 'posture'], ['balance', 'Balance', 'balance'], ['strength', 'Strength', 'strength'], ['supple', 'Suppleness', 'supple'], ['rhythm', 'The rhythm', 'music'], ['', 'Nothing in particular', '']];
export const FEEL = [['e', 'Easy'], ['r', 'Just right'], ['h', 'Demanding']];
// What the record says.
export function record(C, today) {
  const l = C.done, last = l.at(-1), since = last ? diff(last.d, today) : null, inDays = n => l.filter(x => diff(x.d, today) < n && x.d <= today), weeks = Array.from({ length: 8 }, (_, i) => l.some(x => { const k = diff(x.d, today); return k >= i * 7 && k < i * 7 + 7; })), run = weeks.indexOf(false) < 0 ? 8 : weeks.indexOf(false);
  return { n: l.length, last, since, week: inDays(7).length, month: inDays(28).length, mins: l.reduce((a, x) => a + x.m, 0), run, tried: new Set(l.map(x => x.s)).size };
}
// The next session, and why.
export function recommend(C, today) {
  const r = record(C, today), l = C.done, last = r.last; if (!last) return { id: 'posture', why: 'We begin where every dancer begins, with how you stand.' };
  const recent = l.slice(-2).map(x => x.s), free = SESSIONS.filter(s => !recent.includes(s.id));
  if (last.d === today) return last.s === 'supple' ? { id: 'arms', why: 'Only if you wish for more today. This one is all breath and arms.' } : { id: 'supple', why: 'Only if you wish for more today. This one gives the muscles back their length.' };
  if (last.f === 'h') { const id = last.s === 'arms' ? 'supple' : 'arms'; return { id, why: 'The last one asked a good deal of you, so today is softer.' }; }
  const h = LAST.find(x => x[0] && x[0] === last.h); if (h && h[2] !== last.s) return { id: h[2], why: `Last time, ${h[1].toLowerCase()} asked the most of you. A little practice there will change everything else.` };
  if (h) { const id = pickBy(free, l.length).id; return { id, why: `We leave ${h[1].toLowerCase()} to settle for a day, and come back to it.` }; }
  const never = SESSIONS.find(s => !l.some(x => x.s === s.id)); if (never) return { id: never.id, why: 'You have not tried this one yet, and you are ready for it.' };
  const old = free.map(s => [s, l.findLast(x => x.s === s.id).d]).sort((a, b) => a[1] < b[1] ? -1 : 1)[0][0]; return { id: old.id, why: 'It has been a while since this one. You will notice what has changed.' };
}
// Her word about the level: offered, never imposed.
export function level(C) {
  const l = C.done.filter(x => x.l === C.level), t = l.slice(-3); if (C.level < 3 && t.length === 3 && t.every(x => x.f === 'e' || x.f === 'r') && t.filter(x => x.f === 'e').length > 1) return { to: C.level + 1, say: 'The last sessions sat easily on you. I think you are ready for the next level.' };
  if (C.level > 1 && l.length > 1 && l.slice(-2).every(x => x.f === 'h')) return { to: C.level - 1, say: 'Two demanding sessions in a row. Going one level down for a while is how dancers build, not a step back.' }; return null;
}
const HOUR = h => h < 5 ? 'Good evening' : h < 12 ? 'Good morning' : h < 18 ? 'Good afternoon' : 'Good evening';
export const greeting = (name, h) => HOUR(h) + (name ? `, ${name}` : '');
const DAYS = [
  'Before anything else, let the shoulders fall. There. We can begin.', 'You do not need to feel ready. You only need to stand up, and I will do the rest with you.', 'Today I would like you to move a little slower than you think you should.', 'Look at one point far away and grow towards it. That is already posture.', 'The room is quiet and the floor is warm. Take what you need from it.', 'We are not looking for a perfect line. We are looking for an attentive one.', 'A good plié is a conversation with the floor. Shall we have one?', 'Ten careful minutes are worth more to me than an hour done in a hurry.', 'Leave the day at the door. It will still be there afterwards, and it will feel lighter.', 'Grace is only strength that has stopped making noise.', 'Breathe out longer than you breathe in. The neck will understand.', 'Let us choose one detail today, and do that one well.', 'Your feet have carried you all day. Let us give them something beautiful to do.', 'If the mind is busy, give it a movement to follow. It will settle.'];
const EVENING = ['The day is nearly done. Let us undo it gently, from the neck down.', 'In the evening I like soft light and slow arms. Join me?', 'You have been carrying the day in your shoulders. Come, put it down here.'], MORNING = ['The body wakes up joint by joint. We will not rush it.', 'A few movements before the day begins, and you will wear it differently.', 'Morning light, a tall spine, one long breath. It is enough to start.'];
const BACK = ['It is good to see you here again. The atelier kept your place, and nothing is lost.', 'You are back. We begin simply, and the body will remember more than you expect.', 'Welcome back. No catching up, only today.'];
// The message of the day. exam: one is near; min: a Minimum Day; songs: danced to a song lately.
export function message(C, today, hour, { exam = false, min = false, songs = 0 } = {}) {
  const r = record(C, today), n = num(today), l = r.last;
  if (!l) return songs ? 'I am Camille, the mentor of this atelier. You already dance to your songs, and I will help you do it with more ease, from the feet to the fingertips.' : 'I am Camille, the mentor of this atelier. I show each movement, explain what it is for, and stay beside you until it feels like yours.';
  if (l.d === today) return pickBy(['You have already practised today. What remains is water, and rest.', 'That was good work today. Notice how you are standing right now.', 'Enough for today, unless you truly want more. Rest is part of the training.'], r.n);
  if (min) return 'A small day is still a day. Five minutes with me, or simply three long breaths by the barre.';
  if (r.since >= 7) return pickBy(BACK, r.n);
  if (l.f === 'h') return 'You worked with real effort last time. Today we let that settle, and move with less weight.';
  const mark = [5, 10, 15, 20, 30, 40, 50, 75, 100].find(x => x === r.n); if (mark) return `${mark} sessions together. I can plan more for you now, because you have built something to stand on.`;
  if (r.run >= 3 && n % 3 === 0) return `This is the ${['', '', '', 'third', 'fourth', 'fifth', 'sixth', 'seventh', 'eighth'][r.run]} week running that you have come to the barre. That regularity is where technique comes from.`;
  if (r.week >= 3 && n % 3 !== 1) return 'Several times this week already. You are building the habit quietly, which is the best way.';
  if (l.f === 'e' && r.since <= 3) return 'Last time looked easy to you. Today, keep the same movements and ask for more precision.';
  if (exam && n % 2) return pickBy(['Your days are full at the moment, so I keep us brief. Stand up, breathe, move, and go back to your books taller.', 'You have been sitting a great deal. Give me a few minutes for your back and your neck.', 'No long sessions for now. A short one, done with care, is exactly right for these weeks.'], n);
  return pickBy(hour >= 18 || hour < 5 ? [...EVENING, ...DAYS] : hour < 11 ? [...MORNING, ...DAYS] : DAYS, n);
}
export const TIPS = ['Standing in a queue? Put the weight evenly on both feet and let the crown of the head rise.', 'When you sit to work, place both feet flat and let the ribs rest above the hips.', 'Walk through a door as if someone had just opened it for you.', 'To soften the shoulders, lift them to the ears, wait, and let them drop.', 'Turnout begins at the hips. If the knees complain, turn the feet out less.', 'In a balance, the eyes do half of the work. Choose a point and stay with it.', 'Beautiful arms begin between the shoulder blades. The hand is only the last word.', 'Lower the heels slowly. The quiet way down builds the ankle as much as the way up.', 'Long stretches belong after moving, never before.', 'Practise your transitions. The way you leave a position is what people remember.', 'If you lose the rhythm, stop the feet, keep the breath, and come back in.', 'A mirror is useful for a moment. Then turn away from it and feel the same thing.'];
export const tip = today => pickBy(TIPS, num(today) + 5);
// ---- During the session
export const CALM = ['Beautifully calm.', 'Stay with it, nothing to hurry.', 'Keep the breath moving.', 'Lengthen a little more. Yes.', 'Soft face, long neck.', 'The last ones are the ones that teach.', 'Good. Now the same, with less effort.'];
export const REST = ['Breathe. Let the arms hang.', 'Shake out the feet and the hands.', 'Rest. Shoulders down, jaw soft.', 'A quiet moment. Drink if you like.'];
export const calm = i => pickBy(CALM, i), rest = i => pickBy(REST, i);
// ---- After it
export function closing(C, today) {
  const r = record(C, today), n = r.n, s = session(r.last.s);
  const t = n === 1 ? 'Your first session with me. You came, you tried, you finished.' : [5, 10, 20, 50, 100].includes(n) ? `${n} sessions, one quiet practice at a time. I am proud of the way you work.` : r.run >= 3 && n % 4 === 0 ? `${r.run} weeks in a row. This is what a practice looks like.` : pickBy(['That was careful work. I hope you feel a little taller.', 'You finished with the same attention you began with. That is rare.', `${s.g} is a patient teacher, and so are you.`, 'Well danced. Stand still for one breath and notice the difference.', 'Every one of those repetitions is yours now.'], n);
  const more = n === 1 ? '' : r.week > 1 ? `This was number ${r.week} in the last seven days.` : r.mins >= 60 ? `Together we have moved for ${hm(r.mins)}.` : ''; return [t, more];
}
const ANSWER = { posture: 'Then think of the crown of your head three times tomorrow, wherever you are. It counts as practice.', balance: 'Balance answers quickly to practice. Until next time, stand on one leg beside the sink while you brush your teeth, a hand close to the edge.', strength: 'That is honest work, and it comes with repetition. Leave a day before the next strength session.', supple: 'Suppleness is slow and faithful. Stretch only when you are warm, and never to the point of pain.', rhythm: 'Then listen first and move later. Clap the beat for a few bars before you step.' };
export const answer = (f, h) => [f === 'h' ? 'Thank you for telling me. Next time I choose something softer.' : f === 'e' ? 'Good. Then we can ask for more precision, and soon for more.' : f === 'r' ? 'That is exactly where I want you, stretched a little and never strained.' : '', ANSWER[h] || ''].filter(Boolean).join(' ');
// Her reading of the practice so far, in one sentence.
export function reading(C, today) {
  const r = record(C, today), h = {}; for (const x of C.done.slice(-8)) if (x.h) h[x.h] = (h[x.h] || 0) + 1; const top = Object.entries(h).sort((a, b) => b[1] - a[1])[0];
  if (r.n < 3) return 'Two or three more sessions, and I will know better what suits you.';
  const parts = [r.tried >= SESSIONS.length ? 'You have worked on every side of the technique.' : `You have explored ${r.tried} of the ${SESSIONS.length} themes.`]; if (top && top[1] > 1) parts.push(`${LAST.find(x => x[0] === top[0])[1]} is where you ask me for help most often, so I keep bringing it back.`); else if (r.month >= 8) parts.push('You come regularly, and it shows in how much we can do.'); return parts.join(' ');
}
