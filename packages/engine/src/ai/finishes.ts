/**
 * The booker's finishes habits under the finishes rules (D207), as the territories booked them: a time-limit draw keeps
 * two even men even or sells a rematch, a big show's title match now and then goes an hour to a draw, the main event is
 * two out of three falls about half the time, and a feud's blowoff at a big show or the Classic gets its stipulation:
 * the freshest one, as D150 fades them.
 *
 * Every choice is keyed by text (the world's seed, the bout's ID and what is being chosen), so it draws from no stream:
 * a world without the rules books exactly as before, and the pass hands its cards back untouched.
 */
import type { Constants } from '@payoff/constants';
import type { CardKind, FallScore, MatchBooking, StipulationKind } from '../model/types';
import type { FinishRules } from '../model/world';
import { showMinutes } from '../sim/card';
import { calendarWeek } from '../sim/calendar';
import { DRAW_MIN_MINUTES, LLT_AWAY_WEEKS, PACED_STAMINA, STIPULATION_RULES, drawLimits, stipulationProblems, unitHash } from '../sim/stipulation';
import type { BoutIdea, IdeaWhyCode } from './judgment';
import type { BookerRosterEntry, BookerView } from './view';

/** Two men are even when their Star Power is within this share of the bigger star's. */
export const DRAW_EVEN_SHARE = 0.15;
/** How often an undercard bout between two even men goes to a draw. */
export const P_DRAW = 0.65;
/** How often a big show's title match goes to a long draw, when the pair can go that long. */
export const P_TITLE_DRAW = 0.3;
/** How often the main event is two out of three falls. */
export const P_FALLS = 0.5;
/** How often a main event won clean or dirty is won in straight falls. */
export const P_SWEEP = 0.44;
/** How often an even build's falls main event ends a fall apiece. */
export const P_FALL_APIECE = 0.2;
/** How often a feud's blowoff at a big show gets a stipulation other than falls. */
export const P_STIP = 0.5;
/** A stipulation staler than this isn't worth booking. */
export const STIP_MIN_FRESH = 0.5;

/** Loser leaves town never sends one of the roster's this-many highest Star Powers away (a feud settled for good). */
export const LLT_KEEP_TOP = 3;
/** The stipulations a blowoff may get, in the order the hash breaks a tie. */
const BLOWOFF_STIPS: readonly StipulationKind[] = ['cage', 'nodq', 'llt'];

/** How long a pair can work a paced match (a draw, or falls), by the booker's read of their physicality. */
function pacedStamina(x: BookerRosterEntry | undefined, y: BookerRosterEntry | undefined): number {
  return PACED_STAMINA * (10 + (25 * (((x?.est.physicality ?? 50) + (y?.est.physicality ?? 50)) / 2)) / 100);
}

/** Weeks from `week` to the next tentpole (0 on it). */
function weeksToTentpole(week: number): number {
  let k = 0;
  while (k < 60 && !calendarWeek(week + k).isTentpole) k++;
  return k;
}

export interface FinishesPass {
  readonly matches: MatchBooking[];
  /** The reason for each bout the pass changed, by bout ID. */
  readonly why: Readonly<Record<string, IdeaWhyCode>>;
}

/**
 * The booker's finishes pass over one card (D207): `ideas[k]` is the idea bout k was booked from. Without the rules
 * the matches come back as they are.
 */
export function finishesPass(view: BookerView, kind: CardKind, matches: readonly MatchBooking[], ideas: readonly (BoutIdea | undefined)[], _c: Constants, rules: FinishRules | undefined): FinishesPass {
  if (!rules) return { matches: matches as MatchBooking[], why: {} };
  const why: Record<string, IdeaWhyCode> = {};
  const top = topStars(view);
  const out = matches.map((m, k): MatchBooking => {
    const r = finishBout(view, kind, m, ideas[k], k === matches.length - 1, rules, top);
    if (r.why) why[m.id] = r.why;
    return r.match;
  });
  return Object.keys(why).length ? { matches: out, why } : { matches: matches as MatchBooking[], why };
}

/** Loser leaves town settles a feud for good: the roster's top LLT_KEEP_TOP Star Powers, whom the booker never sends away. */
export const topStars = (view: BookerView): ReadonlySet<string> =>
  new Set([...view.roster].sort((a, b) => b.starPower - a.starPower || (a.id < b.id ? -1 : 1)).slice(0, LLT_KEEP_TOP).map((r) => r.id));

/**
 * The booker's finishes call for one bout (D207): `main` when it's the card's main event, `top` the stars he keeps in
 * town (`topStars`). The bout comes back unchanged, without a reason, when he leaves it as booked.
 */
