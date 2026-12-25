/** A background belongs to the original person. The current office, persona, estimates and results never seed it. */
import { ageAt, experienceBand, isMaskedRingName, pronounsOf, wrestlerProfile, type Character, type ProfileSubject, type RingStyle, type WrestlerProfile } from '@payoff/engine';
import { seeded } from './art';
import { CAST_STORIES, type Background } from './cast-biographies';
import { castKey } from './portraits';
import { LIVES, MORE_TRADES } from './lives';
import { CARD_AT, cardHolds, CARDS, dealCards, type CardFacts } from './office-cards';

export function fillLife(text: string, name: string, ch: Pick<Character, 'division'>): string {
  const Last = name.startsWith('The ') || isMaskedRingName(name) ? name : name.split(' ').at(-1)!;
  const words: Record<string, string> = { ...pronounsOf(ch), Name: name, Last };
  return text.replace(/\{(\w+)\}/g, (token, key: string) => words[key] ?? token);
}

const origins = [
  'The family kept a boardinghouse where supper brought a new set of stories every evening.',
  'The children on the block used to mark the limits of a wrestling ring in chalk on the pavement.',
  'A small family farm left little time for sport except on the long walk back from school.',
  'Growing up next to the fairgrounds meant a good view of the midway through a loose board in the fence.',
  'The entire family worked at the market on Saturdays, with the youngest in charge of making change.',
  'At home, a penny saved on the streetcar fare went into a cigar box marked “Sporting tickets.”',
  'The family moved with the construction crews, and a friendly bout was a quick way to make friends.',
  'A childhood spent in a flat over a bakery began most mornings well before daylight.',
];

const trades: readonly [string, string][] = [
  ['Former bicycle mechanic', 'The first steady pay came from straightening wheels at a bicycle shop.'],
  ['Worked in a print shop', 'A job feeding paper into a hand press brought a first look at the local fight bills.'],
  ['Worked the fruit stands', 'Selling fruit from a pushcart paid better on the days when a crowd gathered outside the hall.'],
  ['Once packed china', 'Packing china for shipment taught a useful lesson in taking the shock out of a fall.'],
  ['Former theater usher', 'Ushering at a neighborhood theater meant a white shirt, a small wage and a free show.'],
  ['Worked in a laundry', 'Sorting bundles in a steam laundry left just enough daylight for an hour at the athletic club.'],
  ['Once kept a bowling scorebook', 'Keeping score at a bowling alley paid for the first proper pair of gym shoes.'],
  ['Once repaired luggage', 'An apprenticeship repairing luggage left a lasting curiosity about the places on the labels.'],
  ['Former lunch counter cook', 'The first job was flipping cakes at a lunch counter where the local athletes ate on credit.'],
  ['Worked in a bindery', 'Stitching the backs of account books paid by the dozen and left the evenings free.'],
];
const allTrades = [...trades, ...MORE_TRADES];
const schooling = [
  'A wrestling school offered evening classes in exchange for looking after the equipment and sweeping the floor.',
  'A notice in a sporting weekly led to a wrestling school with a single mat and a very exacting instructor.',
  'The first lessons came at a wrestling school where nobody tried a hold until everybody could fall safely.',
];
const lessons = [
  'A retired wrestler running a recreation room offered to teach a few holds after closing time.',
  'A traveling wrestling troupe needed help putting up the ring and offered lessons in the bargain.',
  'A neighbor who wrestled at benefits gave the first lessons on an old mattress in the yard.',
  'The keeper of a local gym found a place in a Saturday wrestling class for beginners.',
];
const reasons = [
  'A share of the gate looked like a way to put a younger brother through school.',
  'The ambition from the first lesson was to see the country and pay the fare by wrestling.',
  'The prospect of bringing home a whole week’s wages in one envelope kept the lessons going.',
  'The idea of hearing a full house take up a chant proved hard to shake.',
  'What began as a way to get strong enough for the job soon looked like a trade in itself.',
];
const manner: Record<RingStyle, string> = {
  technical: 'A habit of drawing holds on scrap paper gave rise to the careful inspection of each wrist before the bell.',
  brawler: 'Rolling up imaginary shirtsleeves before a scrap started as a joke in training and became part of the act.',
  power: 'The show of strength begins with a slow stretch of the ropes, a habit picked up testing the practice ring.',
  aerial: 'The springing step up to the apron started as a bet in the gym and became the signal to watch the ropes.',
  allRounder: 'The little bow to each corner began as a way to study the opposition without being caught staring.',
};
const masks = [
  'The first mask was cut from a satin lining for a masquerade benefit. The mystery was worth keeping.',
  'A sketch of a hooded stranger on an old playbill supplied the pattern for the mask.',
  'A borrowed mask first served to keep the neighbors guessing at a charity show. The disguise stuck.',
];

