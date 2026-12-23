/**
 * The booking philosophy in words (D158, docs/STYLE-PLAN.md step 3): what each choice is called, what it does in one
 * line, and what the promotion's paper says about it. Pure: no DOM or storage.
 */
import { thisWeek } from './ideas';
import { letterBand, smartFactor, type FeatureStyle, type FinishType, type RosterStyle, type StyleChoice, type TownTaste } from '@payoff/engine';

export interface StyleWords {
  /** "Feud-first" */
  readonly name: string;
  /** What the booker does differently, in one line. */
  readonly what: string;
  /** The line under the promotion's name on its paper; none for the default. */
  readonly poster: string | null;
}

export const FEATURE_WORDS: Readonly<Record<FeatureStyle, StyleWords>> = {
  balanced: { name: 'Booker’s choice', what: '', poster: null },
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
  if (level === 'easy') return pct === 0 ? ' The office reads it as about the same draw as his usual card this week.' : ` The office reads it as ${Math.abs(pct)}% ${pct > 0 ? 'more' : 'less'} draw than his usual card this week.`;
  return Math.abs(k - 1) < 0.03 ? ' The office reads it as about the same draw as his usual card this week.' : ` The office reads it as a little ${k > 1 ? 'more' : 'less'} draw than his usual card this week.`;
}

// ---- a crowd's taste (D158, the style plan's step 4) ----------------------------------------------------------------

/** Nights the promotion has to run in a town before Normal reads its crowd's grade. */
export const TASTE_READ_NIGHTS = 4;

export type Taste = 'smart' | 'mark' | 'ordinary';
/** A town's crowd by its Smart grade: smart above 55, mark-leaning below 45, otherwise ordinary (and without a grade). */
export function tasteOf(smart: number | undefined): Taste {
  return smart === undefined || Math.abs(smart - 50) < 5 ? 'ordinary' : smart > 50 ? 'smart' : 'mark';
}

