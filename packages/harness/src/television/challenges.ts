import type { TrialRequest } from '../history-trial/protocol';
import { check } from './scenarios';
// Alter one field or reference in a fresh submission. All other rows,
// including settlement and cash, stay intact.
type Case = [week: string, kind: string, path: string, title: string, value?: unknown];
const cases: Case[] = [
  ['renewal/11', 'offer', 'terms.production', 'Drop original production cost'],
  ['renewal/12', 'action', 'decision', 'Unlink the station answer'],
  ['renewal/20', 'review', 'used.0', 'Lose an early broadcast used for the review'],
  ['renewal/26', 'review', 'counted.0', 'Count a broadcast outside the six-week window', 20],
  ['renewal/26', 'broadcast', 'rights', 'Apply renewed rights to the last trial broadcast', 90000],
  ['renewal/39', 'terms', 'previous', 'Erase the preceding season'],
  ['pass/26', 'review', 'verdict.ok', 'Turn a failed renewal into a success', true],
  ['cancel/20', 'action:tv_cancelled', 'payload.episodes', 'Ignore the final broadcast', 6],
  ['cancel/21', 'station', 'next', 'Lose the wait before another approach'],
  ['decline/12', 'action', 'payload.answered', 'Treat an explicit refusal as silence', false],
  ['silence/12', 'action', 'decision', 'Invent a reply after silence', 'silence/12/owner'],
  ['earlier/40', 'offer:agreed', 'parent', 'Lose the counter’s parent offer'],
  ['earlier/40', 'trace', 'counter.0', 'Remove the audience source for the counter'],
  [
    'earlier/41',
    'action:tv_bid_market',
    'terms',
    'Book the new town against the local station',
    'earlier/terms/inherited',
  ],
  [
    'earlier/41',
    'charge:tv_production',
    'terms',
    'Redirect equal production costs to the incoming deal',
    'earlier/terms/E2797',
  ],
  ['earlier/42', 'broadcast', 'items.0.bout', 'Use a different night of the same loop', '@otherNight'],
  ['earlier/46', 'market', 'draws.0.known', 'Drop an input to the Saturday house'],
  ['earlier/46', 'market', 'scheduledBy', 'Lose the schedule assignment'],
  ['original/41', 'terms', 'offer', 'Use an unrequested amended offer', 'original/offer/network/counter'],
  ['refused/41', 'terms', 'offer', 'Apply the refused counter', 'refused/offer/network/counter'],
  ['fee/42', 'broadcast', 'items.1.faces.0.person', 'Remove a face from the second bout'],
  ['station/41', 'terms', 'terms.network.stations.3', 'Drop the extra affiliate'],
  ['weeks/41', 'terms', 'terms.until', 'Ignore the negotiated extension', 54],
  ['empty/41', 'broadcast', 'items.1.selected', 'Turn an empty second slot into an absent field'],
  ['empty/41', 'rejection', 'result.message', 'Hide the rejection of a duplicate selection'],
  ['local/41', 'action:tv_bid_choice', 'decision', 'Erase the explicit choice to stay local'],
  ['deadline/41', 'action:tv_bid_choice', 'payload.answered', 'Invent a choice at the deadline', true],
  ['deadline/42', 'trace', '@release', 'Expose a private broadcast trace'],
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
      if (value === '@otherNight') {
        const events = (copy.items.find((i) => i.kind === 'result')!.value as import('@payoff/engine').TickResult)
          .events;
        const match = events.find((e) => 'earlier/' + e.id === target[key])!;
        const other = events.find(
          (e) => e.type === 'match_result' && e.day !== match.day && e.payload.matchId === match.payload.matchId,
        );
        check(other, 'other night');
        target[key] = 'earlier/' + other.id;
      } else if (value !== undefined) target[key] = value;
      else if (Array.isArray(target)) target.splice(Number(key), 1);
      else delete target[key];
    }
    yield { copy, address: row.key, path, title };
  }
}
