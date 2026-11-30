/**
 * The booker's read of how much a card draws (D125 E2 card level, finished with D125 E1): the show appeal formula's
 * card term (§5.2: the top three advertised match appeals, from slot, heat, Star Power, alignment and hype), fed the
 * booker's own estimates. Everything else in a show's appeal (Prestige, promotion, buzz, the price) is the same for any
 * card the same week, so two cards compare by this alone: demand scales with appeal^0.8 (§5.3). It reads the booker's
 * view only and draws nothing, so the simulation is unchanged.
 */
import type { Constants } from '@payoff/constants';
import type { Card } from '../model/types';
import { ADVERTISED_MATCHES, matchAppeal } from '../econ/draw';
import { alignMult, fHype } from '../match/quality';
import { defaultAllocation } from '../match/allocation';
import { positionLabel } from '../sim/card';
import { pairKey } from '../rel/relationships';
import type { BookerView } from './view';

/** The exponent on appeal in demand (§5.3). */
const DEMAND_APPEAL_EXP = 0.8;

/**
 * A card's draw by the booker's estimates: the sum of its three most appealing matches' appeal (§5.2). Matches are in
 * card order, opener first; a wrestler the booker doesn't have on his roster adds nothing.
 */
export function cardDrawEstimate(view: BookerView, card: Card, c: Constants): number {
  const n = card.matches.length;
  if (n === 0) return 0;
  const labels = card.matches.map((_, i) => positionLabel(i, n));
  const shares = card.allocation ?? defaultAllocation(labels, c);
  const byId = new Map(view.roster.map((r) => [r.id, r]));
  const appeals = card.matches.map((m, k) => {
    const wi = byId.get(m.wrestlers[0]), wj = byId.get(m.wrestlers[1]);
    if (!wi || !wj) return 0;
    const pair = view.pairs.get(pairKey(m.wrestlers[0], m.wrestlers[1]));
    const same = wi.alignment === wj.alignment;
    const face = wi.alignment === 'face' ? wi : wj, heel = wi.alignment === 'heel' ? wi : wj;
    return matchAppeal({
      label: labels[k]!,
      heat: pair?.estHeat ?? 1,
      starPowerI: wi.starPower,
      starPowerJ: wj.starPower,
      alignMult: alignMult(face.est.face * (face.turnShare ?? 1), heel.est.heel * (heel.turnShare ?? 1), same),
      fHype: fHype(shares[k]!.hype, n, false),
    }, c);
  });
  return [...appeals].sort((a, b) => b - a).slice(0, ADVERTISED_MATCHES).reduce((a, b) => a + b, 0);
}

/**
 * How much more (above 1) or less (below 1) a card should draw than another the same week, by the booker's estimates:
 * (draw ÷ base draw)^0.8. Multiplies a crowd forecast made for cards like the base one. 1 when either has no draw.
 */
export function drawFactor(view: BookerView, card: Card, base: Card, c: Constants): number {
  const a = cardDrawEstimate(view, card, c), b = cardDrawEstimate(view, base, c);
  return a > 0 && b > 0 ? Math.pow(a / b, DEMAND_APPEAL_EXP) : 1;
}
