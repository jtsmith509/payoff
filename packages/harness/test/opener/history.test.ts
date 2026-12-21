import { expect, it } from 'vitest';
import { history } from '../../src/opener/history';
import { source } from '../../src/opener/proof';
import { paths, type Path } from '../../src/opener/scenarios';
const week = (p: Path) => history(source(p)).at(-1)!;
it('reconciles each weekly consequence and dated source in every path', () => {
  for (const p of paths) expect(week(p).shows.length).toBeGreaterThan(0);
});
it('changes which slot earns credit when the opener drops', () => {
  const x = week('drop');
  expect(x.effects.map((e) => [e.raw.nights, e.count])).toEqual([
    [5, 2],
    [5, 3],
  ]);
  expect(x.shows.map((n) => n.first)).toEqual(['C23-L-1', 'C23-L-1', 'C23-L-2', 'C23-L-2', 'C23-L-2']);
  const last = x.occurrences.at(-2)!;
  expect(last).toMatchObject({
    target: null,
    anchor: null,
    ran: true,
    placed: false,
    credit: null,
    claim: { subjects: ['C0004'], content: { targetId: 'C0008' } },
  });
  expect(last.changes).toContain('drop/E1406');
});
it('records lost dates without public performances or extra credit', () => {
  const f = week('absent');
  expect(f.occurrences.filter((x) => x.claim)).toHaveLength(1);
  expect(f.occurrences[0]!.changes).toEqual([]);
  expect(f.occurrences.at(-1)!.changes).toContain('absent/E402');
  expect(week('target').effects[0]).toMatchObject({ count: 1, raw: { nights: 5 } });
});
it('links two credits to one actual lift and keeps a measured zero', () => {
  const f = week('duet');
  expect(f.bouts.filter((b) => b.openedBy.length === 2)).toHaveLength(5);
  expect(f.effects.map((e) => e.count)).toEqual([5, 5]);
  expect(week('cap').effects.find((e) => e.count)!.raw.opened).toBe(0);
});
it('keeps the closer used for today’s attendance separate from the current opener', () => {
  const [a, b, c] = history(source('booker'));
  expect(b!.shows[0]!.carriedFrom).toBe(a!.effects.find((e) => e.raw.closed)!.event);
  expect(c!.shows[0]!.carriedFrom).toBe(b!.effects.find((e) => e.raw.closed)!.event);
  expect(b!.effects[0]!.raw.opened).toBeCloseTo(0.09279, 5);
});
