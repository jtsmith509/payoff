/**
 * Play Ahead's notes for each week it played (Version 225): what broke, ended or changed hands as before, and now what the
 * television did (what aired, how it drew, a station's review) and the networks', the visitor's and the town's lines,
 * which the week's report held and the recap left out. Pure, so the words can be tested on their own.
 */
import { DAY_NAMES } from './civil';
import { doingText, stampText } from './air-words';
import { bigNews } from './big-news';
import type { Constants } from '@payoff/constants';
import { plannedMinutes, showMinutes, type CardKind, type HouseCause, type RatingCause } from '@payoff/engine';
import type { StepKind } from './hub/facts';
import { dollars, price, starText } from './screens/formatters';
import { readRating, type WeekReport, type CauseRest, type NightLine, type MatchLine, type WeekTv } from './report';

/** The parts of a week's report the notes read. */
export interface RecapWeek {
  nights: ReadonlyArray<{ day: string; matches: ReadonlyArray<{ a: string; b: string; broken?: boolean }> }>;
  feudsEnded: ReadonlyArray<{ a: string; b: string; how: string }>;
  cancelled: readonly string[];
  title?: readonly string[];
  plans?: ReadonlyArray<{ met: boolean; why: string }>;
  tv?: WeekTv;
  rosterEvents?: WeekReport['rosterEvents'];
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
    // Who left, a show called off and a program that won't be renewed come first (I501), in the paper's words.
    ...bigNews({ ...rep, cancelled: [...rep.cancelled] }, nameOf ?? ((id) => id)).map((x) => bare(x.text)),
    ...rep.nights.flatMap((n) => n.matches.filter((m) => m.broken).map((m) => `${n.day}: ${m.a} vs ${m.b}, broken finish`)),
    ...rep.feudsEnded.map((f) => `${f.a} vs ${f.b} ${f.how === 'blowoff' ? 'blown off' : 'ended'}`),
    ...(rep.title ?? []),
    ...(rep.plans ?? []).map((p) => `your plan ${p.met ? 'kept' : 'missed'}: ${p.why}`),
    ...(t ? [airedNote(t, bar, terms, nameOf)] : []),
    ...(t && rv && terms.trial ? [`${t.station}’s early look averaged ${two(rv.score)}. Trial broadcasts have no effect on renewal`]
      : t && rv && !(rv.kind === 'renewal' && !rv.ok) ? [`${t.station}'s ${rv.kind}: ${two(rv.score)} against the ${two(rv.bar)} it wants, ${rv.ok ? 'met' : 'missed'}`] : []),
    ...[...(rep.bids ?? []), ...(rep.visitor ?? []), ...(rep.town ?? [])].map(bare),
  ].filter((x): x is string => !!x);
}

const houseWords: Record<HouseCause, string> = {
  heat: 'feud heat', sides: 'the wrestlers’ roles', settled: 'a rematch the crowd had seen settled',
  returns: 'a returning wrestler', special: 'the special match', closer: 'the last closing speech',
  price: 'the change from last visit’s price',
};
const ratingWords: Record<Exclude<RatingCause, 'time' | 'pace' | 'cut' | 'repeat'>, string> = {
  heat: 'the feud', partner: 'the gap between the two wrestlers', sides: 'the wrestlers’ roles', luck: 'bad luck',
};

export interface PaperPick {
  key: HouseCause | RatingCause;
  subject: string;
  night: NightLine;
  match?: MatchLine;
  /** A hall's reason: the match that did most of it, so its button can open that match on that night (I491). */
  behind?: MatchLine;
  /** The hall's night lost money, so its fact is never in green. */
  lost: boolean;
  fact: string;
  reason: string;
  action: 'price' | 'time' | 'pair' | 'town' | 'file' | null;
  score: number;
}

const cap = (s: string) => s[0]!.toUpperCase() + s.slice(1);
const versus = (m: MatchLine) => `${m.a} vs ${m.b}`;
const pairing = (m: MatchLine) => [...(m.ids ?? [m.a, m.b])].sort().join('|');

