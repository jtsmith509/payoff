import type { TrialRequest } from '../history-trial/protocol';
import { check } from './scenarios';
// Alter one field or reference in a fresh submission. All other rows,
// including settlement and cash, stay intact.
type Case = [week: string, kind: string, path: string, title: string, value?: unknown];
const cases: Case[] = [
  ['keep/23', 'incident', 'case.disposition.W08.ego', 'Remove frozen motive input'],
  ['keep/23', 'incident', 'match', 'Disconnect the source match'],
  ['keep/23', 'contact', 'honesty', 'Lose the outside source bias input'],
  ['keep/23', 'delivery:outside_account', 'recipient', 'Route the call to the booker', 'S-BKR'],
  ['keep/24', 'commission', 'subjects.0.key', 'Lose the original inquiry identity'],
  ['keep/24', 'commission', 'subjects.0.due', 'Resolve one week early', 24],
  ['keep/24', 'commission', 'subjects.0.grade', 'Change the assigned grade', 80],
  ['keep/24', 'review', 'items.0', 'Drop the memo from the offered evidence'],
  ['keep/24', 'week', 'open.1', 'Collapse two pending matters'],
  ['keep/25', 'resolution', 'finding.sample', 'Change a sample without changing its verdict', 0.2],
  ['keep/25', 'delivery:booker_finding', 'sender', 'Replace the actual sender', 'X1'],
  ['keep/25', 'rejection', 'result.message', 'Erase an illegal second request'],
  ['fire/25', 'trace', 'room.4', 'Lose an intervening locker-room draw'],
  ['fire/25', 'remedy', 'actions.0.subject', 'Fire the other subject', 'W09'],
  ['edit/25', 'discarded', 'account', 'Rewrite a discarded report to match the final one', 'unreliable'],
  ['edit/25', 'preview', 'call', 'Erase the original issue attempt'],
  ['edit/25', 'attempt', '@release', 'Publish a private trace'],
  ['edit/25', 'delivery:booker_finding', '@release', 'Expose a private memo'],
  ['shadowNow/22', 'remedy', 'actions.0.returnWeek', 'Delay the original return by a week', 27],
  ['shadowWait/22', 'rejection', 'attempt.recoveries', 'Lose the mixed-action rejection'],
  ['shadowWait/23', 'posting', 'amount', 'Round the expense to dollars', -137100],
  ['shadowWait/27', 'return', 'appearances.0', 'Confuse clearance with actual appearance'],
  ['silent/24', 'review', 'plan.makeItRight', 'Invent a town remedy', true],
  ['automatic/25', 'resolution', 'finding.correct', 'Treat an incorrect finding as true', true],
  ['early/24', 'remedy', 'outcome', 'Lose the personnel exception'],
  ['retire/25', 'resolution', 'status', 'Invent an investigation after retirement', 'reported'],
  ['retire/25', 'remedy', 'cost.crew', 'Estimate costs from a smaller roster', 13],
  ['both/24', 'commission', 'subjects.1', 'Drop the second subject'],
  ['partial/25', 'resolution', 'finding.delivery', 'Lose the surviving report'],
  ['mixed/25', 'review', 'phase', 'Confuse a returning case with a first review', 'first'],
  ['overlap/24', 'remedy', 'cost.posting', 'Assign the second equal payment to the first remedy', 'overlap/book/207'],
  ['overlap/32', 'return', 'actions.1', 'Drop one overlapping suspension'],
  ['expire/33', 'week', 'inbox', 'Pretend the memo remains in the live inbox', 1],
  ['fold/24', 'closure', 'previous', 'Treat the pending commission as a new case', 'opened'],
  ['fold/24', 'terminal', 'closing', 'Round the closing deficit to zero', 0],
  ['fold/24', 'resolution', 'finding', 'Invent a finding on cancellation', true],
  ['foldZero/24', 'week', 'open.0', 'Close a case while still solvent'],
  ['foldNew/23', 'closure', 'notice', 'Detach the closure memo'],
  ['foldDone/24', 'terminal', 'profit', 'Lose the final profit'],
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
