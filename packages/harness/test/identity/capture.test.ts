import { beforeAll, it, expect } from 'vitest';
import { capture, type Run } from '../../src/identity/capture';
import { calendarTrial } from '../../src/identity/schedule';
import { instrument } from '../../src/identity/instrument';

let runs: Run[];
beforeAll(async () => {
  runs = await capture(calendarTrial());
}, 30000);
it('keeps each show, booking, balance and dated posting on its registered host despite colliding source IDs', () => {
  const [a, b] = runs;
  expect(a!.opening.promotion!.id).toBe(b!.opening.promotion!.id);
  const s = a!.trace.shows[4]!,
    t = b!.trace.shows[4]!;
  expect(s.alias).toBe('W4-Sat');
  expect(t.alias).toBe(s.alias);
  expect(t.id).not.toBe(s.id);
  expect(t.host).not.toBe(s.host);
  for (const r of [a!, b!]) {
    expect(r.trace.shows).toHaveLength(5);
    expect(r.trace.postings).toHaveLength(r.settled.ledger.length);
    expect(r.trace.postings.filter((p) => p.show === r.trace.shows[4]!.id).length).toBeGreaterThan(1);
    expect(r.trace.occurrences.some((o) => o.kind === 'segment')).toBe(true);
  }
});
it('keeps the annual show on the big bill with its own allocation', () => {
  const r = runs[2]!;
  const v = r.versions.filter((v) => v.stage === 'locked' && v.card.kind === 'tentpole');
  expect(v).toHaveLength(1);
  expect(v[0]!.bill).toBe('main/office-A/w51/big');
  expect(v[0]!.card.allocation).toHaveLength(5);
  expect(v[0]!.coverage).toHaveLength(1);
  expect(r.trace.shows[4]!.lock).toBe(v[0]!.id);
});
it('deletion and recreation leave identical native play but different permanent booking records', () => {
  const x = runs[3]!;
  const [issue, deleted, remade, approval, lock] = x.versions.filter((v) => v.card.kind === 'big');
  expect(deleted!.closed).toEqual([issue!.items[0]!.key]);
  expect(remade!.card).toEqual(issue!.card);
  expect(remade!.items[0]!.key).not.toBe(issue!.items[0]!.key);
  expect(remade!.items[0]!.prior).toBeNull();
  expect(lock!.items[0]!.key).toBe(remade!.items[0]!.key);
  expect(x.trace.checks.find((q) => q.alias === 'C4-B-1')!.version).toBe(approval!.items[0]!.id);
  expect(x.trace.occurrences.some((o) => o.booking === issue!.items[0]!.key)).toBe(false);
  expect(x.settled).toEqual(runs[0]!.settled);
});
it('a replacement document keeps the original bill, explicit edits retain identity and drawHit still receives positional codes', () => {
  const x = runs[4]!;
  const [issued, replaced, moved, opponents, terms, approved, locked] = x.versions.filter((v) => v.card.kind === 'big');
  expect(issued!.doc).not.toBe(replaced!.doc);
  expect(issued!.bill).toBe(replaced!.bill);
  expect(replaced!.closed).toHaveLength(6);
  for (const v of [moved!, opponents!, terms!, approved!, locked!]) {
    expect(v.items[2]!.key).toBe(replaced!.items[0]!.key);
    expect(v.items[2]!.alias).toBe('C4-B-3');
    expect(v.schedule).toBe('edited/office-A/w4/big/r3');
  }
  expect(opponents!.card.matches[2]!.wrestlers).toEqual(['C0014', 'C0025']);
  expect(terms!.card.matches[2]!.minutes).toBe(13);
  const q = x.trace.draws.find((d) => d.input === '4/Sat/C4-B-3/C0014');
  expect(q?.booking).toBe(locked!.items[2]!.key);
});
it('stops on observer site drift', () => {
  expect(() => instrument('')).toThrow(/anchor/);
});
