import { mkdirSync, mkdtempSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { lanes, same, constants } from './scenarios';
import { observer, pins } from './observe';
import { history } from './history';
import { archive, resumeCases } from './archive';
import { caseCount } from './challenges';
import { report } from './report';

const parent = 'out/recovery-study';
mkdirSync(parent, { recursive: true });
const dir = mkdtempSync(join(parent, 'run-'));
const observe = await observer();
const lost = [];
for (const [lane, loss, title, expected] of [
  ['foldNew', 'opened', 'Miss an incident created and closed in one tick', 'incident population'],
  ['both', 'subject', 'Lose one subject of a joint inquiry', 'commission subjects'],
  ['fire', 'room', 'Skip the reactions before the second report', 'locker room'],
  ['overlap', 'charge', 'Lose the queued cost link', 'expense link'],
  ['fold', 'delivery', 'Omit final office memos', 'new deliveries'],
  ['keep', 'sample', 'Skip the determination samples', 'finding population'],
  ['retire', 'retired', 'Miss the decision when nobody is eligible', 'review population'],
  ['fold', 'pending', 'Forget the pre-closure queue', 'pre-fold queue'],
] as const) {
  const frames = observe(lane, loss);
  try {
    history(frames);
    throw Error('undetected ' + loss);
  } catch (e) {
    if (!(e instanceof Error) || e.message !== 'Recovery · ' + expected) throw e;
    lost.push({ lane, loss, title, reason: e.message });
  }
}
const groups = lanes.map((lane) => observe(lane));
const { failures, rows, restored } = await archive(dir, groups);
same(failures.length, caseCount, 'fault set');

for (const lane of ['keep', 'fire', 'again', 'edit'] as const) {
  const replay = resumeCases(join(dir, 'pending.sqlite'), lane);
  const { trace, attempts, ...original } = groups.find((g) => g[0]!.lane === lane)![2]!;
  same(replay, original, 'replay after interruption ' + lane);
  same(trace.status, 'done', 'settled replay');
  same(attempts.length, replay.calls - 1, 'replayed attempts');
}
const summary = report(restored);
same(summary, report(groups), 'results after reopening');
for (const k of ['events', 'accounts'] as const) {
  const known = summary.coverage[k];
  same(
    known.filter(
      (x) => !x.prior && !x.hits && (k === 'accounts' || ['recovery_deferred', 'case_closed', 'fold'].includes(x.name)),
    ),
    [],
    'unseen study sources',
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
  JSON.stringify({ ...summary, version, rows, lost, failures }, null, 2) + '\n',
  { flag: 'wx', mode: 0o600 },
);
writeFileSync(
  join(dir, 'controls.json'),
  JSON.stringify({
    constants: { territory: constants('keep'), promotion: constants('shadowNow') },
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
console.log('Recovery verified', dir, summary.totals, { lost: lost.length, blocked: failures.length, rows });
