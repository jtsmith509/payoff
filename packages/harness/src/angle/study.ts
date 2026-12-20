import { mkdirSync, mkdtempSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { archive, cases, cuts, replay } from './archive';
import { observer, pins, type Observed, type Trace } from './observe';
import { history } from './history';
import { qualify } from './proof';
import { paths, plans, origin, rules, trustProbe, same, play, type Path } from './scenarios';

const parent = 'out/angle-study';
mkdirSync(parent, { recursive: true });
const dir = mkdtempSync(join(parent, 'run-'));
const run = await observer();
const groups = paths.map(run);
const losses: string[] = [];
function drop(path: Path, week: number, family: keyof Trace | 'session', alter: (v: Observed) => void) {
  const g = structuredClone(groups[paths.indexOf(path)]!);
  alter(g.find((w) => w.week === week)!);
  const reason = 'Angle · ' + path + '/' + week + '/' + family;
  try {
    qualify(g);
    throw Error('missed ' + reason);
  } catch (err) {
    if (!(err instanceof Error) || err.message !== reason) throw err;
    losses.push(reason);
  }
}
drop('story', 21, 'crosses', (v) => v.trace.crosses.pop());
drop('story', 21, 'reports', (v) => v.trace.reports.pop());
drop('story', 22, 'checks', (v) => v.trace.checks.shift());
drop('story', 22, 'applied', (v) => (v.trace.applied[0]!.roster = 0));
drop('story', 22, 'bouts', (v) => (v.trace.bouts[0]!.enabled = true));
drop('story', 23, 'session', (v) => {
  const b = v.trace.bouts[0]!,
    e = v.result.events.find((e) => e.type === 'match_result' && e.day === b.day && e.payload.matchId === b.match)!;
  const winner = e.participants.find((id) => id !== b.plannedWinner)!;
  b.plannedWinner = winner;
  Object.assign(e.payload.booked as object, { winner });
});
drop('story', 23, 'bouts', (v) => (v.trace.bouts[0]!.matchHype = null));
drop('story', 25, 'growth', (v) => Object.assign(v.trace.growth[0]!, { storyAngle: false }));
drop('story', 31, 'bouts', (v) => v.trace.bouts.pop());
drop('wait', 23, 'reports', (v) => (v.trace.reports[0]!.u = 0));
drop('double', 24, 'charges', (v) => v.trace.charges.reverse());
drop('double', 24, 'assignments', (v) => v.trace.assignments.pop());
drop('refresh', 25, 'assignments', (v) => (v.trace.assignments[0]!.prior = 0));
drop('fire', 22, 'applied', (v) => v.trace.applied.pop());
drop('edit', 22, 'session', (v) => v.previews.pop());
drop('divided', 24, 'session', (v) => v.rejected.pop());
const { rows, restored, controls, failures } = await archive(dir, groups);
same(failures.length, cases + cuts.length, 'fault coverage');
const replays = cuts.map((c) => {
  const resumed = replay(join(dir, c.name + '.sqlite'), c.name);
  same(
    resumed,
    play(c.path).filter((f) => f.week >= c.week),
    'restart ' + c.name,
  );
  return { ...c, weeks: resumed.length };
});
const all = restored.flat(),
  chain = restored.flatMap(history);
const totals = {
  paths: groups.length,
  weeks: all.length,
  rows,
  calls: all.reduce((n, x) => n + x.calls, 0),
  events: all.flatMap((x) => x.result.events).length,
  facts: all.flatMap((x) => x.result.facts).length,
  ledger: all.flatMap((x) => x.result.ledger).length,
  matches: all.flatMap((x) => x.result.events.filter((e) => e.type === 'match_result')).length,
  checks: chain.flatMap((x) => x.checks).length,
  reports: all.flatMap((f) => f.trace.reports).length,
  crosses: all.flatMap((f) => f.trace.crosses).length,
  rulings: chain.flatMap((x) => x.rulings).length,
  deferred: chain.flatMap((x) => x.rulings.filter((d) => !d.recovery)).length,
  applied: all.flatMap((f) => f.trace.applied).length,
  charges: all.flatMap((f) => f.trace.charges).length,
  rejected: all.flatMap((f) => f.rejected).length,
  previews: all.flatMap((f) => f.previews).length,
  bouts: chain.flatMap((x) => x.work).length,
  boosted: chain.flatMap((x) => x.work.filter((b) => b.enabled)).length,
  growth: chain.filter((x) => x.growth?.storyAngle).length,
};
const focus = chain.map(({ path, week, focus, rulings, work, growth }, i) => ({
  path,
  week,
  ...focus,
  rulings,
  work,
  growth,
  rejected: all[i]!.rejected.map((x) => x.answer),
}));
function save(name: string, data: unknown) {
  writeFileSync(join(dir, name + '.json'), JSON.stringify(data) + '\n', { flag: 'wx', mode: 0o600 });
}
const version = {
  pins,
  node: process.version,
  sqlite: process.versions.sqlite,
  identities: groups.map((g) => g[0]!.before.identity),
};
save('controls', {
  constants: Object.fromEntries(paths.map((p) => [p, rules(p)])),
  groups: controls.map((g) => ({
    origin: plans[g[0]!.path].parent === 'shadowNow' ? null : origin(g[0]!.path).result,
    opening: g[0]!.before,
    sessions: g.map(({ before: _before, ...v }) => v),
  })),
});
save('summary', {
  official: false,
  plans,
  version,
  diagnostic: trustProbe(),
  totals,
  losses,
  failures,
  replays,
  focus,
});
console.log('Angle verified', dir, totals, {
  losses: losses.length,
  blocked: cases,
  interruptions: cuts.length,
  replays: replays.length,
});
