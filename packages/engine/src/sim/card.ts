import type { Constants } from '@payoff/constants';
import { defineEntry } from '../registry/types';
import type { Alignment, Card, CardKind, Division, FinishType, MatchBooking } from '../model/types';
import { isFallScore, isStipulation } from './stipulation';

/**
 * Card positions, legality, refusal stakes and the legal-card fallback for
 * substitutions (spec §5.2, §4.12, §7.2; overrides O4).
 */

export type PositionLabel = 'main' | 'semi' | 'third' | 'fourth' | 'fifth' | 'opener';

/**
 * Label of a slot. Matches run opener first, main event last. The last match is
 * the main event, the one before it the semi; the first is always the opener;
 * the rest count down from the top as third, fourth, fifth. [override O17]
 */
export function positionLabel(indexFromOpener: number, matchCount: number): PositionLabel {
  if (!Number.isInteger(matchCount) || matchCount < 1 || matchCount > 6) throw new Error(`positionLabel: card must have 1–6 matches, got ${matchCount}`);
  if (!Number.isInteger(indexFromOpener) || indexFromOpener < 0 || indexFromOpener >= matchCount) throw new Error(`positionLabel: slot ${indexFromOpener} outside a ${matchCount}-match card`);
  const fromTop = matchCount - 1 - indexFromOpener; // 0 = main event
  if (fromTop === 0) return 'main';
  if (indexFromOpener === 0) return 'opener';
  if (fromTop === 1) return 'semi';
  return (['third', 'fourth', 'fifth'] as const)[fromTop - 2]!;
}

export function positionWeight(label: PositionLabel, c: Constants): number {
  switch (label) {
    case 'main': return c.W_POS_MAIN;
    case 'semi': return c.W_POS_SEMI;
    case 'third': return c.W_POS_THIRD;
    case 'fourth': return c.W_POS_FOURTH;
    case 'fifth': return c.W_POS_FIFTH;
    case 'opener': return c.W_POS_OPENER;
  }
}

export const cardPositionEntry = defineEntry<{ indexFromOpener: number; matchCount: number }, { label: PositionLabel; wPos: number }>({
  id: 'econ.card_position',
  specSection: '5.2',
  description: 'Gives a match its card-position label and weight w_pos from where it runs on the card.',
  formulaText: [
    'w_pos: main 1.0 · semi 0.6 · 3rd 0.4 · 4th 0.3 · 5th 0.2 · opener 0.15',
    'last match = main, next-to-last = semi, first = opener, others count down from the top  [override O17]',
  ].join('\n'),
  constants: ['W_POS_MAIN', 'W_POS_SEMI', 'W_POS_THIRD', 'W_POS_FOURTH', 'W_POS_FIFTH', 'W_POS_OPENER'],
  compute: ({ indexFromOpener, matchCount }: { indexFromOpener: number; matchCount: number }, c: Constants) => {
    const label = positionLabel(indexFromOpener, matchCount);
    return { label, wPos: positionWeight(label, c) };
  },
  boundaryCases: [
    { input: { indexFromOpener: 5, matchCount: 6 }, expected: { label: 'main', wPos: 1 }, note: '6-match card: last match is the main event' },
    { input: { indexFromOpener: 4, matchCount: 6 }, expected: { label: 'semi', wPos: 0.6 }, note: '6-match card: semi-main' },
    { input: { indexFromOpener: 1, matchCount: 6 }, expected: { label: 'fifth', wPos: 0.2 }, note: '6-match card: second match is fifth from the top' },
    { input: { indexFromOpener: 0, matchCount: 6 }, expected: { label: 'opener', wPos: 0.15 }, note: '6-match card: opener' },
    { input: { indexFromOpener: 1, matchCount: 4 }, expected: { label: 'third', wPos: 0.4 }, note: '4-match card: opener, third, semi, main' },
    { input: { indexFromOpener: 0, matchCount: 1 }, expected: { label: 'main', wPos: 1 }, note: 'a single match is the main event' },
  ],
});

