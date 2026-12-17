/**
 * The local championship (D138). Pure rules, applied by the tick:
 *  - a title match is booked on a big-show or tentpole card, at most one a card, with the champion in it (or any two
 *    wrestlers while the title is vacant);
 *  - it changes hands, or is won while vacant, only on a decisive finish (clean or dirty) with a winner; a
 *    disqualification, a time-limit draw (D150) or a no contest leaves it where it is, and so does a cancelled show (no
 *    match is run); a draw or a DQ is a defense;
 *  - the champion's leaving (retired, departed or released) vacates it;
 *  - Prestige moves a fifth of the way toward each title match's worth (its official rating × 20), and falls when the
 *    title is vacated. It is descriptive:
 *    no draw bonus until one is measured with paired seeds (D138).
 * Its numbers live here, not in the constants, so runs without a title keep their constants hash.
 */
import { clamp } from '../core/numeric';
import { calendarWeek } from './calendar';
import { earliestCrowning } from './career';
import type { CareerOpening } from '../model/world';
import { divisionOf, type Card, type Championship, type Character, type FinishType, type MatchBooking, type MatchOutcome, type TitleDivision, type TitleReign, type Weekday } from '../model/types';

/** A new title's Prestige. */
export const TITLE_PRESTIGE_START = 25;
/** A title match pulls Prestige this share of the way toward its own worth: 20 a star, so 2.5★ is worth 50 and 5★ 100. */
export const TITLE_PRESTIGE_PULL = 0.2;
export const TITLE_PRESTIGE_PER_STAR = 20;
/** Prestige lost when the champion leaves and the title is vacated. */
export const TITLE_VACATED_COST = 10;

export const DEFAULT_TITLE_NAME = 'Heavyweight Championship';
export const DEFAULT_TITLE_ID = 'heavyweight';

/** A vacant title, as a promotion starts with one: the men's Heavyweight Championship. */
export function newTitle(name: string = DEFAULT_TITLE_NAME, id: string = DEFAULT_TITLE_ID, division: TitleDivision = 'men'): Championship {
  return Object.freeze({ id, name, division, holder: null, prestige: TITLE_PRESTIGE_START, lineage: Object.freeze([]) });
}

/** The longest name a commissioned title may have. */
export const TITLE_NAME_MAX = 48;

/**
 * The owner commissions a promotion's first championship (D168): its name and the big show where it's first contested.
 * Until that week it's vacant and can't be booked; from then on the ordinary rules carry it (D138).
 */
export interface TitleCommission {
  readonly name: string;
  /** The absolute week of the crowning show: a big-show week after this one. */
  readonly crowning: number;
  /** Who may hold it. Absent: the men's title. */
  readonly division?: TitleDivision;
}

/** What's wrong with commissioning `x` in absolute week `week` when the promotion holds `existing` (empty: nothing). */
export function commissionProblems(x: TitleCommission, week: number, existing: Championship | undefined, career?: CareerOpening): string[] {
  if (career) {
    if (!career.features.includes('championships')) return ["the promotion hasn't earned championships"];
    if (Number.isSafeInteger(x.crowning) && x.crowning < earliestCrowning(week)) return [`the crowning must be week ${earliestCrowning(week)} or later`];
  }
  if (existing) return [`the promotion already has the ${existing.name}`];
  const name = typeof x.name === 'string' ? x.name.trim() : '';
  if (!name || name.length > TITLE_NAME_MAX) return [`a championship needs a name of 1 to ${TITLE_NAME_MAX} characters`];
  if (!Number.isSafeInteger(x.crowning) || x.crowning <= week) return [`the crowning must be a big show after week ${week}`];
  if (!calendarWeek(x.crowning).isBigShowWeek) return [`week ${x.crowning} has no big show to crown a champion at`];
  if (x.division !== undefined && x.division !== 'men' && x.division !== 'open') return [`no division "${String(x.division)}"`];
  return [];
}

/** The commissioned title: vacant, at the starting Prestige, first contested on its crowning night. */
export const commissionTitle = (x: TitleCommission): Championship =>
  Object.freeze({ ...newTitle(x.name.trim(), DEFAULT_TITLE_ID, x.division ?? 'men'), crowning: x.crowning });

/** Whether `t` can be put on the line in absolute week `week`: not before its crowning night (D168). */
export const titleOpen = (t: Pick<Championship, 'crowning'>, week: number): boolean => t.crowning === undefined || week >= t.crowning;

/** A belt's stable ID; a 0.19.0 belt, made before IDs, is the default one. */
export const titleIdOf = (t: Pick<Championship, 'id'>): string => t.id ?? DEFAULT_TITLE_ID;
/** A belt's division; a 0.19.0 belt is the men's title. */
export const titleDivisionOf = (t: Pick<Championship, 'division'>): TitleDivision => t.division ?? 'men';
/** Whether this booking puts `t` on the line: its ID, or `true` as 0.19.0 booked the one belt. */
export const isTitleBout = (m: Pick<MatchBooking, 'title'>, t: Pick<Championship, 'id'>): boolean => m.title === true || m.title === titleIdOf(t);

/**
 * Whether a wrestler may compete for `t` (D138): the one rule the tick, the booker and the page share. The men's title
 * is for the men's division (D144): a character without a division is in it, so every world before the mixed setup is
 * unchanged.
 */
export function titleEligible(t: Pick<Championship, 'division'>, ch: Pick<Character, 'id' | 'division'> | undefined): boolean {
  switch (titleDivisionOf(t)) {
    case 'open': return true;
    case 'men': return divisionOf(ch) === 'men';
  }
}

