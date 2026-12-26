/**
 * The booker's forecasts for a bout being booked (D125 E2, D126 F4): expected stars as a range, the length he'd
 * recommend and what a longer or shorter one costs, and the feud's heat after the week.
 *
 * Everything here is an estimate from what the booker knows (his grade estimates and his estimate of the heat), run
 * through the match's own formulas. It never reads the true state and draws no random numbers, so the simulation is
 * unchanged. The two things the booker can't see in advance (each wrestler's cooperation phase by phase, and the
 * announcer's calls) enter as a typical factor, calibrated against simulated matches (see assist.test).
 */
import type { Constants } from '@payoff/constants';
import { clamp } from '../core/numeric';
import type { CardKind, DialLevel, FinishType, MatchBooking } from '../model/types';
import type { PositionLabel } from '../sim/card';
import { alignMult, build, heatMult, lengthRange, qbasePair, starsFrom, tOpt, type WorkGrades } from '../match/quality';
import { defaultAllocation } from '../match/allocation';
import { positionLabel } from '../sim/card';
import { PHASE_WEIGHTS } from '../sim/phases';
import { calendarWeek } from '../sim/calendar';
import { PACED_STAMINA, stipStarsMult } from '../sim/stipulation';
import { NIGHT, NIGHT_Z80, isGamble, nightRange, nightSides } from '../match/night';
import { heatValue, heatWeek, pairKey } from '../rel/relationships';
import type { BookerRosterEntry, BookerView } from './view';
import { FIT_PHASE_INDEX, fitFactor, styleFit } from '../match/fit';
import { blowoffReady, boutRepeatMult, loopStreak } from '../rel/repeat';
import type { ProgramPremise } from '../rel/premise';
import { REPEAT_BEAT } from '../rel/towns';

/**
 * What the dilemma and the booth typically do to a match, as a factor on its base quality: most phases are worked
 * cooperatively and called, with the odd competed phase or sold story. Calibrated on simulated weeks (assist.test).
 */
export const TYPICAL_WORK_FACTOR = 0.99;
/** How often a pair works a phase together, as the booker reckons a fit (D182 release 3): most phases are cooperative. */
export const FIT_COOPERATE = 0.9;
/** The spread the dilemma and the booth add to a match beyond its execution noise (calibrated with the factor above). */
export const WORK_SPREAD = 0.06;
/** On a big show the focus and the booth concentrate on the top bouts, which spreads results wider (calibrated, I126). */
export const WORK_SPREAD_BIG = 0.09;
/** Past the pair's stamina, his physicality estimate's error compounds: extra spread per minute over (calibrated, I126). */
export const OVERRUN_SPREAD = 0.003;
/** The forecast range covers the middle 80% of the match noise (z = ±1.2816), widened for the booker's own estimates. */
const Z80 = 1.2816;

export interface BoutForecastInput {
  readonly kind: CardKind;
  readonly wrestlers: readonly [string, string];
  readonly label: PositionLabel;
  readonly minutes: number;
  /** Bouts on the card (for the production and hype shares). */
  readonly matchCount: number;
  /** This bout's production and hype shares; even shares if omitted. */
  readonly shares?: { readonly production: number; readonly hype: number };
  readonly productionDial?: DialLevel;
  /** The tentpole's occasion lift from the event budget (1 if none). */
  readonly occasion?: number;
  /** A paced match under the finishes rules (D207): falls or a draw, worked at PACED_STAMINA times the stamina. */
  readonly paced?: boolean;
  /** A planned blowoff: under the rotate loop (I410) it is never charged as a repeat. */
  readonly blowoff?: boolean;
  /** What was booked, under the night's rules (I411): a stipulation's lift and gamble, and a draw that runs its limit. */
  readonly bout?: Pick<MatchBooking, 'stip' | 'falls'> & Partial<Pick<MatchBooking, 'finish'>>;
}

/**
 * The rotate loop (I410): the multiplier on a weeknight bout between the pair, as the booker sees it: the repeat cost
 * for a streak, the fresh lift for none. Null when neither applies: no rules, not the weeknight card, or a planned
 * blowoff with a streak.
 */
export function repeatFor(view: BookerView, a: string, b: string, kind: CardKind, blowoff: boolean): { streak: number; mult: number } | null {
  const streak = view.repeatRules ? loopStreak(view.pairs.get(pairKey(a, b))?.recent, view.calendar.week) : 0;
  const mult = boutRepeatMult(view.repeatRules, kind, blowoff, streak);
  return mult === undefined ? null : { streak, mult };
}

