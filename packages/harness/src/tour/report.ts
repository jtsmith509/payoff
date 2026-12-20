import { type Trial } from './capture';
import { project } from './audit';
import { need } from './recorder';

export function report(x: Trial) {
  const { totals, rows, publicFacts } = project(x);
  const { settled: s, opening, mode, scenario } = x;
  const offer = x.calls[1]!.offer;
  need(offer.kind === 'cards', 'name source');
  const names: Record<string, string> = Object.fromEntries(offer.view.roster.map((r) => [r.id, r.name]));
  const nights = s.summary.nights.map((n, i) => ({
    day: n.day,
    townId: n.townId,
    town: opening.towns.find((t) => t.id === n.townId)!.name,
    held: x.trace.nights[i]!.held,
    matches: n.matches,
    results: rows.filter((r) => r.day === n.day && r.result).map((r) => r.result),
  }));
  return {
    mode,
    controlled: mode !== 'reference',
    scenario,
    identity: opening.identity,
    totals,
    names,
    nights,
    decisions: x.calls.length,
    events: s.events.length,
    facts: s.facts.length,
    postings: s.ledger.length,
    streams: Object.keys(s.world.rng).length,
    opening: opening.promotion!.cash,
    net: s.ledger.reduce((n, l) => n + l.amount, 0),
    closing: s.world.promotion!.cash,
    rows,
    publicFacts,
  };
}
