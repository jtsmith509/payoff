import { mkdirSync, mkdtempSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { archive, cases, replay } from './archive';
import { observer, pins, type Observed, type Trace } from './observe';
import { history } from './history';
import { qualify } from './proof';
import { paths, C, champ, rival, same, play, type Path } from './scenarios';

const parent = 'out/contracts-study';
mkdirSync(parent, { recursive: true });
const dir = mkdtempSync(join(parent, 'run-'));
const run = await observer();
const groups = paths.map(run);

// Suppress evidence after capture but before any comparison, indexing or storage.
const losses: string[] = [];
function drop(path: Path, week: number, family: keyof Trace | 'attempts' | 'session', alter: (v: Observed) => void) {
  const g = structuredClone(groups[paths.indexOf(path)]!);
  alter(g.find((w) => w.week === week)!);
  const reason = 'Contracts · ' + path + '/' + week + '/' + family;
  try {
    qualify(g);
    throw Error('missed ' + reason);
  } catch (err) {
    if (!(err instanceof Error) || err.message !== reason) throw err;
    losses.push(reason);
  }
}
drop('accept', 32, 'notices', (v) => v.trace.notices.pop());
drop('let_go', 36, 'pay', (v) =>
  v.trace.pay.splice(
    v.trace.pay.findIndex((x) => x.worker === champ),
    1,
  ),
);
drop('counter', 36, 'rounds', (v) => (v.trace.rounds[0]!.check = null));
drop(
  'refused',
  36,
  'session',
  (v) => (v.result = { ...v.result, events: v.result.events.filter((x) => x.type !== 'deal') }),
);
drop('raise', 31, 'raises', (v) => v.trace.raises.pop());
drop('revise', 36, 'attempts', (v) => v.attempts.splice(v.previews[0]!.call - 1, 1));
drop('together', 36, 'rounds', (v) => (v.trace.rounds[1]!.committed = 0));
drop('late', 36, 'pressure', (v) => v.trace.pressure.pop());
drop('wire', 31, 'risk', (v) => (v.trace.risk.find((x) => x.worker === rival)!.without = null));
drop('memo', 32, 'mail', (v) => (v.trace.mail = v.trace.mail.filter((m) => m.claim !== 'jumped')));
drop('plain', 32, 'exits', (v) => v.trace.exits.pop());
const { rows, restored, controls, failures } = await archive(dir, groups);
same(failures.length, cases + 2, 'fault coverage');
const replays = [];
for (const name of ['expiry', 'pending']) {
  const lanes: Path[] = name === 'expiry' ? ['accept', 'counter', 'refused', 'let_go', 'policy', 'revise'] : ['let_go'];
  const start = name === 'expiry' ? 36 : 37;
  for (const path of lanes) {
    const resumed = replay(join(dir, name + '.sqlite'), path);
    same(
      resumed,
      play(path).filter((f) => f.week >= start),
      'restart ' + path,
    );
    replays.push({ name, path, start, weeks: resumed.length });
  }
}
const all = restored.flat(),
  chain = restored.map(history).flat();
const totals = {
  paths: groups.length,
  weeks: all.length,
  rows,
  calls: all.reduce((n, x) => n + x.calls, 0),
  events: all.flatMap((x) => x.result.events).length,
  facts: all.flatMap((x) => x.result.facts).length,
  ledger: all.flatMap((x) => x.result.ledger).length,
  matches: all.flatMap((x) => x.result.events.filter((e) => e.type === 'match_result')).length,
  rejects: all.flatMap((x) => x.rejected).length,
  previews: all.flatMap((x) => x.previews).length,
  negotiations: all.flatMap((x) => x.trace.rounds).length,
  ...Object.fromEntries(
    (['actions', 'exits', 'titles', 'claims', 'risks', 'postings'] as const).map((k) => [
      k,
      chain.reduce((n, r) => n + r[k].length, 0),
    ]),
  ),
};
const focus = chain.map((r, i) => {
  const f = all[i]!,
    {
      path,
      week,
      result: { world, summary },
    } = f;
  const worker = ['wire', 'memo', 'plain'].includes(path) ? rival : champ;
  const person = world.wrestlers[worker]!;
  const pay = r.postings.filter((x) => x.worker === worker);
  const action = r.actions.find((x) => x.worker === worker) ?? null;
  return {
    path,
    week,
    worker,
    action,
    round: f.trace.rounds.find((x) => x.worker === worker) ?? null,
    risk: r.risks.find((x) => x.worker === worker) ?? null,
    exit: r.exits.find((x) => x.worker === worker) ?? null,
    holder: r.belt.close.holder,
    titles: r.titles,
    claims: r.claims.filter((x) => x.subjects.includes(worker)),
    status: person.status,
    pending: !!person.pendingDeparture,
    onRoster: world.promotion!.roster.includes(worker),
    pay,
    earned: pay.reduce((n, v) => n - v.amount, 0),
    closingCash: summary.closingCash,
    deal: person.deal,
    rejected: f.rejected.length,
    superseded: f.previews.length,
  };
});
const version = {
  pins,
  node: process.version,
  sqlite: process.versions.sqlite,
  identity: groups[0]![0]!.before.identity,
};
function save(name: string, data: unknown) {
  writeFileSync(join(dir, name + '.json'), JSON.stringify(data) + '\n', { flag: 'wx', mode: 0o600 });
}
save('controls', {
  constants: C,
  groups: controls.map((g) => ({ opening: g[0]!.before, sessions: g.map(({ before: _before, ...v }) => v) })),
});
save('summary', { official: false, version, totals, losses, failures, replays, focus });
console.log('Contracts verified', dir, totals, {
  losses: losses.length,
  blocked: cases,
  interruptions: 2,
  replays: replays.length,
});
