// Writes docs/writing/STORIES.md from the filled stories. node mkdoc.mjs OUT
import { careers } from './memory.mjs';
import { paper } from './stories.mjs';
import fs from 'node:fs';
const told = JSON.parse(fs.readFileSync(new URL('./told.json', import.meta.url), 'utf8')), rare = JSON.parse(fs.readFileSync(new URL('./rare.json', import.meta.url), 'utf8'));
// kind → title, then id → [when it runs, seed and week of the example (or the middle one)]
const D = [
  ['ten stolen wins over one man', 'Ten stolen wins over one man', [['bank', 'a villain has stolen ten'], ['check', 'the one stealing is the favorite'], ['lying around', 'both have been stealing']]],
  ['a first main event', 'A first main event', [['fifty-five', 'a man who mostly loses, and loses this too', 18, 18], ['none in a row', 'he was on a long winning run, and it ends', 21, 10], ['sat down', 'he waited a long time and won them all', 7, 30], ['home early', 'he lost them all']]],
  ['the favorite is thrown out', 'The favorite is thrown out', [['came to see', 'three towns or more, against a villain', 34, 13]]],
  ['a feud is settled', 'A feud is settled', [['everybody agrees', 'the man who was behind wins the last one', 8, 38], ['closer', 'the man who was ahead wins again', 7, 43], ['shut out', 'one of them never won', 33, 17], ['by one', 'they were level before the last one', 20, 8]]],
  ['an old main event comes back', 'An old main event comes back', [['last week', 'it was gone one week', 21, 37], ['remember', 'a town buys far fewer tickets than before', 17, 48], ['always this good', 'a town buys far more', 30, 9]]],
  ['town fills up at last', 'A town fills up at last', [['were there', 'the best match there was in front of a small house', 4, 8], ['two seats', 'it was half empty not long ago', 33, 6]]],
  ['a new main event', 'A new main event', [['poster', 'Port Quinlan sells out either way', 8, 11], ['up', 'a town likes the new one better', 35, 2], ['available', 'a town liked the old one better', 34, 9], ['likes wednesdays', 'it makes no difference']]],
  ['the favorite cheats', 'The favorite cheats', [['a rule', 'the villain did it to him last week', 34, 3], ['saw it', 'any other time', 12, 2]]],
  ['two rivals dead level', 'Two rivals dead level', [['the honest one', 'the villain won his fair and the favorite stole his', 7, 26], ['both', 'any other time', 34, 22]]],
  ['a new signing', 'A new signing', [['lost them all', 'he lost every match in his first week', 24, 39], ['won them all', 'he won every one', 34, 11]]],
  ['the villain wins fair', 'The villain wins fair', [['just to see', 'it\'s his first honest win over this man', 8, 21], ['reputation', 'he\'s made a habit of it', 34, 12]]],
  ['fine match, empty hall', 'A fine match in an empty hall', [['four thousand', 'the same two were worse in front of a big house', 34, 28]]],
  ['a very short main event', 'A very short main event', [['same ticket', 'another town got twice as much', 34, 3]]],
  ['same main event, same town, again', 'The same main event in the same town again', [['in line', 'every one has sold out', 7, 15], ['how it goes', 'the house has shrunk', 4, 47], ['other way', 'the house has grown', 34, 38]]],
  ['full house, night after night', 'A full house, night after night', [['a tie', 'five in a row', 12, 8], ['count the seats', 'ten or fifteen in a row', 34, 16]]],
  ['free agents scarce or plentiful', 'Free agents scarce or plentiful', [['weather', 'another office is letting people go', 17, 18], ['already', 'another office is hiring', 13, 38]]],
  ['biggest house yet, not full', 'The biggest house yet, and not full', [['two records', 'any time', 20, 6]]],
  ['house falls away', 'The house falls away', [['came up', 'it was a different main event', 19, 18], ['same two', 'it was the same one', 34, 44]]],
  ['somebody comes back', 'Somebody comes back', [['nobody said', 'he\'d lost a match where the loser leaves town', 34, 21]]],
  ['still on top, week after week', 'Still on top, week after week', [['jobs', 'four, six, eight or ten weeks', 34, 4]]],
  ['a wrestler is let go', 'A wrestler is let go', [['a winning streak', 'he lost, lost, lost, then won', 7, 5], ['found the five', 'he mostly won', 33, 8], ['came with', 'he won as many as he lost', 34, 7], ['somebody has to', 'he mostly lost', 34, 5], ['meant to', 'any other time']]],
  ['the same winner two weeks running', 'The same winner two weeks running', [['closer', 'against the same man', 8, 13], ['thrown out', 'the other man keeps breaking the rules', 34, 10], ['same road', 'against somebody new', 21, 35]]],
  ['a draw in the main event', 'A draw in the main event', [['suspect', 'every town got a draw', 12, 3], ['grateful', 'last week was a draw too, and a longer one', 7, 52]]],
  ['a feud fizzles', 'A feud fizzles', [['calling it a win', 'the man who was behind leaves the territory', 18, 44], ['left ahead', 'the man who was ahead leaves', 5, 43]]],
];
const dot = (h) => /[?.]$/.test(h) ? h : h + '.';
const out = [];
let n = 0, missing = [];
const rows = [];
for (const [kind, title, ids] of D) {
  rows.push(`\n### ${title}\n`);
  for (const [id, when, seed, week] of ids) {
    const all = told.filter((t) => t.kind === kind && t.id === id), one = seed && all.find((t) => t.seed === seed && t.week === week) || all[Math.floor(all.length / 2)];
    if (!one) { missing.push(`${kind} / ${id}`); continue; }
    if (seed && (one.seed !== seed || one.week !== week)) missing.push(`example moved: ${kind} / ${id}`);
    rows.push(`${++n}. **${dot(one.h)}** ${one.t} *(${when[0].toUpperCase() + when.slice(1)}.)*`);
  }
}
const run = [...paper(careers.find((c) => c.seed === 34), rare)].slice(0, 13);
out.push(`# The first stories

**Status:** written 2026-12-23. The owner asked for a judgment call on which ones miss, so one is cut and six are rewritten. Step 4 of [Writing that knows the story](VOICE-PLAN.md), in the editor's [approved voice](VOICES.md). Nothing here is in the game.

These cover the twenty-four situations that lead the paper most often, from [the measurements](SITUATIONS.md). There are ${n} stories, because some situations can go more than one way. Each is numbered, so a note can say "drop 12" or "17 is too long".

Every one is filled in from a promotion the game has played. The names, scores, houses and dates are real results. Only the remarks are the editor's.

**How it was checked.** A script played 40 new promotions for a year each and filled in every story wherever it fits. That made 6,213. A second script recounted the scores, streaks and records in 2,408 of them, from the saved results, and found none wrong. The rest I checked by reading examples. [The scripts](../../design/stories/README.md) are kept.

**How far they go.** With one story a week, and no situation twice in six weeks, these would lead the paper in 91% of weeks. That means some come back: the most any one ran in a single year was five times. Stopping that takes about 140 in all, which is the job after the blind trial.

## One promotion's first thirteen weeks

What the paper would have printed, in order.

| Week | Story |
|---|---|`);
for (const { w, s } of run) out.push(`| ${w.week} | ${s ? `**${dot(s.h)}** ${s.t}` : '*(no story)*'} |`);
out.push('\n## All of them\n\nThe note after each says when it runs.');
fs.writeFileSync(process.argv[2], out.join('\n') + '\n' + rows.join('\n').replace(/\n\n\n/g, '\n\n') + '\n');
console.log(n, 'stories', missing);
