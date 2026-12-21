import { expect, it } from 'vitest';
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { observer } from '../../src/creative/observe';
import { pack, admit, archive, resumeCrown } from '../../src/creative/archive';
import { history } from '../../src/creative/history';
import { play } from '../../src/creative/scenarios';
it('reopens a vacant title before the first contest, then replays three paths', async () => {
  const run = await observer(),
    frames = run('crown');
  const dir = mkdtempSync(join(tmpdir(), 'payoff-creative-'));
  const r = await archive(dir, [frames]);
  expect(r.failures.length).toBeGreaterThan(5);
  expect(r.restored[0]![4]!.result).toStrictEqual(frames[4]!.result);
  const file = join(dir, 'pending.sqlite');
  for (const lane of ['crown', 'skip', 'vacant'] as const) {
    const restored = resumeCrown(file, lane);
    expect(restored[0]!.before.promotion!.title?.holder).toBeNull();
    expect(restored[0]!.result).toStrictEqual(play(lane).find((f) => f.week === 21)!.result);
  }
}, 30000);
it('blocks an altered office-only switch without disturbing the rest of the request', async () => {
  const r = pack([(await observer())('combined')])[0]!,
    copy = structuredClone(r);
  const m = copy.items.find((x) => x.kind === 'claim' && x.type === 'move_change')!;
  m.release = 'published';
  expect(() => admit(r, copy)).toThrow('evidence ' + m.key);
});
it('detects a suppressed commission even with a matching final world', async () => {
  const run = await observer(),
    lost = run('combined', 'commission');
  expect(lost[0]!.result).toStrictEqual(play('combined')[0]!.result);
  expect(() => history(lost)).toThrow('commission population');
});