export interface BoutForecast {
  /** Expected stars: the middle 80% range and the centre, unrounded. */
  readonly stars: { readonly low: number; readonly mid: number; readonly high: number };
  /** The length the booker would book: the slot's ideal length, within what the pair can work before tiring. */
  readonly recommended: number;
  /** About how long the pair can go before tiring (his estimate of their physicality). */
  readonly stamina: number;
  /** The slot's ideal length: shorter than this and the match feels rushed. */
  readonly ideal: number;
  /** Expected stars at the recommended length, for comparison. */
  readonly atRecommended: number;
  /** How this length compares: 'ok', 'short' (rushed) or 'long' (past the pair's stamina). */
  readonly length: 'ok' | 'short' | 'long';
  /** Under the night's rules (I411): where 80% of its lengths fall. Absent without them, and for a time-limit draw. */
  readonly minutes?: { readonly low: number; readonly high: number };
}

const workOf = (r: BookerRosterEntry): WorkGrades => ({ physicality: r.est.physicality, storytelling: r.est.storytelling, persona: r.est.persona });

/** The pair's stamina by the booker's estimate: f_time's t_stamina = 10 + 25 × mean(Physicality)/100. */
export function estimatedStamina(x: BookerRosterEntry, y: BookerRosterEntry): number {
  return 10 + (25 * clamp((x.est.physicality + y.est.physicality) / 2, 0, 100)) / 100;
}

/**
 * The booker's recommended length for a slot: its ideal length (under LENGTH_RULE 1, the middle of the pair's range by
 * his estimates), no longer than the pair can work (whole minutes).
 */
export function recommendedMinutes(x: BookerRosterEntry, y: BookerRosterEntry, label: PositionLabel, c?: Constants): number {
  const ideal = c?.LENGTH_RULE === 1 ? lengthRange(workOf(x), workOf(y), label).ideal : tOpt(label);
  return Math.max(1, Math.round(Math.min(ideal, Math.floor(estimatedStamina(x, y)))));
}

/** The same midpoint for the displayed forecast and the crowd. Only the
 * display needs bounds, stamina and a second estimate at recommended minutes. */
export function boutMidpoint(view: BookerView, i: BoutForecastInput, c: Constants) {
  const x = view.roster.find(r => r.id === i.wrestlers[0]);
  const y = view.roster.find(r => r.id === i.wrestlers[1]);
  if (!x || !y) return null;
  const M = expectedM(view, x, y, i, i.minutes, c);
  return { x, y, M, mid: starsFrom(M, c) };
}

function expectedM(view: BookerView, x: BookerRosterEntry, y: BookerRosterEntry, i: BoutForecastInput, minutes: number, c: Constants): number {
  const qb = qbasePair(workOf(x), workOf(y));
  // Ring styles that fit (D182 release 3): their phase lifts if they work it together, which he expects as usual.
  const fp = view.styleFit ? styleFit(x.ringStyle, y.ringStyle) : null;
  const fitK = fp ? FIT_PHASE_INDEX[fp] : -1, fit = fp ? 1 + (fitFactor(fp, minutes, true) - 1) * FIT_COOPERATE : 1;
  const raw = PHASE_WEIGHTS.reduce((a, w, k) => a + w * qb[k]! * (k === fitK ? fit : 1), 0) * TYPICAL_WORK_FACTOR;
  const same = x.alignment === y.alignment;
  const face = x.alignment === 'face' ? x : y, heel = x.alignment === 'heel' ? x : y;
  const heat = view.pairs.get(pairKey(x.id, y.id))?.estHeat ?? 1;
  // Without an explicit allocation, the engine weights a card's production and hype by position (I126: not evenly).
  const labels = Array.from({ length: Math.max(1, i.matchCount) }, (_, k) => positionLabel(k, Math.max(1, i.matchCount)));
  const share = defaultAllocation(labels, c)[Math.max(0, labels.indexOf(i.label))]!;
  const b = build({
    minutes, label: i.label, meanPhysicality: (x.est.physicality + y.est.physicality) / 2,
    production: i.shares?.production ?? share.production, hype: i.shares?.hype ?? share.hype, matchCount: i.matchCount,
    dial: i.productionDial ?? 'normal', storyAngle: false, ...(i.paced ? { paced: true } : {}),
    ...(c.LENGTH_RULE === 1 ? { range: lengthRange(workOf(x), workOf(y), i.label) } : {}),
  });
  // The rotate loop (I410): a weeknight repeat costs the bout, as it will in the ring.
  const repeat = repeatFor(view, x.id, y.id, i.kind, i.blowoff === true)?.mult ?? 1;
  // Under the night's rules (I411) he counts what a stipulation usually adds.
  const stip = view.nightRules && i.bout ? stipStarsMult(i.bout, view.stipFresh, view.finishes) : 1;
  return raw * heatMult(heat, c) * alignMult(face.est.face * (face.turnShare ?? 1), heel.est.heel * (heel.turnShare ?? 1), same) * b * (i.occasion ?? 1) * repeat * stip;
}

