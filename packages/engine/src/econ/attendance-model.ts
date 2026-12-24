import type { Constants } from '@payoff/constants';
import { pairKey } from '../rel/relationships';
import type { AttendanceContext, AttendanceResult, FrozenWeek } from '../sim/hooks';
import type { NightPlan } from '../sim/calendar';
import type { CardKind } from '../model/types';
import { ADVERTISED_MATCHES, attendanceAt, demand, fans, matchAppeal, promoSpendDollars, showAppeal } from './draw';
import { alignMult, fHype } from '../match/quality';
import { promotionPlan, reputationDemand, trust } from './event';
import { RETURN_APPEAL, stipAppealMult } from '../sim/stipulation';
import { attractionLift, withAttraction } from '../sim/attraction';
import { tvAppealMult } from '../sim/tv';
import { nightPrice } from '../sim/admission';

// Signed people, except gate (cents). One change at a time, against the same draw and capacity.
export type HouseCause = 'heat' | 'sides' | 'settled' | 'returns' | 'special' | 'closer' | 'price';
export type HouseEffects = Partial<Record<HouseCause | 'gate', number>>;
export interface HouseRead extends AttendanceContext { readonly compare?: number | null }
type BillCause = Exclude<HouseCause, 'closer' | 'price'>;
/** The matches that moved the crowd the way their reason did, by their place on the card, the one that moved it most first (I491). */
export type HouseSource = Partial<Record<BillCause, number[]>>;
type Bill = { rows: Partial<Record<BillCause, number[]>>; /** The bill with one match's reason taken away and the others left as they were. */ without?: (cause: BillCause, match: number) => number[] };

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
  return billOf(ctx);
}

function billOf(ctx: CardInputs, compare?: Bill): number[] {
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
    const settled = 1 - (rel?.settled ?? 0), special = stipAppealMult(m, frozen.stipFresh, frozen.finishes, ctx.cardKind);
    const returns = 1 + RETURN_APPEAL * ((wi.returnFade ?? 0) + (wj.returnFade ?? 0));
    const sides = alignMult(face.grades.face.value * (face.turnShare ?? 1), heel.grades.heel.value * (heel.turnShare ?? 1), same);
    const television = frozen.tv ? tvAppealMult(frozen.tv, i, j, ctx.townId, ctx.tentpole === true) : 1;
    const appeal = matchAppeal({
      draw: frozen.draw,
      label: ctx.labels[k]!,
      heat: rel?.heat ?? 1,
      starPowerI: wi.starPower,
      starPowerJ: wj.starPower,
      alignMult: sides,
      fHype: fHype(ctx.shares[k]!.hype, n, rel?.storyAngle ?? false),
    }, c);
    const actual = settled * special * returns * television * appeal;
    if (compare) {
      // Keep the original order until after removing the factor. A different match can enter the top three.
      const rows = compare.rows;
      (rows.sides ??= [])[k] = actual / sides;
      if (rel?.heat && rel.heat !== 1) (rows.heat ??= [])[k] = actual / Math.pow(rel.heat, c.HEAT_APPEAL_EXP);
      // A tuned career can withhold the entire draw, so division cannot recover it.
      if (settled !== 1) (rows.settled ??= [])[k] = special * returns * television * appeal;
      if (special !== 1) (rows.special ??= [])[k] = actual / special;
      if (returns !== 1) (rows.returns ??= [])[k] = actual / returns;
    }
    return actual;
  });
  if (compare) {
    const visitor = lifted.some(x => x > 0), one = Object.fromEntries(Object.entries(compare.rows).map(([cause, row]) => [cause, [...row]]));
    compare.without = (cause, match) => {
      const row = appeals.map((a, k) => (k === match ? one[cause]?.[k] ?? a : a));
      return visitor ? withAttraction(row, lifted) : row;
    };
    for (const row of Object.values(compare.rows)) {
      for (let k = 0; k < n; k++) row[k] ??= appeals[k]!;
      if (visitor) row.splice(0, n, ...withAttraction(row, lifted));
    }
  }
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
export function attendanceModel(ctx: HouseRead): AttendanceResult & { effects?: HouseEffects; by?: HouseSource } {
  const c = ctx.constants;
  const { frozen } = ctx;
  const bill: Bill | undefined = ctx.compare === undefined ? undefined : { rows: {} };
  const inputs = {
    matchAppeals: billOf({ ...ctx, townId: ctx.town.id, tentpole: ctx.night.cardKind === 'tentpole', cardKind: ctx.night.cardKind }, bill),
    prestige: frozen.prestige,
    ownerPromotion: frozen.staff.owner.grades.promotion,
    promoSpend: nightPromoSpend(frozen, ctx.night, c),
    buzz: ctx.town.buzz,
    extraShows: ctx.extraShows,
    trust: trust(ctx.town.reputation),
  };
  const appeal = showAppeal(inputs, c);
  const price = nightPrice(frozen, ctx.night), count = fans(ctx.town.population, ctx.town.popularity, c);
  const rep = reputationDemand(ctx.town.reputation, c), closer = 1 + (ctx.crowdLift ?? 0), air = 1 + (ctx.airLift ?? 0);
  const base = demand(count, appeal, price / 100, c, rep), d = base * closer;
  const z = ctx.rng.normal(), paid = (wanted: number) => attendanceAt(wanted, ctx.town.capacity, z);
  const attendance = paid(d * air);
  const result = { attendance, appeal, demand: d * air, ...(ctx.airLift === undefined ? {} : { at: (lift: number) => paid(d * (1 + lift)) }) };
  if (!bill) return result;
  const effects: HouseEffects = {}, by: HouseSource = {};
  const keep = (cause: HouseCause, other: number) => {
    const delta = attendance - other;
    if (delta && Math.abs(delta) * 20 >= attendance) effects[cause] = delta;
  };
  for (const cause of Object.keys(bill.rows) as BillCause[]) {
    const other = showAppeal({ ...inputs, matchAppeals: bill.rows[cause]! }, c);
    keep(cause, paid(demand(count, other, price / 100, c, rep) * closer * air));
    const delta = effects[cause];
    if (delta === undefined) continue;
    const moved = ctx.card.map((_, k) => ({ k, by: Math.sign(delta) * (appeal - showAppeal({ ...inputs, matchAppeals: bill.without!(cause, k) }, c)) }));
    const behind = moved.filter(x => x.by > 1e-9 * Math.max(1, appeal)).sort((x, y) => y.by - x.by).map(x => x.k);
    if (behind.length) by[cause] = behind;
  }
  if (closer !== 1) keep('closer', paid(base * air));
  if (ctx.compare != null && ctx.compare !== price) {
    const other = paid(demand(count, appeal, ctx.compare / 100, c, rep) * closer * air);
    keep('price', other);
    if (effects.price !== undefined) effects.gate = attendance * price - other * ctx.compare;
  }
  return { ...result, effects, ...(Object.keys(by).length ? { by } : {}) };
}
