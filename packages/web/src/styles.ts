/**
 * The booking philosophy in words (D158, docs/STYLE-PLAN.md step 3): what each choice is called, what it does in one
 * line, and what the promotion's paper says about it. Pure: no DOM or storage.
 */
import type { FeatureStyle, RosterStyle, StyleChoice } from '@payoff/engine';

export interface StyleWords {
  /** "Feud-first" */
  readonly name: string;
  /** What the booker does differently, in one line. */
  readonly what: string;
  /** The line under the promotion's name on its paper; none for the default. */
  readonly poster: string | null;
}

export const FEATURE_WORDS: Readonly<Record<FeatureStyle, StyleWords>> = {
  balanced: { name: 'Balanced', what: 'The booker books on his own judgment, with no thumb on the scale.', poster: null },
  ring: { name: 'Ring-first', what: 'In a close call the featured spot goes to the pair who should have the best match.', poster: 'Scientific wrestling at its finest' },
  feud: { name: 'Feud-first', what: 'In a close call a running feud gets the main event and the microphone, and a hot one can run another week before its blowoff.', poster: 'Every grudge settled in the ring' },
  attraction: { name: 'Attraction-led', what: 'In a close call Saturday\'s top of the bill goes to the biggest name, against someone who can carry the match.', poster: 'See the stars in person' },
};

export const ROSTER_WORDS: Readonly<Record<RosterStyle, StyleWords>> = {
  mixed: { name: 'Mixed roster', what: 'Newcomers and veterans are booked and hired on their merits.', poster: null },
  veteran: { name: 'Veteran-led', what: 'Proven hands get the close calls on the card, and the office hires experience.', poster: 'Proven hands in every bout' },
  develop: { name: 'Develop prospects', what: 'One promising newcomer gets a regular spot on the undercard, against a veteran where one fits, and the office hires young.', poster: 'The stars of tomorrow, tonight' },
};

/** The order New Game lists the choices in: the default first. */
export const FEATURE_ORDER: readonly FeatureStyle[] = ['balanced', 'ring', 'feud', 'attraction'];
export const ROSTER_ORDER: readonly RosterStyle[] = ['mixed', 'veteran', 'develop'];

/** The philosophy in a few words: "Feud-first", "Ring-first · Develop prospects", "Balanced". */
export function styleLabel(s: StyleChoice): string {
  const parts = [s.featureStyle !== 'balanced' ? FEATURE_WORDS[s.featureStyle].name : null, s.rosterStyle !== 'mixed' ? ROSTER_WORDS[s.rosterStyle].name : null].filter((x): x is string => x !== null);
  return parts.length ? parts.join(' · ') : 'Balanced';
}

/** The philosophy as a sentence: "Feud-first, with a mixed roster." */
export function styleSentence(s: StyleChoice): string {
  const roster = s.rosterStyle === 'mixed' ? 'a mixed roster' : s.rosterStyle === 'veteran' ? 'a veteran-led roster' : 'a roster built on developing prospects';
  return `${FEATURE_WORDS[s.featureStyle].name}, with ${roster}.`;
}

/** The line on the promotion's paper (a bill's slogan), or null when it books Balanced with a mixed roster. */
export function posterSlogan(s: StyleChoice): string | null {
  const parts = [FEATURE_WORDS[s.featureStyle].poster, ROSTER_WORDS[s.rosterStyle].poster].filter((x): x is string => x !== null);
  return parts.length ? parts.join(' · ') : null;
}

/**
 * How the booker's style moved a card's draw, by level (the style plan's step 3): Easy the office's figure against his
 * usual card, Normal a word, Hard nothing (his line stands alone). `k` is the styled card's draw over the usual card's.
 */
export function styleDrawText(k: number, level: 'easy' | 'standard' | 'hard'): string {
  if (level === 'hard') return '';
  const pct = Math.round((k - 1) * 100);
  if (level === 'easy') return pct === 0 ? ' The office reads it as about the same draw as his usual card.' : ` The office reads it as ${Math.abs(pct)}% ${pct > 0 ? 'more' : 'less'} draw than his usual card.`;
  return Math.abs(k - 1) < 0.03 ? ' The office reads it as about the same draw as his usual card.' : ` The office reads it as a little ${k > 1 ? 'more' : 'less'} draw than his usual card.`;
}
