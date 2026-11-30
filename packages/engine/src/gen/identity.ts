import type { Promotion } from '../model/types';
import { STANDARD_LOOP } from './towns';

/**
 * A promotion's identity (D128 H1): what the company is known for and which nights matter to it. Descriptive only:
 * nothing in the simulation reads it. `Promotion.name` stays the source of the company's name; the profile adds the
 * rest. The circuit and the December tentpole get display names here, while the schedule and scoring keep their own
 * identifiers ("tentpole", the town IDs).
 */
export interface PromotionProfile {
  /** Initials, for the masthead and newspaper shorthand. */
  readonly shortName: string;
  readonly founded: number;
  /** The home town, by town ID. */
  readonly homeTownId: string;
  /** One line under the name. */
  readonly tagline: string;
  /** A short history for the takeover. */
  readonly history: string;
  /** What the promotion's booking is known for. */
  readonly bookingIdentity: string;
  /** The brand colours, as a named preset. */
  readonly brand: BrandPreset;
  /** The loop's display name. */
  readonly circuitName: string;
  /** The December tentpole's display name. */
  readonly tentpoleName: string;
}

export interface BrandPreset {
  readonly id: string;
  /** e.g. "navy and oxblood" */
  readonly label: string;
  readonly primary: string;
  readonly secondary: string;
}

/** The authored profile for the standard loop's promotion, Harbor City Wrestling (D128 H1). */
export const HARBOR_CITY_PROFILE: PromotionProfile = Object.freeze({
  shortName: 'HCW',
  founded: 1946,
  homeTownId: STANDARD_LOOP[0]!.id,
  tagline: 'Promoting wrestling on the Harbor Circuit since 1946.',
  history: 'HCW made its name on weeknight cards in five towns. In the smaller halls, the same fans sit ringside every week and remember who cheated whom. Harbor City gets the big Saturday cards, and the Lamplight Classic is where the promotion settles its biggest score of the year.',
  bookingIdentity: 'Long-running grudges and big Saturday rematches',
  brand: Object.freeze({ id: 'harbor', label: 'navy and oxblood', primary: '#1f3a5f', secondary: '#7a2430' }),
  circuitName: 'the Harbor Circuit',
  tentpoleName: 'Harbor City Lamplight Classic',
});

/** A promotion's profile; a world made before profiles existed gets the standard loop's (D128: older saves). */
export function promotionProfile(p: Pick<Promotion, 'profile'> | null | undefined): PromotionProfile {
  const pr = p?.profile ?? HARBOR_CITY_PROFILE;
  // The tentpole was the "Winter Classic" until I146; a world saved before then reads with the new name.
  return pr.tentpoleName === 'Harbor City Winter Classic' ? { ...pr, tentpoleName: HARBOR_CITY_PROFILE.tentpoleName, history: pr.history.replace('the Winter Classic', 'the Lamplight Classic') } : pr;
}
