/**
 * The words of the broadcast desk (I439): what each offer is for, who does what, what it might do, what moves its
 * chances and why the booker would pick it. The numbers come from the engine; Champion gets none of them.
 */
import { RENEW_BAR, type AirFact, type AirMeasure, type AirOffer, type AirOption, type AirReason, type AirWhy, type FinishType } from '@payoff/engine';
import type { Difficulty } from './save';

type Name = (id: string) => string;
type Range = readonly [number, number];

/** "+290", "−0.05", "0": the sign is a true minus, and what rounds to nothing has none. */
export const signed = (x: number, digits = 0): string => {
  const n = Math.round(Math.abs(x) * 10 ** digits) / 10 ** digits;
  return n === 0 ? '0' : `${x > 0 ? '+' : '−'}${n.toLocaleString('en-US', { minimumFractionDigits: digits, maximumFractionDigits: digits })}`;
};
const both = (names: readonly string[], nameOf: Name): string => names.map(nameOf).join(' and ');
const list = (xs: readonly string[]): string => (xs.length < 3 ? xs.join(' and ') : `${xs.slice(0, -1).join(', ')} and ${xs.at(-1)}`);

export function offerTitle(o: AirOffer, townName: Name): string {
  switch (o.reason) {
    case 'audience': return 'Win the audience';
    case 'feud': return 'Heat up a feud';
    case 'star': return 'Make a star';
    case 'show': return o.show!.big ? 'Sell Saturday' : `Sell ${townName(o.show!.townId)}`;
    case 'town': return `Win over ${townName(o.townId!)}`;
  }
}

/** Who's on and what they do. `finish` is the match's own, as it's booked. */
export function doingText(x: AirOption, finish: FinishType | null, nameOf: Name): string {
  const [a, b] = x.names.map(nameOf);
  switch (x.form) {
    case 'match': return `${a} vs ${b}, to a ${finish === 'dq' ? 'disqualification' : finish === 'draw' ? 'draw' : 'finish'}`;
    case 'interview': return `${a} talks`;
    case 'challenge': return `${a} calls out ${b}`;
    case 'brawl': return `${a} and ${b} get into it`;
    case 'faceoff': return `${a} and ${b}, face to face`;
  }
}

const UNIT: Readonly<Record<AirReason, string>> = { audience: 'Audience', feud: 'Feud heat', star: 'Star Power', show: 'More who want in', town: 'More each night' };
/** What an offer's own number counts. */
export const unitText = (reason: AirReason): string => UNIT[reason];

/** A measure's range, low to high. `want` and `popularity` are people by now. Nothing on Champion. */
export function rangeText(m: AirMeasure, r: Range, level: Difficulty): string | null {
  if (level === 'hard') return null;
  const tens = m === 'want' && Math.max(Math.abs(r[0]), Math.abs(r[1])) >= 100;
  const say = (x: number) => (m === 'audience' ? String(Math.round(x)) : m === 'heat' ? signed(x, 2) : signed(tens ? Math.round(x / 10) * 10 : x));
  const [low, high] = r.map(say);
  return low === high ? low! : `${low} to ${high}`;
}

const ODDS: readonly (readonly [number, string])[] = [
  [1 / 20, '1 in 20'], [1 / 10, '1 in 10'], [1 / 6, '1 in 6'], [1 / 5, '1 in 5'], [1 / 4, '1 in 4'], [1 / 3, '1 in 3'], [2 / 5, '2 in 5'], [1 / 2, '1 in 2'], [3 / 5, '3 in 5'], [4 / 5, '4 in 5'], [9 / 10, '9 in 10'],
];
const FLOPS: Readonly<Record<AirReason, string>> = { audience: 'it’s a dud', feud: 'it falls flat', star: 'it bombs', show: 'it sells nothing', town: 'it gets booed' };
/** What a flop is, for each reason. */
export const flopWords = (reason: AirReason): string => FLOPS[reason];
/** "1 in 6 it falls flat": the nearest odds anybody would say out loud. */
export const oddsText = (flop: number, reason: AirReason): string => `${ODDS.reduce((a, b) => (Math.abs(b[0] - flop) < Math.abs(a[0] - flop) ? b : a))[1]} ${FLOPS[reason]}`;

