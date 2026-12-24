/**
 * Play Ahead's notes for each week it played (Version 225): what broke, ended or changed hands as before, and now what the
 * television did (what aired, how it drew, a station's review) and the networks', the visitor's and the town's lines,
 * which the week's report held and the recap left out. Pure, so the words can be tested on their own.
 */
import { doingText, stampText } from './air-words';
import type { HouseCause, RatingCause } from '@payoff/engine';
import { readRating, type WeekCauses, type WeekTv } from './report';

/** The parts of a week's report the notes read. */
export interface RecapWeek {
  nights: ReadonlyArray<{ day: string; matches: ReadonlyArray<{ a: string; b: string; broken?: boolean }> }>;
  feudsEnded: ReadonlyArray<{ a: string; b: string; how: string }>;
  cancelled: readonly string[];
  title?: readonly string[];
  plans?: ReadonlyArray<{ met: boolean; why: string }>;
  tv?: WeekTv;
  bids?: readonly string[];
  visitor?: readonly string[];
  town?: readonly string[];
}

const two = (x: number): string => x.toFixed(2);
const pair = (b: { a: string; b: string } | null | undefined): string | null => (b ? `${b.a} vs ${b.b}` : null);
// A closing full stop goes; the one that ends "p.m." or "a.m." stays (the Version 225 review).
const bare = (s: string): string => s.replace(/(?<![ap]\.m)\.\s*$/, '');

/**
 * The audience with one decimal, or as many more as it takes for the figure to read on the same side of the bar as the
 * audience is (the Version 225 review: 20.46 read "20.5, under the 20.50").
 */
export function audienceText(a: number, bar: number): string {
  let d = 1;
  while (d < 4 && (Number(a.toFixed(d)) >= bar) !== (a >= bar)) d++;
  return a.toFixed(d);
}

interface StationTerms { trial?: boolean; needed?: number }

/** The published decision has its own week. An older paper must not borrow the present deal's target. */
export function stationTerms(tv: {
  episodes: readonly { week: number; audience: number }[];
  reviews: readonly { week: number; kind: 'review' | 'renewal'; first?: number; counted?: number; bar: number }[];
} | undefined, week: number): StationTerms {
  const review = tv?.reviews.find(r => r.week === week);
  if (!tv || !review) return {};
  if (review.kind === 'review' && review.counted === 0) return { trial: true };
  if (review.kind !== 'renewal' || review.first === undefined || !review.counted) return {};
  const prior = tv.episodes.filter(e => e.week >= review.first! && e.week < week);
  if (prior.length !== review.counted - 1) return {};
  const total = prior.reduce((sum, e) => sum + e.audience, 0);
  return { needed: Math.max(0, Math.round((review.bar * review.counted - total) * 100) / 100) };
}

export function audienceComparison(audience: number, bar: number, terms: StationTerms, request = 'it wants'): string {
  if (terms.trial) return audience.toFixed(1) + ', a trial broadcast';
  const target = terms.needed ?? bar;
  const side = audience === target ? 'met' : audience > target ? 'over' : 'under';
  return audienceText(audience, target) + ', ' + side + ' the ' + two(target) +
    (terms.needed === undefined ? ' ' + request : ' needed tonight for renewal');
}

/** What aired, how it went when it was for something (I439), and its audience against the station's bar (a network has none). */
function airedNote(t: WeekTv, bar: number, terms: StationTerms, nameOf?: (id: string) => string): string | null {
  const e = t.episode;
  if (!e) return null;
  const bouts = [pair(e.bout), pair(e.second)].filter((x): x is string => !!x);
  if (t.offer && nameOf) {
    const stamp = stampText(t.offer);
    return `${t.station}, ${bouts[0] ?? doingText(t.offer, null, nameOf)}: ${stamp[0]!.toLowerCase()}${stamp.slice(1)}, audience ${audienceComparison(e.audience, bar, terms)}`;
  }
  const what = bouts.length ? bouts.join(' and ') : e.interview ? `an interview with ${e.interview.name}` : 'no bout';
  return `${t.station} aired ${what}: audience ${t.network ? e.audience.toFixed(1) : audienceComparison(e.audience, bar, terms)}`;
}

