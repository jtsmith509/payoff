import type { Constants } from '@payoff/constants';
import { pairKey } from '../rel/relationships';
import type { AttendanceContext, AttendanceResult, FrozenWeek } from '../sim/hooks';
import type { NightPlan } from '../sim/calendar';
import type { CardKind } from '../model/types';
import { ADVERTISED_MATCHES, attendanceAt, attendanceFrom, demand, fans, matchAppeal, promoSpendDollars, showAppeal } from './draw';
import { alignMult, fHype } from '../match/quality';
import { promotionPlan, reputationDemand, trust } from './event';
import { RETURN_APPEAL, stipAppealMult } from '../sim/stipulation';
import { attractionLift, withAttraction } from '../sim/attraction';
import { tvAppealMult } from '../sim/tv';
import { nightPrice } from '../sim/admission';

type CardInputs = Pick<AttendanceContext, 'constants' | 'frozen' | 'card' | 'labels' | 'shares'> & {
  /** Tonight's town, for a Special Attraction's market (D164 step 5); absent: only a circuit-wide attraction lifts. */
  readonly townId?: string;
  /** The December tentpole tonight: the Television Bids' memory of what the air gave away applies (I278). */
  readonly tentpole?: boolean;
  /** Tonight's card (D207): under the finishes rules falls lifts only a big show's draw. Absent: a big show. */
  readonly cardKind?: CardKind;
};

/** Each match's appeal on tonight's card (spec §5.2), from the week's frozen heat, Star Power, alignment and hype, and any stipulation or return (D150). */
export function cardAppeals(ctx: CardInputs): number[] {
  const c = ctx.constants;
  const { frozen, card } = ctx;
  const n = card.length;
  // A Special Attraction (D164 step 5): one lift per show, on the most appealing match he's in.
  const lifted = card.map((m) => Math.max(0, ...m.wrestlers.map((id) => attractionLift(frozen.wrestlers[id]?.attraction, frozen.calendar.week, ctx.townId))));
  const appeals = card.map((m, k) => {
    const [i, j] = m.wrestlers;
    const wi = frozen.wrestlers[i], wj = frozen.wrestlers[j];
    if (!wi || !wj) throw new Error(`attendanceModel: ${m.id}: no frozen state for ${wi ? j : i}`);
    const rel = frozen.relationships.get(pairKey(i, j));
    const same = wi.alignment === wj.alignment;
    const face = wi.alignment === 'face' ? wi : wj, heel = wi.alignment === 'heel' ? wi : wj;
    // A stipulation (faded by how recently it ran) and a wrestler's return from being away lift the match's draw (D150).
    // Television (D166): his recognition in this town, and the pairing's recent episodes.
    // A settled rematch (D187): the crowd has seen how it ends, until something reopens it.
    const lift = (1 - (rel?.settled ?? 0)) * stipAppealMult(m, frozen.stipFresh, frozen.finishes, ctx.cardKind) * (1 + RETURN_APPEAL * ((wi.returnFade ?? 0) + (wj.returnFade ?? 0))) * (frozen.tv ? tvAppealMult(frozen.tv, i, j, ctx.townId, ctx.tentpole === true) : 1);
    return lift * matchAppeal({
      draw: frozen.draw,
      label: ctx.labels[k]!,
      heat: rel?.heat ?? 1,
      starPowerI: wi.starPower,
      starPowerJ: wj.starPower,
      alignMult: alignMult(face.grades.face.value * (face.turnShare ?? 1), heel.grades.heel.value * (heel.turnShare ?? 1), same),
      fHype: fHype(ctx.shares[k]!.hype, n, rel?.storyAngle ?? false),
    }, c);
  });
  return lifted.some((x) => x > 0) ? withAttraction(appeals, lifted) : appeals;
}

/** The advertised matches: the three highest-appeal matches, by card index (ties to the later slot) [override O44]. */
export function advertisedIndices(appeals: readonly number[]): number[] {
  return appeals.map((a, k) => ({ a, k })).sort((x, y) => y.a - x.a || y.k - x.k).slice(0, ADVERTISED_MATCHES).map((x) => x.k);
}

/** Promotion selling tonight's show, in dollars: the weekly dial's spend, plus the event budget's night share at the tentpole [override O103]. */
export function nightPromoSpend(frozen: FrozenWeek, night: NightPlan, c: Constants): number {
  const dial = promoSpendDollars(frozen.dials.promotion, c);
  const ev = frozen.eventBudget;
  if (night.cardKind !== 'tentpole' || !ev || ev.year !== frozen.calendar.year) return dial;
  return dial + promotionPlan(ev.promotion / 100, c).night;
}

/**
 * The draw for one show (spec §5.2–5.3) from the week's frozen inputs: heat,
 * Star Power, alignment, hype, Prestige, promotion, the town's buzz, popularity
 * and reputation, and the ticket price. Draws one normal from the `draw` stream.
 */
export function attendanceModel(ctx: AttendanceContext): AttendanceResult {
  const c = ctx.constants;
  const { frozen } = ctx;
  const appeal = showAppeal({
    matchAppeals: cardAppeals({ ...ctx, townId: ctx.town.id, tentpole: ctx.night.cardKind === 'tentpole', cardKind: ctx.night.cardKind }),
    prestige: frozen.prestige,
    ownerPromotion: frozen.staff.owner.grades.promotion,
    promoSpend: nightPromoSpend(frozen, ctx.night, c),
    buzz: ctx.town.buzz,
    extraShows: ctx.extraShows,
    trust: trust(ctx.town.reputation),
  }, c);
  // The promo ends (D218): a closing promo's lift waiting in the town comes in with tonight's crowd.
  const d = demand(fans(ctx.town.population, ctx.town.popularity, c), appeal, nightPrice(frozen, ctx.night) / 100, c, reputationDemand(ctx.town.reputation, c)) * (1 + (ctx.crowdLift ?? 0));
  if (ctx.airLift === undefined) return { attendance: attendanceFrom(d, ctx.town.capacity, ctx.rng), appeal, demand: d };
  // Broadcasts (I439): the same night's luck with and without each, so what one sold is the difference.
  const z = ctx.rng.normal(), at = (lift: number) => attendanceAt(d * (1 + lift), ctx.town.capacity, z);
  return { attendance: at(ctx.airLift), appeal, demand: d * (1 + ctx.airLift), at };
}
