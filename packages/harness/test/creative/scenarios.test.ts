import { expect, it } from 'vitest';
import { play, type Lane } from '../../src/creative/scenarios';
const last = (lane: Lane) => play(lane).at(-1)!.result.world;
it('distinguishes first crowning, DQ without a holder, and a withdrawn booking', () => {
  const w = play('crown').find((x) => x.week === 21)!;
  expect(w.result.world.promotion!.title?.holder).toBe('C0011');
  const dq = play('vacant')[0]!,
    off = play('skip')[0]!;
  expect(dq.before).toEqual(w.before);
  expect(off.before).toEqual(w.before);
  expect(dq.result.events.find((e) => e.type === 'title_defense')?.payload).toMatchObject({
    holder: null,
    winnerId: 'C0011',
    finish: 'dq',
  });
  expect(off.result.events.some((e) => e.type.startsWith('title_'))).toBe(false);
  expect(dq.result.world.promotion!.title?.prestige).toBeGreaterThan(off.result.world.promotion!.title!.prestige);
});
it('counts an actual retention separately from a change or a vacancy on release', () => {
  expect(last('retain').promotion!.title?.lineage[0]).toMatchObject({ defenses: 1, holder: 'C0011' });
  expect(last('release').promotion!.title?.lineage[0]).toMatchObject({ endedBy: 'released', ended: 22 });
  expect(last('crown').promotion!.title?.lineage[0]).toMatchObject({ endedBy: 'lost', ended: 25 });
});
it('uses the earned feature and the second Saturday gate', () => {
  expect(play('locked')[0]!.invalid[0]!.result.message).toContain("hasn't earned");
  const a = play('earned');
  expect(a[0]!.invalid[0]!.result.message).toContain('week 8');
  expect(a.at(-1)!.result.world.promotion!.title?.lineage[0]?.won).toBe(8);
});
it('keeps division even with the same announcement and the same competitors', () => {
  const men = play('men'),
    open = play('open');
  expect(men[0]!.result.facts.find((f) => f.claim === 'title_commissioned')?.content).toEqual(
    open[0]!.result.facts.find((f) => f.claim === 'title_commissioned')?.content,
  );
  expect(men.at(-1)!.invalid.length).toBeGreaterThan(0);
  expect(['C0029', 'C0030']).toContain(open.at(-1)!.result.world.promotion?.title?.holder);
});
it('turns back on the exact boundary after two rejected early requests', () => {
  const p = play('turn');
  expect(p.filter((x) => x.invalid.length).map((x) => x.week)).toEqual([10, 21]);
  expect(p.filter((x) => x.result.events.some((e) => e.type === 'turn')).map((x) => x.week)).toEqual([9, 22]);
  expect(p.at(-1)!.result.world.wrestlers.C0007!.alignment).toBe('heel');
});
it('keeps a second stint with a familiar move distinct', () => {
  const a = play('back'),
    m = a[0]!.before.wrestlers.C0004!.move!;
  expect(a[0]!.result.world.wrestlers.C0004!.move!.id).not.toBe(m.id);
  expect(a[1]!.result.world.wrestlers.C0004!.move).toMatchObject({ id: m.id, since: 18 });
  expect(play('off')[0]!.invalid[0]!.result.message).toContain('move rules');
});
it('keeps a discarded combined offer and rejects late failures without committing earlier edits', () => {
  const a = play('revise')[0]!;
  expect(a.superseded).toHaveLength(1);
  expect(a.invalid.length).toBeGreaterThanOrEqual(10);
  expect(a.result.world).toEqual(play('routine')[0]!.result.world);
  expect(
    play('combined')[0]!
      .result.events.filter((e) => ['turn', 'title_commissioned', 'move_change'].includes(e.type))
      .map((e) => e.type),
  ).toEqual(['turn', 'turn', 'move_change', 'move_change', 'title_commissioned']);
});