// ---- divisions (build 2, D142, D144) -------------------------------------------

/**
 * The pair rule: two wrestlers can meet, feud or be the target of each other's promo only within one division. A
 * wrestler without a division is in the men's, so every world before the mixed setup is one division and nothing in it
 * changes. The one rule the tick, the booker, the booking assistant and the page share.
 */
export const sameDivision = (a: Division | undefined, b: Division | undefined): boolean => (a ?? 'men') === (b ?? 'men');

/** How many bouts a roster can make at once: Σ ⌊wrestlers ÷ 2⌋ by division (5 men and 3 women make 3; 6 and 2 make 4). */
export function legalPairCount(divisions: readonly (Division | undefined)[]): number {
  const n = new Map<Division, number>();
  for (const d of divisions) n.set(d ?? 'men', (n.get(d ?? 'men') ?? 0) + 1);
  let pairs = 0;
  for (const k of n.values()) pairs += Math.floor(k / 2);
  return pairs;
}

/** A division's recommended depth (D142, D143): four, so one can be out and the division still has a bout to spare. */
export const DIVISION_DEPTH = 4;

/** Bouts and targeted promos on a card that cross divisions, in words. */
export function divisionProblems(card: Pick<Card, 'matches' | 'segments'>, divisionOf: (id: string) => Division | undefined): string[] {
  const p: string[] = [];
  for (const m of card.matches) if (!sameDivision(divisionOf(m.wrestlers[0]), divisionOf(m.wrestlers[1]))) p.push(`${m.id}: ${m.wrestlers[0]} and ${m.wrestlers[1]} are in different divisions`);
  for (const sg of card.segments ?? []) if (sg.targetId !== undefined && !sameDivision(divisionOf(sg.wrestlerId), divisionOf(sg.targetId))) p.push(`promo ${sg.id}: ${sg.wrestlerId} can't target ${sg.targetId}, who is in another division`);
  return p;
}

export interface CardLegality { readonly legal: boolean; readonly emergency: boolean; readonly problems: string[] }

/** A bout is booked in whole minutes, 1 to 60 (D117); one-hour broadways come with time-limit draws (BACKLOG 14). */
export const MATCH_MINUTES_MIN = 1;
export const MATCH_MINUTES_MAX = 60;

/** The finishes a booking can call for (§4.8), and a time-limit draw (D150); a no contest only happens in the ring. */
export const FINISHES: readonly string[] = ['clean', 'dirty', 'dq', 'draw'];

/**
 * The shape of a card, before any booking rule (I114): an ID, matches with nonempty string IDs and exactly two wrestler
 * IDs, a planned winner, promo segments with string IDs, and allocation entries of three finite shares. Problems, in words.
 */
