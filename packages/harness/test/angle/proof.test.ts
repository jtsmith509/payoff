import { it, expect } from 'vitest';
import { source, qualify } from '../../src/angle/proof';
import { paths } from '../../src/angle/scenarios';
import { observer } from '../../src/angle/observe';
it('accounts for every captured value using a fresh unmodified session', async () => {
  const run = await observer();
  for (const p of paths) qualify(run(p));
}, 45000);
it('rejects the contradictory planned winner even when the two submitted records agree', () => {
  const g = source('story'),
    f = g[2]!,
    b = f.trace.bouts[0]!;
  const event = f.result.events.find(
    (e) => e.type === 'match_result' && e.day === b.day && e.payload.matchId === b.match,
  )!;
  const winner = event.participants.find((p) => p !== b.plannedWinner)!;
  b.plannedWinner = winner;
  Object.assign(event.payload.booked as object, { winner });
  expect(() => qualify(g)).toThrow('story/23/session');
});
it('rejects lost equal-cost bindings, a stale queue and an omitted negative', () => {
  const g = source('double'),
    t = g[0]!.trace;
  t.charges.reverse();
  expect(() => qualify(g)).toThrow('double/24/charges');
  t.charges.reverse();
  t.assignments.pop();
  expect(() => qualify(g)).toThrow('double/24/assignments');
  const r = source('story');
  r[1]!.trace.checks.shift();
  expect(() => qualify(r)).toThrow('story/22/checks');
});
