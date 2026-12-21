import { it, expect, beforeAll } from 'vitest';
import { capture, type Trial } from '../../src/cash/capture';
import { audit, verify } from '../../src/cash/audit';
let trials: Trial[];
beforeAll(async () => {
  trials = await capture();
}, 45000);
it('proves 45 show settlements, nine weekly closes and each original debit independently of the cash balance', () => {
  expect(audit(trials)).toMatchObject({ shows: 45, postings: 809, actions: 15, assessments: 8, debited: 1112942 });
  expect(verify(trials[5]!).terms).toHaveLength(89);
});
it('detects even a coherent swap of two payment links with the exact same ledger', () => {
  const bad = structuredClone(trials[5]!);
  const t = bad.trace;
  const [a, b] = t.discharges;
  const lines = t.movements.filter((x) => x.charge);
  [lines[0]!.charge, lines[1]!.charge] = [lines[1]!.charge, lines[0]!.charge];
  [a!.seq, b!.seq] = [b!.seq, a!.seq];
  [a!.posting, b!.posting] = [b!.posting, a!.posting];
  t.discharges.reverse();
  expect(bad.result).toEqual(trials[5]!.result);
  expect(() => verify(bad)).toThrow(/discharge/);
  t.admissions.reverse();
  expect(() => verify(bad)).toThrow(/admission/);
});
it('rejects altered claims even without changing net cash', () => {
  const changes: ((r: Trial) => void)[] = [
    (r) => {
      r.trace.actions[0]!.use = 'invalid';
    },
    (r) => {
      r.trace.actions.shift();
    },
    (r) => {
      r.trace.admissions[1]!.incident = r.trace.admissions[0]!.incident;
    },
    (r) => {
      r.trace.admissions[0]!.action = 'other';
    },
    (r) => {
      r.trace.admissions[0]!.inputs.crew = 13;
    },
    (r) => {
      r.trace.admissions[0]!.inputs.rent = 0;
    },
    (r) => {
      r.trace.admissions[0]!.issuer = 'B';
    },
    (r) => {
      r.trace.admissions[0]!.amount = 137154;
    },
    (r) => {
      Object.assign(r.trace.admissions[0]!, { currency: 'CAD' });
    },
    (r) => {
      r.trace.admissions[0]!.town = 'T-B';
    },
    (r) => {
      r.trace.admissions[0]!.party = 'C0013';
    },
    (r) => {
      r.trace.discharges.pop();
    },
    (r) => {
      r.trace.discharges[0]!.action = 'bad';
    },
    (r) => {
      r.trace.movements.at(-1)!.charge = r.trace.movements.at(-2)!.charge;
    },
    (r) => {
      r.trace.movements.at(-1)!.direct = 'also';
    },
    (r) => {
      r.trace.movements[0]!.before++;
    },
    (r) => {
      r.trace.movements[0]!.host = 'other';
    },
    (r) => {
      r.trace.movements[1]!.book = 'other';
    },
    (r) => {
      r.trace.nights[0]!.recipients.reverse();
    },
    (r) => {
      r.trace.movements.find((x) => x.line.account === 'guarantee')!.direct = null;
    },
    (r) => {
      r.trace.movements[0]!.id = r.trace.movements[1]!.id;
    },
    (r) => {
      r.trace.movements.splice(-1);
    },
    (r) => {
      Object.assign(r.answers.recoveries![r.trace.actions[0]!.key]!, { makeItRight: false });
    },
  ];
  for (const change of changes) {
    const t = structuredClone(trials[5]!);
    change(t);
    expect(() => verify(t), String(change)).toThrow(/WH05 rejected/);
  }
  const failed = structuredClone(trials[3]!);
  failed.trace.admissions[0]!.inputs.pay = [];
  expect(() => verify(failed)).toThrow(/admission/);
  expect(() => audit(trials.slice(0, -1))).toThrow();
});
