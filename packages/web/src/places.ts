/**
 * The world cards' authored words (D161 second slice, `docs/PROFILES-PLAN.md`): the promotion's "Known for", the
 * sandbox's own company, and the Harbor Circuit's five buildings, each with the one detail a fan would remember and a
 * line for its stop on the route. Display data only: nothing simulated reads it, and nothing here draws from a game
 * stream. Lines are grounded in what the game knows (the building's size, its town, its night); none claims a crowd
 * rewards something the simulation doesn't model. Pure, tested directly.
 */
import { HARBOR_CITY_PROFILE, type PromotionProfile } from '@payoff/engine';

/** A building's card: the detail to remember, a short passage, and its stop's line on the circuit's itinerary. */
export interface Building { detail: string; passage: string; stop: string }

/** The Harbor Circuit's five buildings, by their stable town IDs (the names and streets are `VENUES` in bill.ts). */
export const BUILDINGS: Readonly<Record<string, Building>> = Object.freeze({
  'T-A': {
    detail: 'The marquee over Water Street, and a balcony that hangs over the ring.',
    passage: 'The city put it up as a war memorial and built it big enough for prizefights. The promotion runs its loop card here on Mondays and moves to Saturday for the big shows and the Classic, when the marquee carries the main event and the line for the booth runs down the block.',
    stop: 'The city\'s big building: the loop card on Mondays, and Saturday when a big show comes to town.',
  },
  'T-B': {
    detail: 'A drill floor under a steel truss, between two crenellated towers.',
    passage: 'The Guard drills here the rest of the week. On wrestling nights the folding chairs go down on the boards in rows, the ring goes up under the truss, and the sound carries to the rafters.',
    stop: 'The mill town\'s armory on Tuesdays, the circuit\'s second-biggest room.',
  },
  'T-C': {
    detail: 'A Quonset roof, and the letter board out front still advertising Sunday skating.',
    passage: 'A war-surplus hut on Route 9 by the fairgrounds, with a plank front built on. Roller skating fills it on the off nights; on Wednesdays the rink rail comes down and the ring goes in the middle of the floor.',
    stop: 'Wednesday night out on Route 9, past the fairgrounds.',
  },
  'T-D': {
    detail: 'A low ceiling, and the post\'s flag on its pole by the walk.',
    passage: 'The veterans\' post rents its hall out on Thursdays. The ceiling is low enough that a man on the top rope can nearly touch it, the ringside rows are close, and the bar in the back room stays open until the main event.',
    stop: 'Thursday in the veterans\' hall at Main and Third.',
  },
  'T-E': {
    detail: 'A wood stove in the corner, and benches instead of seats.',
    passage: 'A timber hall out on County Road 4, the smallest room on the circuit. Farm families drive in on Friday nights, the stove is lit from October on, and six hundred makes it a full house.',
    stop: 'Friday at the end of the road: the circuit\'s smallest room.',
  },
});

/** A town's building card; a town off the Harbor Circuit gets a plain one from its size. */
export function buildingOf(townId: string | undefined, town: string, capacity: number): Building {
  const b = townId ? BUILDINGS[townId] : undefined;
  if (b) return b;
  return {
    detail: capacity >= 2500 ? 'A big municipal floor.' : capacity >= 1200 ? 'A mid-sized auditorium.' : 'A small hall.',
    passage: `${town}'s auditorium, rented by the night.`,
    stop: `${town}, rented by the night.`,
  };
}

/** What a promotion is known for, in two lines (D161), and whether it has a past. */
export interface CompanyCard { profile: PromotionProfile; knownFor: [string, string]; founded: number; history: string; newCompany: boolean }

/**
 * The promotion's card: Harbor City Wrestling's 1946 history in every scenario that inherits it, and in a from-scratch
 * sandbox the company opened that run (D161): founded the year it opened, no past, the same circuit and buildings.
 */
export function companyOf(profile: PromotionProfile, opened: { year: number; name: string } | null): CompanyCard {
  if (!opened) {
    return {
      profile, founded: profile.founded, history: profile.history, newCompany: false,
      knownFor: profile === HARBOR_CITY_PROFILE || profile.shortName === HARBOR_CITY_PROFILE.shortName
        ? [`${profile.bookingIdentity}.`, 'The same fans sit ringside every week and remember who cheated whom.']
        : [`${profile.bookingIdentity}.`, profile.tagline],
    };
  }
  return {
    profile, founded: opened.year, newCompany: true,
    history: `${opened.name} opened in ${opened.year} with a roster it drafted itself, five halls on ${profile.circuitName} and no past to lean on. Whatever it becomes, it becomes here.`,
    knownFor: ['Nothing yet: a new company has no reputation.', 'The office\'s booking will decide what the fans come to expect.'],
  };
}