const NUM = ['no', 'a', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight'];
/** "a dirty finish", "two dirty finishes and a DQ": a show's screwy finishes in words (clean ones left out). */
export function finishWords(finishes: readonly FinishType[]): string {
  const n = (f: FinishType) => finishes.filter((x) => x === f).length;
  const part = (k: number, one: string, many: string) => (k === 0 ? null : k === 1 ? `${NUM[1]} ${one}` : `${NUM[k] ?? k} ${many}`);
  const parts = [part(n('dirty'), 'dirty finish', 'dirty finishes'), part(n('dq'), 'DQ', 'DQs'), part(n('draw'), 'draw', 'draws')].filter((x): x is string => x !== null);
  return parts.length <= 1 ? parts.join('') : `${parts.slice(0, -1).join(', ')} and ${parts.at(-1)}`;
}

/** A buzz cost as the share it takes off the town's demand through the buzz multiplier: 1 − exp(−cost). */
const houseOff = (cost: number) => `${(100 * (1 - Math.exp(-cost))).toFixed(1)}%`;

export interface TasteNight {
  readonly town: string;
  readonly smart: number;
  /** The card's name as the desk says it: "Loop", "Saturday". */
  readonly card: string;
  /** The card's screwy finishes (clean ones left out). */
  readonly finishes: readonly FinishType[];
  /** What they cost the town's buzz with its taste, and what they'd cost an ordinary town (both positive). */
  readonly cost: number;
  readonly plain: number;
  /** What the town loves and hates, in a career where that settles how it takes a cheap finish (I418). */
  readonly taste?: TownTaste;
}

/**
 * What the booker says about a town whose crowd has a taste and gets a screwy finish this week (D183: judgment in a
 * character's voice): a mark-leaning town will wait, a smart one wants a decision. Short enough to join several towns in
 * one note. Null for an ordinary crowd or a clean card. Normal says it only once the town is read (`crowdHeard`).
 */
type House = { attendance: number; capacity: number };
export function crowdSay(town: string, smart: number | undefined, finishes: readonly FinishType[],
  seed = 0, week = 0, last?: House, prior?: House): string | null {
  const taste = tasteOf(smart);
  if (taste === 'ordinary' || !finishes.length) return null;
  const finish = finishes[0] === 'dq' ? 'a DQ' : finishes[0] === 'draw' ? 'a draw' : 'a dirty finish';
  const say = (lines: string) => thisWeek(lines, seed, week).replace(/\b[TF]\b/g, t => t === 'T' ? town : finish);
  if (last && last.capacity > 0 && last.attendance >= last.capacity)
    return say("We filled the hall in T.|We sold the last seat in T.|We filled every seat in T.|No empty seats in T.|We sold out in T.|We packed T last time.|They bought every seat in T.|A full house in T.|No room left in T last time.");
  if (taste === 'mark') return finishes.length > 1
    ? say("We get some leeway in T.|I'd risk those finishes in T.|T can wait for a fall.|They'll stand for more in T.|I'd take my chances in T.|We get room to work in T.|We can stretch a point in T.|T will put up with plenty.|I'd risk a little trouble in T.")
    : say("They'll take F in T.|I'd risk F in T.|We can get by with F in T.|T can live with F.|I'd try F in T.|I'd let T see F.|There's room for F in T.|We can sell T F.|T won't mind F much.");
  const down = last && prior && last.attendance < prior.attendance;
  return say((down ? "They've had enough in T." : "They want a decision in T.") +
    "|I'd give T a fall.|They like it straight in T.|Watch that finish in T.|Give them a square deal in T.|I don't like that for T.|Give T a clear winner.|I'd keep it honest in T.|Play it straight in T.");
}

/**
 * Whether the booker speaks for a town at this level: Normal only once the promotion has run there TASTE_READ_NIGHTS
 * times, and Hard too where every world deals its towns their own tastes (I418).
 */
export const crowdHeard = (level: 'easy' | 'standard' | 'hard', nightsThere: number, dealt = false) => (level !== 'standard' && !(dealt && level === 'hard')) || nightsThere >= TASTE_READ_NIGHTS;
/** The half of a town's taste that settles how it takes a cheap finish: "loves a wrestling match". */
const finishTaste = (t: TownTaste) => (t.love === 'wrestling' ? 'loves a wrestling match' : t.hate === 'fight' ? 'hates a fight' : t.love === 'fight' ? 'loves a fight' : 'hates a wrestling match');

/**
 * The figures behind the booker's note, for the Crowd forecast details (D183: mechanics on demand), by level (the style
 * plan's step 4): Easy the grade and what the finishes do to the town's demand against an ordinary town; Normal a word,
 * once the town is read; Hard nothing (his note is all he gives). Demand, not attendance (I245): the card's draw, the
 * town's popularity and a sellout all move the house as well.
 */
export function crowdLine(n: TasteNight, level: 'easy' | 'standard' | 'hard', nightsThere: number): string | null {
  const taste = tasteOf(n.smart);
  if (taste === 'ordinary' || !n.finishes.length || level === 'hard' || !crowdHeard(level, nightsThere)) return null;
  const on = `${finishWords(n.finishes)} on the ${n.card === 'Loop' ? 'loop' : n.card} card`;
  if (level === 'easy') return `${n.town} (${n.taste ? finishTaste(n.taste) : `Smart ${Math.round(n.smart)}, ${taste === 'smart' ? 'smart' : 'mark-leaning'}`}): ${on} ${n.finishes.length === 1 ? 'lowers' : 'lower'} demand there by about ${houseOff(n.cost)}, against ${houseOff(n.plain)} in an ordinary town.`;
  return `${taste === 'smart' ? `${n.town} wants a decisive finish` : `${n.town} forgives a screwy finish`}: ${on} will cost ${taste === 'smart' ? 'more' : 'less'} there than in an ordinary town.`;
}

/** The venue card's Crowd field, by level: Easy the grade and its scale, Normal a letter band once read, Hard the booker's words. */
export function crowdField(smart: number | undefined, level: 'easy' | 'standard' | 'hard', nightsThere: number): string {
  const taste = tasteOf(smart), g = smart ?? 50;
  if (level === 'easy') return taste === 'ordinary' ? `Smart ${Math.round(g)}: an ordinary crowd` : `Smart ${Math.round(g)}: a screwy finish costs ${smartFactor(g).toFixed(1).replace(/\.0$/, '')}× here`;
  if (level === 'standard') {
    if (nightsThere < TASTE_READ_NIGHTS) return `Not read yet (${Math.min(nightsThere, TASTE_READ_NIGHTS)} of ${TASTE_READ_NIGHTS} nights)`;
    return `Smart ${letterBand(g)}${taste === 'smart' ? ' · wants results' : taste === 'mark' ? ' · forgives a screwy finish' : ''}`;
  }
  return taste === 'smart' ? 'Knows its wrestling and wants results.' : taste === 'mark' ? 'Comes for the show; forgives a screwy finish.' : 'Takes the cards as they come.';
}
