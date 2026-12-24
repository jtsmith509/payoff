/**
 * The booker's read of how much a card draws (D125 E2 card level, finished with D125 E1): the show appeal formula's
 * card term (§5.2: the top three advertised match appeals, from slot, heat, Star Power, alignment and hype), fed the
 * booker's own estimates. Everything else in a show's appeal (Prestige, promotion, buzz, the price) is the same for any
 * card the same week, so two cards compare by this alone: demand scales with appeal^0.8 (§5.3). It reads the booker's
 * view only and draws nothing, so the simulation is unchanged.
 */
import type { Constants } from '@payoff/constants';
import type { Card, StipulationKind } from '../model/types';
import { ADVERTISED_MATCHES, matchAppeal } from '../econ/draw';
import { alignMult, fHype } from '../match/quality';
import { defaultAllocation } from '../match/allocation';
import { positionLabel, type PositionLabel } from '../sim/card';
import { pairKey } from '../rel/relationships';
import type { BookerView } from './view';
import { ATTRACTION_APPEAL, withAttraction } from '../sim/attraction';
import { stipAppealMult } from '../sim/stipulation';

/** The exponent on appeal in demand (§5.3). */
const DEMAND_APPEAL_EXP = 0.8;

/**
 * A card's draw by the booker's estimates: the sum of its three most appealing matches' appeal (§5.2). Matches are in
 * card order, opener first; a wrestler the booker doesn't have on his roster adds nothing. `types` counts each match's
 * type as the sale does (I501); the booker's own comparisons are by who's on the card, and leave it out.
 */
export function cardDrawEstimate(view: BookerView, card: Card, c: Constants, types = false): number {
  const n = card.matches.length;
  if (n === 0) return 0;
  const labels = card.matches.map((_, i) => positionLabel(i, n));
  const shares = card.allocation ?? defaultAllocation(labels, c);
  const raw = card.matches.map((m, k) => (types ? stipAppealMult(m, view.stipFresh, view.finishes, card.kind) : 1) * boutAppeal(view, m.wrestlers, labels[k]!, fHype(shares[k]!.hype, n, view.pairs.get(pairKey(m.wrestlers[0], m.wrestlers[1]))?.storyAngle === true), c));
  // A Special Attraction (D164 step 5): one lift per card, on its most appealing match with one.
  const lifted = card.matches.map((m) => attractionLiftIn(view, m.wrestlers));
  const appeals = lifted.some((x) => x > 0) ? withAttraction(raw, lifted) : raw;
  return [...appeals].sort((a, b) => b - a).slice(0, ADVERTISED_MATCHES).reduce((a, b) => a + b, 0);
}

/**
 * One bout's appeal by the booker's estimates (§5.2): its slot, the pair's heat, both wrestlers' Star Power, the
 * face-heel pull and the hype term. `heat` overrides the pair's current heat (a projection, e.g. the heat going in to a
 * show weeks away). 0 for a wrestler the booker doesn't have on his roster.
 */
export function boutDrawEstimate(view: BookerView, wrestlers: readonly [string, string], label: PositionLabel, hype: number, c: Constants, heat?: number): number {
  const v = boutAppeal(view, wrestlers, label, hype, c, heat);
  return v * (1 + attractionLiftIn(view, wrestlers));
}

/** Whether a bout has a Special Attraction the booker can advertise circuit-wide this week (D164 step 5). */
/** The lift an attraction in the bout gives it, by the booker's view (D192): the larger of the two, 0 without one. */
export function attractionLiftIn(view: BookerView, wrestlers: readonly string[]): number {
  let lift = 0;
  for (const r of view.roster) if (wrestlers.includes(r.id) && r.attraction !== undefined && !r.attraction.market) lift = Math.max(lift, r.attraction.appeal ?? ATTRACTION_APPEAL);
  return lift;
}
export function hasAttraction(view: BookerView, wrestlers: readonly string[]): boolean {
  return view.roster.some((r) => wrestlers.includes(r.id) && r.attraction !== undefined && !r.attraction.market);
}

function boutAppeal(view: BookerView, wrestlers: readonly [string, string], label: PositionLabel, hype: number, c: Constants, heat?: number): number {
  const byId = new Map(view.roster.map((r) => [r.id, r]));
  const wi = byId.get(wrestlers[0]), wj = byId.get(wrestlers[1]);
  if (!wi || !wj) return 0;
  const pair = view.pairs.get(pairKey(wrestlers[0], wrestlers[1]));
  const same = wi.alignment === wj.alignment;
  const face = wi.alignment === 'face' ? wi : wj, heel = wi.alignment === 'heel' ? wi : wj;
  // A settled rematch draws less while it lasts (D187).
  return (1 - (pair?.settledCost ?? 0)) * matchAppeal({
    draw: view.draw,
    label,
    heat: heat ?? pair?.estHeat ?? 1,
    starPowerI: wi.starPower,
    starPowerJ: wj.starPower,
    alignMult: alignMult(face.est.face * (face.turnShare ?? 1), heel.est.heel * (heel.turnShare ?? 1), same),
    fHype: hype,
  }, c);
}

/**
 * How much more (above 1) or less (below 1) a card should draw than another the same week, by the booker's estimates:
 * (draw ÷ base draw)^0.8. Multiplies a crowd forecast made for cards like the base one. 1 when either has no draw.
 * `types` counts both cards' match types.
 */
export function drawFactor(view: BookerView, card: Card, base: Card, c: Constants, types = false): number {
  const a = cardDrawEstimate(view, card, c, types), b = cardDrawEstimate(view, base, c, types);
  return a > 0 && b > 0 ? Math.pow(a / b, DEMAND_APPEAL_EXP) : 1;
}

/**
 * What a match type on one bout adds to the whole house (I501; 0.1 = +10%), against the same card with that bout plain.
 * A type lifts its own match's appeal, one of the three that sell a night, so the house gains a good deal less.
 */
export function matchTypeLift(view: BookerView, card: Card, bout: number, type: StipulationKind | null, c: Constants): number {
  const as = (k: StipulationKind | null): Card => ({ ...card, matches: card.matches.map((m, i) => { if (i !== bout) return m; const { stip: _s, falls: _f, ...plain } = m; return k ? { ...plain, stip: k } : plain; }) });
  return drawFactor(view, as(type), as(null), c, true) - 1;
}
