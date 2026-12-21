import { type ShadowRun, worldKey } from './capture';
import { audit, caseFacts, cutoffs, roles, history } from './evidence';
import { settings } from '../history-trial/reference';

export function summarize(run: ShadowRun) {
  const proof = audit(run);
  const view = history(run);
  const weeks = run.weeks.map((w) => ({
    week: w.week,
    attempts: w.attempts,
    decisions: w.actions.map((a) => a.kind),
    events: w.events.length,
    facts: w.facts.length,
    postings: w.ledger.length,
    routes: w.routes.length,
    sources: w.sourceOrder.length,
    orderedPairs: w.actions.reduce((n, { offer }) => n + (offer.kind === 'cards' ? offer.view.pairs.size : 0), 0),
    opening: w.opening,
    net: w.ledger.reduce((sum, r) => sum + r.amount, 0),
    closing: w.closing,
    streams: w.rngStreams,
    state: w.state,
  }));
  const summary = {
    scope: 'Isolated native study of one recorded career, through week 26 only',
    worldKey,
    identity: run.opening.identity,
    settings,
    ...proof,
    sources: weeks.reduce((n, w) => n + w.sources, 0),
    routes: weeks.reduce((n, w) => n + w.routes, 0),
    orderedPairs: weeks.reduce((n, w) => n + w.orderedPairs, 0),
    audiences: roles.length,
    cutoffs: cutoffs.length,
  };
  const a = run.weeks[20]!,
    b = run.weeks[21]!;
  const ids = new Set([proof.arrival, proof.hire, 'E941', proof.end, ...proof.appearances]);
  for (const w of run.weeks) for (const v of Object.values(w.sources)) if ('event' in v) ids.add(v.event);
  const facts = caseFacts(run);
  const internal = {
    warning: 'Developer evidence with hidden simulation state. Never use as a player view.',
    caseId: a.sources.incident!.pending.incident,
    refusal: a.actions[2]!,
    recovery: b.actions[0]!,
    observations: run.weeks.filter((w) => w.sourceOrder.length).map((w) => ({ week: w.week, sources: w.sources })),
    events: run.weeks.flatMap((w) => w.events).filter((e) => ids.has(e.id)),
    facts,
    routes: run.weeks.flatMap((w) => w.routes).filter((i) => facts.some((f) => f.id === i.factRef)),
    posting: b.ledger.find((l) => l.seq === proof.sequence),
  };
  return {
    summary,
    weeks,
    internal,
    views: roles.map((role) => ({ role, frames: cutoffs.map((at) => view(role, at)) })),
  };
}
