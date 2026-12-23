/**
 * Towns with tastes in words (I418): how a town feels about you, what it loves and hates, and what the booker says about
 * the town he's winning over. Pure: no DOM or storage.
 */
import type { Constants } from '@payoff/constants';
import { TASTE_OF, boutAxes, boutTaste, fans, leaningFor, rankOf, type BookerView, type Leaning, type MatchBooking, type Taste, type TastePair, type Town, type TownTaste, type WeekCards } from '@payoff/engine';
import type { Difficulty } from './save';
import { TASTE_READ_NIGHTS } from './styles';

// ---- how a town feels about you ----------------------------------------------

export type TownMood = 'Cold' | 'Cool' | 'Fair' | 'Warm' | 'Hot';
/** Popularity at which a town turns Hot: the page's idea of a town won over. */
export const TOWN_HOT = 65;
/** Weeks back the page looks to say a town is warming or cooling, and the points that take. */
export const MOOD_WEEKS = 8;
const MOOD_MOVE = 2;

export const moodOf = (popularity: number): TownMood => (popularity < 35 ? 'Cold' : popularity < 45 ? 'Cool' : popularity < 55 ? 'Fair' : popularity < TOWN_HOT ? 'Warm' : 'Hot');

/** "Warm to you, and warming.": how a town feels and where it's going, from its popularity over the last weeks, oldest first. */
export function moodLine(popularity: number, recent: readonly number[]): string {
  const mood = moodOf(popularity), move = recent.length ? popularity - recent[0]! : 0;
  return `${mood} ${mood === 'Hot' ? 'on' : 'to'} you${move >= MOOD_MOVE ? ', and warming' : move <= -MOOD_MOVE ? ', and cooling' : ''}.`;
}

/** About how many more a night the town would send once it's Hot, held to what the hall seats. `usual`: a night there now. */
export function moreSeats(t: Pick<Town, 'popularity' | 'population' | 'capacity'>, usual: number, c: Constants): number {
  if (t.popularity >= TOWN_HOT) return 0;
  return Math.max(0, Math.round(Math.min(t.capacity, (usual * fans(t.population, TOWN_HOT, c)) / fans(t.population, t.popularity, c)) - usual));
}

// ---- what the player is told -------------------------------------------------

/** Whether a town's taste is written down at this level: always on Jobber, after four shows there on Veteran, never on Champion. */
export const tasteKnown = (level: Difficulty, shows: number): boolean => level === 'easy' || (level === 'standard' && shows >= TASTE_READ_NIGHTS);
/** Whether the player can name a town for the booker to win over. */
export const mayName = (level: Difficulty, shows: number): boolean => level === 'easy' || shows >= TASTE_READ_NIGHTS;

const THING: Readonly<Record<Taste, string>> = {
  wrestling: 'a wrestling match', fight: 'a fight', faces: 'to see a face win', heels: 'to see a heel win', stars: 'big names',
  blood: 'new blood', feud: 'a running feud', fresh: 'a fresh match', talk: 'a lot of talk', action: 'a card with little talk',
};
/** "Loves a fight. Hates a lot of talk." */
export const tasteSentence = (t: TownTaste): string => `Loves ${THING[t.love]}. Hates ${THING[t.hate]}.`;
/** A town's line on the circuit's card: its taste once known, how many shows Veteran has had there until then, nothing on Champion. */
export const tasteField = (t: TownTaste, level: Difficulty, shows: number): string | null => (tasteKnown(level, shows) ? tasteSentence(t)
  : level === 'standard' ? `Not read yet (${shows} of ${TASTE_READ_NIGHTS} nights)` : null);

// ---- the town he's winning over ------------------------------------------------

/** Why a town will like what he did, by what it loves. */
const LIKES: Readonly<Record<Taste, (town: string) => string>> = {
  wrestling: (t) => `That's a wrestling match, and ${t} wants one.`,
  fight: (t) => `That's a fight, and ${t} wants one.`,
  faces: (t) => `${t} likes to see a face win.`,
  heels: (t) => `${t} likes to see a heel win.`,
  stars: (t) => `${t} likes the big names.`,
  blood: (t) => `${t} likes new blood.`,
  feud: (t) => `That's a running feud, and ${t} likes one.`,
  fresh: (t) => `That's a fresh match, and ${t} likes one.`,
  talk: (t) => `${t} likes a lot of talk.`,
  action: (t) => `${t} wants matches.`,
};
/** Why it will, by what it hates and he kept off the card. */
const SPARED: Readonly<Record<Taste, (town: string) => string>> = {
  wrestling: (t) => `${t} hates a wrestling match, and that isn't one.`,
  fight: (t) => `${t} hates a fight, and that isn't one.`,
  faces: (t) => `${t} hates to see a face win.`,
  heels: (t) => `${t} hates to see a heel win.`,
  stars: (t) => `${t}'s had enough of the big names.`,
  blood: (t) => `${t} has no time for new blood.`,
  feud: (t) => `${t} hates a running feud, and that isn't one.`,
  fresh: (t) => `${t} hates a fresh match, and that isn't one.`,
  talk: (t) => `${t} hates a lot of it.`,
  action: (t) => `${t} hates a card without it.`,
};

/** The kind of wrestler a leaning asks for: one, several. The style words are the ones the roster shows. */
const KIND: Readonly<Record<'style' | 'side' | 'names', Readonly<Record<1 | -1, readonly [string, string]>>>> = {
  style: { 1: ['a technical wrestler', 'technical wrestlers'], [-1]: ['a brawler', 'brawlers'] },
  side: { 1: ['a face', 'faces'], [-1]: ['a heel', 'heels'] },
  names: { 1: ['a big name', 'big names'], [-1]: ['an unknown', 'unknowns'] },
};
const COUNT = ['no', 'one', 'two', 'three', 'four'];

