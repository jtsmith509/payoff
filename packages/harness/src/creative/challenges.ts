import { hash } from '../completeness/contract';
import type { Trace } from './observe';
import type { TickResult } from '@payoff/engine';
import type { TrialRequest } from '../history-trial/protocol';
import { check } from './scenarios';
// Alter one field or reference in a fresh submission. All other rows,
// including settlement and cash, stay intact.
type Case = [week: string, kind: string, path: string, title: string, value?: unknown];
const cases: Case[] = [
  ['crown/17', 'title', 'after.crowning', 'Advance the appointed date', 17],
  ['crown/17', 'title', 'after.lineage', 'Lose the empty lineage'],
  ['crown/17', 'rejection', 'result.message', 'Erase the premature booking rejection'],
  ['crown/18', 'rejection', 'attempt.owner.commission', 'Lose a second commission request'],
  ['crown/20', 'belt', 'open', 'Make the title bookable too early', true],
  ['crown/21', 'title', 'occurrence', 'Redirect the first title match to a loop alias', 'crown/W21-Wed/C21-L-6'],
  ['crown/21', 'title', 'to', 'Replace the first reign reference'],
  ['crown/21', 'claim:title_change', 'content.winnerId', 'Publish a different winner', 'C0004'],
  ['crown/25', 'title', 'after.lineage.0.endedBy', 'Erase the loss that ended the first reign'],
  ['vacant/21', 'title', 'kind', 'Count a failed crowning as a retention', 'defended'],
  ['vacant/21', 'title', 'after.prestige', 'Ignore the effect of a DQ', 25],
  ['vacant/21', 'claim:title_defense', 'content.holder', 'Make the DQ winner champion', 'C0011'],
  ['skip/21', 'belt', 'offered.0', 'Forget the proposed title match'],
  ['skip/21', 'belt', 'chosen', 'Count a withdrawn title match as booked', ['C21-B-6']],
  ['retain/25', 'title', 'after.lineage.0.defenses', 'Erase a genuine retention', 0],
  ['release/22', 'title', 'before.holder', 'Lose the departing champion'],
  ['release/25', 'title', 'from', 'Carry a closed reign into a fresh crowning', 'release/P1/title/heavyweight/reign/1'],
  ['turn/9', 'turn', 'next', 'Permit the next turn a week early', 21],
  ['turn/9', 'pair:C0007|C0018', 'cost', 'Restore the rematch penalty after a turn', 0.5],
  ['turn/9', 'pair:C0007|C0018', 'settled.winner', 'Rewrite the old winner'],
  ['turn/10', 'side:C0007', 'share', 'Round away the weekly ramp', 0.8],
  ['turn/21', 'rejection', 'call', 'Detach the last early request'],
  ['turn/22', 'turn', 'prior', 'Forget the first turn'],
  ['feud/17', 'pair:C0004|C0011', 'sameSide', 'Keep an old rivalry on opposite sides', false],
  ['combined/17', 'turn', 'id', 'Reverse two ordered turns', 'C0004'],
  ['combined/17', 'action:move_change', 'decision', 'Break the original owner link'],
  ['combined/17', 'claim:move_change', '@release', 'Publish a private switch'],
  ['combined/17', 'claim:turn', 'subjects.0', 'Drop the wrestler from an announcement'],
  ['revise/17', 'preview', 'issue.proposal', 'Erase a superseded card'],
  ['revise/17', 'attempt', '@release', 'Publish the private attempt journal'],
  ['revise/17', 'session', 'answers.owner', 'Lose the committed response'],
  ['switch/17', 'switch', 'before.towns', 'Discard the former recognition'],
  ['switch/17', 'switch', 'after.reliability', 'Restore veteran reliability', 0.85],
  ['switch/19', 'claim:move_town', 'content.level', 'Promote a town too soon', 'known'],
  ['switch/25', 'trace', 'draws.0.u', 'Alter a keyed sample'],
  ['switch/25', 'call:C0004', 'key', 'Change the town occurrence reference'],
  ['save/17', 'call:C0004', 'source', 'Substitute a routine save for an explicit one', 'routine'],
  ['try/17', 'call:C0004', 'next', 'Remove the effect of a nondecisive hit'],
  ['back/18', 'switch', 'to', 'Reopen the original stint', 'back/opening/C0004'],
  ['seed/14', 'seed', 'move.choices.1', 'Lose a suggestion before first use'],
  ['off/14', 'rejection', 'result.message', 'Hide the disabled rules'],
  ['locked/1', 'belt', 'career', 'Enable an unearned championship', true],
  ['earned/1', 'belt', 'earliest', 'Allow the first show', 4],
  ['men/1', 'session', 'answers.owner.commission.name', 'Replace the untrimmed request', 'River County Crown'],
  ['men/4', 'rejection', 'attempt.cards.big', 'Erase the ineligible title booking'],
  ['open/1', 'title', 'after.division', 'Substitute a narrower division', 'men'],
  ['open/4', 'belt', 'eligible.0', 'Lose an eligible wrestler'],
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

// Recompute every family digest. A storage integrity check alone should
// succeed, even when both versions of the plan agree on the wrong person.
export function plannedFault(r: TrialRequest, fault: 'trace' | 'event' | 'both') {
  check(r.state.key === 'feud/17', 'B01 fault scenario');
  const copy: TrialRequest = JSON.parse(JSON.stringify(r));
  const trace = copy.items.find((i) => i.kind === 'trace')!.value as Trace;
  const m = trace.matches.find((b) => b.event === 'E1129')!;
  const result = copy.items.find((i) => i.kind === 'result')!.value as TickResult;
  const booked = result.events.find((e) => e.id === 'E1129')!.payload.booked as { winner: string };
  check(m.m.id === 'C17-L-4' && m.m.plannedWinner === 'C0011' && booked.winner === 'C0011', 'B01 fault precondition');
  if (fault !== 'event') m.m = { ...m.m, plannedWinner: 'C0004' };
  if (fault !== 'trace') booked.winner = 'C0004';
  for (const group of copy.state.inventory as { kind: string; digest: string }[]) {
    const members = copy.items.filter((i) => i.kind === group.kind);
    group.digest = hash([copy.state.key, group.kind, members]);
  }
  return copy;
}
