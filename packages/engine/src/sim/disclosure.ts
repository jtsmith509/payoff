/**
 * Disclosed facts: who may know what about each event [override O88] (Codex design audit, 2026-11-28).
 *
 * The event log is the simulation's truth: it holds booked finishes, private choices, refusal
 * probabilities and hidden grades side by side. Nothing player- or character-facing may read it
 * directly. Instead each event is turned into zero or more **facts**, each with its own audience,
 * witnesses, source and framing, and with content limited to what that audience could know. Future
 * channels (the sports page, the office memo, a phone call from another promoter) and the player's
 * inbox consume facts; the raw log stays available for calibration and debugging.
 *
 * Audiences, narrowest last:
 *   public    anyone the occurrence reaches: tonight's crowd firsthand, readers and listeners later
 *   office    the promotion's owner, booker and announcer, plus the fact's named witnesses
 *   involved  the fact's named witnesses only
 * An event with no fact (a refusal roll, a heat update, a double-cross decision) is known to no one in
 * the world: only its consequences are. Every event type has a policy below; the compiler enforces that
 * a new event type can't be added without one.
 */
import type { Weekday } from '../model/types';
import type { EventType, SimEvent } from './events';

export type Audience = 'public' | 'office' | 'involved';
/** The promotion's staff roles: an office fact names which of them may know it (the announcer knows the finishes, not the books) [override O97]. */
export type Role = 'owner' | 'booker' | 'announcer';
/** How the fact became known: seen happening, announced, reported by someone, or the promotion's own records. */
export type Basis = 'observed' | 'announced' | 'reported' | 'records';

export type FactClaim =
  | 'market_stretch'
  | 'retirement' | 'departure' | 'prospect_available' | 'prospect_gone' | 'show_cancelled' | 'price_change' | 'event_budget'
  | 'release' | 'hire' | 'turn' | 'refusal' | 'recovery' | 'suspension' | 'suspension_end' | 'cards_locked'
  | 'show' | 'segment' | 'match_result' | 'finish_deviation' | 'injured_in_match' | 'injury_report'
  | 'substitution' | 'match_dropped' | 'roster_shortage' | 'night_books' | 'week_books' | 'year_books'
  | 'fold' | 'program_start' | 'blowoff' | 'program_end'
  | 'outside_account' | 'recovery_deferred' | 'booker_finding' | 'locker_room_reaction' | 'case_closed'
  | 'title_change' | 'title_defense' | 'title_vacated' | 'title_commissioned' | 'left_town' | 'returned' | 'deal' | 'jumped' | 'visitor'
  | 'move_change' | 'move_town' | 'allowance_refund';

export interface Fact {
  /** `<event id>.<k>`: stable, and traceable to its event. */
  readonly id: string;
  readonly eventRef: string;
  readonly week: number;
  readonly day: Weekday | null;
  /** When in the week it happened (from its event). */
  readonly phase: 'start_of_week' | 'night' | 'end_of_week';
  readonly townId: string | null;
  /** The show occurrence (one show a night), or null for office and week-level facts. */
  readonly showId: string | null;
  /** `<showId>/<card match id>`: a card's match ID repeats across the week's nights; this names one occurrence. */
  readonly matchOccurrence: string | null;
  readonly claim: FactClaim;
  /** Who the fact is about. */
  readonly subjects: readonly string[];
  /** Named people who know it firsthand (they saw it, or did it). Not the speaker: see `source`. */
  readonly witnesses: readonly string[];
  /** For an office fact: the staff roles who may know it. */
  readonly roles: readonly Role[];
  /** For a private (involved) fact: exactly who it is told to. */
  readonly recipients: readonly string[];
  /** How it became known. */
  readonly basis: Basis;
  /** Whether the show's spectators saw it happen. */
  readonly crowd: boolean;
  readonly audience: Audience;
  /** The character who asserts it; null when it was observed directly or comes from the promotion's own records. */
  readonly source: string | null;
  /** Presented in character (the work as the public sees it) rather than as the business knows it. Separate from audience. */
  readonly inCharacter: boolean;
  /** Only what this audience could know. Never copied wholesale from the event's payload. */
  readonly content: Readonly<Record<string, unknown>>;
}

type Spec = Pick<Fact, 'claim' | 'audience' | 'inCharacter' | 'content'> & Partial<Pick<Fact, 'subjects' | 'witnesses' | 'crowd' | 'source' | 'recipients' | 'basis'>>;

