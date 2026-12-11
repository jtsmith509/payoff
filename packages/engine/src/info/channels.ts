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
 *   telegram     an outside office that has signed one of the owner's men wires the news (D205); a jump to no named
 *                office stays the booker's memo
 */
import type { Weekday } from '../model/types';
import { factReaches, type Audience, type Fact, type FactClaim, type Role } from '../sim/disclosure';

export type ChannelId = 'sports_page' | 'office_memo' | 'phone_call' | 'telegram';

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
  sports_page: { id: 'sports_page', label: 'Sports page', eras: ['1950s'], sender: 'press', audience: 'public', claims: ['match_result', 'title_change', 'title_vacated'], delay: 'next_morning', reliability: 'exact', bias: 'none', inCharacter: true },
  office_memo: { id: 'office_memo', label: 'Office memo', eras: ['1950s'], sender: 'booker', audience: 'office', claims: ['finish_deviation', 'booker_finding', 'recovery_deferred', 'locker_room_reaction', 'case_closed', 'deal', 'jumped', 'allowance_refund'], delay: 'immediate', reliability: 'exact', bias: 'none', inCharacter: false },
  phone_call: { id: 'phone_call', label: 'Phone message', eras: ['1950s'], sender: 'outside_office', audience: 'involved', claims: ['outside_account'], delay: 'immediate', reliability: 'by_source', bias: 'source_stake', inCharacter: false },
  telegram: { id: 'telegram', label: 'Telegram', eras: ['1950s'], sender: 'outside_office', audience: 'office', claims: ['jumped'], delay: 'immediate', reliability: 'exact', bias: 'none', inCharacter: false },
};

/** The outside office a jump went to, when one is named (D205): its promoter wires the news. */
const wiredBy = (f: Pick<Fact, 'claim' | 'content'>): string | undefined =>
  f.claim === 'jumped' && typeof f.content.office === 'string' && typeof f.content.officeId === 'string' ? f.content.officeId : undefined;

export interface InboxItem {
  /** `I<fact id>@<recipient id>`: one delivery of one fact to one person. */
  readonly id: string;
  /** Delivery order: the fact's event sequence × 10 + its index (a numeric tie-breaker). */
  readonly seq: number;
  readonly channel: ChannelId;
  /** Who received it. */
  readonly recipient: string;
  /** The sender: `press:<town id>`, the booker's character ID, or an outside contact's ID. */
  readonly sender: string;
  readonly factRef: string;
  readonly eventRef: string;
  /** Reserved for corrections and reprints: the item this one corrects or repeats. */
  readonly correctsRef: string | null;
  readonly claim: FactClaim;
  readonly subjects: readonly string[];
  /** The incident it concerns (`<show id>/<match id>`), or null. */
  readonly incident: string | null;
  /** When what it reports happened. */
  readonly occurredWeek: number;
  readonly occurredDay: Weekday | null;
  readonly publishedWeek: number;
  readonly publishedDay: Weekday | null;
  readonly deliveredWeek: number;
  /** The show night it arrived, or null with `deliveredPhase` saying when in the week. */
  readonly deliveredDay: Weekday | null;
  /** When in the week it arrived: before the owner's decisions, on a show night, or after the week's last show. */
  readonly deliveredPhase: 'start_of_week' | 'night' | 'end_of_week';
  /** The names as published, for everyone it mentions: a later name change leaves the archive intact. */
  readonly names: Readonly<Record<string, string>>;
  readonly content: Readonly<Record<string, unknown>>;
}

/** Who an inbox is for, and how to name people as of now. */
export interface Recipient {
  readonly id: string;
  readonly roles: readonly Role[];
  readonly bookerId: string;
  /** This week's broken finishes (match occurrences): what the sports page covers. */
  readonly incidents: ReadonlySet<string>;
  readonly nameOf: (id: string) => string | undefined;
}

const DAYS: readonly Weekday[] = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

/** The incident a fact concerns: its match occurrence, or the one named in its content. */
export const incidentOf = (f: Pick<Fact, 'matchOccurrence' | 'content'>): string | null =>
  typeof f.content.incident === 'string' ? f.content.incident : f.matchOccurrence;

/**
 * Whether a channel carries a fact. Of match results, the sports page covers only broken finishes in the prototype
 * (general results coverage comes later); it carries every championship story (D138; Codex R12).
 */