/** How many of the kind he's short of are on the roster, as `KIND` names them. */
export function kindCount(view: Pick<BookerView, 'roster'>, taste: TownTaste, pair: 'style' | 'side' | 'names'): number {
  const sign = leaningFor(taste)[pair], stars = view.roster.map((r) => r.starPower);
  return view.roster.filter((r) => (pair === 'style' ? r.ringStyle === (sign === 1 ? 'technical' : 'brawler')
    : pair === 'side' ? r.alignment === (sign === 1 ? 'face' : 'heel') : sign! * rankOf(r.starPower, stars) >= 0.5)).length;
}

/** Whether a match gives the town what it wants on one pair of tastes. */
export function boutSuits(view: BookerView, taste: TownTaste): (m: MatchBooking, pair: TastePair) => boolean {
  const toward = leaningFor(taste);
  return (m, pair) => pair !== 'talk' && (toward[pair] ?? 0) * boutAxes(boutTaste(view, m))[pair] > 0;
}

/** The town that minds most what he did for another: one that hates it, or failing that one that loves the opposite. */
export function upsetTown(towns: readonly { readonly name: string; readonly taste: TownTaste }[], toward: Leaning, did: readonly TastePair[]): string | null {
  const against = (t: Taste, sign: 1 | -1) => did.includes(TASTE_OF[t].pair) && toward[TASTE_OF[t].pair] === sign * TASTE_OF[t].sign;
  return (towns.find((t) => against(t.taste.hate, 1)) ?? towns.find((t) => against(t.taste.love, -1)))?.name ?? null;
}

export interface WinOver {
  readonly level: Difficulty;
  readonly town: string;
  readonly taste: TownTaste;
  readonly lean: WeekCards['lean'];
  readonly name: (id: string) => string;
  /** The card he leaned, opener first, as it stands. */
  readonly bouts: readonly MatchBooking[];
  /** Whether a match gives the town what it wants on one pair (`boutSuits`). */
  readonly suits: (m: MatchBooking, pair: TastePair) => boolean;
  /** Another town that won't like it, if the player knows of one. */
  readonly upset: string | null;
  /** How many of the kind he's short of are on the roster (`kindCount`). */
  readonly have?: number;
  /** The town was named with a card already in hand. */
  readonly nextWeek?: boolean;
}

/** What the booker says about the town he's winning over: what he changed, why, who won't like it and what's missing. On Champion, what he changed and no more. */
export function winOverLine(i: WinOver): string {
  if (i.nextWeek) return `I'll start on ${i.town} next week. This week's card is yours.`;
  const love = TASTE_OF[i.taste.love].pair, hate = TASTE_OF[i.taste.hate].pair, hard = i.level === 'hard';
  const did = [love, hate].filter((p) => i.lean?.did.includes(p)), short = hard ? undefined : i.lean?.short;
  const missing = (town: string): string => {
    if (!short) return '';
    const [one, many] = KIND[short][leaningFor(i.taste)[short]!], want = short === love ? `${town} wants ${THING[i.taste.love]}` : `${town} hates ${THING[i.taste.hate]}`;
    return i.have === undefined ? `${want}, and we're short of ${many}.`
      : i.have === 0 ? `${want}, and we haven't got ${one}. Sign me one.`
        : `${want}, and we've got ${i.have === 1 ? one.replace(/^an? /, 'one ') : `${COUNT[i.have] ?? i.have} ${many}`}. Sign me another.`;
  };
  if (!did.length) return missing(i.town) || `I'm working on ${i.town}. This week's card stays as it was.`;
  const what = changeOf(i, did);
  const too = what.pair && what.pair !== 'talk' && did.includes('talk') ? `${talkOf(i).slice(0, -1)}, too.` : '';
  if (hard || !what.pair) return [what.line, too].filter(Boolean).join(' ');
  const why = what.pair === love ? LIKES[i.taste.love](i.town) : SPARED[i.taste.hate](i.town);
  return [what.line, why, too, i.upset ? `${i.upset} won't thank us.` : '', short && !did.includes(short) ? missing('It') : ''].filter(Boolean).join(' ');
}

const talkOf = (i: WinOver): string => leaningFor(i.taste).talk === 1 ? 'I\'ve put more talk on the card.' : 'I\'ve cut the talk.';

/** The change he names: the highest match on the card that gives the town its love, or keeps its hate away. The talk comes first only when it's the love and he left the main event alone. */
function changeOf(i: WinOver, did: readonly TastePair[]): { readonly line: string; readonly pair?: TastePair } {
  const top = i.bouts.length - 1;
  for (const pair of did.filter((p) => p !== 'talk')) {
    const at = i.bouts.map((m, k) => (i.lean!.bouts.includes(m.id) && i.suits(m, pair) ? k : -1)).reduce((a, b) => Math.max(a, b), -1), m = i.bouts[at];
    if (!m || (did[0] === 'talk' && at !== top)) continue;
    const [a, b] = m.wrestlers;
    if (pair === 'side') return { line: `${i.name(m.plannedWinner)} goes over ${i.name(m.plannedWinner === a ? b : a)}.`, pair };
    return { line: at === top ? `${i.name(a)} and ${i.name(b)} go on last.` : `I've put ${i.name(a)} and ${i.name(b)} on.`, pair };
  }
  return did.includes('talk') ? { line: talkOf(i), pair: 'talk' } : { line: `I've moved the card around for ${i.town}.` };
}
