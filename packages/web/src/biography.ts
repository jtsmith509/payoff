/** A background belongs to the original person. The current office, persona, estimates and results never seed it. */
import type { Character, RingStyle, WrestlerProfile } from '@payoff/engine';
import { seeded } from './art';
import { CAST_STORIES, type Background } from './cast-biographies';
import { castKey } from './portraits';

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

export function biography(seed: number, ch: Pick<Character, 'id' | 'name' | 'birthWeek' | 'source' | 'division'>,
  profile: Pick<WrestlerProfile, 'masked' | 'style'>): Background & { authored: boolean } {
  const key = castKey(seed, ch, profile.masked);
  const story = key && CAST_STORIES[key];
  if (story) return { ...story, authored: true };
  const draw = seeded(`biography/v1/${seed}/${ch.id}/${ch.birthWeek}/${ch.division ?? 'men'}`);
  const pick = <T>(xs: readonly T[]) => xs[Math.floor(draw() * xs.length)]!;
  const [hook, work] = pick(trades);
  const lines = [pick(origins), work, pick(ch.source === 'school' ? schooling : lessons), pick(reasons)];
  if (ch.source === 'veteran') lines.push('Years on the road have done little to change that early enthusiasm.');
  lines.push(manner[profile.style]);
  if (profile.masked) lines.push(pick(masks));
  return { authored: false, hook, story: lines.join(' ') };
}