export function finishBout(view: BookerView, kind: CardKind, m: MatchBooking, idea: BoutIdea | undefined, main: boolean, rules: FinishRules, top: ReadonlySet<string> = topStars(view)): { match: MatchBooking; why?: IdeaWhyCode } {
  const byId = new Map(view.roster.map((r) => [r.id, r] as const));
  const seed = view.seed ?? 0, week = view.calendar.week;
  const u = (what: string) => unitHash(`${what}/${seed}/${m.id}/${m.wrestlers.join('/')}`);
  const holder = view.title?.holder ?? null;
  const x = byId.get(m.wrestlers[0]), y = byId.get(m.wrestlers[1]);
  const stamina = pacedStamina(x, y);
  const even = !!x && !!y && Math.abs(x.starPower - y.starPower) <= DRAW_EVEN_SHARE * Math.max(x.starPower, y.starPower);
  const visitor = !!(x?.attraction || y?.attraction);
  // A feud's blowoff at a big show or the Classic: its stipulation, the freshest.
  if (m.blowoff && kind !== 'loop' && !m.stip && u('stip') < P_STIP) {
    const finish = m.finish === 'clean' || m.finish === 'dirty' ? m.finish : 'dirty';
    const loser = m.wrestlers[0] === m.plannedWinner ? m.wrestlers[1] : m.wrestlers[0];
    const ok = (s: StipulationKind) => {
      if (s === 'llt') {
        if (visitor || m.title || (holder !== null && m.wrestlers.includes(holder)) || byId.get(loser)?.attraction || top.has(loser)) return false;
        if (kind !== 'tentpole' && weeksToTentpole(week) <= LLT_AWAY_WEEKS) return false;
      }
      return (view.stipFresh?.[s] ?? 1) >= STIP_MIN_FRESH && stipulationProblems({ ...m, finish, stip: s }, kind, holder, rules).length === 0;
    };
    const fresh = BLOWOFF_STIPS.filter(ok).sort((p, q) => (view.stipFresh?.[q] ?? 1) - (view.stipFresh?.[p] ?? 1) || u(p) - u(q));
    if (fresh.length) return { match: { ...m, finish, stip: fresh[0]! }, why: 'stip_blowoff' };
  }
  let b: MatchBooking = m;
  let why: IdeaWhyCode | undefined;
  // A big show's title match: now and then the challenger goes the distance with the champion.
  if (kind !== 'loop' && m.title && holder !== null && m.wrestlers.includes(holder) && !m.blowoff && !m.stip && !visitor && u('title') < P_TITLE_DRAW) {
    const limit = [...drawLimits(kind)].reverse().find((t) => t > 30 && t <= stamina);
    if (limit !== undefined) { b = { ...m, finish: 'draw', minutes: limit }; why = 'draw_equal'; }
  }
  // An undercard bout between two even men: a draw keeps them even, or sells the rematch.
  if (b === m && !main && !m.blowoff && !m.title && !m.stip && !visitor && even && idea?.job !== 'settle' && u('draw') < P_DRAW) {
    const limit = u('limit') < 0.5 && stamina >= 30 ? 30 : DRAW_MIN_MINUTES;
    if (limit <= stamina) { b = { ...m, finish: 'draw', minutes: limit }; why = idea?.job === 'over' ? 'draw_rematch' : 'draw_even'; }
  }
  // The main event: two out of three falls about half the time.
  if (main && !b.stip && u('falls') < P_FALLS) {
    const minutes = Math.max(STIPULATION_RULES.falls.minMinutes, b.minutes);
    let falls: FallScore = '2-1', finish = b.finish, code: IdeaWhyCode = 'falls_main';
    if (finish === 'draw') falls = '1-1';
    else if (idea?.job === 'build' && even && !b.blowoff && !visitor && !b.title && u('apiece') < P_FALL_APIECE) { finish = 'draw'; falls = '1-1'; }
    else if ((finish === 'clean' || finish === 'dirty') && u('sweep') < P_SWEEP) { falls = '2-0'; code = 'falls_sweep'; }
    if (minutes <= stamina || minutes === b.minutes) {
      b = { ...b, finish, minutes, stip: 'falls', falls };
      why ??= code;
    }
  }
  return why ? { match: b, why } : { match: m };
}

/**
 * A card the pass lengthened, fitted to its show (D207): a draw keeps its time limit and falls its 20 minutes, so when
 * the card's floors alone run past the show, the lowest draw the pass booked goes back to `before`'s booking (the
 * idea's finish and length) until it fits.
 */
export function fitFinishes(after: readonly MatchBooking[], before: readonly MatchBooking[], promos: number, kind: CardKind, c: Constants): MatchBooking[] {
  const out = [...after];
  const floor = (m: MatchBooking) => (m.finish === 'draw' ? m.minutes : m.stip ? STIPULATION_RULES[m.stip].minMinutes : 1);
  const over = () => out.reduce((a, m) => a + floor(m), 0) + c.PROMO_MINUTES * promos - showMinutes(kind, c);
  for (let k = 0; k < out.length && over() > 0; k++) if (out[k]!.finish === 'draw' && before[k]!.finish !== 'draw') out[k] = before[k]!;
  return out;
}

/** The booker's one line for a bout his finishes pass changed (D207), for his note on the card. */
export function finishLine(code: IdeaWhyCode, m: MatchBooking, name: (id: string) => string): string {
  const [a, b] = m.wrestlers.map(name) as [string, string];
  const w = name(m.plannedWinner), l = m.wrestlers[0] === m.plannedWinner ? b : a;
  switch (code) {
    case 'draw_equal': return `${a} and ${b} go ${m.minutes} minutes to a draw: the challenger is the champion's equal.`;
    case 'draw_rematch': return `${a} and ${b} go ${m.minutes} minutes to a draw, to sell the rematch.`;
    case 'draw_even': return `${a} and ${b} go ${m.minutes} minutes to a draw: they're too even to split.`;
    case 'falls_sweep': return `${w} beats ${l} in straight falls.`;
    case 'falls_main': return m.falls === '1-1' ? `${a} and ${b} split the falls and the time runs out.` : `Two out of three falls for the main event, ${a} and ${b}.`;
    case 'stip_blowoff': return `${STIPULATION_RULES[m.stip ?? 'falls'].name} to end ${a} and ${b}'s feud.`;
    default: return '';
  }
}
