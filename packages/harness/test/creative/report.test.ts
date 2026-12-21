import { it, expect } from 'vitest';
import { observer } from '../../src/creative/observe';
import { coverage } from '../../src/creative/report';
it('counts only settled occurrences against prior coverage even when provisional decisions emit events', async () => {
  const run = await observer();
  const pending = coverage([run('revise')]),
    settled = coverage([run('combined')]);
  expect(
    pending.events
      .filter((x) => !x.prior && !x.hits)
      .map((x) => x.name)
      .sort(),
  ).toEqual(['move_change', 'title_commissioned', 'turn']);
  expect(settled.events.filter((x) => x.prior + x.hits > 0)).toHaveLength(61);
  expect(settled.events.find((x) => x.name === 'turn')!.hits).toBe(2);
  expect(settled.accounts.filter((x) => x.prior + x.hits > 0)).toHaveLength(18);
});
