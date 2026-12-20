import { describe, it, expect, beforeAll } from 'vitest';
import { runShadow } from '../../src/shadow/capture';
import { TokenBook } from '../../src/shadow/producer';

describe('The Sinister Shadow · actual Promotion Mode seed 19688', () => {
  let run: Awaited<ReturnType<typeof runShadow>>;
  beforeAll(async () => {
    run = await runShadow();
  }, 30000);
  it('agrees with the untouched game at every decision and settlement through clearance', () => {
    expect(run.weeks).toHaveLength(26);
    expect(run.weeks[9]!.state).toBeNull();
    expect(run.weeks[10]!.state?.status).toBe('prospect');
    expect(run.weeks[15]!.state?.deal).toBe('C0034/1');
    expect(run.weeks.map((w) => w.week)).toEqual(Array.from({ length: 26 }, (_, i) => i + 1));
    for (const w of run.weeks) {
      expect(w.attempts).toBe(w.actions.length + 1);
      expect(w.opening + w.ledger.reduce((s, x) => s + x.amount, 0)).toBe(w.closing);
      expect(w.rngStreams).toBe(12);
    }
    expect(run.weeks[20]!.actions.map((a) => a.kind)).toEqual(['owner', 'cards', 'refusal']);
    expect(run.weeks[21]!.actions.map((a) => a.kind)).toEqual(['recovery', 'owner', 'cards']);
  });
  it('keeps the actual offer, attempted solution, hold and the two different finish choices', () => {
    const w = run.weeks[20]!;
    const refusal = w.actions[2]!;
    expect(refusal).toMatchObject({
      method: 'takeProposal',
      render: 'unobserved',
      answer: 'call_bluff',
      offer: { situation: { matchId: 'C21-B-1', expectedGate: 255707.5, payoffCost: 55775 } },
    });
    const s = w.sources;
    expect(s.check).toMatchObject({ event: 'E1250', booking: s.plan!.booking });
    expect(s.hold).toMatchObject({ booking: s.plan!.booking, event: 'E1251', answer: refusal.id });
    expect(s.gate).toMatchObject({ event: 'E1290', hold: s.hold!.hold, booking: s.plan!.booking });
    expect(s.finish!.forced).toEqual({ wrestlerId: 'C0034', cooperate: false });
    expect(s.finish!.natural).toHaveLength(2);
    expect(s.bout).toMatchObject({
      event: 'E1291',
      booking: s.plan!.booking,
      outcome: { starsDisplay: 1.25, minutes: 8, finish: 'no_contest' },
    });
    expect(s.deviation).toMatchObject({ bout: s.bout!.bout, event: 'E1292' });
    expect(s.incident).toMatchObject({ bout: s.bout!.bout, pending: { incident: 'W21-Sat/C21-B-1', victim: 'C0015' } });
    expect(s.call).toMatchObject({
      event: 'E1298',
      case: s.incident!.case,
      contact: 'X1',
      stake: 'grudge',
      report: { account: 'reliable', honest: true },
    });
    expect(s.callDraw!.truth).toBe('reliable');
  });
  it('keeps the evidence used, the action before the events and the real queued assessment before the debit', () => {
    const w = run.weeks[21]!,
      s = w.sources;
    expect(s.remedy!.case).toBe(run.weeks[20]!.sources.incident!.case);
    expect(s.remedy!.items).toEqual(['IE1291.1@C0001', 'IE1298.0@C0001', 'IE1291.0@C0001']);
    expect(s.term).toMatchObject({ answer: w.actions[0]!.id, event: 'E1310', weeks: 4 });
    expect(s.recovery).toMatchObject({ answer: w.actions[0]!.id, event: 'E1311' });
    expect(s.charge).toMatchObject({ action: s.remedy!.action, case: s.remedy!.case, cost: 137154 });
    expect(s.post).toMatchObject({ charge: s.charge!.charge, seq: 1972, amount: -137154, townId: 'T-A' });
    expect(run.weeks.slice(21).map((w) => w.state!.remaining)).toEqual([3, 2, 1, 0, 0]);
    expect(run.weeks[24]!.state!.status).toBe('suspended');
    expect(run.weeks[25]!.sources.end).toMatchObject({ event: 'E1541', scope: 'combined', status: 'active' });
  });
});
it('identity follows the actual booking or queued charge through reordering and equal prices', () => {
  const keys = new TokenBook();
  for (const kind of ['booking', 'charge']) {
    const a = { amount: 100 },
      b = { amount: 100 };
    const ids = [a, b].map((obj) => keys.bind(obj, kind));
    expect(ids[0]).not.toBe(ids[1]);
    expect([b, a].map((obj) => keys.get(obj, kind))).toEqual([ids[1], ids[0]]);
    expect(() => keys.get({ ...b }, kind)).toThrow(/unbound/);
  }
});
it('drops speculative bindings without consuming the next permanent key', () => {
  const root = new TokenBook();
  const holder = {},
    plan = {};
  const k = root.bind(holder, 'case');
  const abandoned = root.fork();
  expect(abandoned.get(holder, 'case')).toBe(k);
  const first = abandoned.bind(plan, 'remedy');
  expect(() => root.get(plan, 'remedy')).toThrow(/unbound/);
  const final = root.fork();
  expect(final.bind(plan, 'remedy')).toBe(first);
  expect(() => final.bind(plan, 'remedy')).toThrow(/duplicate/);
});
it('retains the live menu and actor without inferring a player click or an extra investigation', async () => {
  const run = await runShadow();
  const w = run.weeks[20]!;
  expect(w.sources.hold!.choices).toEqual(['change_finish', 'pay', 'threaten', 'call_bluff']);
  expect(w.actions[2]).toMatchObject({
    actor: 'C0001',
    policy: 'old_schooler',
    controller: 'study',
    render: 'unobserved',
    status: 'accepted',
  });
  expect(w.sources.plan!.slot).toBe(w.sources.bout!.slot);
  expect(w.sources.plan!.document).toBe(w.sources.locked!.document);
  expect(w.sources.finish!.natural).toEqual([true, true]);
  expect(w.sources.finish!.samples).toHaveLength(2);
  expect(w.sources.impacts!.victim).toBe('C0015');
  expect(run.weeks[21]!.actions[0]!.offer).toMatchObject({
    incident: { findings: {}, legal: { verify: true, suspendWeeks: [2, 8] } },
  });
  expect(run.weeks[21]!.sources.effect!.before).toEqual(w.world.rng.refusal);
});
it('captures rule evidence at issuance and agrees with the same rule when replayed', async () => {
  const run = await runShadow();
  for (const [n, i, field] of [
    [20, 2, 'refusalPolicy'],
    [21, 0, 'ownerPolicy'],
  ] as const) {
    const w = run.weeks[n]!;
    expect(w.actions[i]!.policyAtIssue).toEqual(w.sources[field]);
    expect(w.actions[i]!.policyAtIssue).not.toBe(w.sources[field]);
  }
}, 30000);