/**
 * The match noise's two sides for a skill (§1.5). Under the night's rules (I411) they are the night's, scaled so that Z80
 * of them covers the middle 80% of its long-tailed roll, and wider for a gamble.
 */
function noiseSides(view: BookerView, i: BoutForecastInput, s: number, c: Constants): { up: number; down: number } {
  if (!view.nightRules) { const up = c.SIGMA_BASE * (1 - 0.6 * s); return { up, down: up * (1 + c.KAPPA * (1 - s)) }; }
  const wide = (NIGHT_Z80 / Z80) * (isGamble(i.bout?.stip) ? NIGHT.GAMBLE : 1), sides = nightSides(s);
  return { up: sides.up * wide, down: sides.down * wide };
}

/** The booker's forecast for one bout. Null if either wrestler isn't on his roster. */
export function boutForecast(view: BookerView, i: BoutForecastInput, c: Constants): BoutForecast | null {
  const point = boutMidpoint(view, i, c);
  if (!point) return null;
  const { x, y, M, mid } = point;
  // Match noise (§1.5) on the booker's read of their storytelling; his own estimates widen the range as his Talent
  // Evaluation falls.
  const s = clamp(0.8 * ((x.est.storytelling + y.est.storytelling) / 2 / 100) + 0.2 * (view.booker.matchMaking / 100), 0, 1);
  const { up, down } = noiseSides(view, i, s, c);
  const estimate = 0.06 * (1.1 - clamp(view.booker.talentEvaluation, 0, 100) / 100);
  // A paced match (D207) is worked at PACED_STAMINA times the stamina.
  const stamina = estimatedStamina(x, y) * (i.paced ? PACED_STAMINA : 1);
  const overrun = Math.max(0, i.minutes - stamina);
  const work = (i.kind === 'loop' ? WORK_SPREAD : WORK_SPREAD_BIG) + OVERRUN_SPREAD * overrun;
  // His heat estimate is B̂^E, and B̂'s error (§1.6: 0.08 × (1.1 − MatchMaking/100)) grows with the feud's exponent E,
  // so a built-up feud (usually the main event) is the one he's least sure of; through HEAT_MULT it moves the match.
  const pair = view.pairs.get(pairKey(x.id, y.id));
  const heatErr = pair ? (c.HEAT_MULT_EXP * pair.exponent * 0.08 * (1.1 - clamp(view.booker.matchMaking, 0, 100) / 100)) / pair.estBase : 0;
  const low = starsFrom(M * (1 - Z80 * Math.hypot(down, estimate, work, heatErr)), c), high = starsFrom(M * (1 + Z80 * Math.hypot(up, estimate, work, heatErr)), c);
  const recommended = recommendedMinutes(x, y, i.label, c);
  const ideal = tOpt(i.label);
  const length = i.minutes > stamina + 2 ? 'long' : i.minutes < ideal * 0.6 ? 'short' : 'ok';
  const minutes = view.nightRules ? nightRange(i.minutes, { ...(i.bout?.stip === 'falls' ? { falls: true } : {}), ...(i.bout?.finish === 'draw' ? { draw: true } : {}) }) : null;
  return { stars: { low, mid, high }, recommended, stamina, ideal, atRecommended: starsFrom(expectedM(view, x, y, i, recommended, c), c), length, ...(minutes ? { minutes } : {}) };
}

/** One of the pair's bookings this week, with its forecast stars. */
export interface PairBooking {
  readonly stars: number;
  readonly finish: FinishType;
  readonly blowoff: boolean;
  readonly townId: string;
}

