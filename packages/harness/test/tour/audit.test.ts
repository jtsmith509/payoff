import { beforeAll, expect, it } from 'vitest';
import { runTours, modes, type Trials, type Mode, type Trial } from '../../src/tour/capture';
import { audit, project } from '../../src/tour/audit';
import { Book } from '../../src/tour/recorder';
let runs: Trials;
beforeAll(async () => {
  runs = await runTours();
}, 30000);
it('recovers the interrupted slot from lock, held shows and the one removal', () => {
  const report = audit(runs.reference);
  expect(report).toMatchObject({ covered: 25, played: 21, removed: 1, omitted: 3, credits: 42, searches: 1 });
  const rows = project(runs.reference).rows.filter((r) => r.alias === 'C7-L-5');
  expect(rows.map((r) => r.status)).toEqual(['performed', 'removed', 'omitted', 'omitted', 'omitted']);
  expect(rows.map((r) => r.result)).toEqual(['E409', null, null, null, null]);
  expect(rows.map((r) => r.origin)).toEqual([null, 'E413', 'E413', 'E413', 'E413']);
  expect(rows.flatMap((r) => r.credits)).toEqual([
    { person: 'C0006', result: 'loss' },
    { person: 'C0015', result: 'win' },
  ]);
  expect(rows[2]!.resolution).toBeNull();
});
it('audits all branches and credits the performer even if the booked winner cannot work', () => {
  const totals = modes.map((m) => audit(runs[m]));
  expect(totals.map((r) => r.played)).toEqual([21, 20, 20, 16, 21]);
  expect(totals.map((r) => r.searches)).toEqual([1, 2, 2, 4, 1]);
  expect(
    project(runs.carry)
      .rows.filter((r) => r.alias === 'C7-L-1')
      .map((r) => r.credits.find((c) => c.result === 'win')?.person),
  ).toEqual(['C0014', 'C0006', 'C0006', 'C0015', 'C0015']);
  expect(totals[3]!.released).toBe(1);
  expect(totals[4]!.skipped).toBe(1);
});
it('keeps announcement evidence separate from private checks, queued choices and injury severity', () => {
  for (const mode of modes) {
    const { publicFacts } = project(runs[mode]);
    const body = JSON.stringify(publicFacts);
    expect(body).not.toMatch(
      /unavailableRestOfWeek|longevity|threshold|eligible|score|heat|cause|search|provisional|roster|injury_report|booked|reason|career/i,
    );
  }
  const main = project(runs.reference).publicFacts.filter((f) => f.content.matchId === 'C7-L-5');
  expect(main.map((f) => f.id)).toEqual(['E409.0', 'E411.0', 'E413.0']);
  expect(main[2]!.content).toEqual({ matchId: 'C7-L-5' });
});
it('rejects missing, misattributed or fabricated evidence before exposing a report', () => {
  const changes: [Mode, (x: Trial) => void][] = [
    [
      'reference',
      (x) => {
        x.trace.resolutions[9]!.sides[1]!.cause = 'E410';
      },
    ],
    [
      'reference',
      (x) => {
        x.trace.nights[3]!.live.reverse();
      },
    ],
    [
      'reference',
      (x) => {
        x.trace.lock.bookings[2]!.id = x.trace.lock.bookings[3]!.id;
      },
    ],
    [
      'reference',
      (x) => {
        x.trace.resolutions[9]!.removal!.through = x.trace.dates[3]!.id;
      },
    ],
    [
      'reference',
      (x) => {
        x.trace.resolutions[4]!.performance!.credits[1]!.person = 'C0006';
      },
    ],
    [
      'reference',
      (x) => {
        x.trace.resolutions[9]!.sides[1]!.search!.pool.reverse();
      },
    ],
    [
      'reference',
      (x) => {
        x.trace.resolutions[9]!.sides[1]!.search!.tiers[1]!.state = 'skipped';
      },
    ],
    [
      'reference',
      (x) => {
        x.trace.resolutions.push(x.trace.resolutions[9]!);
      },
    ],
    [
      'reference',
      (x) => {
        x.trace.resolutions[4]!.performance!.injuries = [];
      },
    ],
    [
      'reference',
      (x) => {
        Object.assign(x.settled.facts.find((f) => f.id === 'E413.0')!.content, { reason: 'private' });
      },
    ],
    [
      'carry',
      (x) => {
        x.trace.resolutions[12]!.sides[0]!.carry!.check.tests.pop();
      },
    ],
    [
      'carry',
      (x) => {
        x.trace.resolutions[12]!.sides[0]!.carry!.origin = 'other';
      },
    ],
    [
      'carry',
      (x) => {
        x.trace.resolutions[12]!.sides[0]!.carry!.check.skipped = [];
      },
    ],
    [
      'carry',
      (x) => {
        x.trace.resolutions[8]!.sides[0]!.carry!.eligible = false;
      },
    ],
    [
      'double',
      (x) => {
        x.trace.resolutions[4]!.sides[1]!.search!.other = 'C0014';
      },
    ],
    [
      'double',
      (x) => {
        x.trace.resolutions[4]!.sides[1]!.search!.tiers[0]!.scores[0]!.opponent = 'C0006';
      },
    ],
    [
      'double',
      (x) => {
        x.trace.resolutions[4]!.sides[0]!.search!.tiers[0]!.scores.reverse();
      },
    ],
    [
      'double',
      (x) => {
        x.trace.resolutions[4]!.sides[0]!.search!.tiers[0]!.scores[0]!.value = 0;
      },
    ],
    [
      'release',
      (x) => {
        x.trace.resolutions[5]!.sides[0]!.use = 'confirmed';
      },
    ],
    [
      'release',
      (x) => {
        x.trace.resolutions[5]!.sides[0]!.change = 'E413';
      },
    ],
    [
      'stop',
      (x) => {
        x.trace.resolutions[5]!.sides[1]!.check = x.trace.resolutions[5]!.sides[0]!.check;
      },
    ],
  ];
  for (const [m, change] of changes) {
    const bad = structuredClone(runs[m]);
    change(bad);
    expect(() => project(bad)).toThrow(/Tour evidence rejected/);
  }
});
it('retains a booking through reordering without accepting a lookalike object', () => {
  const card = runs.reference.settled.summary.cards.loop;
  const ids = new Book('example', card);
  const reversed = card.matches.slice().reverse();
  expect(ids.lookup(reversed[0]!).id).toBe(ids.lookup(card.matches[4]!).id);
  expect(() => ids.lookup({ ...reversed[0]! })).toThrow(/unbound/);
});
