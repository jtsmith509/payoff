/**
 * The Circuit Report (I474, backlog 117's Review 24): why the same card drew differently in five towns. It reports, and
 * nothing else: every reason is one the week saved as it ran, and a change small enough to be luck is given none. What
 * sold the tickets is kept apart from what happened after the bell. Pure, so the words can be tested on their own.
 */
import type { HouseCause, HouseEffects } from '@payoff/engine';
import type { Difficulty } from '../save';
import { priceLine } from '../recap-notes';
import { buzzLine, type MatchLine, type NightLine, type WeekReport } from '../report';
import { starText } from './formatters';

export interface Visit { readonly r: WeekReport; readonly n: NightLine }
/** `full` sold out both times, `even` within luck, `gone` a week whose reasons weren't kept, `unclear` a real change nothing on file explains. */
export interface TownReasons { kind: 'first' | 'full' | 'even' | 'gone' | 'unclear' | 'reasons'; lines: string[] }

/** What a house moves by itself, as a share of it: as far as the office's own forecast reaches either way. */
const BY_ITSELF = 0.125;
/** The least a reason has to have moved the house, and the least it has to have sold of the road, to be worth a line. */
const WORTH = 0.05;

type Sold = Exclude<HouseCause, 'price'>;
const SUBJECT: Record<Sold, string> = {
  heat: 'The feuds on the bill', sides: 'The wrestlers’ roles', settled: 'Rematches the crowd had seen settled',
  returns: 'Returning wrestlers', special: 'The special matches', closer: 'The closing speech a show earlier',
};
const DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const count = (n: number): string => Math.abs(n).toLocaleString('en-US');
const did = (n: number): string => `${n > 0 ? 'sold' : 'cost'} ${count(n)}`;
const full = (n: NightLine): boolean => n.attendance >= n.capacity;
const houseOf = (v: Visit): HouseEffects | undefined => v.r.forecast?.causes?.nights[v.r.nights.indexOf(v.n)]?.[0];

/** The tickets the week's broadcast sold for this very show (I439). */
const aired = ({ r, n }: Visit): number => { const o = r.tv?.offer; return o?.show && !o.show.big && o.show.week === r.week && o.show.townId === n.townId ? o.tickets?.count ?? 0 : 0; };
/** A match shown free costs the road's later nights, and the books keep only what it cost them together. */
const freeLine = ({ r, n }: Visit): string => {
  const o = r.tv?.offer, cost = o?.form === 'match' && !o.show ? o.tickets?.count ?? 0 : 0;
  return cost < 0 && DAYS.indexOf(n.day) > DAYS.indexOf(r.tv!.episode?.day ?? 'Sat') ? `he match ${r.tv!.station} showed free cost the road ${count(cost)} tickets in all.` : '';
};

function soldLine(who: string, it: string, now: number, was: number): string {
  if (!now) return `${who} ${did(was)} tickets last time, and made no difference to speak of here.`;
  const here = `${who} ${did(now)} tickets here`;
  return !was ? `${here}; last time ${it} made no difference to speak of.`
    : Math.sign(now) === Math.sign(was) ? `${here}, against ${count(was)} last time.` : `${here}; last time ${it} ${did(was)}.`;
}

