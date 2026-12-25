/** Which of the office's cards suits whom, and how they're dealt (I496). The cards themselves: `office-card-list.ts`. */
export { CARDS } from './office-card-list';
import { CARDS } from './office-card-list';

/** What the office knows of a wrestler on the day a card is dealt. Null for a grade it hasn't formed. */
export interface CardFacts {
  name: string;
  side: 'face' | 'heel' | null;
  masked: boolean;
  age: number;
  matches: number;
  weightLb: number;
  heightIn: number;
  talk: number | null;
  look: number | null;
}

const ANIMAL = /\b(Cobra|Wolf|Jackal|Cougar|Stallion|Mustang|Bull|Bear|Lion|Tiger|Panther|Hawk|Eagle|Condor|Scorpion|Spider|Viper|Hornet|Fox|Badger|Gorilla|Rhino|Shark|Falcon|Python|Hyena|Vulture|Raven|Ram|Wasp|Buffalo|Leopard|Coyote)\b/;
/** The page's letters: a C- starts at 40 and a B at two thirds of 100. */
const C_MINUS = 40, B = 200 / 3;
const RULES = {
  anybody: () => true,
  cheered: (p: CardFacts) => p.side === 'face',
  booed: (p: CardFacts) => p.side === 'heel',
  maskedCheered: (p: CardFacts) => p.masked && p.side === 'face',
  maskedBooed: (p: CardFacts) => p.masked && p.side === 'heel',
  animal: (p: CardFacts) => !p.masked && ANIMAL.test(p.name),
  young: (p: CardFacts) => p.age < 27,
  older: (p: CardFacts) => p.age >= 38,
  newcomer: (p: CardFacts) => p.matches < 250,
  fifteenYears: (p: CardFacts) => p.age >= 34 && p.matches >= 1500,
  twentyYears: (p: CardFacts) => p.age >= 37 && p.matches >= 1500,
  heavy: (p: CardFacts) => p.weightLb > 260,
  light: (p: CardFacts) => p.weightLb < 190,
  tall: (p: CardFacts) => p.heightIn > 76,
  quiet: (p: CardFacts) => p.talk !== null && p.talk < C_MINUS,
  talker: (p: CardFacts) => p.talk !== null && p.talk >= B,
  handsome: (p: CardFacts) => p.look !== null && p.look >= B,
};
const SIDED = new Set<string>(['cheered', 'booed', 'maskedCheered', 'maskedBooed']);
export type Card = { readonly fits: keyof typeof RULES; readonly text: string } | { readonly called: string; readonly text: string };

/** Whether a card is true of a wrestler: a fact, or a word in the billed name. */
export function cardFits(card: Card, p: CardFacts): boolean {
  if ('fits' in card) return RULES[card.fits](p);
  return new RegExp(`(^|["“ ])${card.called.replace("'", "['’]")}(?![a-z])`).test(p.name);
}
/** Whether a card on file still suits its owner. Only a turn can end one. Nobody has a side while unsigned. */
export const cardHolds = (card: Card, p: CardFacts): boolean =>
  !('fits' in card) || !SIDED.has(card.fits) || p.side === null || cardFits(card, p);

/** In a saved file the cards are numbered from here, after the whole lives. */
export const CARD_AT = 1000;

/**
 * Deal each person at most one card from a pack, the first that fits. An earlier card moves along when that finds one
 * for somebody else, so as many people as possible hold a true card.
 */
export function dealCards(people: readonly CardFacts[], pack: readonly number[]): (number | undefined)[] {
  const owner = new Map<number, number>();
  const place = (who: number, tried: Set<number>): boolean => {
    for (const i of pack) {
      if (tried.has(i) || !cardFits(CARDS[i]!, people[who]!)) continue;
      tried.add(i);
      const held = owner.get(i);
      if (held !== undefined && !place(held, tried)) continue;
      owner.set(i, who);
      return true;
    }
    return false;
  };
  people.forEach((_, who) => place(who, new Set()));
  const dealt = people.map((): number | undefined => undefined);
  for (const [i, who] of owner) dealt[who] = i;
  return dealt;
}
