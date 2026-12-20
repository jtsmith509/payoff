import { beforeAll, expect, it } from 'vitest';
import { runShadow, type ShadowRun } from '../../src/shadow/capture';
import { audit, history, cutoffs, roles } from '../../src/shadow/evidence';

let original: ShadowRun;
beforeAll(async () => {
  original = await runShadow();
}, 30000);
it('proves Shadow’s path including employment, one contest and a separately established return', () => {
  const proof = audit(original);
  expect(proof).toMatchObject({
    arrival: 'E650',
    hire: 'E940',
    deal: 'C0034/1',
    match: 'E1291',
    sequence: 1972,
    end: 'E1541',
    firstReturn: 'E1551',
  });
  expect(proof.appearances).toEqual(['E1551', 'E1562', 'E1573', 'E1584', 'E1595']);
  expect(proof.counts).toEqual({ weeks: 26, attempts: 83, decisions: 57, events: 1612, facts: 1340, postings: 2341 });
});
it('answers time and audience questions without granting knowledge by default', () => {
  const view = history(original);
  expect(view('crowd', 'refusal').eligible).toEqual([]);
  expect(view('crowd', 'saturday').eligible.map((v) => v.id)).toEqual(['E1291.0']);
  expect(view('owner', 'saturday').received.map((v) => v.channel)).toEqual(['office_memo']);
  expect(view('owner', 'phone').received.map((v) => v.channel)).toEqual(['office_memo', 'phone_call']);
  expect(view('owner', 'morning').received.map((v) => v.channel)).toEqual(['office_memo', 'phone_call', 'sports_page']);
  expect(view('owner', 'morning').eligible.some((v) => v.claim === 'suspension')).toBe(false);
  expect(view('owner', 'discipline').eligible.some((v) => v.claim === 'suspension')).toBe(true);
  expect(view('booker', 'saturday').eligible.map((v) => v.id)).toContain('E1291.1');
  expect(view('booker', 'clearance').received).toEqual([]);
  expect(view('booker', 'clearance').eligible.map((v) => v.id)).not.toContain('E1298.0');
  expect(view('owner', 'week25').eligible.map((v) => v.id)).not.toContain('E1541.0');
  expect(view('owner', 'clearance').eligible.map((v) => v.id)).toContain('E1541.0');
  expect(view('owner', 'clearance').participation.map((v) => v.kind)).toEqual(['refusal', 'recovery']);
  expect(view('booker', 'refusal').participation.map((v) => v.kind)).toEqual(['booking']);
  expect(view('crowd', 'clearance').participation).toEqual([]);
  expect(() => view('debug' as 'owner', 'saturday')).toThrow();
  expect(() => view('owner', 'unknown' as 'phone')).toThrow();
  for (const role of roles)
    for (const cutoff of cutoffs) {
      const body = JSON.stringify(view(role, cutoff));
      expect(body).not.toMatch(
        /stake|grudge|honest|truth|0\.31191|sample|ego|doBusiness|rng|private|starsRaw|loyalty|natural|noise|forced|disposition/i,
      );
      if (role === 'crowd')
        expect(body).not.toMatch(/Fenton|bluff|offender|booked|reliable|account|suspend|X1|suggest|E1291\.1/);
    }
});
it('fails closed on missing, wrongly attributed and premature evidence even when totals agree', () => {
  const mutations: ((r: ShadowRun) => void)[] = [
    (r) => {
      delete r.weeks[20]!.sources.checkRoll;
    },
    (r) => {
      r.weeks[20]!.sources.gate!.hold = 'other';
    },
    (r) => {
      r.weeks[20]!.sources.finish!.natural.reverse();
      r.weeks[20]!.sources.finish!.natural[1] = false;
    },
    (r) => {
      r.weeks[20]!.sources.impacts!.shifts[0]!.other = 'C0015';
    },
    (r) => {
      r.weeks[20]!.sources.callDraw!.u = 0.99;
    },
    (r) => {
      r.weeks[20]!.sources.call!.stake = 'friend';
    },
    (r) => {
      r.weeks[21]!.sources.charge!.case = 'other';
    },
    (r) => {
      r.weeks[21]!.sources.post!.charge = 'other';
    },
    (r) => {
      r.weeks[21]!.sources.term!.answer = 'other';
    },
    (r) => {
      r.weeks[21]!.sources.remedy!.items.reverse();
    },
    (r) => {
      r.weeks[20]!.sources.hold!.situation = { ...r.weeks[20]!.sources.hold!.situation, expectedGate: 255708 };
    },
    (r) => {
      r.weeks[20]!.sources.bout!.slot = 'replacement';
    },
    (r) => {
      r.weeks[21]!.sourceOrder.reverse();
    },
    (r) => {
      r.weeks[24]!.state!.status = 'active';
    },
    (r) => {
      r.weeks[25]!.sources.end!.scope = 'individual' as 'combined';
    },
    (r) => {
      Object.assign(r.weeks[20]!.facts.find((f) => f.id === 'E1291.0')!.content, { secret: 'private' });
    },
    (r) => {
      Object.assign(r.weeks[20]!.facts.find((f) => f.id === 'E1298.0')!, { audience: 'public' });
    },
    (r) => {
      Object.assign(r.weeks[20]!.world.inbox.find((i) => i.channel === 'sports_page' && i.factRef === 'E1291.0')!, {
        deliveredWeek: 21,
      });
    },
    (r) => {
      r.weeks[20]!.actions[2]!.render = 'seen' as 'unobserved';
    },
  ];
  for (const change of mutations) {
    const bad = structuredClone(original);
    change(bad);
    expect(() => history(bad)).toThrow(/Unqualified Shadow record/);
  }
});
it('preserves all original routing rows before inbox pruning and rejects a changed routing row', () => {
  const x = original.weeks[20]!;
  expect(x.routes?.filter((i) => i.incident === 'W21-Sat/C21-B-1').map((i) => i.id)).toEqual([
    'IE1291.1@C0001',
    'IE1298.0@C0001',
    'IE1291.0@C0001',
  ]);
  const edited = structuredClone(original);
  Object.assign(edited.weeks[20]!.routes.find((i) => i.factRef === 'E1298.0')!, { recipient: 'C0002' });
  expect(() => audit(edited)).toThrow(/routing/);
});
it('rejects a shared leak even if a modified claim still agrees with the changed source event', () => {
  const bad = structuredClone(original);
  const fact = bad.weeks[20]!.facts.find((f) => f.id === 'E1291.1')!;
  const booking = bad.weeks[20]!.events.find((e) => e.id === 'E1291')!.payload.booked as object;
  Object.assign(booking, { grudge: 'secret' });
  Object.assign(fact.content.booked as object, { grudge: 'secret' });
  // Changing both the office delivery and every live copy cannot authorize these fields.
  for (const w of bad.weeks)
    for (const i of [...w.world.inbox, ...(w.routes ?? [])])
      if (i.factRef === fact.id) Object.assign(i.content.booked as object, { grudge: 'secret' });
  expect(() => history(bad)).toThrow(/Unqualified Shadow record/);
});
