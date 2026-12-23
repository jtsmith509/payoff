import { expect, it } from 'vitest';
import { compare, season } from '../src/same-everywhere';

it('distinguishes a hidden drift from changes seen mid-season, even if the last week agrees', () => {
  const a = season(7, 3);
  const b = structuredClone(a);
  b.end = 'different';
  expect(compare(a, b)).toEqual({ exact: false, winner: null, house: null, bank: null, rating: null });
  b.weeks[0]!.winner += 'changed';
  b.weeks[1]!.house[0]!++;
  b.weeks[1]!.bank++;
  expect(compare(a, b)).toEqual({ exact: false, winner: 1, house: 2, bank: 2, rating: null });
  expect(compare(a, season(7, 3)).exact).toBe(true);
});

// One-off capture of the Linux reference on the study branch. No workflow or engine changes.
if (process.env.GITHUB_REF === 'refs/heads/queue/q18-same-everywhere') {
  it('records the Linux control for the Mac comparison', async () => {
    const { gzipSync } = await import('node:zlib');
    const { trace } = await import('../src/same-everywhere');
    const { first, hashes, calls } = trace();
    const vectors = Object.fromEntries([...new Set(calls.map(x => x[0]))].map(k =>
      [k, calls.filter(x => x[0] === k).slice(0, 256)]));
    const trials = Array.from({ length: 40 }, (_, i) => season(i + 1));
    const result = { node: process.version, platform: process.platform, arch: process.arch,
      hashes, first, calls: calls.slice(0, 768), vectors, trials };
    const encoded = gzipSync(JSON.stringify(result)).toString('base64');
    for (let i = 0; i < encoded.length; i += 4000) console.log('Q18DATA-' + i + '-' + encoded.slice(i, i + 4000));
    expect(trials).toHaveLength(40);
  }, 180_000);
}