/** Heat is measured for the whole bill. Name a feud on it without assigning the entire house to one match.
 * The before/after reading is kept on the last appearance of the pair, which can be in another town. */
function heatLine(night: NightLine, heat: Map<string, number>, delta: number, people: string): string {
  const effect = (m: MatchLine) => ((heat.get(pairing(m)) ?? 1) - 1) * Math.sign(delta);
  const top = night.matches.filter(m => effect(m) > 0).sort((a, b) => effect(b) - effect(a))[0];
  return top ? `With ${top.a} vs ${top.b} on the bill, the feuds meant ${people} paid.`
    : `The feuds on the bill meant ${people} paid.`;
}

/** A price against the one before it, in tickets and money (I491). The old price is worked back from the night's books, which don't keep it. */
export function priceLine(night: NightLine, delta: number, gate: number): string {
  const now = Math.round(night.gate / night.attendance), was = Math.round((night.gate - gate) / (night.attendance - delta)), n = Math.abs(delta);
  const prices = Number.isFinite(now) && Number.isFinite(was) ? `At ${price(now)} instead of ${price(was)}` : 'At the new price';
  const money = gate ? `$${(Math.abs(gate) / 100).toLocaleString('en-US', { minimumFractionDigits: gate % 100 ? 2 : 0 })} ${gate > 0 ? 'more' : 'less'}` : 'the same money';
  return `${prices}, this show sold ${n.toLocaleString('en-US')} ${delta > 0 ? 'extra' : 'fewer'} ticket${n === 1 ? '' : 's'} and took ${money}.`;
}

/** Everything else that moves a hall works through its matches: say which did most of it, or which did it alone (I491). */
function hallLine(key: HouseCause, people: string, behind: readonly MatchLine[]): string {
  const [first, ...rest] = behind, words = houseWords[key], meant = `meant ${people} paid`;
  if (!first) return `${cap(words)} ${meant}.`;
  const pair = versus(first);
  if (key === 'sides') return `${cap(words)} ${meant}, ${rest.length ? `${pair} most of all` : `because of ${pair}`}.`;
  if (rest.length) return `${key === 'settled' ? 'Rematches the crowd had seen settled' : key === 'returns' ? 'Returning wrestlers' : 'The special matches'} ${meant}, ${pair} most of all.`;
  return key === 'returns' ? `${cap(words)} in ${pair} ${meant}.` : `${cap(words)}, ${pair}, ${meant}.`;
}

/** The minutes a rating judged: the booking, or what was left of the show when it reached the main event. */
function judgedMinutes(n: NightLine, m: MatchLine, c: Constants): number {
  if (m.booked === undefined || m !== n.matches.at(-1)) return m.booked ?? m.minutes;
  const worked = n.matches.reduce((sum, x) => sum + (x === m ? 0 : x.minutes), 0);
  return plannedMinutes(m.booked, { draw: m.finish === 'draw', left: showMinutes(n.kind as CardKind, c) - c.PROMO_MINUTES * (n.promos?.length ?? 0) - worked });
}

/** A match's length in the minutes the rating judged (I491). */
function lengthLine(key: 'time' | 'pace' | 'cut', n: NightLine, m: MatchLine, cost: string, c: Constants): string {
  const booked = m.booked ?? m.minutes, judged = judgedMinutes(n, m, c);
  if (key === 'cut') return `The card ran long: only ${judged} of its ${booked} minutes were left, and that ${cost}.`;
  if (key === 'pace') return `The pace over ${judged} minutes ${cost}.`;
  return judged < booked ? `Its length, with only ${judged} of its ${booked} minutes left, ${cost}.`
    : `The length, ${m.booked === undefined ? '' : 'booked for '}${booked} minutes, ${cost}.`;
}

/** Above a match's nights: the one the paper's reason means, and the reason again (I491). */
export const markedNight = (n: NightLine, m: MatchLine, reason: string): string =>
  `${DAY_NAMES[n.day] ?? n.day}, ${n.town}: ${m.critic === null ? '' : `${starText(m.critic)} in `}${m.minutes} minute${m.minutes === 1 ? '' : 's'}.${reason && ` ${reason}`}`;

