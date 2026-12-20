import { it, expect, beforeAll } from 'vitest';
import { capture, type Run } from '../../src/identity/capture';
import { calendarTrial } from '../../src/identity/schedule';
import { audit } from '../../src/identity/audit';
let runs: Run[];
const calendar = calendarTrial();
beforeAll(async () => {
  runs = await capture(calendar);
}, 30000);
it('accounts for every live assignment, dormant schedule, occurrence and move key', () => {
  const x = audit(calendar, runs);
  expect(x).toMatchObject({
    bills: 13,
    identities: 9,
    revisions: 18,
    shows: 25,
    matches: 145,
    segments: 44,
    checks: 26,
    draws: 66,
    postings: 497,
  });
  expect(x.unbooked.find((b) => b.status === 'canceled')).toMatchObject({
    week: 8,
    documents: 0,
    occurrences: 0,
    checks: 0,
    postings: 0,
  });
  expect(x.unbooked).toHaveLength(3);
});
it('blocks a cross-host, stale, recycled or miscredited record even at unchanged counts', () => {
  const changes: ((r: Run[]) => void)[] = [
    (r) => {
      r[1]!.trace.shows[4]!.host = 'A';
    },
    (r) => {
      r[1]!.trace.shows[4]!.id = r[0]!.trace.shows[4]!.id;
    },
    (r) => {
      r[1]!.trace.shows[4]!.date = r[0]!.trace.shows[4]!.date;
    },
    (r) => {
      r[1]!.trace.postings[0]!.show = r[0]!.trace.shows[0]!.id;
    },
    (r) => {
      r[1]!.trace.postings[0]!.book = r[0]!.trace.postings[0]!.book;
    },
    (r) => {
      r[1]!.trace.postings.at(-1)!.host = 'A';
    },
    (r) => {
      r[1]!.versions[1]!.bill = r[0]!.versions[1]!.bill;
    },
    (r) => {
      r[1]!.trace.checks[0]!.booking = r[0]!.trace.checks[0]!.booking;
    },
    (r) => {
      r[1]!.trace.occurrences[0]!.show = r[0]!.trace.shows[0]!.id;
    },
    (r) => {
      r[2]!.versions.at(-1)!.coverage = [];
    },
    (r) => {
      r[2]!.versions.at(-1)!.bill = 'main/office-A/w51/tentpole';
    },
    (r) => {
      r[2]!.versions.at(-1)!.items[1]!.alias = 'C51-B-1';
    },
    (r) => {
      r[2]!.trace.occurrences[1]!.id = r[2]!.trace.occurrences[2]!.id;
    },
    (r) => {
      r[3]!.versions[2]!.closed = [];
    },
    (r) => {
      r[3]!.versions[3]!.items[0]!.key = r[3]!.versions[1]!.items[0]!.key;
    },
    (r) => {
      r[3]!.versions[3]!.items[0]!.prior = r[3]!.versions[1]!.items[0]!.id;
    },
    (r) => {
      r[3]!.trace.occurrences.at(-6)!.booking = r[3]!.versions[1]!.items[0]!.key;
    },
    (r) => {
      r[4]!.versions[2]!.doc = r[4]!.versions[1]!.doc;
    },
    (r) => {
      r[4]!.versions[2]!.schedule = 'edited/office-A/w4/big/r1';
    },
    (r) => {
      r[4]!.versions[3]!.items.reverse();
    },
    (r) => {
      r[4]!.versions[4]!.items[2]!.billing[1]!.name = 'other';
    },
    (r) => {
      r[4]!.trace.draws.find((d) => d.input === '4/Sat/C4-B-3/C0014')!.input = '4/Sat/C4-B-1/C0014';
    },
    (r) => {
      r[4]!.trace.draws[0]!.booking = 'wrong';
    },
    (r) => {
      r[4]!.trace.occurrences[0]!.event = 'old';
    },
    (r) => {
      r[4]!.trace.postings[0]!.seq++;
    },
  ];
  for (const change of changes) {
    const bad = structuredClone(runs);
    change(bad);
    expect(() => audit(calendar, bad)).toThrow(/WH02 rejected/);
  }
});
it('cannot silently convert an unbooked cancellation into a play or lose a scheduled revision', () => {
  expect(() => audit(calendar.slice(0, -1), runs)).toThrow(/WH02 rejected/);
  expect(() => audit(calendar, [...runs, runs[0]!])).toThrow(/WH02 rejected/);
  const bad = structuredClone(runs);
  bad[1]!.versions[0]!.bill = calendar.find((s) => s.week === 8)!.bill;
  expect(() => audit(calendar, bad)).toThrow(/WH02 rejected/);
});
