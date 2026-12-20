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

export const HOME_TOWN = STANDARD_LOOP[0]!.name;
export const HOME_PROMOTION = `${HOME_TOWN} Wrestling`;

function labels(town: string, shortName: string, circuitName: string) {
  return {
    shortName, circuitName,
    tagline: `Promoting wrestling on ${circuitName} since 1946.`,
    history: `${shortName} made its name on weeknight cards in five towns. In the smaller halls, the same fans sit ringside every week and remember who cheated whom. ${town} gets the big Saturday cards, and the Lamplight Classic is where the promotion settles its biggest score of the year.`,
    tentpoleName: `${town} Lamplight Classic`,
  };
}

/** Keep the profile identifier and colour preset stable for earlier worlds (D128, I383). */
export const HARBOR_CITY_PROFILE: PromotionProfile = Object.freeze({
  ...labels(HOME_TOWN, 'PQW', 'the Tidewater Circuit'),
  founded: 1946,
  homeTownId: STANDARD_LOOP[0]!.id,
  bookingIdentity: 'Long-running grudges and big Saturday rematches',
  brand: Object.freeze({ id: 'harbor', label: 'navy and oxblood', primary: '#1f3a5f', secondary: '#7a2430' }),
});

const old = labels('Harbor City', 'HCW', 'the Harbor Circuit');
const fields = Object.keys(old) as (keyof typeof old)[];

/** Replace only authored defaults, including the Winter Classic from before I146. */
export function promotionProfile(p: Pick<Promotion, 'profile'> | null | undefined): PromotionProfile {
  const pr = p?.profile ?? HARBOR_CITY_PROFILE;
  if (pr === HARBOR_CITY_PROFILE) return pr;
  const changed: Partial<typeof old> = {};
  for (const key of fields) if (pr[key] === old[key]) changed[key] = HARBOR_CITY_PROFILE[key];
  if (pr.tentpoleName === 'Harbor City Winter Classic') {
    changed.tentpoleName = HARBOR_CITY_PROFILE.tentpoleName;
    if ([old.history, HARBOR_CITY_PROFILE.history].some(h => pr.history === h.replace('the Lamplight Classic', 'the Winter Classic'))) {
      changed.history = HARBOR_CITY_PROFILE.history;
    }
  }
  return Object.keys(changed).length ? { ...pr, ...changed } : pr;
}
