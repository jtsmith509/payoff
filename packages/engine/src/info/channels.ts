/**
 * Channels and the owner's inbox [override O91] (owner prototype; Codex design audit).
 *
 * A channel is data: who sends on it, which facts it carries, when they arrive, how reliable and how
 * slanted it is, and whether it speaks in character. Disclosed facts (O88) become **inbox items** on the
 * channels that carry them; an item records its sender, the fact and event it rests on, and when it was
 * published and delivered. The owner (player or AI) decides only from items delivered by the time he
 * decides. Prose is rendered from items elsewhere (`@payoff/media`); the engine never writes prose.
 *
 * The prototype has three channels, all about one incident, a broken finish:
 *   sports_page  the town's paper, the morning after: the result as the public saw it (in character)
 *   office_memo  the booker, the same night: the planned finish, who broke it; later his finding if asked
 *   phone_call   an outside office, during the week: its account of the offender (involved: the owner only)
 */
import type { Weekday } from '../model/types';
import type { Audience, Fact, FactClaim } from '../sim/disclosure';

export type ChannelId = 'sports_page' | 'office_memo' | 'phone_call';

export interface Channel {
  readonly id: ChannelId;
  readonly label: string;
  /** Eras the channel exists in (the standard scenario is the 1950s). */
  readonly eras: readonly string[];
  /** Who sends on it. */
  readonly sender: 'press' | 'booker' | 'outside_office';
  /** The audience of the facts it carries. */
  readonly audience: Audience;
  readonly claims: readonly FactClaim[];
  /** When an item arrives after its fact: the same moment, the next morning (the start of next week after a Saturday show). */
  readonly delay: 'immediate' | 'next_morning';
  /** How far its claims can be trusted: exactly, or only as far as its source (an outside promoter's honesty is hidden). */
  readonly reliability: 'exact' | 'by_source';
  /** Its slant: none, or the sender's stake in the subject. */
  readonly bias: 'none' | 'source_stake';
  /** Whether it speaks in character (the work as the public sees it). */
  readonly inCharacter: boolean;
}

export const CHANNELS: Readonly<Record<ChannelId, Channel>> = {
  sports_page: { id: 'sports_page', label: 'Sports page', eras: ['1950s'], sender: 'press', audience: 'public', claims: ['match_result'], delay: 'next_morning', reliability: 'exact', bias: 'none', inCharacter: true },
  office_memo: { id: 'office_memo', label: 'Office memo', eras: ['1950s'], sender: 'booker', audience: 'office', claims: ['finish_deviation', 'booker_finding', 'recovery_deferred', 'locker_room_reaction'], delay: 'immediate', reliability: 'exact', bias: 'none', inCharacter: false },
  phone_call: { id: 'phone_call', label: 'Phone message', eras: ['1950s'], sender: 'outside_office', audience: 'involved', claims: ['outside_account'], delay: 'immediate', reliability: 'by_source', bias: 'source_stake', inCharacter: false },
};

export interface InboxItem {
  /** `I<fact id>`. */
  readonly id: string;
  readonly channel: ChannelId;
  /** The sender: `press:<town id>`, the booker's character ID, or an outside contact's ID. */
  readonly sender: string;
  readonly factRef: string;
  readonly eventRef: string;
  readonly claim: FactClaim;
  readonly subjects: readonly string[];
  /** The incident it concerns (`<show id>/<match id>`), or null. */
  readonly incident: string | null;
  readonly publishedWeek: number;
  readonly publishedDay: Weekday | null;
  readonly deliveredWeek: number;
  /** The show night it arrived, or null with `deliveredPhase` saying when in the week. */
  readonly deliveredDay: Weekday | null;
  /** When in the week it arrived: before the owner's decisions, on a show night, or after the week's last show. */
  readonly deliveredPhase: 'start_of_week' | 'night' | 'end_of_week';
  readonly content: Readonly<Record<string, unknown>>;
}

const DAYS: readonly Weekday[] = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

/** The incident a fact concerns: its match occurrence, or the one named in its content. */
export const incidentOf = (f: Pick<Fact, 'matchOccurrence' | 'content'>): string | null =>
  typeof f.content.incident === 'string' ? f.content.incident : f.matchOccurrence;

/** Whether a channel carries a fact. The sports page covers only broken finishes in the prototype (general results coverage comes later). */
function carries(ch: Channel, f: Fact, incidents: ReadonlySet<string>): boolean {
  if (ch.audience !== f.audience || !ch.claims.includes(f.claim)) return false;
  if (ch.id === 'sports_page') return f.matchOccurrence !== null && incidents.has(f.matchOccurrence);
  return true;
}

/**
 * Route a week's facts to the owner's inbox. `incidents` are this week's broken finishes (match occurrences);
 * `bookerId` signs the office memos. Pure.
 */
export function routeFacts(facts: readonly Fact[], ctx: { readonly bookerId: string; readonly incidents: ReadonlySet<string> }): InboxItem[] {
  const out: InboxItem[] = [];
  for (const f of facts) {
    for (const ch of Object.values(CHANNELS)) {
      if (!carries(ch, f, ctx.incidents)) continue;
      let deliveredWeek = f.week, deliveredDay: Weekday | null = f.day;
      // A call comes in after the week's shows; the booker's other memos (finding, deferral, the dressing room) at the start of the week.
      let deliveredPhase: InboxItem['deliveredPhase'] = f.day !== null ? 'night' : ch.id === 'phone_call' ? 'end_of_week' : 'start_of_week';
      if (ch.delay === 'next_morning') {
        const k = f.day === null ? -1 : DAYS.indexOf(f.day);
        if (k < 0 || k === DAYS.length - 1) { deliveredWeek = f.week + 1; deliveredDay = null; deliveredPhase = 'start_of_week'; } else deliveredDay = DAYS[k + 1]!;
      }
      const sender = ch.sender === 'press' ? `press:${f.townId}` : ch.sender === 'booker' ? ctx.bookerId : (f.source ?? 'unknown');
      out.push({
        id: `I${f.id}`, channel: ch.id, sender, factRef: f.id, eventRef: f.eventRef, claim: f.claim, subjects: f.subjects, incident: incidentOf(f),
        publishedWeek: f.week, publishedDay: f.day, deliveredWeek, deliveredDay, deliveredPhase, content: f.content,
      });
    }
  }
  return out;
}

/** Whether an item has reached the owner by the start of `week` (before that week's decisions). */
export const deliveredByStartOf = (it: InboxItem, week: number): boolean => it.deliveredWeek < week || (it.deliveredWeek === week && it.deliveredPhase === 'start_of_week');

/** Orders items by when they arrived. */
export function byDelivery(a: InboxItem, b: InboxItem): number {
  const t = (x: InboxItem) => x.deliveredWeek * 100 + (x.deliveredPhase === 'start_of_week' ? 0 : x.deliveredPhase === 'night' ? 1 + DAYS.indexOf(x.deliveredDay!) : 50);
  return t(a) - t(b) || (a.id < b.id ? -1 : a.id > b.id ? 1 : 0);
}
