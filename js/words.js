// Kind words, written for this planner. None of them scold, compare or count what was not done.
import { S } from './store.js';
import { toast } from './ui.js';
const DAILY = [
  'Begin gently. A calm start is still a start.', 'You do not need to feel ready. You only need the first page.', 'What you learn today will one day reassure someone lying in a hospital bed.', 'Small and steady has carried you this far.',
  'Be as patient with yourself as you are with your patients.', 'One course, one breath, one hour at a time.', 'You have done hard things before, tired and unsure, and you did them well.', 'Let today be simple. Simple is enough.',
  'Your pace is allowed to be yours.', 'There is quiet strength in opening the book again.', 'You are building something no one can take from you.', 'A good day is not a perfect day. It is one you were present in.',
  'The surgeon you are becoming is already in the way you care.', 'Do the next thing with love, then the next.', 'You are allowed to be proud before the result.', 'Rest is part of the work, not a break from it.',
  'What feels slow today is becoming solid.', 'Open the window, breathe in, begin.', 'You carry a lot, and you carry it with grace.', 'Every page you turn is a promise you keep to yourself.',
  'Nobody sees all the effort. It counts all the same.', 'Trust the plan for today. Tomorrow has its own.', 'Your worth was never going to be decided by an exam.', 'Let your best be different from one day to the next.',
  'There is time. Take the first small piece of it.', 'Flowers do not hurry, and still they open.', 'You know more this morning than you did a month ago.', 'Be kind to the person doing all this work. That is you.',
  'One clear idea learned well is worth a hurried chapter.', 'You chose a demanding road because you have the heart for it.', 'Breathe out. Shoulders down. You can do this.', 'Today only asks for today.',
  'Someone who loves you is already proud of you.', 'Curiosity will take you further than pressure.', 'Whatever you finish today is a gift to the you of tomorrow.', 'It is fine to start again as often as you need.',
  'Keep a little joy in the day: a flower, a walk, a call.', 'You are not behind. You are on your way.', 'Steady hands begin with a steady heart.', 'May this day be light on you.',
];
const REST = ['Today is for resting. Nothing is waiting for you here.', 'A day off is well earned. Let your mind wander.', 'No plan today, and that is the plan.', 'Rest without explaining it to anyone.'];
const NEAR = ['You have prepared for this with real care. Let it come.', 'Nothing new is needed now, only what you already hold.', 'You are ready enough. Sleep, eat, and trust your work.'];
const EXAM = 'Today you simply show what you have built. Read slowly, breathe, begin with what you know.';
const nth = d => Math.round(Date.parse(d + 'T00:00:00Z') / 864e5);
export function wordOf(d, rest) {
  const left = S.settings.exams.map(e => (Date.parse(e.date) - Date.parse(d)) / 864e5).filter(n => n >= 0).sort((a, b) => a - b)[0], n = nth(d);
  if (left === 0) return EXAM; if (left <= 3) return NEAR[n % NEAR.length];
  return rest ? REST[n % REST.length] : DAILY[n * 7 % DAILY.length];
}
const DONE = {
  study: ['Well done. That one is yours now.', 'Beautiful work. Let it settle for a moment.', 'You showed up for yourself. That matters.', 'Another page of the surgeon you are becoming.', 'That took real concentration. Bravo.', 'Done, and done with care.', 'One more course your future patients can count on.', 'You did it. Stretch, breathe, smile a little.', 'Quiet, serious work. Be proud of it.', 'Look at you, moving forward.', 'That effort will still be there on exam day.', 'Lovely. Your bookshelf is growing.'],
  recall: ['Remembering is where learning becomes yours. Well done.', 'Each return makes it stronger. Bravo.', 'You came back to it, and that is what makes it last.', 'Good. Even what you hesitated on is firmer now.'],
  hard: ['Writing under the clock is hard, and you did it.', 'That was exam practice, the real thing. Bravo.', 'You trained the hardest part today. Well done.'],
  studyday: ['Everything planned for today is done. Close the books with a light heart.', 'Your study day is complete. The evening is all yours.', 'All of today is finished. What a lovely thing to say.'],
  own: ['Done, just as you wanted.', 'A small promise to yourself, kept.', 'Lovely. That one is for you.', 'Little by little, it becomes part of you.'],
  top3: ['Done. One thing less to carry.', 'That mattered, and you did it.', 'Lovely, one priority behind you.', 'Well done. Enjoy the space it leaves.'],
  top3all: ['All your priorities are done. The rest of the day is a bonus.', 'Everything that mattered most today is done. Bravo.'],
  prayers: ['All five prayers. May Allah accept them.', 'Your five prayers are complete. May they bring you peace.'],
  quran: ['Your pages for today are read. May they be a light for you.', 'Today\'s Quran is complete. May Allah accept it.'],
  adhkar: ['May they keep you safe and at peace.', 'Peaceful words to carry with you.'],
  water: ['Your water goal is reached. Your body thanks you.', 'Well watered, like any flower.'],
  walk: ['Your walk is done. Fresh air suits you.', 'Goal reached. Your legs and your mind both thank you.'],
  care: ['Ritual complete. You look after yourself beautifully.', 'A few soft minutes, just for you. Lovely.'],
};
const last = {};
export const praise = k => { const l = DONE[k]; let i = Math.floor(Math.random() * l.length); if (i === last[k]) i = (i + 1) % l.length; last[k] = i; return l[i]; };
export const cheer = k => { if (S.settings.kind) toast(praise(k)); };
// Says something once, at the moment a goal is reached.
export const reached = (k, before, after) => { if (!before && after) cheer(k); };
