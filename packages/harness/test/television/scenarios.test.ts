import { expect, it } from 'vitest';
import { play, open, recordView } from '../../src/television/scenarios';
it('keeps the final airing when the office cancels on the review date', () => {
  const run = play('cancel', open('cancel'));
  const w = run.at(-2)!;
  expect(w.week).toBe(20);
  expect(w.result.events.filter((e) => e.type.startsWith('tv_')).map((e) => e.type)).toEqual([
    'tv_episode',
    'tv_cancelled',
  ]);
  expect(run.at(-1)!.result.ledger.some((l) => l.account.startsWith('tv_'))).toBe(false);
});
it('lets actual audiences decide the same counter and switches only after the last local airing', () => {
  const world = open('earlier');
  for (const lane of ['earlier', 'refused'] as const) {
    const [counter, last, first] = play(lane, world);
    expect(counter!.result.world.bids!.counter?.agreed).toBe(lane === 'earlier');
    expect(last!.result.world.bids?.left?.episodes.at(-1)?.week).toBe(41);
    expect(first!.before.tv?.from).toBe(42);
    expect(first!.result.world.tv!.network?.slot.label).toContain(lane === 'earlier' ? '10:' : '11:');
  }
});
it('distinguishes a kept broadcast, an explicit empty second slot and a rejected duplicate', () => {
  const run = play('empty', open('empty'));
  const end = run.at(-1)!;
  expect(end.invalid[0]?.result.kind).toBe('invalid');
  expect(end.answers.broadcast?.second).toBeNull();
  expect(end.result.world.tv?.episodes.at(-1)).toMatchObject({ pickedBy: 'owner', second: null });
  expect(run[0]!.result.world.bids?.left?.episodes.at(-1)?.pickedBy).toBe('booker');
});
it('keeps ordered maps, explicit undefined and absent properties distinct in private proposal views', () => {
  const a = recordView({
    x: new Map([
      ['a', 2],
      ['b', 1],
    ]),
    absent: undefined,
  });
  expect(JSON.parse(JSON.stringify(a))).toEqual(a);
  expect(a).not.toEqual(
    recordView({
      x: new Map([
        ['b', 1],
        ['a', 2],
      ]),
      absent: undefined,
    }),
  );
  expect(a).not.toEqual(
    recordView({
      x: new Map([
        ['a', 2],
        ['b', 1],
      ]),
    }),
  );
});
