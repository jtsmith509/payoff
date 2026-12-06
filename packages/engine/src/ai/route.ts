import type { Constants } from '@payoff/constants';
import type { CardKind, Meeting } from '../model/types';
import { RngStream, seedKeyedStream } from '../core/rng';
import { pairKey } from '../rel/relationships';
import { premiseWeek, type PremiseKind, type ProgramPremise } from '../rel/premise';
import { beatKind } from '../rel/towns';
import type { PositionLabel } from '../sim/card';
import { calendarWeek } from '../sim/calendar';
import { boutIdeas, protectedStarsOf, type BoutIdea } from './judgment';
import type { BookerRosterEntry, BookerView } from './view';

/**
 * How a feud develops (D182 release 1, docs/VARIETY-PLAN.md): the booker lays a feud out along one of three routes, each
 * week's beat chosen from what he would book that week.
 * - **The heel keeps escaping** (`escape`): dirty and DQ wins for the one who escapes (the heel; the big man for Cut Him
 *   Down to Size), until the other wins clean at the blowoff. After three escapes running he lets the other get one back
 *   when that's his own call, so a long build isn't one note.
 * - **The rivals trade results** (`trade`): the winner changes each week, a clean win answered by a stolen one and a
 *   stolen one by a clean one, then a clean decider.
 * - **The favourite holds on** (`hold`): the favourite wins, clean early and narrowly late, while the challenger closes
 *   the gap, until the challenger wins clean at the blowoff.
 *
 * Each week is walked forward with the weeks planned before it as the pair's meetings, so the booker's judgment
 * (`boutIdeas`: his read of the last meetings, his protected stars, Do Business) sees the story so far. A week's beat is
 * one of his two ideas, or the route's own beat when it obeys the same rules; among beats the route likes equally, his
 * recommendation wins, and the same winner and finish as the week before gives way to another the route likes about as much.
 * Pure: no world draws. The close call between two routes is decided by a keyed stream for the pair, so the same pair
 * gets the same route however it's asked for.
 */
export type FeudRoute = 'escape' | 'trade' | 'hold';
export const FEUD_ROUTES: readonly FeudRoute[] = Object.freeze(['escape', 'trade', 'hold']);
/** A beat on a laid-out week. */
export type RouteFinish = 'clean' | 'dirty' | 'dq';

/** Same side: the smaller draw at this share of the bigger one or less is a favourite and a challenger. */
export const HOLD_RATIO = 0.7;
/**
 * Under the town rules (D182 release 2), a beat's score drops this much for each week in a row past the first the pair has
 * already shown it (the same winner, clean or escaping): the planner varies it before the towns tire of it.
 */
export const TOWN_REPEAT_PENALTY = 0.35;
/** Within this share either side of a line, the call is close and the pair's keyed stream decides. */
export const ROUTE_CLOSE = 0.08;

/** Why the booker picked a route, for the page's words and the tests. */
export type RouteWhyCode =
  | 'premise_size' // Cut Him Down to Size: the big man keeps getting away with it
  | 'premise_oldGuard' // The Old Guard: the veteran makes the prospect earn it
  | 'premise_lastWord' // Last Word: two who answer each other
  | 'heel_draw' // the heel is the bigger draw: he keeps escaping
  | 'heel_gap' // the heel is the much bigger draw: he holds the face off
  | 'heel' // the heel escapes until the bigger face catches him
  | 'even' // a heel and a face this close: escape or trade, the close call
  | 'gap' // the same side, one well ahead: the favourite holds on
  | 'close'; // the same side and close: they trade

export interface RoutePick {
  readonly route: FeudRoute;
  readonly code: RouteWhyCode;
  /** The one the route is built around: who escapes, who holds on; for a trade, who wins first. */
  readonly lead: string;
  /** The other: who catches him, the challenger. */
  readonly other: string;
  /** The pair's keyed stream decided between two routes. */
  readonly close?: true;
}

/** A premise as the planner reads it: which one, and who the payoff favours. */
export interface RoutePremise {
  readonly kind: PremiseKind;
  readonly favoured: string;
}

/** One week to lay out: its card and whether it's the blowoff. */
export interface RouteWeek {
  readonly week: number;
  readonly kind: CardKind;
  readonly blowoff: boolean;
  /** The bout's place on the card; the main event unless given. */
  readonly label?: PositionLabel;
}