/** A story written for one of the cast, unless it calls them by a name this career doesn't bill them under (I516). */
function castStory(key: string | undefined, billed: string | undefined): Background | undefined {
  return key === 'weasel' && billed !== undefined && billed !== 'The Weasel' ? undefined : key && CAST_STORIES[key] || undefined;
}

export function biography(seed: number, ch: Pick<Character, 'id' | 'name' | 'birthWeek' | 'source' | 'division'>,
  profile: Pick<WrestlerProfile, 'masked' | 'style'>, deal?: DrawLine, expanded = false, billed?: string): Background & { authored: boolean } {
  const story = castStory(castKey(seed, ch, profile.masked), billed);
  if (story) return { ...story, authored: true };
  const draw = seeded(`biography/v1/${seed}/${ch.id}/${ch.birthWeek}/${ch.division ?? 'men'}`);
  const pick = <T>(key: string, xs: readonly T[]) => xs[deal ? deal(key, xs.length) : Math.floor(draw() * xs.length)]!;
  const [hook, work] = pick('trade', expanded ? allTrades : trades);
  const training = ch.source === 'school' ? pick('school', schooling) : pick('lesson', lessons);
  const lines = [pick('origin', origins), fillLife(work, '', ch), training, pick('reason', reasons)];
  if (!deal || deal(`habit/${profile.style}`, 1) === 0) lines.push(manner[profile.style]);
  if (profile.masked) lines.push(pick('disguise', masks));
  return { authored: false, hook, story: lines.join(' ') };
}

type DrawLine = (list: string, size: number) => number;
export type FileChoices = Record<string, number[]>;
interface PrintedFile { profile: WrestlerProfile; background: ReturnType<typeof biography> }

/** Keep only the line numbers, never generated prose or an engine field. Ignore bad rows in an imported save. */
export function readChoices(raw: unknown): FileChoices {
  if (!raw || typeof raw !== 'object') return {};
  return Object.fromEntries(Object.entries(raw).filter(([, row]) => Array.isArray(row) && row.length <= 8 &&
    row.every(n => Number.isSafeInteger(n) && n >= 0)));
}

/**
 * Deal to the opening roster first, then the other candidates. Count returning people before dealing to a newcomer.
 * Each saved row holds style, second program line, then trade, training, origin, reason, habit and (under a mask) disguise.
 * A three-number row instead holds the two profile choices and the index of a complete life (I424) or, from `CARD_AT` up,
 * one of the office's cards (I496). A fourth number is the card taken up after a turn.
 * A turn reads the same slot on the new side. A habit's second slot means silence.
 */
