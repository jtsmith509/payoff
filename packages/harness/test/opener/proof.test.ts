import { expect, it } from 'vitest';
import { source, qualify } from '../../src/opener/proof';
import { paths } from '../../src/opener/scenarios';
import { observer } from '../../src/opener/observe';
it('reconciles each observation with independent ordinary hooks and event evidence', async () => {
  const run = await observer();
  for (const p of paths) qualify(run(p));
}, 35000);
it('rejects the contradictory planned winner even when the trace and official result both change', () => {
  const g = source('single'),
    f = g[0]!,
    r = f.trace.ratings[0]!;
  const e = f.result.events.find((e) => e.type === 'match_result')!;
  const winner = e.participants.find((x) => x !== r.winner)!;
  r.winner = winner;
  Object.assign(e.payload.booked as object, { winner });
  Object.assign(f.trace.shows[0]!.effective[0]!, { plannedWinner: winner });
  expect(() => qualify(g)).toThrow('single/11/session');
});
it('detects a silent missing opening roll, a lost zero and credit on the wrong night', () => {
  const g = source('cap'),
    c = g[1]!.trace;
  c.credits.pop();
  expect(() => qualify(g)).toThrow('cap/21/credits');
  const d = source('drop'),
    t = d[1]!.trace;
  t.credits[2]!.key = t.credits[0]!.key;
  expect(() => qualify(d)).toThrow('drop/23/credits');
  const a = source('duet');
  a[0]!.trace.ratings[0]!.z = 0;
  expect(() => qualify(a)).toThrow('duet/11/ratings');
});