/** Prestige after a title match rated `starsRaw` (unrated: unchanged). */
export function titleMatchPrestige(prestige: number, starsRaw: number | null): number {
  if (starsRaw === null) return prestige;
  const worth = clamp(TITLE_PRESTIGE_PER_STAR * starsRaw, 0, 100);
  return clamp(prestige + TITLE_PRESTIGE_PULL * (worth - prestige), 0, 100);
}

/** Whether a finish can change a title's hands: a decisive one, with a winner. */
export const decisive = (finish: MatchOutcome['finish'], winnerId: string | null): finish is 'clean' | 'dirty' =>
  winnerId !== null && (finish === 'clean' || finish === 'dirty');

/** What a title match did. */
export type TitleResult =
  | { readonly kind: 'crowned' | 'changed'; readonly from: string | null; readonly to: string }
  | { readonly kind: 'defended'; readonly holder: string }
  /** No winner while vacant (a DQ, a draw or a no contest): still vacant. */
  | { readonly kind: 'still_vacant' }
  /** The champion wasn't in the match after all (a substitution): nothing was on the line. */
  | { readonly kind: 'off' };

export interface TitleMatchFacts {
  readonly wrestlers: readonly [string, string];
  readonly winnerId: string | null;
  readonly finish: MatchOutcome['finish'];
  readonly starsRaw: number | null;
  readonly week: number;
  readonly day: Weekday;
  readonly townId: string;
}

/** The title after a title match. */
export function resolveTitleMatch(title: Championship, m: TitleMatchFacts): { title: Championship; result: TitleResult } {
  const holder = title.holder;
  if (holder !== null && !m.wrestlers.includes(holder)) return { title, result: { kind: 'off' } };
  const prestige = titleMatchPrestige(title.prestige, m.starsRaw);
  if (decisive(m.finish, m.winnerId) && m.winnerId !== holder) {
    const to = m.winnerId!;
    const lineage = title.lineage.map((r, k) => (holder !== null && k === title.lineage.length - 1 ? Object.freeze({ ...r, ended: m.week, endedBy: 'lost' as const }) : r));
    const reign: TitleReign = Object.freeze({ holder: to, won: m.week, day: m.day, townId: m.townId, from: holder, finish: m.finish as 'clean' | 'dirty', starsRaw: m.starsRaw, defenses: 0 });
    return {
      title: Object.freeze({ ...title, holder: to, prestige, lineage: Object.freeze([...lineage, reign]) }),
      result: { kind: holder === null ? 'crowned' : 'changed', from: holder, to },
    };
  }
  if (holder === null) return { title: Object.freeze({ ...title, prestige }), result: { kind: 'still_vacant' } };
  const last = title.lineage.length - 1;
  const lineage = title.lineage.map((r, k) => (k === last ? Object.freeze({ ...r, defenses: r.defenses + 1 }) : r));
  return { title: Object.freeze({ ...title, prestige, lineage: Object.freeze(lineage) }), result: { kind: 'defended', holder } };
}

/** The title once its champion has left. */
export function vacateTitle(title: Championship, week: number, why: 'retired' | 'departed' | 'released'): Championship {
  const last = title.lineage.length - 1;
  return Object.freeze({
    ...title, holder: null, prestige: clamp(title.prestige - TITLE_VACATED_COST, 0, 100),
    lineage: Object.freeze(title.lineage.map((r, k) => (k === last ? Object.freeze({ ...r, ended: week, endedBy: why }) : r))),
  });
}

/** What's wrong with a card's title matches, given the title as it stands (empty: nothing). */
export function titleProblems(card: Card, title: Championship | undefined, eligible: (id: string) => boolean = () => true, week?: number): string[] {
  const flagged = card.matches.filter((m) => m.title);
  if (!flagged.length) return [];
  if (!title) return [`${flagged[0]!.id}: this promotion has no championship to put on the line`];
  const other = flagged.find((m) => !isTitleBout(m, title));
  if (other) return [`${other.id}: this promotion has no championship "${String(other.title)}"`];
  if (card.kind === 'loop') return [`${flagged[0]!.id}: the championship is defended at a big show, not on the loop`];
  if (week !== undefined && !titleOpen(title, week)) return [`${flagged[0]!.id}: the ${title.name} is first contested in week ${title.crowning}`];
  if (flagged.length > 1) return [`card ${card.id} puts the championship on the line ${flagged.length} times; one title match a card`];
  const m = flagged[0]!;
  if (title.holder !== null && !m.wrestlers.includes(title.holder)) return [`${m.id}: the champion isn't in this match, so the championship can't be on the line`];
  const out = m.wrestlers.find((id) => !eligible(id));
  if (out) return [`${m.id}: ${out} can't compete for the ${title.name}`];
  return [];
}

/** The finish a booker gives a vacant title's match: a crowning needs a decisive finish, so a DQ or a draw becomes a dirty win. */
export const crowningFinish = (finish: FinishType): FinishType => (finish === 'dq' || finish === 'draw' ? 'dirty' : finish);

/** A booking given a crowning's finish: a fall apiece becomes 2–1 for the booked winner (D207). */
export function crowningBooking(m: MatchBooking): MatchBooking {
  const finish = crowningFinish(m.finish);
  return { ...m, finish, ...(m.falls === '1-1' ? { falls: '2-1' as const } : {}) };
}