export function cardShapeProblems(card: unknown): string[] {
  const p: string[] = [];
  const isStr = (x: unknown) => typeof x === 'string' && x.length > 0;
  if (typeof card !== 'object' || card === null) return ['the card is missing'];
  const cd = card as Record<string, unknown>;
  if (!isStr(cd.id)) p.push('the card has no ID');
  if (!Array.isArray(cd.matches)) return [...p, 'the card has no list of bouts'];
  cd.matches.forEach((m: unknown, k: number) => {
    if (typeof m !== 'object' || m === null) { p.push(`bout ${k + 1} is missing`); return; }
    const x = m as Record<string, unknown>;
    if (!isStr(x.id)) p.push(`bout ${k + 1} has no ID`);
    if (!Array.isArray(x.wrestlers) || x.wrestlers.length !== 2 || !x.wrestlers.every(isStr)) p.push(`bout ${k + 1} must have exactly two wrestlers`);
    if (!isStr(x.plannedWinner)) p.push(`bout ${k + 1} has no planned winner`);
    if (x.blowoff !== undefined && typeof x.blowoff !== 'boolean') p.push(`bout ${k + 1}'s blowoff mark must be yes or no`);
    if (x.title !== undefined && x.title !== true && !isStr(x.title)) p.push(`bout ${k + 1}'s title mark must name a championship or be left off`);
    if (x.stip !== undefined && !isStipulation(x.stip)) p.push(`bout ${k + 1} has an unknown stipulation ${JSON.stringify(x.stip)}`);
    if (x.falls !== undefined && !isFallScore(x.falls)) p.push(`bout ${k + 1} has an unknown fall score ${JSON.stringify(x.falls)}`);
  });
  if (cd.segments !== undefined) {
    if (!Array.isArray(cd.segments)) p.push('the promos are not a list');
    else cd.segments.forEach((sg: unknown, k: number) => {
      const x = sg as Record<string, unknown> | null;
      if (!x || typeof x !== 'object' || !isStr(x.id) || !isStr(x.wrestlerId) || (x.targetId !== undefined && !isStr(x.targetId))) { p.push(`promo ${k + 1} is malformed`); return; }
      if (x.focus !== undefined && x.focus !== 'self' && x.focus !== 'match') p.push(`promo ${k + 1}'s focus must be himself or the match`);
      if (x.tone !== undefined && x.tone !== 'over' && x.tone !== 'heat') p.push(`promo ${k + 1}'s tone must be to get over or to get heat`);
      if (x.at !== undefined) {
        const a = x.at as Record<string, unknown> | null;
        const keys = a && typeof a === 'object' ? Object.keys(a) : [];
        if (keys.length !== 1 || (keys[0] !== 'before' && keys[0] !== 'after') || !isStr(a![keys[0]!])) p.push(`promo ${k + 1}'s place must be before or after one bout`);
      }
    });
  }
  if (cd.allocation !== undefined) {
    if (!Array.isArray(cd.allocation)) p.push('the allocation is not a list');
    else cd.allocation.forEach((a: unknown, k: number) => {
      const x = a as Record<string, unknown> | null;
      if (!x || typeof x !== 'object' || !['focus', 'production', 'hype'].every((f) => typeof x[f] === 'number' && Number.isFinite(x[f]))) p.push(`allocation entry ${k + 1} is malformed`);
    });
  }
  return p;
}

/**
 * A card is legal when it has MIN_CARD_MATCHES..MAX_CARD_MATCHES matches and no
 * wrestler appears twice. Below the minimum it is an emergency card (O4).
 */
export function checkCard(matches: readonly MatchBooking[], c: Constants): CardLegality {
  const problems: string[] = [];
  if (matches.length > c.MAX_CARD_MATCHES) problems.push(`card has ${matches.length} matches; maximum is ${c.MAX_CARD_MATCHES}`);
  const seen = new Set<string>();
  for (const m of matches) {
    if (m.wrestlers[0] === m.wrestlers[1]) problems.push(`${m.id}: a wrestler can't face himself`);
    if (!m.wrestlers.includes(m.plannedWinner)) problems.push(`${m.id}: planned winner ${m.plannedWinner} is not in the match`);
    if (!(Number.isInteger(m.minutes) && m.minutes >= MATCH_MINUTES_MIN && m.minutes <= MATCH_MINUTES_MAX)) problems.push(`${m.id}: a bout is booked in whole minutes from ${MATCH_MINUTES_MIN} to ${MATCH_MINUTES_MAX}, not ${JSON.stringify(m.minutes)}`);
    if (!FINISHES.includes(m.finish)) problems.push(`${m.id}: unknown finish ${JSON.stringify(m.finish)} (clean, dirty, DQ or draw)`);
    for (const w of m.wrestlers) {
      if (seen.has(w)) problems.push(`${w} is booked twice on one card`);
      seen.add(w);
    }
  }
  const emergency = matches.length < c.MIN_CARD_MATCHES;
  return { legal: problems.length === 0 && !emergency, emergency, problems };
}