const ALL_STAFF: readonly Role[] = ['owner', 'booker', 'announcer'];
const MANAGEMENT: readonly Role[] = ['owner', 'booker'];
/** Which staff may know each office claim [override O97]. Payoffs and books are the owner's; personnel and discipline the owner's and the booker's; what happens in the ring everyone's. */
const OFFICE_ROLES: Partial<Readonly<Record<FactClaim, readonly Role[]>>> = {
  cards_locked: ALL_STAFF, finish_deviation: ALL_STAFF, injury_report: ALL_STAFF, program_start: ALL_STAFF, blowoff: ALL_STAFF, program_end: ALL_STAFF,
  night_books: ['owner'], week_books: ['owner'], year_books: ['owner'],
};
/** How each public claim reaches people: seen at the show, or announced by the promotion. */
const PUBLIC_BASIS: Partial<Readonly<Record<FactClaim, Basis>>> = {
  match_result: 'observed', segment: 'observed', injured_in_match: 'observed',
  title_change: 'observed', title_defense: 'observed',
  show: 'announced', retirement: 'announced', show_cancelled: 'announced', price_change: 'announced', substitution: 'announced', match_dropped: 'announced', fold: 'reported',
};
type Policy = (e: SimEvent, p: Readonly<Record<string, unknown>>) => readonly Spec[];

const pick = (p: Readonly<Record<string, unknown>>, keys: readonly string[]) => Object.fromEntries(keys.filter((k) => k in p).map((k) => [k, p[k]]));
const NONE: Policy = () => [];

