/**
 * The home screen (hub step 1, spec §2). This part is the week's calls: every decision the week holds, most urgent
 * first (`callsFor`), each a card with a portrait or an icon, a title, one line, a stamp and one Open.
 */
import { iconSvg } from '../art';
import type { Call, CallKind } from '../hub/facts';
import { Legacy } from './legacy';

/** Each kind's icon, where no wrestler's portrait stands for the call. */
const ICON: Record<CallKind, string> = {
  renewal: 'edit', recovery: 'alert', office: 'desk', call: 'ticket', broadcast: 'tv', refusal: 'hand',
  underpaid: 'cash', prices: 'ticket', headliner: 'trophy', plans: 'flag', fault: 'alert',
};

/** The Open button's id: `call-open-<kind>`, and the underpaid one person each (`call-open-underpaid-<id>`). */
export const callOpenId = (c: Call): string => (c.kind === 'underpaid' ? `call-open-underpaid-${c.key.slice('underpaid:'.length)}` : `call-open-${c.kind}`);

/** The stamp's words: the main event's own call is the player's ("Your call"), not an answer owed (A4). */
function stampOf(c: Call): { text: string; icon: string | null } {
  if (c.stamp === 'owed') return c.kind === 'call' ? { text: 'Your call', icon: null } : { text: 'Needs an answer', icon: 'bell' };
  return c.stamp === 'waiting' ? { text: 'Waiting', icon: 'clock' } : { text: 'Optional', icon: null };
}

function CallCard({ call, face, onCall }: { call: Call; face: Node | null; onCall: (c: Call) => void }) {
  const stamp = stampOf(call), waiting = call.stamp === 'waiting';
  const tid = `call-title-${callOpenId(call).slice('call-open-'.length)}`;
  return (
    <li class={`call-card stamp-${call.stamp}`} data-kind={call.kind} data-key={call.key} aria-disabled={waiting ? 'true' : undefined}>
      <span class="call-pic" aria-hidden="true">{face ? <Legacy nodes={[face]} /> : <span class="icw" dangerouslySetInnerHTML={{ __html: iconSvg(ICON[call.kind], 22) }} />}</span>
      <span class="call-text">
        <b class="call-name" id={tid}>{call.title}</b>
        <span class="call-line">{call.line}</span>
      </span>
      <span class={`call-stamp stamp-${call.stamp}${call.kind === 'call' ? ' stamp-yours' : ''}`}>
        {stamp.icon ? <span class="icw" aria-hidden="true" dangerouslySetInnerHTML={{ __html: iconSvg(stamp.icon, 13) }} /> : null}
        {stamp.text}
      </span>
      {waiting ? null : <button type="button" class="call-open" id={callOpenId(call)} aria-describedby={tid} onClick={() => onCall(call)}>Open</button>}
    </li>
  );
}

export interface CallListProps {
  calls: readonly Call[];
  /** The wrestler a call is about, as a portrait (`face(id, 48)`), or null for an icon. */
  face: (c: Call) => Node | null;
  onCall: (c: Call) => void;
  /** The promotion, for the screen's heading. */
  promotion: string;
}

/** This week's calls (spec §2), under Home's heading; "Nothing needs you" when the list is empty. */
export function CallList({ calls, face, onCall, promotion }: CallListProps) {
  return (
    <section class="home-calls layout" aria-labelledby="home-title">
      <h2 id="home-title" class="visually-hidden" tabindex={-1}>This week at {promotion}</h2>
      <div class="calls-box">
        <h3 class="calls-head" id="calls-title">This week's calls</h3>
        {calls.length ? (
          <ul class="call-list" aria-labelledby="calls-title">
            {calls.map((c) => <CallCard key={c.key} call={c} face={face(c)} onCall={onCall} />)}
          </ul>
        ) : <p class="note calls-empty" id="calls-empty">Nothing needs you this week. The office has it in hand.</p>}
      </div>
    </section>
  );
}
