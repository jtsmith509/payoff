import { it, expect } from 'vitest';
import { compilePage, bridge } from '../../src/replies/page';
it('builds separate in-memory copies of the page with optional method taps and no launch or profile writes', async () => {
  const base = await compilePage(false),
    recorded = await compilePage(true);
  for (const s of [base, recorded]) expect(s).toContain('wh06Session');
  expect(base).not.toContain('wh06:manual');
  expect(recorded).toContain('wh06:manual');
  expect(recorded).toContain('wh06:policy');
  expect(() => bridge('', true)).toThrow(/anchor/);
}, 20000);
