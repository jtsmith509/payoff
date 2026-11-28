import { pairKey } from '../rel/relationships';
import type { AttendanceContext, AttendanceResult } from '../sim/hooks';
import { attendanceFrom, demand, fans, matchAppeal, promoSpendDollars, showAppeal } from './draw';
import { alignMult, fHype } from '../match/quality';

/**
 * The draw for one show (spec §5.2–5.3) from the week's frozen inputs: heat,
 * Star Power, alignment, hype, Prestige, promotion, the town's buzz and
 * popularity, and the ticket price. Draws one normal from the `draw` stream.
 */
export function attendanceModel(ctx: AttendanceContext): AttendanceResult {
  const c = ctx.constants;
  const { frozen, card } = ctx;
  const n = card.length;
  const appeals = card.map((m, k) => {
    const [i, j] = m.wrestlers;
    const wi = frozen.wrestlers[i], wj = frozen.wrestlers[j];
    if (!wi || !wj) throw new Error(`attendanceModel: ${m.id}: no frozen state for ${wi ? j : i}`);
    const rel = frozen.relationships.get(pairKey(i, j));
    const same = wi.alignment === wj.alignment;
    const face = wi.alignment === 'face' ? wi : wj, heel = wi.alignment === 'heel' ? wi : wj;
    return matchAppeal({
      label: ctx.labels[k]!,
      heat: rel?.heat ?? 1,
      starPowerI: wi.starPower,
      starPowerJ: wj.starPower,
      alignMult: alignMult(face.grades.face.value, heel.grades.heel.value, same),
      fHype: fHype(ctx.shares[k]!.hype, n, rel?.storyAngle ?? false),
    }, c);
  });
  const appeal = showAppeal({
    matchAppeals: appeals,
    prestige: frozen.prestige,
    ownerPromotion: frozen.staff.owner.grades.promotion,
    promoSpend: promoSpendDollars(frozen.dials.promotion, c),
    buzz: ctx.town.buzz,
    extraShows: ctx.extraShows,
  }, c);
  const d = demand(fans(ctx.town.population, ctx.town.popularity, c), appeal, frozen.ticketPrice / 100, c);
  return { attendance: attendanceFrom(d, ctx.town.capacity, ctx.rng), appeal, demand: d };
}
