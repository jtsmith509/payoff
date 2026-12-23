/**
 * Towns with tastes in words (I418): how a town feels about you, what it loves and hates, and what the booker says about
 * the town he's winning over. Pure: no DOM or storage.
 */
import type { Constants } from '@payoff/constants';
import { TASTE_OF, boutAxes, boutTaste, fans, leaningFor, rankOf, tasteShare, type BookerView, type Leaning, type MatchBooking, type Taste, type TasteBout, type TastePair, type TasteShow, type Town, type TownTaste, type WeekCards } from '@payoff/engine';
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

/** What winning the town over is worth. A warm town a handful short is nearly won. */
export function moreLine(t: Pick<Town, 'popularity' | 'population' | 'capacity'>, usual: number, c: Constants): string | null {
  const more = moreSeats(t, usual, c);
  return !more ? null : more < 10 && moodOf(t.popularity) === 'Warm' ? 'You\'ve nearly won them over.' : `Win them over and about ${more.toLocaleString('en-US')} more would come out each night.`;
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
  /** The full weeks he's been at it. He explains himself in the first and every fourth, and is brief in between. */
  readonly weeks?: number;
}
/** How often he gives his reasons, and how many quiet nights a town's cheer or complaint takes to be news again. */
const AGAIN = 4;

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
  const brief = ((i.weeks ?? 0) % AGAIN) - 1;
  if (!did.length) return (brief < 0 ? missing(i.town) || `I'm working on ${i.town}. This week's card stays as it was.` : waiting(i, short)[brief]!);
  const what = changeOf(i, did);
  if (brief >= 0) return what.brief[brief]!;
  const too = what.pair && what.pair !== 'talk' && did.includes('talk') ? `${talkOf(i).slice(0, -1)}, too.` : '';
  if (hard || !what.pair) return [what.line, too].filter(Boolean).join(' ');
  const why = what.pair === love ? LIKES[i.taste.love](i.town) : SPARED[i.taste.hate](i.town);
  return [what.line, why, too, i.upset ? `${i.upset} won't thank us.` : '', short && !did.includes(short) ? missing('It') : ''].filter(Boolean).join(' ');
}

/** Three ways to say he did nothing for the town this week. */
function waiting(i: WinOver, short: 'style' | 'side' | 'names' | undefined): readonly string[] {
  const t = i.town, many = short && KIND[short][leaningFor(i.taste)[short]!][1];
  return many ? [`We're still short of ${many} for ${t}.`, `This card won't do much for ${t}. We need ${many}.`, `${t} will have to wait. We're short of ${many}.`]
    : [`I've left this week's card alone. ${t} will have to wait.`, `I didn't change anything for ${t} this week.`, `No changes for ${t} this week.`];
}

const talkOf = (i: WinOver): string => leaningFor(i.taste).talk === 1 ? 'I\'ve put more talk on the card.' : 'I\'ve cut the talk.';