type Subject = ProfileSubject & { careerMatches?: number; week?: number; talk?: number | null; look?: number | null };
const isWhole = (row: readonly number[]) => row.length === 3 || row.length === 4;
export function dealFiles(people: readonly Subject[], previous: FileChoices = {}, draftOrder?: readonly string[]) {
  // Count even people no longer in the office. A released wrestler still owns the story.
  const taken = new Set(Object.values(previous).filter(isWhole).flatMap(r => r.slice(2)));
  const counts = new Map<string, number[]>(), files = new Map<string, PrintedFile>();
  const choices = { ...previous };
  const hands = [...people].sort((a, b) => Number(!!previous[b.character.id]) - Number(!!previous[a.character.id])).map(person => {
    const { seed, character: ch } = person;
    const saved = previous[ch.id], row: number[] = [];
    const draw = seeded(`files/${seed}/${ch.id}/${ch.birthWeek}`);
    const deal: DrawLine = (list, size) => {
      const used = counts.get(list) ?? Array<number>(size).fill(0);
      counts.set(list, used);
      const habit = list.startsWith('habit/');
      const old = saved?.[row.length];
      let at: number;
      if (old !== undefined && old < (habit ? 2 : size)) at = old;
      else if (habit) at = used[0] ? 1 : 0;
      else {
        const least = Math.min(...used);
        const free = used.flatMap((n, i) => n === least ? [i] : []);
        at = free[Math.floor(draw() * free.length)]!;
      }
      if (at < size) used[at]!++;
      row.push(at);
      return at;
    };
    const profile = wrestlerProfile(person, deal);
    const key = castKey(seed, ch, profile.masked);
    const facts: CardFacts = { name: person.billedName, side: person.alignment, masked: profile.masked, age: ageAt(ch, person.week ?? 0),
      matches: person.careerMatches ?? 0, weightLb: profile.weightLb, heightIn: profile.heightIn, talk: person.talk ?? null, look: person.look ?? null };
    return { person, saved, row, draw, deal, profile, facts, fixed: !!castStory(key, person.billedName), whole: saved && isWhole(saved) ? saved.slice(2) : [], dealt: false };
  });
  const isNew = (x: typeof hands[number]) => !x.fixed && x.person.careerMatches !== undefined && (!x.saved || x.saved.length === 2);
  // The unread cards in this career's own order. After those, the ones whose owners moved on without working here,
  // the longest gone first. Anyone who did work here is still among the people, and keeps theirs.
  const shuffle = seeded(`cards/${people[0]?.seed}`), here = new Set(people.map(x => x.character.id));
  const unread = CARDS.map((_, i) => ({ i, at: shuffle() })).sort((a, b) => a.at - b.at || a.i - b.i).flatMap(({ i }) => taken.has(CARD_AT + i) ? [] : [i]);
  const returned = new Map(Object.entries(previous).flatMap(([id, r]) => here.has(id) || !isWhole(r) ? [] : r.slice(2).flatMap(n => CARDS[n - CARD_AT] ? [[n - CARD_AT, id] as const] : [])));
  const handOut = (to: typeof hands) => {
    for (const pack of [unread, [...returned.keys()]]) {
      const short = to.filter(x => !x.dealt), got = dealCards(short.map(x => x.facts), pack);
      short.forEach((x, i) => {
        const n = got[i];
        if (n === undefined) return;
        x.dealt = true;
        x.whole.push(CARD_AT + n);
        taken.add(CARD_AT + n);
        if (pack === unread) unread.splice(unread.indexOf(n), 1);
        // The old owner's file keeps its other lines, and takes a new card if they ever come back.
        const old = returned.get(n);
        if (old !== undefined) choices[old] = choices[old]!.slice(0, 2);
        returned.delete(n);
      });
    }
  };
  // Everybody new gets a card before anybody falls back on a whole life.
  handOut(hands.filter(isNew));
  // A turn can leave a card untrue. Take up another, and keep the first for a turn back.
  handOut(hands.filter(({ whole, facts }) => {
    const card = whole.length === 1 && CARDS[whole[0]! - CARD_AT];
    return card && !cardHolds(card, facts);
  }));
  for (const x of hands) {
    const { person, row, draw, deal, profile, facts, fixed, whole } = x;
    const { seed, character: ch } = person;
    const fill = (text: string) => fillLife(text, person.billedName, ch);
    const cards = whole.flatMap(n => CARDS[n - CARD_AT] ?? []);
    const card = cards.find(c => cardHolds(c, facts)) ?? cards[0];
    if (!fixed && card) {
      row.push(...whole);
      files.set(ch.id, { profile, background: { authored: true, hook: '', story: fill(card.text) } });
      choices[ch.id] = row;
      continue;
    }
    const expanded = person.careerMatches !== undefined;
    let index = whole[0];
    if (isNew(x)) {
      const style = profile.masked ? 'masked' : profile.style;
      const band = experienceBand(person.careerMatches!);
      const pool = LIVES.flatMap((life, i) => life.style === style && (!life.experience || life.experience === band) && !taken.has(i) ? [i] : []);
      if (pool.length) index = pool[Math.floor(draw() * pool.length)];
    }
    const life = index === undefined ? undefined : LIVES[index];
    if (!fixed && life && index !== undefined) {
      taken.add(index);
      row.push(index);
      files.set(ch.id, { profile, background: { authored: true, hook: fill(life.hook), story: fill(life.story) } });
    } else {
      files.set(ch.id, { profile, background: biography(seed, ch, profile, deal, expanded, person.billedName) });
    }
    choices[ch.id] = row;
  }
  // Signings get first choice of whole lives. Deal just the fallback childhoods in the
  // order the player reads them. Never redeal a saved file, even when two openings match.
  if (draftOrder && !Object.keys(previous).length) {
    let remaining: number[] = [], last = -1;
    for (const id of draftOrder) {
      const row = choices[id], file = files.get(id);
      if (!row || !file || file.background.authored) continue;
      if (!remaining.length) remaining = origins.map((_, i) => i);
      const old = row[4]!;
      const next = remaining.includes(old) && old !== last ? old : remaining.find(i => i !== last)!;
      remaining.splice(remaining.indexOf(next), 1);
      last = next;
      row[4] = next;
      file.background.story = origins[next]! + file.background.story.slice(origins[old]!.length);
    }
  }
  return { files, choices };
}
