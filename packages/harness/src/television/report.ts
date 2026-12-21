import { guaranteedAfter } from '@payoff/engine';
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
    const final = frames.at(-1)!.result.world;
    const lane = frames[0]!.lane;
    const entries = history(frames).map((r, i) => {
      const x = frames[i]!;
      const b = r.broadcast;
      const bid = x.answers.owner?.bids ?? null;
      return {
        week: r.week,
        actions: r.actions,
        offers: r.offers,
        terms: r.terms,
        station: r.station,
        market: r.market,
        review: r.review,
        bid,
        local: x.answers.owner?.television ?? null,
        status: x.result.world.tv!.status,
        retry: x.result.world.tvMarket?.next ?? null,
        rejections: x.invalid.map((y) => y.result),
        broadcast: b
          ? {
              id: b.id,
              station: x.before.tv!.station.name,
              slot: x.before.tv!.network?.slot.label ?? null,
              terms: b.terms,
              production: b.production,
              rights: b.rights,
              show: b.show,
              source: b.occurrence,
              items: b.items,
              by: b.pickedBy,
              audience: b.episode.audience,
              lines: b.charges.map((c) => c.line.seq),
            }
          : null,
      };
    });
    const net = entries.reduce((n, r) => n + (r.broadcast ? r.broadcast.rights - r.broadcast.production : 0), 0);
    same(
      net,
      frames.flatMap((x) => x.result.ledger).reduce((n, l) => (l.account.startsWith('tv_') ? n + l.amount : n), 0),
      'net income',
    );
    return {
      lane,
      seed: final.identity.seed,
      start: frames[0]!.week,
      end: final.week,
      net,
      afterScenario: final.bids ? guaranteedAfter(final.tv, final.bids.endWeek) : null,
      broadcasts: entries.filter((x) => x.broadcast).length,
      entries,
    };
  });
  const count = (f: (x: Observed) => number) => all.reduce((a, x) => a + f(x), 0);
  return {
    official: false,
    coverage: coverage(groups),
    paths,
    totals: {
      weeks: all.length,
      broadcasts: paths.reduce((s, p) => s + p.broadcasts, 0),
      decisions: count((x) => x.decisions.length),
      rejections: count((x) => x.invalid.length),
      events: count((x) => x.result.events.length),
      ledger: count((x) => x.result.ledger.length),
      facts: count((x) => x.result.facts.length),
      gains: count((x) => x.trace.gains.length),
      tvLines: count((x) => x.trace.charges.length),
      checks: count((x) => Number(!!x.trace.due)),
      quiet: count((x) => Number(x.trace.due?.due === false)),
    },
  };
}