/** The notes for one week, in the order a reader wants them. `bar` is the station's audience bar (RENEW_BAR). */
export function recapNotes(rep: RecapWeek, bar: number, terms: StationTerms = {}, nameOf?: (id: string) => string): string[] {
  const t = rep.tv, rv = t?.review;
  return [
    ...rep.nights.flatMap((n) => n.matches.filter((m) => m.broken).map((m) => `${n.day}: ${m.a} vs ${m.b}, broken finish`)),
    ...rep.feudsEnded.map((f) => `${f.a} vs ${f.b} ${f.how === 'blowoff' ? 'blown off' : 'ended'}`),
    ...rep.cancelled.map((c) => `cancelled: ${c}`),
    ...(rep.title ?? []),
    ...(rep.plans ?? []).map((p) => `your plan ${p.met ? 'kept' : 'missed'}: ${p.why}`),
    ...(t ? [airedNote(t, bar, terms, nameOf)] : []),
    ...(t && rv && terms.trial ? [`${t.station}’s early look averaged ${two(rv.score)}. Trial broadcasts have no effect on renewal`]
      : t && rv ? [`${t.station}'s ${rv.kind}: ${two(rv.score)} against the ${two(rv.bar)} it wants, ${rv.ok ? 'met' : 'missed'}`] : []),
    ...[...(rep.bids ?? []), ...(rep.visitor ?? []), ...(rep.town ?? [])].map(bare),
  ].filter((x): x is string => !!x);
}

const houseWords: Record<HouseCause, string> = {
  heat: 'feud heat', sides: 'the wrestlers’ roles', settled: 'a rematch the crowd had seen settled',
  returns: 'a returning wrestler', special: 'the special match', closer: 'the last closing speech',
  price: 'the change from last visit’s price',
};
const ratingWords: Record<RatingCause, string> = {
  heat: 'the feud', partner: 'the gap between the two wrestlers', sides: 'the wrestlers’ roles',
  repeat: 'the pairing', time: 'the length of the match', pace: 'the pace over those minutes',
  cut: 'the cut for time', luck: 'bad luck',
};

/** Compare in multiples of the two thresholds. Ties stay in show order. Never add overlapping effects. */
export function firstCause(r: {
  nights: readonly { town: string; attendance: number; matches: readonly { a: string; b: string }[] }[];
  forecast?: { causes?: WeekCauses };
}): string | null {
  let best = 0, line: string | null = null, loss = 0, unlucky: string | null = null;
  r.forecast?.causes?.nights.forEach(([house, ...ratings], i) => {
    const night = r.nights[i]!;
    for (const key of Object.keys(house) as (HouseCause | 'gate')[]) {
      if (key === 'gate') continue;
      const delta = house[key]!, score = Math.abs(delta) * 20 / Math.max(1, night.attendance);
      if (score <= best) continue;
      best = score;
      line = `In ${night.town}, ${houseWords[key]} meant ${Math.abs(delta).toLocaleString('en-US')} ${delta > 0 ? 'more' : 'fewer'} paid`;
      if (key === 'price') {
        const gate = house.gate!;
        const dollars = (Math.abs(gate) / 100).toLocaleString('en-US', { minimumFractionDigits: gate % 100 ? 2 : 0 });
        line += gate ? ` and $${dollars} ${gate > 0 ? 'more' : 'less'} at the gate` : ' and the same gate';
      }
      line += '.';
    }
    ratings.forEach((row, j) => {
      const effects = readRating(row)!;
      const match = night.matches[j]!;
      for (const key of Object.keys(effects) as RatingCause[]) {
        const value = effects[key]!, score = Math.abs(value) / 25;
        if (key === 'luck' ? value >= loss : score <= best) continue;
        const reason = key === 'repeat' ? (value > 0 ? 'a fresh pairing' : 'repeating the pairing') : ratingWords[key];
        const result = `${match.a} vs ${match.b} in ${night.town}. ${reason[0]!.toUpperCase() + reason.slice(1)} ${value > 0 ? 'added' : 'cost'} ${(Math.abs(value) / 100).toFixed(2)}★.`;
        if (key === 'luck') { loss = value; unlucky = result; }
        else { best = score; line = result; }
      }
    });
  });
  return line ?? unlucky;
}
