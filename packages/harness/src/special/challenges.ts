import type { TrialRequest } from '../history-trial/protocol';
import { check } from './scenarios';
// Alter one field or reference in a fresh submission. All other rows,
// including settlement and cash, stay intact.
type Case = [week: string, kind: string, path: string, title: string, value?: unknown];
const cases: Case[] = [
  ['classic/40', 'budget', 'revision.request.production', 'Lose the opening split'],
  ['classic/40', 'rejection', 'result.message', 'Drop an over-budget rejection'],
  ['classic/41', 'budget', 'revision.previous', 'Detach a revision from the commitment'],
  ['classic/50', 'budget', 'revision.rates.raise', 'Apply the early rate again', 0.9],
  ['classic/51', 'show:tentpole', 'revision', 'Disconnect the effective budget'],
  ['classic/51', 'show:tentpole', 'net', 'Deduct the build a second time', -19127],
  ['classic/52', 'year', 'profit', 'Erase the sealed annual result'],
  ['classic/53', 'budget', 'latest', 'Carry the old commitment into January', 'classic/E2407'],
  ['cancel/51', 'show:tentpole', 'drops.2', 'Omit a dropped bout'],
  ['cancel/51', 'show:tentpole', 'prepaid', 'Treat net cash as lost effect', 327500],
  ['cancel/51', 'show:tentpole', 'promise.cancelled', 'Count a cancellation as delivered', false],
  ['unfunded/51', 'trace', 'shows.4.prepaid', 'Omit the explicit zero loss'],
  ['wash/41', 'budget', 'revision.posts.1', 'Collapse offsetting transactions'],
  ['rounding/50', 'budget', 'revision.refund', 'Pay a rounded-away credit', 1],
  ['original/23', 'visit', 'dates.2.previous', 'Lose the prior venue'],
  ['counter/23', 'visit', 'deal.share', 'Keep the old share', 0.15],
  ['counter/25', 'obligation:attraction_fee', 'gate', 'Substitute net for the gate', 0],
  ['plain/27', 'visit', 'answer', 'Invent an approval', true],
  ['permission/27', 'visit', 'answer.delivered', 'Infer the result from payment', true],
  ['permission/27', 'visit', 'answer.first', 'Use the wrong meeting', 'permission/E1770'],
  ['permission/27', 'obligation:attraction_fee', 'consent', 'Erase authority for the extra fee'],
  ['honor/27', 'meeting', 'reference', 'Lose the first encounter'],
  ['honor/28', 'visit', 'worked', 'Create a fourth work week', true],
  ['return/27', 'action:attraction_fee', 'posting', 'Lose the payment receipt'],
  ['repeat/27', 'visit', 'answer.reason', 'Substitute the earlier refusal', 'not_last_date'],
  ['unknown/27', 'visit', 'answer.basis.first', 'Lose the negative search'],
  ['weak/27', 'visit', 'answer.basis.first.stars', 'Round the qualifying score', 1.6],
  ['small/27', 'visit', 'answer.basis.first.house', 'Replace the actual house with capacity elsewhere', 4000],
  ['road/1', 'visit', 'checks.4', 'Omit a repeat appearance'],
  ['road/1', 'posting:attraction_fee', 'cause', 'Move the payment to a later night', 'road/W1-Tue'],
  ['replace/1', 'allowance', 'moves.1.remaining', 'Keep the refund after hiring', 500000],
  ['replace/1', 'action:retainer', 'obligation', 'Detach a payroll receipt'],
  ['release/1', 'allowance', 'release', 'Hide the voluntary exit'],
  ['jump/1', 'allowance', 'moves.0.reason', 'Change departure cause', 'retired'],
  ['decline/1', 'allowance', 'exits.0.leaving', 'Lose the exclusion for nonrenewal'],
  ['tour/1', 'allowance', 'exits.0.charge', 'Delete the opening charge'],
  ['expiry/1', 'allowance', 'expired', 'Keep an expired balance open', false],
  ['permission/27', 'trace', '@release', 'Publish a private trace'],
];
export const caseCount = cases.length;
export function* challenges(r: TrialRequest) {
  for (const [week, k, path, title, value] of cases) {
    if (r.state.key !== week) continue;
    const [kind, type] = k.split(':');
    const copy = JSON.parse(JSON.stringify(r)) as TrialRequest;
    const row = copy.items.find((i) => i.kind === kind && (!type || i.type === type));
    check(row, 'challenge row ' + title);
    if (path === '@release') row.release = 'public';
    else {
      const parts = path.split('.'),
        key = parts.pop()!;
      let target = row.value as Record<string, unknown>;
      for (const p of parts) target = target[p] as Record<string, unknown>;
      check(target && Object.hasOwn(target, key) && target[key] !== value, 'challenge field ' + title);
      if (value !== undefined) target[key] = value;
      else if (Array.isArray(target)) target.splice(Number(key), 1);
      else delete target[key];
    }
    yield { copy, address: row.key, path, title };
  }
}
