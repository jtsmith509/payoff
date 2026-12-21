import { catalog, validate } from '../history-trial/source-map';
import prior from './prior.json' with { type: 'json' };
import { same, check } from './scenarios';
import { history, ownerReports } from './history';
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

  const paths = groups.map((g) => {
    const rows = history(g);
    const entries = rows.map((row, i) => ({
      ...row,
      closing: g[i]!.result.summary.closingCash,
      available: g[i]!.trace.reviews.map((v) => v.incident.available),
      reports: ownerReports(rows, row.week),
    }));
    return { lane: g[0]!.lane, seed: g[0]!.before.identity.seed, start: g[0]!.week, end: g.at(-1)!.week, entries };
  });
  const rows = paths.flatMap((p) => p.entries);
  const select = (k: string) => paths.find((p) => p.lane === k)!.entries;
  const paired = ['keep', 'fire', 'again', 'edit'].map((k) => select(k)[2]!);
  same(
    paired.map((r) => r.resolutions[1]!.finding?.account),
    ['reliable', 'unreliable', 'reliable', 'unreliable'],
    'V4.2 comparison',
  );
  same(new Set(paired.map((r) => r.resolutions[1]!.key)).size, 1, 'same inquiry');
  same(
    paired.map((r) => r.room.length),
    [0, 13, 0, 13],
    'draw shift',
  );
  same(select('foldZero')[1]!.open.length, 2, 'solvent');
  same(select('fold')[1]!.closures.length, 2, 'terminal');
  same(select('expire').at(-1)!.reports.length, 2, 'inbox expiry');
  const count = (fn: (x: Observed) => number) => all.reduce((s, f) => s + fn(f), 0);
  const inquiries = rows.flatMap((v) => v.commissions).flatMap((q) => q.subjects);
  const resolutions = rows.flatMap((r) => r.resolutions);
  const open = paths.flatMap((p) => p.entries.at(-1)!.open);
  same(
    rows.flatMap((r) => r.openings).length,
    rows.flatMap((r) => r.remedies).length + rows.flatMap((r) => r.closures).length + open.length,
    'all cases',
  );
  same(inquiries.length, resolutions.length + open.filter((p) => p.verifying).length, 'all subjects in these runs');
  return {
    official: false,
    coverage: coverage(groups),
    paths,
    totals: {
      weeks: all.length,
      decisions: count((x) => x.decisions.length),
      rejections: count((x) => x.invalid.length),
      superseded: count((x) => x.superseded.length),
      attempts: count((x) => x.calls),
      events: count((x) => x.result.events.length),
      facts: count((x) => x.result.facts.length),
      ledger: count((x) => x.result.ledger.length),
      cases: rows.flatMap((r) => r.openings).length,
      answered: rows.flatMap((r) => r.remedies).length,
      closed: rows.flatMap((r) => r.closures).length,
      pending: open.length,
      calls: rows.flatMap((r) => r.calls).length,
      commissions: rows.flatMap((r) => r.commissions).length,
      subjects: inquiries.length,
      findings: rows.flatMap((r) => r.findings).length,
      canceled: resolutions.filter((x) => !x.finding).length,
      folds: rows.filter((r) => r.terminal).length,
      deliveries: rows.flatMap((r) => r.receipts).length,
      payments: count((x) => x.trace.charges.length),
    },
  };
}
