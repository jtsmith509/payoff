import { mkdirSync, mkdtempSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { RETIREMENT_THRESHOLD as threshold } from '@payoff/engine';
import { archive, cases, cuts, replay } from './archive';
import { observer, pins, type Observed, type Trace } from './observe';
import { history } from './history';
import { qualify } from './proof';
import { paths, plans, C, same, play, type Path } from './scenarios';

const parent = 'out/retirement-study';
mkdirSync(parent, { recursive: true });
const dir = mkdtempSync(join(parent, 'run-'));
const run = await observer();
const groups = paths.map(run);
const losses: string[] = [];
function drop(path: Path, week: number, family: keyof Trace | 'session', alter: (v: Observed) => void) {
  const g = structuredClone(groups[paths.indexOf(path)]!);
  alter(g.find((w) => w.week === week)!);
  const reason = 'Retirement · ' + path + '/' + week + '/' + family;
  try {
    qualify(g);
    throw Error('missed ' + reason);
  } catch (err) {
    if (!(err instanceof Error) || err.message !== reason) throw err;
    losses.push(reason);
  }
}
drop('wear', 40, 'drift', (v) => (v.trace.drift.find((d) => d.worker === 'C0016')!.z = 0));
drop('wear', 40, 'gates', (v) => (v.trace.gates.find((d) => d.worker === 'C0016')!.draw = 0));
drop('injury', 40, 'rolls', (v) => (v.trace.rolls = v.trace.rolls.filter((q) => q.drop === null)));
drop('injury', 40, 'rolls', (v) => (v.trace.rolls[0]!.v = 0));
drop('injury', 40, 'searches', (v) => v.trace.searches.pop());
drop('injury', 40, 'nights', (v) => (v.trace.nights.at(-1)!.prior = []));
drop('injury', 40, 'session', (v) => {
  const winner = 'C0039';
  Object.assign(v.trace.nights[0]!.effective.find((m) => m.id === 'C40-L-5')!, { plannedWinner: winner });
  Object.assign(v.result.events.find((e) => e.id === 'E2412')!.payload.booked as object, { winner });
});
drop('injury', 41, 'vacancies', (v) => v.trace.vacancies.pop());
drop('injury', 41, 'mail', (v) => (v.trace.mail = v.trace.mail.filter((m) => m.claim !== 'title_vacated')));
drop('both', 37, 'exits', (v) => (v.trace.exits[0]!.departure = false));
drop('rebound', 40, 'drift', (v) => (v.trace.drift.find((d) => d.worker === 'C0011')!.pendingBefore = false));
drop('working', 11, 'rolls', (v) => (v.trace.rolls.find((q) => q.drop !== null)!.drop = null));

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
  calls: all.reduce((n, x) => n + x.choices.length + 1, 0),
  events: all.flatMap((x) => x.result.events).length,
  facts: all.flatMap((x) => x.result.facts).length,
  ledger: all.flatMap((x) => x.result.ledger).length,
  matches: all.flatMap((x) => x.result.events.filter((e) => e.type === 'match_result')).length,
  retirements: chain.flatMap((x) => x.exits.filter((e) => e.retirement)).length,
  vacancies: chain.flatMap((x) => x.titles.filter((e) => e.transition)).length,
  skipped: chain.flatMap((x) => x.careers.filter((c) => c.gate.reason === 'retirement')).length,
  checks: chain.flatMap((x) => x.checks).length,
  hits: chain.flatMap((x) => x.hits).length,
  drift: chain.flatMap((x) => x.careers).length,
};
same(totals.checks, 2 * totals.matches, 'match inventory');
const focus = chain.map((r, i) => {
  const worker = r.focus.worker;
  return {
    ...r.focus,
    path: r.path,
    week: r.week,
    holder: r.belt.close.holder,
    career: r.careers.find((x) => x.worker === worker) ?? null,
    checks: r.checks.filter((x) => x.worker === worker),
    hits: r.hits.filter((x) => x.worker === worker),
    searches: all[i]!.trace.searches.filter((x) => x.out === worker),
    exit: r.exits.find((e) => e.worker === worker) ?? null,
    titles: r.titles,
    claims: r.claims.filter((q) => q.fact.subjects.includes(worker) || q.fact.claim.startsWith('title_')),
  };
});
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
  constants: C,
  groups: controls.map((g) => ({ opening: g[0]!.before, sessions: g.map(({ before: _before, ...v }) => v) })),
});
save('summary', { official: false, plans, version, threshold, totals, losses, failures, replays, focus });
console.log('Retirement verified', dir, totals, {
  losses: losses.length,
  blocked: cases,
  interruptions: cuts.length,
  replays: replays.length,
});