export interface RouteBeat {
  readonly week: number;
  readonly winner: string;
  readonly finish: RouteFinish;
  /** Which of the booker's ideas it is (0 his recommendation, 1 his other idea), or null for the route's own beat. */
  readonly idea: 0 | 1 | null;
}

/** The close call's draw for a pair, from its keyed stream (the pair in either order). */
export function routeDraw(seed: number, a: string, b: string): number {
  const [x, y] = a < b ? [a, b] : [b, a];
  const key = `${x}/${y}/route`.replace(/[^A-Za-z0-9_/.-]/g, '_');
  return new RngStream(seedKeyedStream(seed, 'ai', key)).nextFloat();
}

/**
 * The route the booker picks for a pair (D182). A premise picks its own: Cut Him Down to Size escapes (the underdog
 * surviving builds it), The Old Guard holds (the veteran making the prospect earn it), Last Word trades. Otherwise a
 * heel and a face: the heel carries it, escaping, or holding the face off when he's the much bigger draw (the face at
 * HOLD_RATIO of him or less); when the face is the bigger draw by a hair, it's a close call between escaping and
 * trading. Two on the same side hold when one is well ahead and trade when they're close. Within ROUTE_CLOSE of a line
 * the call is close, and the pair's keyed stream makes it.
 */
export function pickRoute(view: BookerView, a: string, b: string, seed: number, premise?: RoutePremise | null): RoutePick {
  const byId = new Map(view.roster.map((r) => [r.id, r] as const));
  const x = byId.get(a), y = byId.get(b);
  const other = (id: string) => (id === a ? b : a);
  if (premise) {
    const fav = premise.favoured === a || premise.favoured === b ? premise.favoured : a;
    if (premise.kind === 'size') return { route: 'escape', code: 'premise_size', lead: other(fav), other: fav };
    if (premise.kind === 'oldGuard') return { route: 'hold', code: 'premise_oldGuard', lead: other(fav), other: fav };
    return { route: 'trade', code: 'premise_lastWord', lead: fav, other: other(fav) };
  }
  if (!x || !y) return { route: 'trade', code: 'close', lead: a, other: b };
  const sp = (r: BookerRosterEntry) => Math.max(0, r.starPower);
  const [big, small] = sp(x) > sp(y) || (sp(x) === sp(y) && x.id < y.id) ? [x, y] : [y, x];
  const ratio = sp(big) > 0 ? sp(small) / sp(big) : 1;
  const draw = () => routeDraw(seed, a, b);
  if (x.alignment !== y.alignment) {
    const heel = x.alignment === 'heel' ? x : y, face = heel === x ? y : x;
    if (sp(heel) >= sp(face)) {
      // A heel well ahead holds the face off; a heel just ahead escapes; near the line, the close call.
      const escape: RoutePick = { route: 'escape', code: 'heel_draw', lead: heel.id, other: face.id };
      const hold: RoutePick = { route: 'hold', code: 'heel_gap', lead: heel.id, other: face.id };
      if (ratio <= HOLD_RATIO - ROUTE_CLOSE) return hold;
      if (ratio >= HOLD_RATIO + ROUTE_CLOSE) return escape;
      return { ...(draw() < 0.5 ? hold : escape), close: true };
    }
    if (ratio >= 1 - ROUTE_CLOSE) {
      return draw() < 0.5 ? { route: 'escape', code: 'even', lead: heel.id, other: face.id, close: true } : { route: 'trade', code: 'even', lead: face.id, other: heel.id, close: true };
    }
    return { route: 'escape', code: 'heel', lead: heel.id, other: face.id };
  }
  const hold: RoutePick = { route: 'hold', code: 'gap', lead: big.id, other: small.id };
  const trade: RoutePick = { route: 'trade', code: 'close', lead: big.id, other: small.id };
  if (ratio <= HOLD_RATIO - ROUTE_CLOSE) return hold;
  if (ratio >= HOLD_RATIO + ROUTE_CLOSE) return trade;
  return { ...(draw() < 0.5 ? hold : trade), close: true };
}

