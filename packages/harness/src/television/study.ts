import { mkdirSync, mkdtempSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { lanes, same, c } from './scenarios';
import { observer, pins } from './observe';
import { history } from './history';
import { archive } from './archive';
import { caseCount } from './challenges';
import { report } from './report';

const parent = 'out/television-study';
mkdirSync(parent, { recursive: true });
const dir = mkdtempSync(join(parent, 'run-'));
const observe = await observer();
const lost = [];
for (const [lane, loss, title, expected] of [
  ['decline', 'quiet', 'Suppress the station checks when no offer is made', 'station check'],
  ['empty', 'charge', 'Strip the station from a charge at posting', 'charge source'],
  ['fee', 'face', 'Suppress individual recognition gains', 'exposure gains'],
] as const) {
  const frames = observe(lane, loss);
  try {
    history(frames);
    throw Error('undetected ' + loss);
  } catch (e) {
    if (!(e instanceof Error) || e.message !== 'TV · ' + expected) throw e;
    lost.push({ lane, loss, title, reason: e.message });
  }
}
const groups = lanes.map((lane) => observe(lane));
const { failures, rows, restored } = await archive(dir, groups);
same(failures.length, caseCount, 'fault set');
const summary = report(restored);
same(summary, report(groups), 'results after reopening');
for (const k of ['events', 'accounts'] as const) {
  const known = summary.coverage[k];
  same(
    known.filter((x) => x.name.startsWith('tv_') && !x.hits),
    [],
    'unseen TV sources',
  );
  console.log(k, known.filter((x) => x.prior || x.hits).length, known.length);
}
const version = {
  pins,
  node: process.version,
  sqlite: process.versions.sqlite,
  identity: groups[0]![0]!.before.identity,
};
writeFileSync(
  join(dir, 'summary.json'),
  JSON.stringify({ ...summary, version, rows, lost, failures }, null, 2) + '\n',
  { flag: 'wx', mode: 0o600 },
);
writeFileSync(
  join(dir, 'controls.json'),
  JSON.stringify({
    constants: c,
    groups: groups.map((frames) => ({
      lane: frames[0]!.lane,
      opening: frames[0]!.before,
      sessions: frames.map(({ decisions, invalid, answers, result }) => ({ decisions, invalid, answers, result })),
    })),
  }) + '\n',
  { flag: 'wx', mode: 0o600 },
);
console.log('Television verified', dir, summary.totals, { lost: lost.length, blocked: failures.length, rows });
