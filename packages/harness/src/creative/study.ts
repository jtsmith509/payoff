import { mkdirSync, mkdtempSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { lanes, same, C } from './scenarios';
import { observer, pins } from './observe';
import { history } from './history';
import { archive, resumeCrown } from './archive';
import { caseCount } from './challenges';
import { report } from './report';

const parent = 'out/creative-study';
mkdirSync(parent, { recursive: true });
const dir = mkdtempSync(join(parent, 'run-'));
const observe = await observer();
const lost = [];
for (const [lane, loss, title, expected] of [
  ['combined', 'turn', 'Omit a turn from a paired reply', 'turn population'],
  ['combined', 'switch', 'Miss a switch before booking', 'switch population'],
  ['seed', 'seed', 'Erase a starting move that is immediately replaced', 'seed population'],
  ['turn', 'cost', 'Omit a settled rematch evaluation', 'pair population'],
  ['combined', 'gate', 'Lose the entitlement check', 'commission gate'],
  ['combined', 'commission', 'Drop an approved title', 'commission population'],
  ['routine', 'held', 'Omit a held match', 'held population'],
  ['save', 'saved', 'Lose the decision to save the move', 'call population'],
  ['try', 'sample', 'Omit the keyed hit sample', 'keyed sample'],
  ['vacant', 'resolution', 'Lose a DQ on the vacant belt', 'resolution population'],
  ['release', 'vacancy', 'Omit a vacancy caused by release', 'vacancy population'],
] as const) {
  const frames = observe(lane, loss);
  try {
    history(frames);
    throw Error('undetected ' + loss);
  } catch (e) {
    if (!(e instanceof Error) || e.message !== 'Creative · ' + expected) throw e;
    lost.push({ lane, loss, title, reason: e.message });
  }
}
const groups = lanes.map((lane) => observe(lane));
const { failures, rows, restored } = await archive(dir, groups);
same(failures.length, caseCount, 'fault set');

const replays = ['crown', 'vacant', 'skip', 'retain', 'release'] as const;
for (const lane of replays) {
  const replay = resumeCrown(join(dir, 'pending.sqlite'), lane);
  const ref = groups
    .find((g) => g[0]!.lane === lane)!
    .filter((f) => f.week >= 21)
    .map(({ trace: _trace, attempts: _attempts, ...frame }) => frame);
  same(replay, ref, 'resume ' + lane);
}
const summary = report(restored);
same(summary, report(groups), 'results after reopening');
for (const k of ['events', 'accounts'] as const) {
  const known = summary.coverage[k];
  same(
    known.filter((x) => !x.prior && !x.hits),
    [],
    'catalog ' + k,
  );
  console.log(k, known.filter((x) => x.prior || x.hits).length, known.length);
}
const version = {
  pins,
  node: process.version,
  sqlite: process.versions.sqlite,
  identity: groups.map((g) => g[0]!.before.identity),
};
writeFileSync(
  join(dir, 'summary.json'),
  JSON.stringify({ ...summary, version, rows, lost, failures, replays }, null, 2) + '\n',
  { flag: 'wx', mode: 0o600 },
);
writeFileSync(
  join(dir, 'controls.json'),
  JSON.stringify({
    constants: C,
    groups: groups.map((frames) => ({
      lane: frames[0]!.lane,
      opening: frames[0]!.before,
      sessions: frames.map(({ decisions, invalid, superseded, calls, answers, result }) => ({
        decisions,
        invalid,
        superseded,
        calls,
        answers,
        result,
      })),
    })),
  }) + '\n',
  { flag: 'wx', mode: 0o600 },
);
console.log('Creative verified', dir, summary.totals, { lost: lost.length, blocked: failures.length, rows });
