/** Q82. These changes exist only while running sim air --study. */
import type { Constants } from '@payoff/constants';
import {
  AIR, PICK, airWorth, bookerAir, pairKey, sizeAt,
  type AirChoice, type AirOffer, type AirRead, type AirReason, type AirShow, type OfferContext, type World,
} from '@payoff/engine';
import type { AirRow } from './air-harness';

export const TRIALS = ['heat', 'once', 'rest', 'lasting'] as const;
export type Trial = typeof TRIALS[number];
type Night = Pick<AirShow, 'week' | 'day' | 'townId'>;
const KEEP = 52;

export function eligibleSale(trial: Trial, heat: number, week: number, show: Night, last?: Night & { aired: number }): boolean {
  if (trial === 'heat') return heat >= AIR.SHIFT.HEAT.MID;
  if (trial === 'rest') return last?.aired !== week - 1;
  if (trial === 'once' && last) return show.week !== last.week || show.day !== last.day || show.townId !== last.townId;
  return true;
}

/** An offer can reach only this week or next. Last week's pitch is the only possible duplicate. */
export function studyMenu(trial: Trial, ctx: OfferContext, offers: readonly AirOffer[]): readonly AirOffer[] {
  const prev = ctx.tv.episodes.at(-1);
  const last = prev?.offer?.show && !prev.offer.missing ? { ...prev.offer.show, aired: prev.week } : undefined;
  return offers.flatMap((offer) => {
    if (!offer.show) return [offer];
    const options = offer.options.filter(({ names: [a, b] }) => eligibleSale(trial,
      ctx.view.pairs.get(pairKey(a!, b!))?.estHeat ?? 1, ctx.calendar.week, offer.show!, last));
    return options.length ? [{ ...offer, options }] : [];
  });
}

export interface Credit { readonly id: string; readonly week: number; readonly gain: number }

/** Refund only the decay of the protected tranche, never a loss in the ring or a departure. */
export function keepPower(w: World, credits: readonly Credit[], c: Constants): World {
  const protectedById = new Map<string, number>();
  for (const { id, week, gain } of credits) {
    if (gain > 0 && w.week >= week && w.week < week + KEEP && w.promotion?.roster.includes(id)) {
      protectedById.set(id, (protectedById.get(id) ?? 0) + gain);
    }
  }
  if (!protectedById.size) return w;
  const wrestlers = { ...w.wrestlers };
  for (const [id, gain] of protectedById) {
    const x = wrestlers[id]!;
    const refund = Math.min(gain, x.starPower / (1 - c.WALK_DECAY)) * c.WALK_DECAY;
    wrestlers[id] = { ...x, starPower: x.starPower + refund };
  }
  return { ...w, wrestlers };
}

/** A point normally lasts (1-d)/d point-weeks. Holding it adds KEEP point-weeks.
 * Value just the upside, integrating over the same normal mark as the original offer. */
export function longerWorth(read: AirRead, c: Constants): number {
  let sum = 0, weights = 0;
  for (let k = -50; k <= 50; k++) {
    const z = k / 10, weight = Math.exp(-z * z / 2);
    sum += weight * Math.max(0, sizeAt('power', read.mean + z * read.spread));
    weights += weight;
  }
  return sum / weights * PICK.WORTH.power * KEEP * c.WALK_DECAY / (1 - c.WALK_DECAY);
}

/** Preserve the booker's station rule and first-option policy. */
export function studyProposal(trial: Trial, ctx: OfferContext, offers: readonly AirOffer[]): AirChoice {
  const { choice, why } = bookerAir(ctx, offers);
  if (trial !== 'lasting' || why.kind === 'station') return choice;
  const top = offers.map((offer) => {
    const option = offer.options[0]!;
    return { reason: offer.reason, option: option.id, worth: airWorth(ctx, offer, option)
      + (offer.reason === 'star' ? longerWorth(option.read, ctx.constants) : 0) };
  }).reduce((a, b) => b.worth > a.worth ? b : a);
  return { reason: top.reason, option: top.option };
}

export function studyStats(rows: readonly AirRow[]): { counts: boolean; weeks: number; wins: Record<AirReason, number> }[] {
  const both = rows.filter((r) => r.plan === 'reader' || r.plan === 'booker');
  return [true, false].map((counts) => {
    const wins = { audience: 0, feud: 0, show: 0, town: 0, star: 0 };
    const shows = both.flatMap((r) => r.shows.filter((s) => s.counts === counts));
    for (const s of shows) wins[s.best]++;
    return { counts, weeks: shows.length, wins };
  });
}