/** The change he names: the highest match on the card that gives the town its love, or keeps its hate away. The talk comes first only when it's the love and he left the main event alone. */
function changeOf(i: WinOver, did: readonly TastePair[]): { readonly line: string; readonly brief: readonly string[]; readonly pair?: TastePair } {
  const top = i.bouts.length - 1, t = i.town;
  for (const pair of did.filter((p) => p !== 'talk')) {
    const at = i.bouts.map((m, k) => (i.lean!.bouts.includes(m.id) && i.suits(m, pair) ? k : -1)).reduce((a, b) => Math.max(a, b), -1), m = i.bouts[at];
    if (!m || (did[0] === 'talk' && at !== top)) continue;
    const [a, b] = m.wrestlers.map(i.name);
    if (pair === 'side') {
      const win = i.name(m.plannedWinner), lose = i.name(m.wrestlers[m.plannedWinner === m.wrestlers[0] ? 1 : 0]);
      return { line: `${win} goes over ${lose}.`, brief: [`${win} goes over ${lose} for ${t}.`, `${win} over ${lose} is for ${t}.`, `${t} gets ${win} over ${lose}.`], pair };
    }
    return at === top ? { line: `${a} and ${b} go on last.`, brief: [`${a} and ${b} go on last for ${t}.`, `The main event's for ${t}: ${a} and ${b}.`, `${t} gets ${a} and ${b} on last.`], pair }
      : { line: `I've put ${a} and ${b} on.`, brief: [`I've put ${a} and ${b} on for ${t}.`, `${a} and ${b} are on for ${t}.`, `${t} gets ${a} and ${b}.`], pair };
  }
  if (did.includes('talk')) return { line: talkOf(i), pair: 'talk', brief: leaningFor(i.taste).talk === 1 ? [`I've put in more talk for ${t}.`, `The extra talk's for ${t}.`, `${t} gets its talk.`] : [`I've cut the talk for ${t}.`, `There's less talk this week, for ${t}.`, `${t} gets less talk.`] };
  const line = `I've moved the card around for ${t}.`;
  return { line, brief: [line, line, line] };
}

// ---- who will love it ----------------------------------------------------------

type Known = { readonly name: string; readonly taste: TownTaste };
/** The share of a full night at which a town says what it thought. */
const SAY = 0.75;
/** "Millbrook", "Millbrook and Cedar Falls", "Millbrook, Fairview and Lone Pine". */
const listed = (xs: readonly string[]): string => (xs.length < 2 ? xs[0] ?? '' : `${xs.slice(0, -1).join(', ')} and ${xs.at(-1)}`);

/** Whether a match is all a town loves or all it hates. For names, both wrestlers stand in the top or the bottom quarter. */
export function boutReaction(t: TownTaste, b: TasteBout): 'love' | 'hate' | null {
  const whole = (x: Taste): boolean => {
    const { pair, sign } = TASTE_OF[x];
    return pair !== 'talk' && (pair === 'names' ? b.rank.every((r) => sign * r >= 0.5) : sign * boutAxes(b)[pair] === 1);
  };
  const love = whole(t.love), hate = whole(t.hate);
  return love === hate ? null : love ? 'love' : 'hate';
}