export interface HeatForecast {
  /** The booker's estimate of the heat now and after this week. */
  readonly now: number;
  readonly after: number;
  /** A blowoff ends the feud this week. */
  readonly ends: boolean;
  /** The feud runs past MAX_RUN weeks this week without a blowoff: heat drains each extra week. */
  readonly stale: boolean;
}

/**
 * The feud's heat after the week, by the engine's own weekly update (§3.2) run on the booker's estimate of the heat
 * and the forecast stars of every booking the pair has this week (one per loop night, plus the big show).
 * Announcer Framing is unknown to the booker and taken as average. Under the promo rules (D211) `promo` is the week's
 * promo term on the pair (in place of [segment]) and the self pushes that show the rival up. `repeats` is the week's
 * count from `townWeek` (I475): finishes its towns saw last time, charged after the update as the week charges them. The
 * booker's own reads leave it at none, as they always have, so his picks don't change.
 */
export function heatForecast(view: BookerView, a: string, b: string, bookings: readonly PairBooking[], segment: boolean, c: Constants, speaker?: string, promo?: { readonly term: number; readonly showUp: number }, repeats = 0): HeatForecast | null {
  const pair = view.pairs.get(pairKey(a, b));
  if (!pair) return null;
  const r = heatWeek(
    { heat: { base: pair.estBase, exponent: pair.exponent }, program: pair.program, storyAngleWeeksLeft: 0, ...(pair.lastLoopStars !== undefined ? { lastLoopStars: pair.lastLoopStars } : {}) },
    view.calendar.week,
    bookings.length || segment ? { matches: bookings.map((m) => ({ stars: m.stars, finish: m.finish, blowoff: m.blowoff, townId: m.townId })), segment, ...(segment && talkOf(view, speaker) !== undefined ? { speaker: talkOf(view, speaker) } : {}), ...(promo ? { promoTerm: promo.term, ...(promo.showUp ? { showUp: promo.showUp } : {}) } : {}) } : null,
    { longTermPlanning: view.booker.longTermPlanning, framing: 50 },
    c,
  );
  return { now: pair.estHeat, after: heatValue(pair.estBase, repeats && !r.blowoff ? Math.max(0, r.heat.exponent - REPEAT_BEAT * repeats) : r.heat.exponent), ends: r.blowoff, stale: r.stale };
}

/** The booker's estimate of a promo speaker's Talk (D164), if the speaker is on his roster. */
const talkOf = (view: BookerView, id: string | undefined): number | undefined => (id === undefined ? undefined : view.roster.find((r) => r.id === id)?.est.storytelling);

/** A feud's freshness now (D126 F5): building, ready to end, peaking near its limit, or going stale past it. */
export type Freshness = 'building' | 'ready' | 'peaking' | 'stale';
export function freshness(weeks: number, c: Constants): Freshness {
  if (weeks > c.MAX_RUN) return 'stale';
  if (weeks >= c.MAX_RUN - 1) return 'peaking';
  if (weeks >= c.BLOWOFF_MIN_WEEKS) return 'ready';
  return 'building';
}

/** One week of a feud's projected path (D130). */
export interface HeatPathWeek {
  readonly week: number;
  /** Completed weeks by the end of this week, if it's booked every week. */
  readonly built: number;
  /** The booker's projected heat going into this week (what a blowoff this week pays off) and after it. */
  readonly heatIn: number;
  readonly heat: number;
  /** A big show (or the tentpole) this week, where it could be blown off once it's built enough. */
  readonly big: boolean;
  readonly canEnd: boolean;
  /** It drains heat this week, if it isn't paid off here. */
  readonly stale: boolean;
  /** It was past MAX_RUN before this week: a payoff here comes after its peak. What a show's reading asks (I501). */
  readonly staleIn: boolean;
}

/**
 * A feud's path to `toWeek` (D130), if it keeps being booked: one bout a loop night at `stars`, with a dirty finish (the
 * booker's usual way of keeping a feud going), by the engine's weekly heat update on the booker's estimates. Read-only.
 * `opening` is the story a feud that hasn't run yet will open on (I529); a running feud's own is read from it. Last Word
 * is sold with promos between them, which the booker books every week.
 */