/** A show's running time (D116) [override O105]: loop shows SHOW_MINUTES_LOOP; big shows and the tentpole SHOW_MINUTES_BIG. */
export function showMinutes(kind: CardKind, c: Constants): number {
  return kind === 'loop' ? c.SHOW_MINUTES_LOOP : c.SHOW_MINUTES_BIG;
}

/** Minutes a card takes: its matches' booked lengths plus PROMO_MINUTES for each promo segment. */
export function cardMinutes(card: Pick<Card, 'matches' | 'segments'>, c: Constants): number {
  return card.matches.reduce((a, m) => a + m.minutes, 0) + c.PROMO_MINUTES * (card.segments?.length ?? 0);
}

export const showTimeEntry = defineEntry<{ kind: CardKind; matchMinutes: number[]; promos: number }, { used: number; limit: number; fits: boolean }>({
  id: 'sim.card.show_time',
  specSection: '7.2',
  description: 'Every show has a running time: its matches and promos must fit, or the card can\'t be run.',
  formulaText: 'used = Σ booked match minutes + PROMO_MINUTES × promos;  limit = SHOW_MINUTES_LOOP (loop) or SHOW_MINUTES_BIG (big show, tentpole);  a card with used > limit is rejected  [override O105, D116]',
  constants: ['SHOW_MINUTES_LOOP', 'SHOW_MINUTES_BIG', 'PROMO_MINUTES'],
  compute: ({ kind, matchMinutes, promos }, c: Constants) => {
    const used = matchMinutes.reduce((a, b) => a + b, 0) + c.PROMO_MINUTES * promos;
    const limit = showMinutes(kind, c);
    return { used, limit, fits: used <= limit };
  },
  boundaryCases: [
    { input: { kind: 'loop', matchMinutes: [8, 10, 12, 15, 18, 20], promos: 3 }, expected: { used: 92, limit: 100, fits: true }, note: 'the booker\'s usual loop card: 83 match minutes and three promos fit in 100' },
    { input: { kind: 'loop', matchMinutes: [10, 12, 14, 17, 20, 25], promos: 1 }, expected: { used: 101, limit: 100, fits: false }, note: 'one minute over: rejected' },
    { input: { kind: 'tentpole', matchMinutes: [13, 15, 17, 20, 23, 28], promos: 0 }, expected: { used: 116, limit: 130, fits: true }, note: 'a big night has 130 minutes' },
  ],
});

export const cardLegalEntry = defineEntry<{ matchCount: number }, { legal: boolean; emergency: boolean }>({
  id: 'sim.card.legal',
  specSection: '7.2',
  description: 'A card needs between the minimum and maximum number of matches; fewer is a roster-shortage emergency.',
  formulaText: 'legal ⇔ MIN_CARD_MATCHES ≤ matches ≤ MAX_CARD_MATCHES and no wrestler booked twice;  matches < MIN → emergency card  [override O4]',
  constants: ['MIN_CARD_MATCHES', 'MAX_CARD_MATCHES'],
  compute: ({ matchCount }: { matchCount: number }, c: Constants) => ({
    legal: matchCount >= c.MIN_CARD_MATCHES && matchCount <= c.MAX_CARD_MATCHES,
    emergency: matchCount < c.MIN_CARD_MATCHES,
  }),
  boundaryCases: [
    { input: { matchCount: 6 }, expected: { legal: true, emergency: false }, note: 'full card' },
    { input: { matchCount: 4 }, expected: { legal: true, emergency: false }, note: 'minimum card (spec §7.2: shrink to 4)' },
    { input: { matchCount: 3 }, expected: { legal: false, emergency: true }, note: 'below the minimum: emergency' },
    { input: { matchCount: 7 }, expected: { legal: false, emergency: false }, note: 'above the maximum' },
  ],
});

// ---- refusal stakes (§4.12) ------------------------------------------------

export type StakesSetting = 'loop_main' | 'big' | 'tentpole';