function carries(ch: Channel, f: Fact, incidents: ReadonlySet<string>): boolean {
  if (ch.audience !== f.audience || !ch.claims.includes(f.claim)) return false;
  if (ch.id === 'sports_page' && f.claim === 'match_result') return f.matchOccurrence !== null && incidents.has(f.matchOccurrence);
  // The booker's memos on deals (D157): one ending soon, and how a renewal went; a signing is the office's own paper.
  if (ch.id === 'office_memo' && f.claim === 'deal') return f.content.kind === 'ending' || f.content.kind === 'renewed' || f.content.kind === 'not_renewed';
  // A jump to a named office comes by wire from its promoter; with no office named, the booker writes it up (D205).
  if (f.claim === 'jumped') return (ch.id === 'telegram') === (wiredBy(f) !== undefined);
  return true;
}

const seqOf = (factId: string): number => {
  const m = /^E(\d+)\.(\d+)$/.exec(factId);
  return m ? Number(m[1]) * 10 + Number(m[2]) : 0;
};

/** Everyone an item mentions: its subjects and the IDs in its content. */
function mentioned(f: Fact): string[] {
  const ids = new Set<string>(f.subjects);
  const add = (v: unknown) => { if (typeof v === 'string') ids.add(v); else if (Array.isArray(v)) v.forEach(add); else if (v && typeof v === 'object') Object.values(v).forEach(add); };
  for (const k of ['about', 'wrestlerId', 'winnerId', 'victim', 'offenders', 'booked', 'actual', 'contactId', 'out', 'in', 'from', 'to', 'holder']) add(f.content[k]);
  if (f.source) ids.add(f.source);
  return [...ids].sort();
}

/**
 * Route a week's facts to one person's inbox [overrides O91, O97]: the facts that may reach him (`factReaches`) on the
 * channels that carry them, each stamped with its delivery time and the names as published. Pure.
 */
export function routeFacts(facts: readonly Fact[], to: Recipient): InboxItem[] {
  const out: InboxItem[] = [];
  for (const f of facts) {
    if (!factReaches(f, to)) continue;
    for (const ch of Object.values(CHANNELS)) {
      if (!carries(ch, f, to.incidents)) continue;
      // Delivered when it happened (the fact's own phase), or the next morning for the paper; published when the channel
      // creates it: a paper the morning it's printed, a memo or a call the moment it's written or made [override O100].
      let deliveredWeek = f.week, deliveredDay: Weekday | null = f.day;
      let deliveredPhase: InboxItem['deliveredPhase'] = f.phase;
      if (ch.delay === 'next_morning') {
        const k = f.day === null ? -1 : DAYS.indexOf(f.day);
        if (k < 0 || k === DAYS.length - 1) { deliveredWeek = f.week + 1; deliveredDay = null; deliveredPhase = 'start_of_week'; } else { deliveredDay = DAYS[k + 1]!; deliveredPhase = 'night'; }
      }
      const publishedWeek = deliveredWeek, publishedDay = deliveredDay;
      // A story with no host town (a vacancy, announced between shows) comes over the wire.
      const sender = ch.sender === 'press' ? `press:${f.townId ?? 'wire'}` : ch.sender === 'booker' ? to.bookerId : (wiredBy(f) ?? f.source ?? 'unknown');
      const names: Record<string, string> = {};
      for (const id of [...mentioned(f), sender].sort()) { const n = to.nameOf(id); if (n !== undefined) names[id] = n; }
      out.push({
        id: `I${f.id}@${to.id}`, seq: seqOf(f.id), channel: ch.id, recipient: to.id, sender, factRef: f.id, eventRef: f.eventRef, correctsRef: null,
        claim: f.claim, subjects: f.subjects, incident: incidentOf(f), occurredWeek: f.week, occurredDay: f.day,
        publishedWeek, publishedDay, deliveredWeek, deliveredDay, deliveredPhase, names, content: f.content,
      });
    }
  }
  return out.sort(byDelivery);
}

/** Whether an item has reached the owner by the start of `week` (before that week's decisions). */
export const deliveredByStartOf = (it: InboxItem, week: number): boolean => it.deliveredWeek < week || (it.deliveredWeek === week && it.deliveredPhase === 'start_of_week');

/** Orders items by when they arrived, then by their sequence: the one order for the stored inbox and every view of it. */
export function byDelivery(a: InboxItem, b: InboxItem): number {
  const t = (x: InboxItem) => x.deliveredWeek * 100 + (x.deliveredPhase === 'start_of_week' ? 0 : x.deliveredPhase === 'night' ? 1 + DAYS.indexOf(x.deliveredDay!) : 50);
  return t(a) - t(b) || a.seq - b.seq;
}