export function heatPath(view: BookerView, a: string, b: string, fromWeek: number, toWeek: number, stars: number, c: Constants, nightsOf: (week: number) => number, opening?: ProgramPremise): HeatPathWeek[] {
  const pair = view.pairs.get(pairKey(a, b));
  if (!pair || !pair.program) return [];
  let rel = { heat: { base: pair.estBase, exponent: pair.exponent }, program: pair.program, storyAngleWeeksLeft: 0 };
  // The weeknight matches behind it, one more each week it's booked (I410): the heat week doesn't count them.
  let met = pair.program.loopMeetings ?? 0;
  const out: HeatPathWeek[] = [];
  for (let wk = fromWeek; wk <= toWeek; wk++) {
    const cal = calendarWeek(wk, view.saturdays);
    const n = Math.max(1, nightsOf(wk)), segment = (rel.program?.premise ?? opening)?.kind === 'lastWord';
    const r = heatWeek(rel, wk, { matches: Array.from({ length: n }, (_, k) => ({ stars, finish: 'dirty' as const, blowoff: false, townId: `town-${k}` })), segment }, { longTermPlanning: view.booker.longTermPlanning, framing: 50 }, c, opening);
    const built = (r.program?.weeks ?? (rel.program?.weeks ?? 0) + 1);
    out.push({ week: wk, built, heatIn: heatValue(pair.estBase, rel.heat.exponent), heat: heatValue(pair.estBase, r.heat.exponent), big: cal.isBigShowWeek, canEnd: cal.isBigShowWeek && blowoffReady(rel.program && { ...rel.program, loopMeetings: met }, view.repeatRules, c), stale: r.stale, staleIn: (rel.program?.weeks ?? 0) > c.MAX_RUN });
    met++;
    rel = { heat: r.heat, program: r.program ?? rel.program, storyAngleWeeksLeft: 0 };
  }
  return out;
}

/** One week of a feud script (D134 M2): the finish its bout gets each night, whether it's the blowoff, and how it's rated. */
export interface ScriptedWeek {
  readonly week: number;
  /** Nights the bout runs this week: the loop nights, or 1 for a big show's blowoff. */
  readonly nights: number;
  readonly finish: FinishType;
  readonly blowoff: boolean;
  /** The booker's stars for the bout. */
  readonly stars: number;
}

/**
 * A feud's heat through a script (D134 M2), week by week: like `heatPath`, but each week with the script's own finish,
 * and a blowoff where the script ends it (the engine's weekly heat update on the booker's estimates). A pairing with no
 * running feud starts one in its first scripted week. The path stops after the blowoff, or at the first week the script
 * skips (the feud ends apart). Read-only: it draws nothing.
 */
export function scriptedHeatPath(view: BookerView, a: string, b: string, weeks: readonly ScriptedWeek[], c: Constants): HeatPathWeek[] {
  const pair = view.pairs.get(pairKey(a, b));
  if (!pair) return [];
  let rel = { heat: { base: pair.estBase, exponent: pair.exponent }, program: pair.program ?? null, storyAngleWeeksLeft: 0 };
  let met = pair.program?.loopMeetings ?? 0;
  const out: HeatPathWeek[] = [];
  let prev: number | null = null;
  for (const w of [...weeks].sort((x, y) => x.week - y.week)) {
    if (prev !== null && w.week !== prev + 1) break;
    prev = w.week;
    const cal = calendarWeek(w.week, view.saturdays);
    const n = Math.max(1, w.nights);
    const r = heatWeek(rel, w.week, { matches: Array.from({ length: n }, (_, k) => ({ stars: w.stars, finish: w.finish, blowoff: w.blowoff && k === n - 1, townId: `town-${k}` })), segment: false }, { longTermPlanning: view.booker.longTermPlanning, framing: 50 }, c);
    const built = r.program?.weeks ?? (rel.program?.weeks ?? 0) + 1;
    out.push({ week: w.week, built, heatIn: heatValue(pair.estBase, rel.heat.exponent), heat: heatValue(pair.estBase, r.heat.exponent), big: cal.isBigShowWeek, canEnd: cal.isBigShowWeek && blowoffReady(rel.program && { ...rel.program, loopMeetings: met }, view.repeatRules, c), stale: r.stale, staleIn: (rel.program?.weeks ?? 0) > c.MAX_RUN });
    met++;
    if (w.blowoff) break;
    rel = { heat: r.heat, program: r.program ?? rel.program, storyAngleWeeksLeft: 0 };
  }
  return out;
}