/** When a price on the paper can be changed, for a week that asks for something else first; null when it already can. */
export function priceWait(step: StepKind | null, review: boolean): string | null {
  return review ? 'You can change the price after the year’s review.'
    : step === 'renewal' ? 'You can change the price once the contract on your desk is settled.'
    : step === 'recovery' ? 'You can change the price once the broken finish is settled.' : null;
}

type Candidate = Pick<PaperPick, 'subject' | 'score' | 'night'> & { delta: number; /** The same match or hall's best reason the other way (I502). */ but?: Candidate } & (
  { key: HouseCause; gate: number; behind: readonly MatchLine[]; match?: undefined } | { key: RatingCause; match: MatchLine }
);

// When the office plays ahead it needs only the keys. Leave the copy and number formatting to the page.
function candidates(report: WeekReport): Candidate[] {
  const rows: Candidate[] = [];
  report.forecast?.causes?.nights.forEach(([house, ...ratings], i) => {
    const night = report.nights[i]!;
    for (const key of Object.keys(house) as (HouseCause | 'gate')[]) {
      if (key === 'gate') continue;
      const delta = house[key]!;
      const by = key === 'closer' || key === 'price' ? undefined : report.forecast!.causes!.by?.[i]?.[key];
      rows.push({ key, subject: night.townId ?? night.town, night, delta, gate: house.gate ?? 0, behind: (by ?? []).map((k) => night.matches[k]!),
        // A price is judged by what it did to the money, not the tickets (I516): a cut can sell more seats and lose.
        score: (key === 'price' && house.gate ? Math.sign(house.gate) * Math.abs(delta) : delta) * 20 / Math.max(1, night.attendance) });
    }
    ratings.forEach((row, j) => {
      if (!row.length) return;
      const match = night.matches[j]!;
      const effects = readRating(row)!;
      for (const key of Object.keys(effects) as RatingCause[]) {
        const delta = effects[key]!;
        if (key === 'luck' && (delta > 0 || row.length > 1)) continue;
        rows.push({ key, subject: pairing(match), night, match, delta, score: delta / 25 });
      }
    });
  });
  return rows;
}

/** One reason in words; with a second the other way, both: "The feud added 0.40★. But bad luck cost 0.25★." */
function explain({ but, ...row }: Candidate, report: WeekReport, blind: boolean, c: Constants): PaperPick {
  const pick = explainOne(row as Candidate, report, blind, c);
  const other = but && !blind ? explainOne(but, report, blind, c).reason : '';
  return other ? { ...pick, reason: `${pick.reason} But ${other[0]!.toLowerCase()}${other.slice(1)}` } : pick;
}

function explainOne(row: Candidate, report: WeekReport, blind: boolean, c: Constants): PaperPick {
  const { key, night, match, delta } = row;
  if (match) {
    const cost = `${delta > 0 ? 'added' : 'cost'} ${(Math.abs(delta) / 100).toFixed(2)}★`;
    const reason = key === 'time' || key === 'pace' || key === 'cut' ? lengthLine(key, night, match, cost, c)
      : `${cap(key === 'repeat' ? delta > 0 ? 'a fresh pairing' : 'the repeat' : ratingWords[key])} ${cost}.`;
    const mark = match.critic == null ? '' : ` (${match.critic}★)`;
    return { ...row, lost: false, fact: `${versus(match)} in ${night.town}${mark}`, reason: blind ? '' : reason,
      action: key === 'luck' ? null : key === 'time' || key === 'cut' || key === 'pace' ? 'time' : key === 'partner' ? 'file' : 'pair' };
  }
  const people = Math.abs(delta).toLocaleString('en-US') + (delta > 0 ? ' more' : ' fewer');
  const { behind, ...hall } = row, net = night.money?.net;
  let reason = key === 'price' ? priceLine(night, delta, row.gate) : key === 'heat' && behind[0] ? `With ${versus(behind[0])} on the bill, the feuds meant ${people} paid.` : hallLine(key, people, behind);
  if (key === 'heat' && !behind.length) {
    const heat = new Map<string, number>();
    for (const n of report.nights) for (const m of n.matches) if (m.weekly?.heat) heat.set(pairing(m), m.weekly.heat[0]);
    reason = heatLine(night, heat, delta, people);
  }
  // Champion gets no reason, so the night's result goes with the seats (I491).
  const made = net === undefined || !blind ? '' : Math.abs(net) < 50 ? ' and broke even' : ` and ${net < 0 ? 'lost' : 'made'} ${dollars(Math.abs(net))}`;
  return { ...hall, ...(behind[0] && !blind ? { behind: behind[0] } : {}), lost: net !== undefined && net < 0,
    fact: `${night.town} drew ${night.attendance.toLocaleString('en-US')} of ${night.capacity.toLocaleString('en-US')}${made}`, reason: blind ? '' : reason,
    action: key === 'price' ? 'price' : 'town' };
}