export function refusalStakes(setting: StakesSetting, finish: FinishType, titleOnTheLine = false): number {
  const base = (setting === 'loop_main' ? 0.3 : setting === 'big' ? 1.0 : 1.5) + (titleOnTheLine ? 0.5 : 0);
  // A time-limit draw has no loser, so nothing to refuse (D150).
  const finishMult = finish === 'clean' ? 1.0 : finish === 'dirty' ? 0.6 : finish === 'dq' ? 0.3 : 0;
  return base * finishMult;
}

/** Which matches trigger a backstage refusal check for the booked loser (§4.12, §12): loop main event, every big-show and tentpole match. */
export function significantMatches(kind: CardKind, matches: readonly MatchBooking[]): Array<{ match: MatchBooking; setting: StakesSetting }> {
  if (kind === 'loop') {
    const main = matches[matches.length - 1];
    return main ? [{ match: main, setting: 'loop_main' }] : [];
  }
  return matches.map((match) => ({ match, setting: kind === 'tentpole' ? 'tentpole' : 'big' }));
}

export const refusalStakesEntry = defineEntry<{ setting: StakesSetting; finish: FinishType; title?: boolean }, number>({
  id: 'match.refusal.stakes',
  specSection: '4.12',
  description: 'How much a booked loss matters to the loser: the setting of the match times how bad the finish is for him.',
  formulaText: [
    'stakes = base × finish_mult',
    'base: loop main event 0.3 · big show 1.0 · tentpole 1.5 · title on the line +0.5',
    'finish_mult: clean loss 1.0 · dirty loss 0.6 · DQ/count-out loss 0.3 · time-limit draw 0 (no loser; D150)',
    'loser leaves town: stakes × LLT_STAKES_MULT (1.5; D150, applied by the tick)',
  ].join('\n'),
  constants: [],
  compute: ({ setting, finish, title }: { setting: StakesSetting; finish: FinishType; title?: boolean }, _c: Constants) => refusalStakes(setting, finish, title ?? false),
  boundaryCases: [
    { input: { setting: 'loop_main', finish: 'dq' }, expected: 0.09, note: 'worked week: Sabre loses the loop main by DQ → 0.3 × 0.3' },
    { input: { setting: 'loop_main', finish: 'clean' }, expected: 0.3, note: 'clean loss in the loop main event' },
    { input: { setting: 'big', finish: 'draw' }, expected: 0, note: 'a time-limit draw has no loser (D150)' },
    { input: { setting: 'big', finish: 'dirty' }, expected: 0.6, note: 'dirty loss at a big show' },
    { input: { setting: 'big', finish: 'clean' }, expected: 1.0, note: 'clean loss at a big show' },
    { input: { setting: 'tentpole', finish: 'clean' }, expected: 1.5, note: 'clean loss at the tentpole' },
    { input: { setting: 'tentpole', finish: 'clean', title: true }, expected: 2.0, note: 'title on the line adds 0.5 (a title match, D138)' },
  ],
});

// ---- substitution fallback (O4) --------------------------------------------

export interface SubCandidate { readonly id: string; readonly alignment: Alignment }

/**
 * The legal-card fallback for one unavailable wrestler (spec §7.2; O4):
 *  1. a substitute whose alignment differs from the remaining opponent's (a normal match);
 *  2. otherwise any substitute (a same-alignment match);
 *  3. otherwise none: the caller drops the match.
 * Which candidate within a tier is the booker's choice (`choose`). Candidates
 * are offered sorted by ID.
 */
export function substitutionTiers(opponentAlignment: Alignment | null, candidates: readonly SubCandidate[]): { opposite: SubCandidate[]; any: SubCandidate[] } {
  const sorted = [...candidates].sort((a, b) => (a.id < b.id ? -1 : a.id > b.id ? 1 : 0));
  const opposite = opponentAlignment === null ? sorted : sorted.filter((s) => s.alignment !== opponentAlignment);
  return { opposite, any: sorted };
}
