/**
 * What's on the air (I535): the town's radio between two of the office's tunes, and Channel 6 around its own broadcast.
 * Every line is a recording (art/derive-air-voices.ts). A line runs only in a week it's true, and the one heard longest
 * ago goes first.
 */
export interface AirLine { readonly id: string; readonly words: string }
/** The week the radio is talking about. `hour` is the player's own clock. */
export interface RadioFacts {
  /** This Saturday's big show. */
  readonly big: { readonly town: string; readonly classic: boolean } | null;
  /** The wrestlers work the road this week. */
  readonly road: boolean;
  /** The Classic is this week or close enough to sell. */
  readonly classicSoon: boolean;
  /** Last Saturday's show was at Memorial Hall. */
  readonly lobby: boolean;
  readonly hour: number;
}
/** How the week's broadcast went: the longest its match ran, the station's figure, the one before it, and what it needs. */
export interface StationFacts { readonly minutes: number; readonly audience: number; readonly before: number | null; readonly bar: number }
export type StationMoment = 'desk' | 'air' | 'result';

const HOME = 'Port Quinlan';
type Rule<F> = AirLine & { readonly when: (f: F) => boolean };
const any = () => true;
/** What's on this week comes first, then the odds and ends. */
const RADIO: readonly Rule<RadioFacts>[] = [
  { id: 'radio-classic', when: (f) => f.classicSoon, words: 'The Lamplight Classic. Memorial Hall, one night only. Dress warm, and get there early.' },
  { id: 'radio-saturday', when: (f) => f.big?.town === HOME && !f.big.classic, words: 'Wrestling, this Saturday night, at Memorial Hall in Port Quinlan. Doors open at seven thirty. Bring a cushion.' },
  { id: 'radio-tickets', when: (f) => !!f.big, words: 'Tickets for Saturday’s wrestling are on sale at the box office. The good ones face the ring.' },
  { id: 'radio-road', when: (f) => f.road && !f.big, words: 'The wrestlers are out on the road again this week. If one of them stops you for directions, he wants Route Nine.' },
  { id: 'radio-lobby', when: (f) => f.lobby, words: 'Found in the lobby at Memorial Hall: one brown hat, one black glove, and a set of teeth. Call the station.' },
  { id: 'radio-ten', when: (f) => f.hour === 22, words: 'It’s half past ten in Port Quinlan. If you’re still at your desk, go home.' },
  { id: 'radio-late', when: (f) => f.hour >= 22 || f.hour < 5, words: 'This next one goes out to everybody working late.' },
  { id: 'radio-house', when: any, words: 'That was the house band. They’ll play something else if you ask them. They’d rather you didn’t.' },
  { id: 'radio-craft', when: any, words: 'Small craft warning on the harbor tonight. Large craft, use your judgment.' },
  { id: 'radio-fair', when: any, words: 'Fair skies tomorrow in Fairview. We’ll never hear the end of it.' },
];
const STATION: readonly (Rule<StationFacts> & { readonly at: StationMoment })[] = [
  { at: 'desk', id: 'tv-ident', when: any, words: 'This is WHCV, Channel 6.' },
  { at: 'desk', id: 'tv-standby', when: any, words: 'Wrestling is next. Stand by.' },
  { at: 'air', id: 'tv-evening', when: any, words: 'Good evening, everybody. It’s half an hour of wrestling, and we’ll do our best to keep them out of the front row.' },
  { at: 'air', id: 'tv-sponsor', when: any, words: 'And now, a word from our sponsor.' },
  { at: 'result', id: 'tv-switchboard', when: (f) => f.audience >= f.bar && f.audience >= (f.before ?? 0), words: 'Our switchboard is lit up like a tree. One at a time, please.' },
  { at: 'result', id: 'tv-thirty', when: (f) => f.minutes >= 20, words: 'We have thirty seconds left, and nobody has told them.' },
  { at: 'result', id: 'tv-picture', when: any, words: 'We’re having some trouble with the picture. Please don’t hit the set.' },
  { at: 'result', id: 'tv-night', when: any, words: 'That’s our time. Good night, and go easy on the furniture.' },
];
/** Every recording there is. */
export const AIR_LINES: readonly AirLine[] = [...RADIO, ...STATION];

type Heard = Readonly<Record<string, number>>;
const longestAgo = <T extends AirLine>(lines: readonly T[], last: Heard): T | null =>
  lines.reduce<T | null>((best, x) => (!best || (last[x.id] ?? 0) < (last[best.id] ?? 0) ? x : best), null);

export const radioLine = (f: RadioFacts, last: Heard): AirLine | null => longestAgo(RADIO.filter((x) => x.when(f)), last);
/** One line a broadcast, and a different moment each time: at the desk, going on the air, with the result. */
export const stationMoment = (broadcasts: number): StationMoment => (['desk', 'air', 'result'] as const)[broadcasts % 3]!;
export const stationLine = (at: StationMoment, f: StationFacts, last: Heard): AirLine => longestAgo(STATION.filter((x) => x.at === at && x.when(f)), last)!;

const KEY = 'payoff-on-air';
/** When each line was last heard in this browser: a running count, not a clock. */
export function heardOnAir(): Record<string, number> {
  try {
    const x: unknown = JSON.parse(localStorage.getItem(KEY) ?? '{}');
    if (x && typeof x === 'object' && !Array.isArray(x) && Object.values(x).every((n) => Number.isInteger(n))) return x as Record<string, number>;
  } catch { /* damaged, or not allowed */ }
  return {};
}
export function rememberAir(id: string): void {
  const h = heardOnAir();
  try { localStorage.setItem(KEY, JSON.stringify({ ...h, [id]: Math.max(0, ...Object.values(h)) + 1 })); } catch { /* it may come round again sooner */ }
}