// Reserve luck for a fall with no booking explanation. Within each class compare multiples
// of 5% of the house and a quarter star. Ties retain the earlier night and match.
type Ranked = Pick<PaperPick, 'key' | 'score'>;
function order(a: Ranked, b: Ranked): number {
  return Number(a.key === 'luck') - Number(b.key === 'luck') || Math.abs(b.score) - Math.abs(a.score);
}

/** Both lists use the same two-week rest, regardless of town, pair or sign. */
function choose(r: WeekReport, rest: CauseRest) {
  const up: Candidate[] = [], down: Candidate[] = [];
  const led = new Set(rest.flat());
  for (const row of candidates(r).sort(order)) {
    if (led.has(row.key)) continue;
    const [side, against] = row.score > 0 ? [up, down] : [down, up];
    // One match, or one hall, is in one list (I502, the owner's testing: it was in both): where it matters more, with its best reason the other way beside it.
    const twin = against.find((x) => x.night === row.night && x.match === row.match);
    if (twin) { twin.but ??= row; continue; }
    // Nor is one pairing, or one hall, on both sides for two different nights (I516).
    if (against.some(x => x.subject === row.subject)) continue;
    if (side.length === 3 || side.some(x => x.subject === row.subject || x.key === row.key)) continue;
    side.push(row);
    if (side.length === 1) led.add(row.key);
    if (up.length === 3 && down.length === 3) break;
  }
  return { up, down };
}

/** Calculate before packing. The archive drops the ninth-oldest forecast, which would otherwise
 * change the leaders of every later week. Reports without this field replay in publication order. */
export function restingCauses(week: number, history: readonly WeekReport[]): CauseRest {
  const previous = history.findLast(r => r.week < week && r.forecast?.causes);
  if (!previous || previous.week < week - 2) return [[], []];
  const rest = previous.forecast!.causes!.rest ?? restingCauses(previous.week, history);
  const { up, down } = choose(previous, rest);
  const keys = [...up.slice(0, 1), ...down.slice(0, 1)].map(x => x.key);
  return previous.week === week - 2 ? [[], keys] : [keys, rest[0]];
}

export function paperPicks(report: WeekReport, history: readonly WeekReport[], blind: boolean, c: Constants) {
  if (!report.forecast?.causes) return { up: [], down: [] };
  const { up, down } = choose(report, report.forecast.causes.rest ?? restingCauses(report.week, history));
  const print = (row: Candidate) => explain(row, report, blind, c);
  return { up: up.map(print), down: down.map(print) };
}

export function firstCause(r: WeekReport, history: readonly WeekReport[], c: Constants): string | null {
  const { up, down } = paperPicks(r, history, false, c);
  const top = [...up, ...down].sort(order)[0];
  if (!top) return null;
  const place = top.match ? `${top.match.a} vs ${top.match.b} in ${top.night.town}` : top.night.town;
  return `${place}. ${top.reason}`;
}