/** Who leads a route the owner picked rather than the booker: the booker's lead when it's his route, else by the route's own rule. */
export function routeLead(view: BookerView, a: string, b: string, route: FeudRoute, pick: RoutePick): { lead: string; other: string } {
  if (route === pick.route) return { lead: pick.lead, other: pick.other };
  const byId = new Map(view.roster.map((r) => [r.id, r] as const));
  const x = byId.get(a), y = byId.get(b);
  const sp = (r: BookerRosterEntry | undefined) => r?.starPower ?? 0;
  const big = sp(x) >= sp(y) ? a : b, small = big === a ? b : a;
  if (route === 'escape') {
    if (pick.code === 'premise_size') return { lead: pick.lead, other: pick.other };
    const heel = x?.alignment === 'heel' && y?.alignment !== 'heel' ? a : y?.alignment === 'heel' && x?.alignment !== 'heel' ? b : big;
    return { lead: heel, other: heel === a ? b : a };
  }
  if (route === 'hold') {
    // A premise's favoured side is the challenger: the payoff is his clean win.
    if (pick.code === 'premise_oldGuard' || pick.code === 'premise_size') return { lead: pick.lead, other: pick.other };
    // A heel and a face: the heel holds on, so the blowoff is the face's clean win, not the heel's.
    const heel = x?.alignment === 'heel' && y?.alignment !== 'heel' ? a : y?.alignment === 'heel' && x?.alignment !== 'heel' ? b : big;
    return { lead: heel, other: heel === a ? b : a };
  }
  return { lead: big, other: small };
}

/** A protected finish and a clean one: the four ways a week can go for one side. */
const FINISHES: readonly RouteFinish[] = ['clean', 'dirty', 'dq'];

/**
 * Lay a feud out along a route (D182): one beat a week. `lead` and `other` are the route's two sides (from `pickRoute`,
 * or `routeLead` for a route the owner chose). A running program carries its meetings and weeks; a new one starts at
 * the first week. Under a premise, a beat that would stall it gives way to one the route likes as much that doesn't.
 */
