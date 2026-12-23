/**
 * The world cards' authored words (D161 second slice, `docs/PROFILES-PLAN.md`): the promotion's "Known for", the
 * sandbox's own company, and the Tidewater Circuit's five buildings, each with the one detail a fan would remember and a
 * line for its stop on the route. Display data only: nothing simulated reads it, and nothing here draws from a game
 * stream. Lines are grounded in what the game knows (the building's size, its town, its night); none claims a crowd
 * rewards something the simulation doesn't model. Pure, tested directly.
 */
import { HARBOR_CITY_PROFILE, type PromotionProfile } from '@payoff/engine';

/** A building's card: the detail to remember, a short passage, and its stop's line on the circuit's itinerary. */
export interface Building { detail: string; passage: string; stop: string; backstage?: string }

/** Keep the town on the route when it isn't part of the building's name. */
export const townPrefix = (town: string, venue: string): string => venue.includes(town) ? '' : `${town} · `;

/** The Tidewater Circuit's five buildings, by their stable town IDs (the names and streets are `VENUES` in bill.ts). */
export const BUILDINGS: Readonly<Record<string, Building>> = Object.freeze({
  'T-A': {
    detail: "Home office and war memorial, with its marquee hung over Water Street.",
    stop: "Home office, Mondays and big Saturdays.",
    passage: "Built as a war memorial sized for prizefights, the hall hosts civic speeches on quiet nights. The crew has to wheel out the choir risers and the oak lectern before the ring posts go down. The balcony hangs right out over the ring, and its front row looks straight down onto the canvas. Harbor salt drifts through the high vents, and a tugboat's low horn carries inside whenever the street doors open.",
    backstage: "The freight lift sticks halfway up whenever two trunks ride together. Send the ring canvas first, and haul each wrestler's bag up the back stair instead. Prop the gate with the wooden doorstop.",
  },
  'T-B': {
    detail: "Two red brick castle towers and a stone arch over the doors.",
    stop: "Tuesdays on the National Guard drill floor.",
    passage: "The National Guard drills here all week. Every Tuesday afternoon, the crew wheels the folding cots and supply crates into the side bay and lays heavy mats beneath the ring posts to spare the wooden drill floor. Folding chairs line up in straight rows under the high steel truss. From the back seats, a wrestler looks small under all that ironwork. The air smells of floor wax and gun oil, and every dropped chair rings off the rafters.",
    backstage: "The armory sergeant locks the main doors at eleven sharp, finished or not. Start stripping the canvas the minute the final bell rings, or our gear sleeps on the drill floor till morning.",
  },
  'T-C': {
    detail: "A half-round wartime hut, its letter board still advertising Sunday skating.",
    stop: "Wednesdays at the Route 9 roller rink.",
    passage: "Built from war surplus, the room runs as a roller rink six nights a week. Each Wednesday, the crew unbolts the rink rail and wheels the skate racks against the curved metal wall so the ring can take the center. From the back seats, you smell old skate leather and hot popcorn butter. Whenever a freight truck rolls past on Route 9, the metal ceiling hums right along with the bell.",
    backstage: "Keep the rink rail bolts in the coffee tin behind the organ booth. Lose one and the owner bills us for a fresh panel before Thursday's skaters arrive.",
  },
  'T-D': {
    detail: "The veterans' low hall, its flag on a pole by the walk.",
    stop: "Thursdays at the veterans' post on Main.",
    passage: "The veterans' post built this room for lodge meetings, dances, and weekly bingo. Before bell time, the steward folds the card tables and stows the bingo cage behind the coat rack so the ring fits. The ceiling sits low, and the ringside rows press close against the apron. In the cheap seats you smell draft beer and cigars from the back room, and hear the steady clink of glasses.",
    backstage: "The hanging ceiling lamps drop too low over the ring. Every Thursday the crew has to loop each brass chain over an iron hook so a wrestler never takes a bulb to the skull.",
  },
  'T-E': {
    detail: "Plain boards and a chimney, standing in the fields off County Road 4.",
    stop: "Fridays, the smallest room on the circuit.",
    passage: "Farmers built this timber hall for county suppers and seed meetings. Each Friday, the crew hauls out the long supper tables and clears the grain scales to squeeze our ring into the middle. Everyone sits on wooden benches instead of chairs. From the back bench, you hear the floorboards groan under every step. The room smells of dry pine and chimney soot, and of hickory smoke once the corner stove is lit in October.",
    backstage: "There is no dressing room, only the pantry. Every Friday the crew hangs a canvas sheet over the doorway and shifts the flour bin so a wrestler has room to lace up.",
  },
});

/** A town's building card; a town off the Tidewater Circuit gets a plain one from its size. */
export function buildingOf(townId: string | undefined, town: string, capacity: number): Building {
  const b = townId ? BUILDINGS[townId] : undefined;
  if (b) return b;
  return {
    detail: capacity >= 2500 ? 'A big municipal floor.' : capacity >= 1200 ? 'A mid-sized auditorium.' : 'A small hall.',
    passage: `${town}'s auditorium, rented by the night.`,
    stop: '',
  };
}

/** What a promotion is known for, in two lines (D161), and whether it has a past. */
export interface CompanyCard { profile: PromotionProfile; knownFor: [string, string]; founded: number; history: string; newCompany: boolean }

/**
 * The promotion's card: Port Quinlan Wrestling's 1946 history in every scenario that inherits it, and in a from-scratch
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
