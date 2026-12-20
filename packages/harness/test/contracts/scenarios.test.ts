import { beforeAll, expect, it } from 'vitest';
import { play, champ, rival, type Path } from '../../src/contracts/scenarios';

const cases = new Map<Path, ReturnType<typeof play>>();
function at(l: Path, w: number) {
  if (!cases.has(l)) cases.set(l, play(l));
  return cases.get(l)!.find((f) => f.week === w)!;
}
function action(l: Path, w: number) {
  return at(l, w).result.events.find((e) => e.type === 'deal' && e.participants.includes(champ))?.payload;
}
beforeAll(() => {
  at('accept', 30);
});
it('uses a real champion, four-week warning and identical opening for each renewal answer', () => {
  expect(at('accept', 30).result.events.find((e) => e.type === 'title_change')?.payload.winnerId).toBe(champ);
  expect(action('accept', 32)).toMatchObject({
    key: 'C0023/1',
    kind: 'ending',
    endsWeek: 36,
    guarantee: 15400,
    points: 3.62,
    trend: 'more',
  });
  const f = at('accept', 36);
  expect(f.before.promotion!.title!.holder).toBe(champ);
  expect(f.decisions[0]!.renewal).toMatchObject({
    situation: { holdsTitle: true, ask: { guarantee: 30000, points: 4.18 }, mood: 'sour' },
    proposal: { kind: 'counter', guarantee: 25500, points: 3.85 },
  });
  for (const l of ['counter', 'refused', 'let_go', 'policy', 'revise'] as const)
    expect(at(l, 36).before).toStrictEqual(f.before);
});
it('separates accept, both counter outcomes, let-go and a raise with the same resulting deal key', () => {
  expect(action('accept', 36)).toMatchObject({ how: 'accepted', newKey: 'C0023/2', endsWeek: 88 });
  expect(action('counter', 36)).toMatchObject({ how: 'countered', newKey: 'C0023/2', guarantee: 28000, points: 4 });
  expect(action('refused', 36)).toMatchObject({ how: 'refused', offer: { guarantee: 24000, points: 3.5 } });
  expect(action('let_go', 36)).toMatchObject({ how: 'let_go', holdsTitle: true });
  expect(action('raise', 31)).toMatchObject({ how: 'raised', newKey: 'C0023/2', endsWeek: 83, guarantee: 29100 });
  expect(action('raise', 32)).toBeUndefined();
  expect(action('raise', 36)).toBeUndefined();
});
it.each(['refused', 'let_go'] as const)(
  'pays the final five appearances, then ends the reign only on departure for %s',
  (l) => {
    const f = at(l, 36).result;
    expect(f.world.wrestlers[champ]).toMatchObject({
      pendingDeparture: true,
      leaving: 'not_renewed',
      deal: { key: 'C0023/1' },
    });
    expect(f.world.promotion!.title!.holder).toBe(champ);
    expect(f.ledger.filter((x) => x.party === champ).map((x) => x.amount)).toEqual([
      -28960, -10932, -6965, -3540, -1303, -15400,
    ]);
    const x = at(l, 37).result;
    expect(
      x.events.filter((e) => e.type === 'title_vacated' || e.type === 'departure').map((e) => e.payload.reason),
    ).toEqual(['not_renewed', 'departed']);
    expect(x.world.promotion!.title!.holder).toBeNull();
    expect(x.ledger.filter((p) => p.party === champ)).toEqual([]);
    expect(at(l, 38).result.world.promotion!.title!.holder).toBe(rival);
  },
);
it('keeps invalid offers and a superseded counter out of official results', () => {
  const f = at('revise', 36);
  expect(f.rejected.length).toBeGreaterThanOrEqual(3);
  expect(f.previews).toHaveLength(1);
  expect(f.result).toStrictEqual(at('accept', 36).result);
  expect(at('accept', 32).rejected[0]!.answer.key).toBe('owner');
});
it('passes earlier signed commitments to the next negotiation and defers a sidelined champion', () => {
  expect(at('together', 36).decisions[1]!.renewal!.situation.committed).toBe(14600);
  expect(at('decline', 36).decisions[1]!.renewal!.situation.committed).toBe(0);
  expect(action('late', 36)).toBeUndefined();
  expect(action('late', 37)?.how).toBe('accepted');
});
it('distinguishes named office, unnamed jump and ordinary departure on a paired opening', () => {
  for (const [l, channel] of [
    ['wire', 'telegram'],
    ['memo', 'office_memo'],
    ['plain', undefined],
  ] as const) {
    const from = at(l, 31).result.world.wrestlers[rival]!;
    expect(from.pendingDeparture).toBe(true);
    expect(from.leaving).toBe(channel ? 'jumped' : undefined);
    const q = at(l, 32).result.world.inbox.find((m) => m.claim === 'jumped' && m.occurredWeek === 32);
    expect(q?.channel).toBe(channel);
    if (l === 'wire') expect(q!.sender).toBe(from.jumpedTo);
  }
});
