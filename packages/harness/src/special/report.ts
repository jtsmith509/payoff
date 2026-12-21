import { catalog, validate } from '../history-trial/source-map';
import prior from './prior.json' with { type: 'json' };
import { same, check } from './scenarios';
import { history } from './history';
import type { Observed } from './observe';

function coverage(groups: Observed[][]) {
  const catalogued = catalog();
  const sizes = validate(catalogued);
  const rows = groups.flat();
  function compare(role: string, baseline: Record<string, number>, sources: string[]) {
    const names = catalogued.filter((k) => k.role === role).map((k) => k.name);
    same([...names].sort(), Object.keys(baseline).sort(), 'catalog ' + role);
    const counts = new Map<string, number>();
    for (const k of sources) {
      check(Object.hasOwn(baseline, k), 'unmapped ' + k);
      counts.set(k, (counts.get(k) ?? 0) + 1);
    }
    return names.map((name) => ({ name, prior: baseline[name]!, hits: counts.get(name) ?? 0 }));
  }
  const events = compare(
    'event',
    prior.events,
    rows.flatMap((x) => x.result.events.map((e) => e.type)),
  );
  const accounts = compare(
    'account',
    prior.accounts,
    rows.flatMap((x) => x.result.ledger.map((l) => l.account)),
  );
  return { source: prior.source, sizes, events, accounts };
}
export function report(groups: Observed[][]) {
  const all = groups.flat();
  const paths = groups.map((frames) => {
    const entries = history(frames).map((r) => ({
      week: r.week,
      opening: r.opening,
      closing: r.closing,
      budget: r.budget,
      allowance: r.allowance,
      visit: r.visit,
      special: r.shows.find((s) => s.kind === 'tentpole') ?? null,
      profit: r.yearEnd?.profit ?? null,
      dues: r.dues.length,
      paid: r.dues.reduce((a, b) => a + b.amount, 0),
      shows: r.shows.length,
    }));
    return {
      lane: frames[0]!.lane,
      seed: frames[0]!.before.identity.seed,
      start: frames[0]!.week,
      end: frames.at(-1)!.week,
      entries,
    };
  });
  const rows = paths.flatMap((p) => p.entries);
  const count = (f: (x: Observed) => number) => all.reduce((a, x) => a + f(x), 0);
  return {
    official: false,
    coverage: coverage(groups),
    paths,
    totals: {
      weeks: all.length,
      decisions: count((x) => x.decisions.length),
      rejections: count((x) => x.invalid.length),
      events: count((x) => x.result.events.length),
      ledger: count((x) => x.result.ledger.length),
      facts: count((x) => x.result.facts.length),
      shows: count((x) => x.trace.shows.length),
      cancelled: count((x) => x.trace.shows.filter((s) => !s.actual.length).length),
      weekly: rows.reduce((n, r) => n + r.dues, 0),
      fees: count((x) => x.trace.fees.length),
      asks: count((x) => Number(!!x.trace.ask)),
      meetings: rows.reduce((n, r) => n + (r.visit?.matches.length ?? 0), 0),
      revisions: rows.filter((r) => r.budget.revision).length,
      allowance: rows.reduce((n, r) => n + r.allowance.moves.length, 0),
    },
  };
}
