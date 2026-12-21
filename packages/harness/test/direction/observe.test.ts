import { it, expect } from 'vitest';
import { capture, verifyFrame } from '../../src/direction/observe';
it('matches every untouched tick and keeps resolver order even when an event label loses it', async () => {
  const all = await capture();
  expect(all).toHaveLength(31);
  const at = (n: number) => all.find((x) => x.lane === 'league' && x.week === n)!;
  expect(
    at(33)
      .trace.bouts.filter((b) => b.sides.includes('W08'))
      .every((b) => b.sides.join('/') === 'W08/W01'),
  ).toBe(true);
  expect(at(34).trace.title?.kind).toBe('still_vacant');
  expect(at(30).trace.title?.kind).toBe('defended');
  expect(at(31).trace.title?.kind).toBe('vacated');
  expect(at(24).trace.actions.map((a) => [a.before.suspendedWeeksLeft, a.after.suspendedWeeksLeft])).toEqual([
    [0, 7],
    [7, 7],
  ]);
  expect(at(26).trace.clock.status).toBe('suspended');
  expect(at(32).trace.clock.status).toBe('active');
  const links = at(23).trace.cases;
  expect(links.map((t) => t.incident)).toEqual(['W23-Wed/C23-L-6', 'W23-Fri/C23-L-6']);
  expect(new Set(links.map((t) => t.bout)).size).toBe(2);
  expect(at(33).trace.memory.map((r) => r.bout)).toEqual(
    at(33)
      .trace.bouts.filter((b) => b.sides.includes('W08'))
      .map((b) => b.event),
  );
  const bad = structuredClone(at(24));
  bad.result = { ...bad.result, world: { ...bad.result.world, rng: at(25).result.world.rng } };
  expect(() => verifyFrame(bad, at(24))).toThrow(/result/);
}, 20000);