/** A town's house against its last road show's: at most three reasons, strongest first, or why there are none. */
export function whyChanged(now: Visit, was: Visit | undefined): TownReasons {
  if (!was) return { kind: 'first', lines: ['The first show here on file. The next one can be set against it.'] };
  const { n } = now, before = was.n.attendance, change = n.attendance - before;
  if (full(n) && full(was.n)) return { kind: 'full', lines: ['Sold out again. A full hall can’t show how many more wanted in.'] };
  const spread = BY_ITSELF * before;
  if (!change) return { kind: 'even', lines: ['The same house as last time.'] };
  if (Math.abs(change) <= spread) return { kind: 'even', lines: ['Nothing in it. A house moves that much by itself.'] };
  const a = houseOf(now), b = houseOf(was);
  if (!a) return { kind: 'gone', lines: ['The books no longer keep that week’s reasons.'] };
  // Each saved figure is the house beside the same house without that reason, so a reason's part in the change is how far
  // that share moved: one that sold more only because more came is no reason at all.
  const share = (house: number, people = 0): number => (house > people ? house / (house - people) : 1);
  const paid = (v: Visit): number => Math.round(v.n.gate / v.n.attendance);
  const reasons = [...new Set([...Object.keys(a), ...Object.keys(b ?? {})])].flatMap((k) => {
    const key = k as HouseCause | 'gate';
    if (key === 'gate') return [];
    if (key === 'price') {
      // The saved price effect is against the town's last show of any kind: it's a reason here only if that was this one's price.
      const people = a.price ?? 0, old = Math.round((n.gate - (a.gate ?? 0)) / (n.attendance - people));
      return people && old === paid(was) ? [{ by: share(n.attendance, people), line: priceLine(n, people, a.gate ?? 0) }] : [];
    }
    return b ? [{ by: share(n.attendance, a[key]) / share(before, b[key]), line: soldLine(SUBJECT[key], key === 'closer' ? 'it' : 'they', a[key] ?? 0, b[key] ?? 0) }] : [];
  }).concat({ by: share(n.attendance, aired(now)) / share(before, aired(was)), line: soldLine(`The broadcast on ${(aired(now) ? now : was).r.tv?.station}`, 'it', aired(now), aired(was)) }).filter((x) => (x.by - 1) * change > 0 && Math.abs(x.by - 1) >= WORTH)
    .sort((x, y) => Math.abs(Math.log(y.by)) - Math.abs(Math.log(x.by))).slice(0, 3);
  // Two nights each move by themselves, so luck covers twice what it does for one.
  const free = change < 0 ? freeLine(now) && `T${freeLine(now)}` : freeLine(was) && `Last time, t${freeLine(was)}`, luck = 2 * spread;
  if (!reasons.length) return free ? { kind: 'reasons', lines: [free] } : !b ? { kind: 'gone', lines: ['The books no longer keep that week’s reasons.'] }
    : { kind: 'unclear', lines: [Math.abs(change) > luck ? 'Nothing on file explains it, and luck alone seldom moves a house this far.' : 'Nothing on file explains it. Two nights with the same bill can be a quarter apart by luck.'] };
  const left = change - before * (reasons.reduce((p, x) => p * x.by, 1) - 1);
  return { kind: 'reasons', lines: [...reasons.map((x) => x.line), ...(free ? [free] : full(n) ? ['The hall was full, so the bill may have drawn more than this.']
      : left * change > 0 && Math.abs(left) > luck ? [`That leaves about ${count(Math.round(left / 10) * 10)} of the change unexplained.`] : [])] };
}

/** The night itself, which sold none of its own tickets: the match the critic liked best, and which way the town's interest went. */
export function afterBell(n: NightLine, level: Difficulty): string {
  const best = n.matches.reduce<MatchLine | null>((x, m) => (m.critic !== null && m.critic > (x?.critic ?? -1) ? m : x), null);
  return [best && `${best.a} vs ${best.b} was the best of the night, ${starText(best.critic)}.`, buzzLine(n, level)].filter(Boolean).join(' ');
}

const road = (r: WeekReport): NightLine[] => r.nights.filter((n) => n.kind === 'loop');

/** What sold the tour in every town, said once: the week's one or two biggest reasons over the whole road. */
export function tourLine(r: WeekReport): string | null {
  const nights = road(r), paid = nights.reduce((sum, n) => sum + n.attendance, 0), { nights: rows, by } = r.forecast?.causes ?? {};
  const [first, second] = (Object.keys(SUBJECT) as Sold[]).map((key) => {
    const at = r.nights.flatMap((n, i) => (n.kind === 'loop' && rows?.[i]?.[0][key] ? [i] : []));
    const most = new Set(at.map((i) => { const m = r.nights[i]!.matches[(key === 'closer' ? undefined : by?.[i]?.[key])?.[0] ?? -1]; return m ? `${m.a} vs ${m.b}` : ''; }));
    return { key, sum: at.reduce((s, i) => s + rows![i]![0][key]!, 0), most: most.size === 1 ? [...most][0]! : '' };
  }).filter((x) => x.sum && Math.abs(x.sum) >= WORTH * paid).sort((x, y) => Math.abs(y.sum) - Math.abs(x.sum));
  if (!first) return null;
  return `${SUBJECT[first.key]} ${first.sum > 0 ? `sold ${count(first.sum)} of the road’s ${count(paid)} tickets` : `cost the road ${count(first.sum)} tickets`}${first.most && `, ${first.most} most of all`}.`
    + (second ? ` ${SUBJECT[second.key]} ${did(second.sum)}.` : '');
}

/** The road's figures added up, and what the rest of the week came to; no net for a week saved before nights kept one. */
export function roadWeek(r: WeekReport): { nights: number; paid: number; seats: number; gate: number; net: number | null; rest: number | null } | null {
  const nights = road(r), sum = (f: (n: NightLine) => number): number => nights.reduce((a, n) => a + f(n), 0);
  if (!nights.length) return null;
  const net = nights.every((n) => n.money) ? sum((n) => n.money!.net) : null;
  return { nights: nights.length, paid: sum((n) => n.attendance), seats: sum((n) => n.capacity), gate: sum((n) => n.gate), net, rest: net === null ? null : r.cashAfter - r.cashBefore - net };
}
