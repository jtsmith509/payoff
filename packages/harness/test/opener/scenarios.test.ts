import { expect, it } from 'vitest';
import { play, collision, assertUnique, type Path } from '../../src/opener/scenarios';
const at = (p: Path) => play(p).at(-1)!;
function facts(p: Path, week?: number) {
  const f = play(p).find((x) => x.week === week) ?? at(p);
  const events = f.result.events;
  return {
    f,
    segments: events.filter((e) => e.type === 'segment'),
    effects: events.filter((e) => e.type === 'promo_effect').map((e) => e.payload),
  };
}
it('follows the unedited booker and keeps one average per slot', () => {
  const { effects, f } = facts('booker', 11);
  expect(f.answers.cards!.loop.segments![0]!.at).toEqual({ before: 'C11-L-1' });
  expect(effects[0]).toMatchObject({ wrestlerId: 'C0004', targetId: 'C0024', nights: 5, opened: 0.09278786138363108 });
  expect(facts('short').effects[0]!.nights).toBe(4);
});
it('separates absent fields from actual zero, including a capped double cross', () => {
  for (const p of ['legacy', 'after', 'second', 'loose'] as const)
    expect(facts(p).effects[0]).not.toHaveProperty('opened');
  expect(facts('plain').effects).toEqual([]);
  expect(facts('neutral').effects[0]!.opened).toBe(0);
  const { effects, f } = facts('cap');
  expect(effects.find((e) => e.cardId === 'C21-B')!.opened).toBe(0);
  expect(f.result.events.some((e) => e.type === 'blown_finish' && e.day === 'Sat')).toBe(true);
});
it('keeps both slot credits, rejects an ambiguous alias and accepts an alias on two cards', () => {
  const duet = facts('duet').effects;
  expect(duet).toHaveLength(2);
  expect(duet[0]!.opened).toBe(duet[1]!.opened);
  const d = collision();
  expect(d.events.filter((e) => e.type === 'promo_effect').map((e) => e.payload.nights)).toEqual([10]);
  expect(() => assertUnique(d.summary.cards)).toThrow('alias');
  const s = facts('shadow');
  expect(s.effects.map((e) => e.nights)).toEqual([4, 1]);
  expect(s.effects[0]!.segmentId).toBe(s.effects[1]!.segmentId);
});
it('distinguishes natural loss of the speaker, the target or the anchor', () => {
  expect(facts('absent').effects[0]!.nights).toBe(1);
  expect(facts('stays').effects[0]!.nights).toBe(5);
  expect(facts('target').segments.map((e) => e.payload.placed)).toEqual([true, false, false, false, false]);
  const d = facts('drop');
  expect(d.effects.map((e) => e.nights)).toEqual([5, 5]);
  expect(d.effects.map((e) => Number(e.opened) > 0)).toEqual([true, true]);
});
it('retains rejected and superseded answers without extra settlement', () => {
  const q = at('edit');
  expect(q.attempts.map((v) => v.answer.kind)).toEqual(['invalid', 'invalid', 'done']);
  expect(q.result).toStrictEqual(at('after').result);
});
it('keeps the ordinary match and self-push consequences distinct', () => {
  expect(facts('single').effects[0]!.feud).toBe('built');
  expect(facts('self').effects[0]!.feud).toBe('cooled');
});
