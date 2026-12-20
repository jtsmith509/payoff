import { beforeAll, expect, it } from 'vitest';
import { existsSync, mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { history } from '../../src/creative/history';
import { openNative } from '../../src/history-trial/native';
import { plannedFault } from '../../src/creative/challenges';
import { archive, pack, read } from '../../src/creative/archive';
import { observer, type Observed } from '../../src/creative/observe';

let run: Awaited<ReturnType<typeof observer>>;
let original: Observed[];
beforeAll(async () => {
  run = await observer();
  original = run('feud');
});

// Break object aliases as they are broken on the wire. Alter a source BEFORE
// generating any items, comparison packet, inventory or digest.
function fixture() {
  const group: Observed[] = JSON.parse(JSON.stringify(original));
  const f = group[0]!;
  const trace = f.trace.matches.find((m) => m.event === 'E1129')!;
  const event = f.result.events.find((e) => e.id === trace.event)!;
  const booked = event.payload.booked as { winner: string; finish: string; minutes: number };
  const card = f.answers.cards!.loop.matches.find((m) => m.id === trace.m.id)!;
  expect([
    f.week,
    trace.day,
    trace.m.id,
    trace.m.finish,
    trace.m.plannedWinner,
    booked.winner,
    card.plannedWinner,
  ]).toEqual([17, 'Tue', 'C17-L-4', 'dirty', 'C0011', 'C0011', 'C0011']);
  return { group, f, trace, booked, card };
}

it('B01 rejects the contradictory Tuesday planned winner before archiving any part of the run', async () => {
  const { group, f, trace } = fixture();
  trace.m = { ...trace.m, plannedWinner: 'C0004' };
  expect(f.result).toStrictEqual(original[0]!.result);
  expect(f.answers).toStrictEqual(original[0]!.answers);
  const dir = mkdtempSync(join(tmpdir(), 'payoff-b01-'));
  await expect(archive(dir, [group])).rejects.toThrow('B01 feud/17/E1129 trace.plannedWinner');
  expect(existsSync(join(dir, 'study.sqlite'))).toBe(false);
  expect(existsSync(join(dir, 'snapshot.sqlite'))).toBe(false);
});
it('B01 rejects the mirror fault in the event even though the observed plan is correct', () => {
  const { group, booked } = fixture();
  booked.winner = 'C0004';
  expect(() => pack([group])).toThrow('B01 feud/17/E1129 event.booked');
});
it('B01 rejects a coordinated change to both accounts before they can become their own reference', () => {
  const { group, trace, booked } = fixture();
  trace.m = { ...trace.m, plannedWinner: 'C0004' };
  booked.winner = 'C0004';
  expect(() => pack([group])).toThrow('B01 feud/17/E1129 trace.plannedWinner');
});
it('B01 rejects a coordinated change across every alias, including the submitted card and the lock', () => {
  const { group } = fixture();
  const forged = JSON.parse(JSON.stringify(group), (_, obj) => {
    if (obj?.id === 'C17-L-4' && obj.plannedWinner) obj.plannedWinner = 'C0004';
    if (obj?.matchId === 'C17-L-4' && obj.booked) obj.booked.winner = 'C0004';
    return obj;
  });
  expect(() => pack([forged])).toThrow(/B01 feud\/17/);
});
it.each(['finish', 'minutes'] as const)('B01 checks booked %s independently of the actual outcome', (key) => {
  const { group, trace } = fixture();
  trace.m = { ...trace.m, [key]: key === 'finish' ? 'dq' : trace.m.minutes + 1 };
  expect(() => pack([group])).toThrow('B01 feud/17/E1129 trace.' + key);
});

it('B01 accepts real newly selected and carried winners, changed finishes and a broken finish', async () => {
  const groups = [run('replacement'), run('vacant'), run('incident')];
  const { restored } = await archive(mkdtempSync(join(tmpdir(), 'payoff-b01-control-')), groups);
  const w = restored[0]![0]!;
  expect(w.answers.cards!.loop.matches.find((m) => m.id === 'C14-L-2')?.plannedWinner).toBe('C0020');
  expect(w.trace.matches.filter((m) => m.m.id === 'C14-L-2').map((m) => m.m.plannedWinner)).toEqual([
    'C0020',
    'C0020',
    'C0026',
    'C0026',
    'C0026',
  ]);
  const change = restored[1]!.find((f) => f.week === 23)!;
  const submitted = change.answers.cards!.loop.matches.find((m) => m.id === 'C23-L-6')!;
  const locked = change.result.summary.cards.loop.matches.find((m) => m.id === submitted.id)!;
  expect(locked).not.toEqual(submitted);
  expect(change.result.events.find((e) => e.type === 'refusal')!.payload.outcome).toBe('finish_changed');
  const incident = restored[2]![0]!;
  expect(incident.result.events.find((e) => e.id === 'E1291')!.payload).toMatchObject({
    booked: { winner: 'C0015', finish: 'clean' },
    finish: 'no_contest',
    winnerId: null,
  });
}, 30000);

it('also refuses an inconsistent booking in a direct historical reconstruction', () => {
  const { group, trace } = fixture();
  trace.m = { ...trace.m, plannedWinner: 'C0004' };
  expect(() => history(group)).toThrow(/B01 feud\/17\/E1129/);
});

it('B01 rolls back three re-inventoried contradictions at a nonempty head before a clean retry', async () => {
  const { sourceFailures, restored } = await archive(mkdtempSync(join(tmpdir(), 'payoff-b01-rollback-')), [
    run('routine'),
    original,
  ]);
  expect(sourceFailures.map((x) => [x.fault, x.head, x.reopened])).toEqual([
    ['trace', 1, 1],
    ['event', 1, 1],
    ['both', 1, 1],
  ]);
  expect(restored[1]).toStrictEqual(original);
}, 30000);

it('B01 rejects a detached, internally consistent file assembled without the source gate', async () => {
  const r = plannedFault(pack([original])[0]!, 'both');
  const locator = join(mkdtempSync(join(tmpdir(), 'payoff-b01-forged-')), 'scratch.sqlite');
  const db = await openNative({ layout: 'detail', interval: 1, locator });
  try {
    await db.commit(r);
    expect((await db.inspect(1, [r])).head).toBe(1);
  } finally {
    await db.close();
  }
  await expect(read(locator, ['feud'])).rejects.toThrow('B01 feud/17/E1129 trace.plannedWinner');
});