/** One policy per event type. `[]` means no one in the world learns of the event itself. */
const POLICIES: Readonly<Record<EventType, Policy>> = {
  week_start: NONE,
  gate_share: NONE, // A private office decision. Each contract still speaks for itself.
  // What a promo did (D211) is the office's own reckoning, read from the event by the page's results.
  promo_effect: NONE,
  // Television (D166): the office reads the station's letters and its own rundown from the deal itself.
  tv_offer: NONE,
  tv_episode: NONE,
  tv_review: NONE,
  tv_renewal: NONE,
  tv_answer: NONE,
  tv_cancelled: NONE,
  // The bids (D197): the office reads the letters and the answers from the bids themselves.
  tv_bid_counter: NONE,
  tv_bid_answer: NONE,
  tv_bid_choice: NONE,
  tv_bid_market: NONE,
  retirement: (e, p) => [{ claim: 'retirement', audience: 'public', inCharacter: true, subjects: e.participants, content: pick(p, ['age']) }],
  // The opening allowance's charge, back (Parking lot 70): the office's own books, in a memo.
  allowance_refund: (e, p) => [{ claim: 'allowance_refund', audience: 'office', inCharacter: false, subjects: e.participants, content: pick(p, ['wrestlerId', 'charge', 'left', 'until', 'why', 'age']) }],
  // The office knows he left and how long he had gone unbooked; his Promoter Loyalty is hidden.
  departure: (e, p) => [
    { claim: 'departure', audience: 'office', inCharacter: false, subjects: e.participants, content: pick(p, ['weeksUnbooked', 'reason', 'office', 'promoter']) },
    // A jump for money (D157) is news the booker brings the office: who, and where he went.
    ...(p.reason === 'jumped' ? [{ claim: 'jumped' as const, audience: 'office' as const, inCharacter: false, subjects: e.participants, content: { wrestlerId: e.participants[0], ...pick(p, ['office', 'promoter', 'officeId', 'age']) } }] : []),
  ],
  market_joined: (e, p) => [{ claim: 'prospect_available', audience: 'office', inCharacter: false, subjects: e.participants, content: pick(p, ['name', 'why', 'officeId']) }],
  market_signed: (e, p) => [{ claim: 'prospect_gone', audience: 'office', inCharacter: false, subjects: e.participants, content: pick(p, ['name', 'officeId', 'office']) }],
  market_stretch: (e, p) => [{ claim: 'market_stretch', audience: 'public', inCharacter: false, subjects: e.participants, content: pick(p, ['kind', 'cause', 'officeId', 'office']) }],
  arrival: (e, p) => [{ claim: 'prospect_available', audience: 'office', inCharacter: false, subjects: e.participants, content: { ...pick(p, ['name', 'source', 'alignment']), age: typeof p.age === 'number' ? Math.floor(p.age) : null } }],
  unsigned_expiry: (e) => [{ claim: 'prospect_gone', audience: 'office', inCharacter: false, subjects: e.participants, content: {} }],
  show_cancelled: (_e, p) => [{ claim: 'show_cancelled', audience: 'public', inCharacter: false, crowd: true, content: pick(p, ['cardId']) }],
  price_change: (e, p) => [{ claim: 'price_change', audience: 'public', inCharacter: false, source: e.participants[0] ?? null, content: pick(p, ['from', 'to']) }],
  // The owner's December budget is an office matter; fans only see the advertising it buys [override O103].
  event_budget: (e, p) => [{ claim: 'event_budget', audience: 'office', inCharacter: false, source: e.participants[0] ?? null, content: pick(p, ['year', 'production', 'promotion']) }],
  release: (e, p) => [{ claim: 'release', audience: 'office', inCharacter: false, subjects: [p.wrestlerId as string], witnesses: e.participants, content: pick(p, ['reason', 'incident']) }],
  hire: (e, p) => [{ claim: 'hire', audience: 'office', inCharacter: false, subjects: [p.wrestlerId as string], witnesses: e.participants, content: {} }],
  turn: (_e, p) => [{ claim: 'turn', audience: 'public', inCharacter: true, subjects: [p.wrestlerId as string], content: pick(p, ['from', 'to']) }],
  refusal_check: NONE, // the roll and its probability are simulation truth
  refusal: (e, p) => [{ claim: 'refusal', audience: 'office', inCharacter: false, subjects: [p.wrestlerId as string], witnesses: e.participants, content: pick(p, ['matchId', 'cardId', 'response', 'outcome', 'cost']) }],
  double_cross_decision: NONE, // a private choice: only its consequences can be seen
  recovery: (e, p) => [{ claim: 'recovery', audience: 'office', inCharacter: false, subjects: (p.offenders as string[]) ?? [], witnesses: e.participants, content: pick(p, ['incident', 'matchId', 'offenders', 'victim', 'storyAngle', 'suspendWeeks', 'makeItRight', 'fire']) }],
  suspension: (e, p) => [{ claim: 'suspension', audience: 'office', inCharacter: false, subjects: e.participants, witnesses: e.participants, content: pick(p, ['incident', 'weeks', 'returnWeek']) }],
  suspension_end: (e) => [{ claim: 'suspension_end', audience: 'office', inCharacter: false, subjects: e.participants, content: {} }],
  cards_locked: (_e, p) => [{ claim: 'cards_locked', audience: 'office', inCharacter: false, content: pick(p, ['loop', 'big']) }],
  // Announced attendance and the card are public; appeal and demand are model internals.
  show: (_e, p) => [{ claim: 'show', audience: 'public', inCharacter: false, crowd: true, content: { ...pick(p, ['cardId', 'kind', 'capacity', 'price', 'matches']), announcedAttendance: p.attendance } }],
  segment: (e, p) => (p.ran ? [{ claim: 'segment', audience: 'public', inCharacter: true, crowd: true, subjects: e.participants, content: pick(p, ['segmentId', 'wrestlerId', 'targetId']) }] : []),
  match_result: (e, p) => {
    const offenders = (p.offenders as string[] | undefined) ?? [];
    const booked = p.booked as { winner: string | null; finish: string } | undefined;
    // What the crowd saw. The booked finish, the wrestlers' choices, performance and the star rating are not in it.
    const seen: Spec = { claim: 'match_result', audience: 'public', inCharacter: true, crowd: true, subjects: e.participants, witnesses: e.participants, content: pick(p, ['matchId', 'cardId', 'cardKind', 'position', 'winnerId', 'finish', 'minutes', 'stip', 'moves']) };
    if (!offenders.length || !booked) return [seen];
    // The office booked the finish, so it knows the match went off script and who broke it.
    const deviation: Spec = { claim: 'finish_deviation', audience: 'office', inCharacter: false, subjects: offenders, witnesses: e.participants, content: { matchId: p.matchId, booked: { winner: booked.winner, finish: booked.finish }, actual: { winner: p.winnerId, finish: p.finish }, offenders } };
    return [seen, deviation];
  },
  // The crowd sees a wrestler hurt; the office learns he's out for the week. The severity is hidden.
  injury: (e, p) => [
    { claim: 'injured_in_match', audience: 'public', inCharacter: true, crowd: true, subjects: e.participants, content: pick(p, ['matchId']) },
    { claim: 'injury_report', audience: 'office', inCharacter: false, subjects: e.participants, content: pick(p, ['matchId', 'unavailableRestOfWeek']) },
  ],
  substitution: (_e, p) => [{ claim: 'substitution', audience: 'public', inCharacter: false, crowd: true, subjects: [p.out as string, p.in as string], content: pick(p, ['matchId', 'out', 'in']) }],
  match_dropped: (e, p) => [{ claim: 'match_dropped', audience: 'public', inCharacter: false, crowd: true, subjects: e.participants, content: pick(p, ['matchId']) }],
  roster_shortage: (_e, p) => [{ claim: 'roster_shortage', audience: 'office', inCharacter: false, content: pick(p, ['cardId', 'matches', 'minimum']) }],
  night_settled: (_e, p) => [{ claim: 'night_books', audience: 'office', inCharacter: false, content: pick(p, ['gate', 'concessions', 'payoffPool', 'rent', 'travel', 'production', 'net']) }],
  week_settled: (_e, p) => [{ claim: 'week_books', audience: 'office', inCharacter: false, content: pick(p, ['openingCash', 'closingCash']) }],
  // Profit is the office's own books; Prestige and the Method B scores are game measures, not in-world knowledge.
  year_end: (_e, p) => [{ claim: 'year_books', audience: 'office', inCharacter: false, content: pick(p, ['year', 'weeks', 'folded', 'profit']) }],
  fold: (e) => [{ claim: 'fold', audience: 'public', inCharacter: false, subjects: e.participants, content: {} }],
  program_start: (e) => [{ claim: 'program_start', audience: 'office', inCharacter: false, subjects: e.participants, content: {} }],
  heat: NONE, // heat is a hidden property of the pair
  blowoff: (e) => [{ claim: 'blowoff', audience: 'office', inCharacter: false, subjects: e.participants, content: {} }],
  program_end: (e, p) => [{ claim: 'program_end', audience: 'office', inCharacter: false, subjects: e.participants, content: pick(p, ['reason', 'weeks']) }],
  blown_finish: NONE, // covered by the match's own facts (public result, office deviation): one incident, reported once
  // An outside promoter phones the owner [override O91]: only the owner hears it. Whether he told the truth, and his stake, are hidden.
  contact_call: (_e, p) => [{ claim: 'outside_account', audience: 'involved', inCharacter: false, subjects: [p.about as string], recipients: [p.ownerId as string], source: p.contactId as string, basis: 'reported', content: pick(p, ['incident', 'about', 'account', 'contactId']) }],
  recovery_deferred: (_e, p) => [{ claim: 'recovery_deferred', audience: 'office', inCharacter: false, subjects: (p.offenders as string[]) ?? [], content: pick(p, ['incident', 'matchId', 'offenders']) }],
  // The booker reports what he found [override O93]; whether he got it right is hidden.
  booker_finding: (_e, p) => [{ claim: 'booker_finding', audience: 'office', inCharacter: false, subjects: [p.about as string], source: p.bookerId as string, basis: 'reported', content: pick(p, ['incident', 'about', 'account']) }],
  // The office hears the dressing room thinks a firing was a raw deal (what the boys believe, O96); the loyalty it cost is hidden.
  locker_room_reaction: (e, p) => [{ claim: 'locker_room_reaction', audience: 'office', inCharacter: false, subjects: e.participants, basis: 'reported', content: pick(p, ['incident', 'wrestlerId']) }],
  // A case closed without a decision: the promotion folded with it open [override O97].
  // The championship (D138): the crowd sees it change hands or stay; the promotion announces a vacancy. Prestige is a game measure.
  title_change: (e, p) => [{ claim: 'title_change', audience: 'public', inCharacter: true, crowd: true, subjects: e.participants, witnesses: e.participants, content: pick(p, ['matchId', 'titleId', 'title', 'from', 'to', 'winnerId', 'finish']) }],
  title_defense: (e, p) => [{ claim: 'title_defense', audience: 'public', inCharacter: true, crowd: true, subjects: e.participants, witnesses: e.participants, content: pick(p, ['matchId', 'titleId', 'title', 'holder', 'challenger', 'winnerId', 'finish']) }],
  title_vacated: (e, p) => [{ claim: 'title_vacated', audience: 'public', inCharacter: false, subjects: e.participants, content: pick(p, ['titleId', 'title', 'holder', 'reason', 'age']) }],
  // The promotion announces its new belt and the night it will be won (D168).
  title_commissioned: (_e, p) => [{ claim: 'title_commissioned', audience: 'public', inCharacter: false, basis: 'announced', content: pick(p, ['titleId', 'title', 'crowning']) }],
  // Leaving town is the angle itself: the crowd saw him lose, and everyone knows when he's due back (D150).
  left_town: (e, p) => [{ claim: 'left_town', audience: 'public', inCharacter: true, subjects: [p.wrestlerId as string], witnesses: e.participants, content: pick(p, ['matchId', 'winnerId', 'weeks', 'returnWeek']) }],
  returned: (e) => [{ claim: 'returned', audience: 'public', inCharacter: true, subjects: e.participants, content: {} }],
  // A deal is the office's own record (D156): its terms are known to the office, not the crowd.
  deal: (e, p) => [{ claim: 'deal', audience: 'office', inCharacter: false, subjects: e.participants, content: { ...pick(p, ['kind', 'how', 'key', 'signedWeek', 'newKey', 'guarantee', 'points', 'endsWeek', 'from', 'fromPoints', 'ask', 'askPoints', 'offer', 'holdsTitle', 'trend']), wrestlerId: e.participants.at(-1) } }],
  // A visiting star's terms and his manager's answers are the office's (D192); a date moved is advertised with the next poster.
  visitor: (e, p) => [{ claim: 'visitor', audience: 'office', inCharacter: false, subjects: e.participants, content: pick(p, ['wrestlerId', 'towns', 'counter', 'deal', 'local', 'agreed', 'reason', 'fee']) }],
  // Signature moves (D196): a switch is the office's word to the man; a town catching on is what the road reports back.
  move_change: (e, p) => [{ claim: 'move_change', audience: 'office', inCharacter: false, subjects: [p.wrestlerId as string], witnesses: e.participants, content: pick(p, ['wrestlerId', 'from', 'to']) }],
  move_town: (e, p) => [{ claim: 'move_town', audience: 'office', inCharacter: false, subjects: e.participants, basis: 'reported', content: pick(p, ['wrestlerId', 'move', 'level']) }],
  case_closed: (_e, p) => [{ claim: 'case_closed', audience: 'office', inCharacter: false, subjects: (p.offenders as string[]) ?? [], content: pick(p, ['incident', 'matchId', 'reason']) }],
};