/** The booker’s reason, in the booker’s own words. Champion gets the pick alone. */
export function adviceText(why: AirWhy, nameOf: Name, townName: Name, level: Difficulty): string {
  const who = both(why.names, nameOf), at = why.average?.toFixed(1), want = RENEW_BAR.toFixed(1), town = why.townId === undefined ? '' : townName(why.townId);
  if (level === 'hard') return `I’d go with ${who}.`;
  if (why.kind === 'station') return `${at ? `We’re at ${at} and they want ${want}.` : `They’re counting from tonight, and they want ${want}.`} Give them ${who}.`;
  const pick = {
    audience: `Give them ${who}. That’s the one they’ll sit still for.`,
    feud: `Let ${who} have it out on the air. The heat goes on the road with them.`,
    star: `Give ${who} the time. We need another name people will pay to see.`,
    show: `Put ${who} face to face, and let’s sell ${town}.`,
    town: `Put ${who} on. That’s for ${town}.`,
  }[why.kind];
  return at && why.kind !== 'audience' ? `We’re at ${at}, so we can spend one. ${pick}` : pick;
}

/** What the offer does, in a sentence or two: what it's for, and the catch. */
export function aboutText(o: AirOffer, x: AirOption, i: { winner: boolean; week: number; townName: Name; nameOf: Name }): string {
  switch (o.reason) {
    case 'audience': return i.winner ? 'The match people pay to see, for free. It cools once they’ve seen who wins.' : 'Nobody wins it, so people will still pay to see it settled.';
    case 'feud': return x.form === 'brawl' ? 'No bell and nobody wins. The heat goes on the road with them.' : 'All talk and no match. The heat goes on the road with them.';
    case 'star': return `If it works, ${i.nameOf(x.names[0]!)} sells more tickets everywhere.`;
    case 'show': return o.show!.week > i.week ? `Nobody throws a punch until ${o.show!.big ? 'Saturday' : 'then'}. Give them the main event, or you’ve sold it for nothing.` : `Nobody throws a punch until ${i.townName(o.show!.townId)}.`;
    case 'town': return `It’s for the people of ${i.townName(o.townId!)}. The rest of them may nod off.`;
  }
}

/** Who will hate it, among the towns whose taste the player knows. */
export function hatesText(x: AirOption, townName: Name, known: (townId: string) => boolean): string | null {
  const towns = (x.hates ?? []).filter(known).map(townName);
  return towns.length ? `${list(towns)} will hate it.` : null;
}

/** What Champion can still see: anybody would know these. */
const PLAIN: readonly AirFact[] = ['first', 'sameNames', 'sameReason'];

/** What moves the chances, biggest first. `town` is the town it's for, once its taste is known. */
export function movedText(x: AirOption, nameOf: Name, level: Difficulty, town: string | null): string[] {
  const first = nameOf(x.names[0]!), pair = x.names.length > 1, two = pair && x.form !== 'challenge' && x.form !== 'interview';
  return x.why.filter((w) => (level !== 'hard' || PLAIN.includes(w.fact)) && (w.fact !== 'taste' || town !== null)).flatMap(({ fact, up }): string[] => {
    switch (fact) {
      case 'talk': return [two ? (up ? 'They can both talk.' : 'Neither of them is much of a talker.') : up ? `${first} can talk.` : `${first} isn’t much of a talker.`];
      case 'presence': return [x.form === 'brawl' ? (up ? 'They look good on a small screen.' : 'They look small on a small screen.') : up ? `The camera likes ${first}.` : `The camera isn’t kind to ${first}.`];
      case 'forecast': return [up ? 'It should be a good match.' : 'It won’t be much of a match.'];
      case 'known': return [up ? 'People at home know them.' : 'Not many at home know them yet.'];
      case 'heat': return [up ? 'There’s real heat between them.' : 'There’s no heat between them.'];
      case 'taste': return [up ? `It’s just what ${town} loves.` : `It’s only some of what ${town} loves.`];
      // These only ever go one way.
      case 'first': return up ? [`It’s the first time on television for ${first}, so it could go either way.`] : [];
      case 'noWinner': return up ? [] : ['Nobody wins, and people like to see somebody win.'];
      case 'sameNames': return up ? [] : [pair ? `${both(x.names, nameOf)} were on last week.` : `${first} was on last week.`];
      case 'sameReason': return up ? [] : ['It’s the same idea as last week.'];
    }
  });
}

/** What else it does, in one line. A town's popularity is told by who hates it instead. */
export function alsoText(reason: AirReason, x: AirOption, level: Difficulty): string | null {
  const { heat, power, want } = x.also, pct = (v: number) => `${signed(v * 100)}%`;
  if (level === 'hard') return null;
  const parts = [
    heat ? `feud heat ${rangeText('heat', heat, level)}` : null,
    power ? `Star Power ${rangeText('power', power, level)}` : null,
    want ? `tickets to see them ${reason === 'feud' ? 'later' : 'again'} this week ${pct(want[0]) === pct(want[1]) ? pct(want[0]) : `${pct(want[0])} to ${pct(want[1])}`}` : null,
  ].filter((p): p is string => p !== null);
  return parts.length ? `Also: ${parts.join(', ')}.` : null;
}
