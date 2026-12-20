import { catalog, validate } from '../history-trial/source-map';
import prior from './prior.json' with { type: 'json' };
import { same, check } from './scenarios';
import { history, publicFacts } from './history';
import type { Observed } from './observe';

export function coverage(groups: Observed[][]) {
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

  const paths = groups.map((g) => {
    const rows = history(g);
    const entries = rows.map((r, i) => {
      const f = g[i]!;
      return {
        ...r,
        publicNotices: publicFacts([r], f.week),
        closing: f.result.summary.closingCash,
        rejections: f.invalid.map((x) => x.result.message),
        superseded: f.superseded.length,
        events: f.result.events.length,
        facts: f.result.facts.length,
        ledger: f.result.ledger.length,
      };
    });
    return { lane: g[0]!.lane, seed: g[0]!.before.identity.seed, start: g[0]!.week, end: g.at(-1)!.week, entries };
  });
  const p = (lane: string) => paths.find((x) => x.lane === lane)!.entries;
  const at = (lane: string, week: number) => p(lane).find((x) => x.week === week)!;
  same(at('routine', 17).title, at('revise', 17).title, 'withdrawn title');
  same(
    all.find((f) => f.lane === 'routine')!.result,
    all.find((f) => f.lane === 'revise')!.result,
    'withdrawn changes',
  );
  same(at('open', 1).publicNotices, at('men', 1).publicNotices, 'same outside announcement');
  same(at('open', 4).title.holder, 'C0029', 'open champion');
  same(at('turn', 9).pairs.find((t) => t.key === 'C0007|C0018')!.cost, 0, 'reopened');
  same(at('still', 9).pairs.find((t) => t.key === 'C0007|C0018')!.cost, 0.5, 'settled');
  same(
    ['crown', 'vacant', 'skip'].map((k) => at(k, 21).titles[0]?.kind ?? null),
    ['crowned', 'still_vacant', null],
    'appointed show',
  );
  const rows = paths.flatMap((p) => p.entries);
  const count = (fn: (x: Observed) => number) => all.reduce((n, x) => n + fn(x), 0);
  const calls = rows.flatMap((r) => r.calls),
    titles = rows.flatMap((r) => r.titles);
  return {
    official: false,
    coverage: coverage(groups),
    paths,
    totals: {
      weeks: all.length,
      decisions: count((f) => f.decisions.length),
      rejections: count((f) => f.invalid.length),
      superseded: count((f) => f.superseded.length),
      attempts: count((f) => f.calls),
      events: count((f) => f.result.events.length),
      facts: count((f) => f.result.facts.length),
      ledger: count((f) => f.result.ledger.length),
      turns: rows.flatMap((r) => r.turns).length,
      changes: rows.flatMap((r) => r.switches).length,
      seeds: rows.flatMap((r) => r.seeds).length,
      bouts: rows.flatMap((r) => r.bouts).length,
      calls: calls.length,
      explicit: calls.filter((x) => x.source === 'explicit').length,
      saves: calls.filter((x) => !x.tried).length,
      tries: calls.filter((x) => x.tried).length,
      hits: calls.filter((x) => x.hit).length,
      wins: calls.filter((x) => x.deciding).length,
      crossings: calls.filter((x) => x.cross).length,
      titles: Object.fromEntries(
        ['commissioned', 'crowned', 'changed', 'defended', 'still_vacant', 'vacated'].map((k) => [
          k,
          titles.filter((x) => x.kind === k).length,
        ]),
      ),
    },
  };
}