/** The facts disclosed by a week's events, in event order. Pure. */
export function discloseFacts(events: readonly SimEvent[]): Fact[] {
  const out: Fact[] = [];
  for (const e of events) {
    const specs = POLICIES[e.type](e, e.payload);
    specs.forEach((s, k) => {
      const matchId = typeof s.content.matchId === 'string' ? s.content.matchId : typeof e.payload.matchId === 'string' ? e.payload.matchId : null;
      out.push({
        id: `${e.id}.${k}`, eventRef: e.id, week: e.week, day: e.day, phase: e.phase, townId: e.townId, showId: e.showId,
        matchOccurrence: e.showId && matchId ? `${e.showId}/${matchId}` : null,
        claim: s.claim, subjects: s.subjects ?? [], witnesses: s.witnesses ?? [], crowd: s.crowd ?? false,
        audience: s.audience, roles: s.audience === 'office' ? OFFICE_ROLES[s.claim] ?? MANAGEMENT : [], recipients: s.recipients ?? [],
        basis: s.basis ?? (s.audience === 'public' ? PUBLIC_BASIS[s.claim] ?? 'announced' : 'records'),
        source: s.source ?? null, inCharacter: s.inCharacter, content: s.content,
      });
    });
  }
  return out;
}

/**
 * Whether a fact may reach someone [override O97]: public facts reach anyone; an office fact reaches the staff in its
 * roles and the people who witnessed it; a private fact reaches exactly its recipients. Channels refine reach and timing.
 */
export function factReaches(f: Fact, who: { readonly id: string; readonly roles: readonly Role[] }): boolean {
  if (f.audience === 'public') return true;
  if (f.audience === 'office') return who.roles.some((r) => f.roles.includes(r)) || f.witnesses.includes(who.id);
  return f.recipients.includes(who.id);
}
