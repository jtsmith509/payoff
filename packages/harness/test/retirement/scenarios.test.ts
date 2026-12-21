import { it, expect } from 'vitest';
import { RETIREMENT_THRESHOLD as edge } from '@payoff/engine';
import { play, plans, type Path } from '../../src/retirement/scenarios';
import { play as contracts } from '../../src/contracts/scenarios';
const cache = new Map<Path, ReturnType<typeof play>>();
function at(path: Path, week: number) {
  if (!cache.has(path)) cache.set(path, play(path));
  const f = cache.get(path)!.find((x) => x.week === week)!,
    id = plans[path].worker;
  const { world, events, ledger, summary } = f.result;
  return {
    f,
    x: world.wrestlers[id]!,
    title: world.promotion!.title!,
    events: events.filter((e) => e.participants.includes(id)),
    nights: summary.appearances[id] ?? 0,
    pay: ledger.filter((r) => r.party === id).reduce((n, r) => n - r.amount, 0),
  };
}
it.each([
  ['wear', 'C0019', 5, 93440],
  ['injury', 'C0006', 2, 71443],
] as const)('follows the unmodified champion through retirement and succession in %s', (path, next, nights, pay) => {
  const f = at(path, 40);
  expect(f.f.before.promotion!.title!.holder).toBe(f.x.id);
  expect(f.title.holder).toBe(f.x.id);
  expect(f.x.pendingRetirement).toBe(true);
  expect([f.nights, f.pay]).toEqual([nights, pay]);
  expect(f.events.some((e) => e.type === 'injury')).toBe(path === 'injury');
  const r = at(path, 41);
  expect(
    r.events.filter((e) => ['retirement', 'departure', 'title_vacated'].includes(e.type)).map((e) => e.type),
  ).toEqual(['retirement', 'title_vacated']);
  expect(r.title.lineage.at(-1)).toMatchObject({ endedBy: 'retired', ended: 41, holder: f.x.id });
  expect([r.title.holder, at(path, 42).title.holder, at(path, 43).title.holder]).toEqual([null, null, next]);
  expect([r.x.status, r.pay, r.nights]).toEqual(['retired', 0, 0]);
});
it('uses a strict band edge and preserves the first crossing despite a later rebound', () => {
  expect(at('equal', 40).x.longevity).toBe(edge);
  expect(at('equal', 40).x.pendingRetirement).toBe(false);
  expect(at('below', 40).x.longevity).toBe(6.666666666666666);
  expect(at('below', 40).x.pendingRetirement).toBe(true);
  expect(at('rebound', 40).x.longevity).toBeGreaterThan(edge);
  expect(at('rebound', 41).x.status).toBe('retired');
});
it('separates forced rest, a minor loss and retirement with dates left', () => {
  expect(at('return', 40).nights).toBe(2);
  expect(at('return', 41).nights).toBe(5);
  expect(at('minor', 11).x.pendingRetirement).toBe(false);
  expect(at('working', 11).x.pendingRetirement).toBe(true);
  expect(at('working', 11).nights).toBe(5);
  expect(at('working', 12).events.find((e) => e.type === 'title_vacated')!.payload.reason).toBe('retired');
  expect(at('working', 12).title.holder).toBe('C0007');
});
it('compares the actual contracts experiment with two simultaneous pending flags', () => {
  const prev = contracts('let_go');
  for (const w of [36, 37, 38]) expect(at('expiry', w).f.result).toStrictEqual(prev[w - 30]!.result);
  const f = at('both', 36);
  expect([f.pay, f.x.pendingRetirement, f.x.pendingDeparture]).toEqual([67100, true, true]);
  const r = at('both', 37);
  expect(r.title.lineage.at(-1)!.endedBy).toBe('retired');
  expect(r.events.some((e) => e.type === 'departure')).toBe(false);
  expect(at('expiry', 37).title.lineage.at(-1)!.endedBy).toBe('departed');
});
