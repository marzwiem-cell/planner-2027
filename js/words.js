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
  'You are closer than you were yesterday.', 'Show up for one session. The rest of the day will follow.', 'Every hour you give today comes back to you on exam day.', 'You can do this, and you are already doing it.',
  'Courage today can be as small as opening the book.', 'Dream of the day it is done, then turn the next page.', 'Hard chapters become easy ones by being visited again.', 'You were made for work that matters.',
  'Progress is happening, even on the days you cannot see it.', 'One day you will explain this to someone younger, and smile.', 'Go at it with calm. You have everything you need for today.', 'Each course you learn makes your hands surer.',
  'Believe in the person who came this far.', 'A focused hour is a beautiful thing. Give yourself one.', 'You have a strong mind and a kind heart. Both will carry you.', 'Today is a new page, and it is yours.',
  'Difficult is not the same as impossible. You know that well.', 'Your effort is quietly adding up.', 'Think of the first patient who will thank you. This is for them.', 'Take the next step. The staircase can wait.',
  'You are stronger than a long list of courses.', 'What you repeat with patience, you will know with confidence.', 'Let hope sit beside you while you study.', 'You have already proved that you can last.',
  'Good things are growing from these quiet mornings.', 'Trust your memory. You have been feeding it well.', 'Do a little with your whole heart, and it becomes a lot.', 'The goal is big. Today\'s part of it is just your size.',
  'You belong in that operating room.', 'Keep going. The view from the end will be worth it.', 'Even the longest road is made of days like this one.', 'Your future self is cheering for you.',
  'Start where you are. That is always a good place.', 'Confidence comes from doing, and you are doing.', 'Some days shine, some days simply count. Both take you there.', 'You turn effort into skill every single day.',
  'Let your heart be light and your mind be clear.', 'You are writing a story you will love to tell.', 'Nothing you learn with care is ever lost.', 'Take pride in this season. It is shaping you.',
  'One more day of courage, and look how many you have already.', 'You are capable of more than this day will ask.', 'Your calm is a skill. It will serve you in the exam and beyond.', 'Every expert once sat where you are sitting.',
  'Make today a day you will thank yourself for.', 'The light you look for is also in you.', 'Keep your eyes on why you began.', 'Your dream is not too big for you.',
  'Step by step, you are becoming someone people will trust.', 'Give today your attention, and let tomorrow be a surprise.', 'You have a gift for this. Let it work.', 'There is a success that begins with this very morning.',
  'Be brave with the hard ones and gentle with yourself.', 'Your hard work has your name on it. So will the result.', 'Smile a little. You are doing something remarkable.', 'Today is a good day to believe in yourself.',
];
const REST = ['Today is for resting. Nothing is waiting for you here.', 'A day off is well earned. Let your mind wander.', 'No plan today, and that is the plan.', 'Rest without explaining it to anyone.',
  'You have earned this pause. Enjoy every slow minute of it.', 'What you learned this week is settling while you rest.', 'Rest well. Strong days are built on quiet ones.', 'Be proud of your week, then forget about it until tomorrow.', 'Today, joy is the only thing on your list.'];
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
  check: ['Done. One small thing less.', 'Ticked. Lighter already.', 'Lovely, that is off your mind.', 'Little things count too.'],
  checkall: ['Your checklist is clear. Enjoy the quiet.', 'Every small thing is done. Bravo.'],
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