export function routeBeats(
  view: BookerView, a: string, b: string, route: FeudRoute, sides: { readonly lead: string; readonly other: string },
  weeks: readonly RouteWeek[], c: Constants, premise?: ProgramPremise | null,
): RouteBeat[] {
  const stars = protectedStarsOf(view);
  const byId = new Map(view.roster.map((r) => [r.id, r] as const));
  const key = pairKey(a, b);
  const pair = view.pairs.get(key);
  const sorted = [...weeks].sort((p, q) => p.week - q.week);
  const first = sorted[0]?.week ?? view.calendar.week;
  const running = pair?.program ?? null;
  const startWeek = running ? running.startWeek : first;
  const builtBefore = running ? running.weeks : 0;
  const recent: Meeting[] = [...(pair?.recent ?? [])];
  const vs = (w: string) => (w === a ? b : a);
  const { lead, other } = sides;
  const builds = sorted.filter((w) => !w.blowoff).length;
  let prem = premise ?? null;
  const out: RouteBeat[] = [];
  let k = 0;
  const towns = view.townMemory === true;
  const escapesSoFar = () => { let n = 0; for (let j = recent.length - 1; j >= 0; j--) { const m = recent[j]!; if (m.winner !== lead || (m.finish !== 'dirty' && m.finish !== 'dq')) break; n++; } return n; };
  for (const w of sorted) {
    const label = w.label ?? 'main';
    const significant = w.kind !== 'loop' || label === 'main';
    const legal = (winner: string, finish: RouteFinish): boolean => {
      const loser = vs(winner);
      if (!w.blowoff && finish === 'clean' && stars.has(loser) && !stars.has(winner)) return false;
      if (significant && (byId.get(loser)?.doBusiness ?? 100) < 40 && finish !== 'dq') return false;
      return true;
    };
    const program = { startWeek, weeks: builtBefore + (w.week - first), ...(prem ? { premise: prem } : {}) };
    const pairs = new Map(view.pairs);
    pairs.set(key, { ...(pair ?? { a, b, estBase: 1, exponent: 1, estHeat: 1 }), program, recent: [...recent] } as NonNullable<ReturnType<typeof view.pairs.get>>);
    const sim: BookerView = { ...view, calendar: calendarWeek(w.week, view.saturdays), pairs };
    const ideas = boutIdeas(sim, a, b, { label, kind: w.kind, program: true, blowoff: w.blowoff }, c, stars);
    const asBeat = (i: BoutIdea, n: 0 | 1) => ({ winner: i.winner, finish: (FINISHES.includes(i.finish as RouteFinish) ? i.finish : 'dirty') as RouteFinish, idea: n as 0 | 1 | null, code: i.why.code });
    const cands: Array<{ winner: string; finish: RouteFinish; idea: 0 | 1 | null; code?: string }> = [asBeat(ideas[0], 0), asBeat(ideas[1], 1)];
    // The route's own beats, where they obey his rules.
    const own: Array<[string, RouteFinish]> = w.blowoff ? [[route === 'trade' ? cands[0]!.winner : other, 'clean']]
      : route === 'escape' ? [[lead, 'dirty'], [lead, 'dq']]
      : route === 'hold' ? [[lead, 'clean'], [lead, 'dirty'], [lead, 'dq']]
      : FINISHES.map((f) => [vs(recent.at(-1)?.winner ?? other), f] as [string, RouteFinish]);
    for (const [winner, finish] of own) if (legal(winner, finish) && !cands.some((x) => x.winner === winner && x.finish === finish)) cands.push({ winner, finish, idea: null });
    const last = out.at(-1);
    const escapes = escapesSoFar();
    // Under the town rules (D182 release 2), the loop's towns see every week's beat: a third week in a row of the same
    // winner, clean or escaping, is where the cost starts to tell (each repeat costs more than the last).
    const runOf = (winner: string, kind: 'clean' | 'escape'): number => { let n = 0; for (let j = recent.length - 1; j >= 0; j--) { const m = recent[j]!; if (m.winner !== winner || beatKind(m.finish) !== kind) break; n++; } return n; };
    const late = k >= Math.ceil(builds / 2);
    const score = (x: { winner: string; finish: RouteFinish; idea: 0 | 1 | null; code?: string }): number => {
      let s = 0;
      if (w.blowoff) s = route === 'trade' ? (x.finish === 'clean' ? 2 : 0) : x.winner === other && x.finish === 'clean' ? 2 : 0;
      else if (route === 'escape') {
        if (x.winner === lead && x.finish !== 'clean') s = 2;
        else if (x.winner === lead) s = 1;
        // After three escapes, the other gets one back when it's the booker's own call and the blowoff isn't next.
        if (x.winner === other && x.idea === 0 && x.code === 'build_turn' && x.finish !== 'clean' && escapes >= 3 && k < builds - 1) s = 2.1;
      } else if (route === 'hold') {
        if (x.winner === lead) s = 2 + ((late ? x.finish !== 'clean' : x.finish === 'clean') ? 0.25 : 0);
      } else if (x.winner !== (recent.at(-1)?.winner ?? null)) s = 2 + ((recent.at(-1)?.finish === 'clean' ? x.finish !== 'clean' : x.finish === 'clean') ? 0.25 : 0);
      if (x.idea === 0) s += 0.2; else if (x.idea === 1) s += 0.1;
      if (last && last.winner === x.winner && last.finish === x.finish) s -= 0.5;
      if (towns && !w.blowoff) s -= TOWN_REPEAT_PENALTY * Math.max(0, runOf(x.winner, beatKind(x.finish)!) - 1);
      if (prem && !w.blowoff && premiseWeek(prem, { matches: [{ winner: x.winner, finish: x.finish, blowoff: false }], segment: false }).verdict === 'stall') s -= 1;
      return s;
    };
    let best = cands[0]!, bestS = score(best);
    for (const x of cands.slice(1)) { const s = score(x); if (s > bestS + 1e-9) { best = x; bestS = s; } }
    out.push({ week: w.week, winner: best.winner, finish: best.finish, idea: best.idea });
    recent.push({ week: w.week, winner: best.winner, finish: best.finish, minutes: 15, big: w.kind !== 'loop', blowoff: w.blowoff });
    if (prem && !w.blowoff) {
      const v = premiseWeek(prem, { matches: [{ winner: best.winner, finish: best.finish, blowoff: false }], segment: false });
      prem = { ...prem, streak: v.streak };
    }
    if (!w.blowoff) k++;
  }
  return out;
}