/** The line under a match: the towns that care, the ones that will love it first. */
export function underBout(towns: readonly Known[], b: TasteBout): string | null {
  const who = (r: 'love' | 'hate') => towns.filter((t) => boutReaction(t.taste, b) === r).map((t) => t.name);
  const love = who('love'), hate = who('hate');
  return love.length ? `${listed(love)} will love it.${hate.length ? ` ${listed(hate)} won't.` : ''}` : hate.length ? `${listed(hate)} won't like it.` : null;
}

/** The line beside the running time: who will like how much talk is on the card. */
export function underClock(towns: readonly Known[], promos: number, show: TasteShow): string | null {
  const score = { style: 0, side: 0, names: 0, story: 0, talk: promos };
  const is = (['talk', 'action'] as const).find((x) => tasteShare(x, score, show) >= SAY);
  if (!is) return null;
  const love = towns.filter((t) => t.taste.love === is).map((t) => t.name), hate = towns.filter((t) => t.taste.hate === is).map((t) => t.name);
  return love.length ? `${listed(love)} will love ${is === 'talk' ? 'the talk' : 'how little talk there is'}.${hate.length ? ` ${listed(hate)} won't.` : ''}`
    : hate.length ? `Too ${is === 'talk' ? 'much' : 'little'} talk for ${listed(hate)}.` : null;
}

// ---- who loved it ----------------------------------------------------------------

const LOVED: Readonly<Record<Taste, readonly string[]>> = {
  wrestling: ['On its feet for the wrestling.', 'Applauded every hold.', 'Came for wrestling and got it.'],
  fight: ['On its feet for the fight.', 'Came for a fight and got one.', 'Stood on its chairs for the brawling.'],
  faces: ['Cheered the faces home.', 'Went home happy with who won.', 'Raised the roof when the faces won.'],
  heels: ['Loved seeing the heels win.', 'Cheered the heels all night.', 'Took the heels\' side and was glad of it.'],
  stars: ['Got the big names it paid for.', 'Came to see the stars and saw them.', 'Couldn\'t take its eyes off the big names.'],
  blood: ['Took to the new blood at once.', 'Cheered for names it had never heard.', 'Glad to see somebody get a chance.'],
  feud: ['Hung on every turn of the feud.', 'Can\'t get enough of the feud.', 'Picked a side in the feud and shouted for it.'],
  fresh: ['Loved the fresh matches.', 'Glad of matches it hadn\'t seen in a while.', 'Sat up for the change of card.'],
  talk: ['Hung on every word.', 'Could have listened all night.', 'Loved the talk as much as the matches.'],
  action: ['Got its matches without the speeches.', 'Glad nobody stopped to make a speech.', 'Loved a night with hardly any talk.'],
};
const HATED: Readonly<Record<Taste, readonly string[]>> = {
  wrestling: ['Sat on its hands for the wrestling.', 'Yawned through the holds.', 'Grumbled about all the holds.'],
  fight: ['Didn\'t care for the brawling.', 'Thought it was all too rough.', 'Turned up its nose at the fighting.'],
  faces: ['Tired of seeing the faces win.', 'Groaned when the faces won again.', 'Wanted somebody meaner to win.'],
  heels: ['Went home sore that the heels won.', 'Threw its programs at the heels.', 'Booed the winners out of the hall.'],
  stars: ['Tired of the same big names.', 'Shrugged at the stars.', 'Has seen enough of the big names.'],
  blood: ['Didn\'t know half the names.', 'Asked who these people were.', 'Wanted wrestlers it had heard of.'],
  feud: ['Tired of the feud.', 'Has heard enough about the feud.', 'Groaned when the feud came up again.'],
  fresh: ['Didn\'t care for so much that was new.', 'Missed the matches it knows.', 'Didn\'t know what to make of the fresh matches.'],
  talk: ['Sat through too much talk.', 'Shouted for the talking to stop.', 'Went out for popcorn during the talk.'],
  action: ['Missed the talk.', 'Wanted somebody to say something.', 'Went home without hearing a word.'],
};

type Took = { readonly love: number; readonly hate: number };
/**
 * What a town thought of a night, from how much of its love and its hate it got (0 to 1); null for an ordinary night.
 * `turn` picks among each taste's three lines. `before` is what it got on its earlier nights, latest first: a town that
 * gets the same thing night after night says so on the first and every fourth.
 */
export function afterShow(t: TownTaste, love: number, hate: number, turn = 0, before: readonly Took[] = []): string | null {
  const news = (k: keyof Took) => { const quiet = before.findIndex((x) => x[k] < SAY); return (quiet < 0 ? before.length : quiet) % AGAIN === 0; };
  const say = [love >= SAY && news('love') ? LOVED[t.love][turn % 3] : null, hate >= SAY && news('hate') ? HATED[t.hate][turn % 3] : null].filter(Boolean);
  return say.length ? say.join(' ') : null;
}

/** A town reaching Hot or falling to Cold. */
export const moodTurn = (before: number, after: number): 'hot' | 'cold' | null => (before < TOWN_HOT && after >= TOWN_HOT ? 'hot' : before >= 35 && after < 35 ? 'cold' : null);
/** The same turn in a word or two, by the town's house in the results. */
export const turnLine = (turn: 'hot' | 'cold'): string => (turn === 'hot' ? 'Hot on you now.' : 'Gone cold on you.');
/** How much of its love and hate a town got, kept only when it has something to say. */
export const saidOf = (t: { readonly love: number; readonly hate: number }): { love: number; hate: number } | undefined => (t.love < SAY && t.hate < SAY ? undefined
  : { love: Math.floor(t.love * 100) / 100, hate: Math.floor(t.hate * 100) / 100 });
