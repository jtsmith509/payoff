// Private P2 B01 experiment. Run from the study checkout. No player file is opened.
import { mkdirSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { createHash } from 'node:crypto';
import { archive, pack, read } from './archive';
import { observer, pins, type Observed } from './observe';
import { check, lanes, same, type Lane } from './scenarios';
import { caseCount } from './challenges';

const folder = 'out/b01-study';
mkdirSync(folder, { recursive: true });
const dir = mkdtempSync(join(folder, 'run-'));
const file = (name: string) => join(dir, name);
const save = (name: string, data: unknown) =>
  writeFileSync(file(name), JSON.stringify(data) + '\n', { flag: 'wx', mode: 0o600 });
const previous = 'a2b5a83530cde0a4654060bbdd8f0dfc96012f5cf40c0bb56ad12d9f88ecf403';
const observe = await observer();
const paths: Lane[] = [...lanes, 'replacement', 'incident'];
const groups = paths.map((l) => observe(l));
if (process.argv[2]) {
  const snapshot = readFileSync(process.argv[2]);
  same(createHash('sha256').update(snapshot).digest('hex'), previous, 'prior snapshot');
  writeFileSync(file('prior.sqlite'), snapshot, { flag: 'wx', mode: 0o600 });
  same(await read(file('prior.sqlite'), lanes), groups.slice(0, lanes.length), 'original Creative controls');
}
const clean = groups[paths.indexOf('feud')]!;
const rejected = [];
for (const fault of ['trace', 'event', 'both', 'duration', 'finish'] as const) {
  const copy: Observed[] = JSON.parse(JSON.stringify(clean));
  const f = copy[0]!;
  const t = f.trace.matches.find((b) => b.event === 'E1129')!;
  const plan = f.result.events.find((e) => e.id === t.event)!.payload.booked as { winner: string };
  const path =
    fault === 'event'
      ? 'event.booked'
      : fault === 'duration'
        ? 'trace.minutes'
        : fault === 'finish'
          ? 'trace.finish'
          : 'trace.plannedWinner';
  if (fault === 'event' || fault === 'both') plan.winner = 'C0004';
  if (fault === 'trace' || fault === 'both') t.m = { ...t.m, plannedWinner: 'C0004' };
  if (fault === 'duration') t.m = { ...t.m, minutes: t.m.minutes + 1 };
  if (fault === 'finish') t.m = { ...t.m, finish: 'dq' };
  same(f.answers, clean[0]!.answers, 'fault changed answers');
  if (fault !== 'event' && fault !== 'both') same(f.result, clean[0]!.result, 'fault changed ordinary output');
  try {
    pack([copy]);
    throw Error('unrejected ' + fault);
  } catch (e) {
    if (!(e instanceof Error) || e.message !== 'Creative · B01 feud/17/E1129 ' + path) throw e;
    rejected.push({ fault, reason: e.message });
  }
}
const { sources, rows, restored, failures, sourceFailures } = await archive(dir, groups);
same(failures.length, caseCount, 'existing challenges');
same(sourceFailures.length, 3, 'missing staged contradiction');
same(
  restored.map((g) => g[0]!.lane),
  paths,
  'path inventory',
);
const evidence = sources.flatMap((s) => s.matches);
const original = sources.filter((s) => lanes.includes(s.frame.lane));
same([original.length, original.flatMap((s) => s.matches).length], [82, 2353], 'Creative cohort');
const replaced = evidence.filter((b) => b.match.id === 'C14-L-2' && b.id.startsWith('replacement/'));
same(
  replaced.map((b) => [b.day, b.locked.plannedWinner, b.match.plannedWinner]),
  [
    ['Mon', 'C0020', 'C0020'],
    ['Tue', 'C0020', 'C0020'],
    ['Wed', 'C0020', 'C0026'],
    ['Thu', 'C0020', 'C0026'],
    ['Fri', 'C0020', 'C0026'],
  ],
  'replacement winners',
);
const changed = evidence.filter((b) => b.id.startsWith('vacant/23/') && b.match.id === 'C23-L-6');
check(
  changed.length &&
    changed.every(
      (b) => b.submitted.finish !== b.locked.finish || b.submitted.plannedWinner !== b.locked.plannedWinner,
    ),
  'changed finish',
);
const broken = evidence.find((b) => b.id === 'incident/21/E1291')!;
same(
  [broken.match.plannedWinner, broken.match.finish, broken.actual.winner, broken.actual.finish],
  ['C0015', 'clean', null, 'no_contest'],
  'actual deviation',
);
const totals = {
  paths: paths.length,
  weeks: sources.length,
  matches: evidence.length,
  rows,
  events: 0,
  facts: 0,
  postings: 0,
};
for (const {
  frame: { result },
} of sources) {
  totals.events += result.events.length;
  totals.facts += result.facts.length;
  totals.postings += result.ledger.length;
}
// Retain the independent run separately. Do not derive controls from restored weeks.
save('sources.json', sources);
save('summary.json', {
  official: false,
  previous: process.argv[2] ? previous : null,
  paths,
  pins,
  node: process.version,
  sqlite: process.versions.sqlite,
  totals,
  rejected,
  sourceFailures,
  failures,
});
console.log('B01 verified', dir, totals, {
  rejected: rejected.length,
  rollbacks: sourceFailures.length,
  other: failures.length,
});
