import { mkdirSync, mkdtempSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { archive, cases, cuts, replay } from './archive';
import { observer, pins, type Observed, type Trace } from './observe';
import { history } from './history';
import { qualify } from './proof';
import { paths, plans, collision, assertUnique, C, same, play, type Path } from './scenarios';

const parent = 'out/opener-study';
mkdirSync(parent, { recursive: true });
const dir = mkdtempSync(join(parent, 'run-'));
const run = await observer();
const groups = paths.map(run);
const losses: string[] = [];
function drop(path: Path, week: number, family: keyof Trace | 'session', alter: (v: Observed) => void) {
  const g = structuredClone(groups[paths.indexOf(path)]!);
  alter(g.find((w) => w.week === week)!);
  const reason = 'Opener · ' + path + '/' + week + '/' + family;
  try {
    qualify(g);
    throw Error('missed ' + reason);
  } catch (err) {
    if (!(err instanceof Error) || err.message !== reason) throw err;
    losses.push(reason);
  }
}
drop('booker', 11, 'worth', (v) => v.trace.worth.pop());
drop('booker', 11, 'exposure', (v) => v.trace.exposure.pop());
drop('booker', 12, 'shows', (v) => (v.trace.shows[0]!.crowd = null));
drop('single', 11, 'ratings', (v) => (v.trace.ratings[0]!.heat = null));
drop('single', 11, 'ratings', (v) => (v.trace.ratings[0]!.z = 0));
drop('single', 11, 'session', (v) => {
  const r = v.trace.ratings[0]!,
    e = v.result.events.find((e) => e.type === 'match_result')!;
  const winner = e.participants.find((id) => id !== r.winner)!;
  r.winner = winner;
  Object.assign(e.payload.booked as object, { winner });
  Object.assign(v.trace.shows[0]!.effective[0]!, { plannedWinner: winner });
});
drop('legacy', 11, 'ratings', (v) => (v.trace.ratings[0]!.opener = 1.08));
drop('neutral', 11, 'credits', (v) => v.trace.credits.pop());
drop('duet', 11, 'credits', (v) => v.trace.credits.shift());
drop('edit', 11, 'session', (v) => v.attempts.pop());
drop('absent', 7, 'segments', (v) => v.trace.segments.pop());
drop('stays', 7, 'shows', (v) => v.trace.shows.pop());
drop('target', 7, 'segments', (v) => (v.trace.segments[1]!.target = 'C0019'));
drop('drop', 23, 'credits', (v) => (v.trace.credits[2]!.key = v.trace.credits[0]!.key));
drop('drop', 23, 'segments', (v) => (v.trace.segments[4]!.placed = true));
drop('cap', 21, 'credits', (v) => v.trace.credits.pop());
drop('cap', 21, 'session', (v) => {
  const e = v.result.events.find((e) => e.type === 'promo_effect' && e.payload.opened === 0)!;
  Reflect.deleteProperty(e.payload, 'opened');
});
drop('shadow', 21, 'credits', (v) => (v.trace.credits.at(-1)!.key = v.trace.credits[0]!.key));
const bad = collision();
let refusal = '';
try {
  assertUnique(bad.summary.cards);
} catch (e) {
  refusal = (e as Error).message;
}
same(refusal, 'Opener · ambiguous promo alias C11-L/promo', 'reject ambiguous alias');
const diagnostic = {
  admitted: false,
  refusal,
  card: bad.summary.cards.loop,
  events: bad.events.filter((e) => e.type === 'segment' || e.type === 'promo_effect'),
};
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
  shows: chain.flatMap((x) => x.shows).length,
  effects: chain.flatMap((x) => x.effects).length,
  attempts: chain.flatMap((x) => x.occurrences).length,
  ran: chain.flatMap((x) => x.occurrences.filter((s) => s.ran)).length,
  placed: chain.flatMap((x) => x.occurrences.filter((s) => s.placed)).length,
  credited: chain.flatMap((x) => x.occurrences.filter((s) => s.credit)).length,
  lifted: chain.flatMap((x) => x.bouts.filter((b) => b.opener !== null)).length,
  positive: chain.flatMap((x) => x.bouts.filter((b) => b.added !== null && b.added > 0)).length,
  opened: chain.flatMap((x) => x.effects.filter((e) => e.count)).length,
  towns: chain.flatMap((x) => x.effects.flatMap((e) => e.towns)).length,
};
function read(p: Path) {
  return restored[paths.indexOf(p)]!.at(-1)!;
}
const paired = read('single'),
  neutral = read('neutral');
same(paired.answers.cards, neutral.answers.cards, 'fixed card');
same(paired.result.world.rng, neutral.result.world.rng, 'stream parity');
same(paired.trace.shows, neutral.trace.shows, 'unchanged draw');
same(read('edit').result, read('after').result, 'abandoned plan');
same(read('duet').trace.ratings, paired.trace.ratings, 'one lift');
for (const [i, r] of paired.trace.ratings.entries()) {
  const control = neutral.trace.ratings[i]!;
  same(r.z, control.z, 'same rating draw');
  same(Math.abs(r.mOut - control.mOut * (r.index === 0 ? 1.08 : 1)) < 1e-12, true, 'first only');
}
const focus = chain.map(({ path, week, slots, shows, occurrences, effects, bouts }, i) => ({
  path,
  week,
  slots,
  shows,
  occurrences,
  effects,
  bouts: bouts.filter((b) => b.index === 0 || b.heat !== null),
  worth: all[i]!.trace.worth,
  attempts: all[i]!.attempts.map((a) => a.answer.kind),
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
  constants: C,
  groups: controls.map((g) => ({
    opening: g[0]!.before,
    sessions: g.map(({ before: _before, ...v }) => v),
  })),
});
save('summary', {
  official: false,
  plans,
  version,
  diagnostic,
  totals,
  losses,
  failures,
  replays,
  focus,
});
console.log('Opener verified', dir, totals, {
  losses: losses.length,
  blocked: cases,
  interruptions: cuts.length,
  replays: replays.length,
});
