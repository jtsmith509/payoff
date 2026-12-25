/**
 * The Office in pictures (I519, backlog 211): the arithmetic behind them. Pure, so every figure on the page can be tested
 * against the books it comes from: where a dollar went, what the road leaves at each price, a crowd drawn as figures,
 * what a wrestler costs and brings in, and how long a "Keep him" holds. Amounts are in cents.
 */

/** What the pictures read of a week in the promotion's books (`WeekRecord`). */
export interface PictureWeek {
  readonly outflow: number;
  readonly net: number;
  readonly oneTime?: number;
  readonly pay: Readonly<Record<string, number>>;
  readonly shows: readonly { readonly gate: number; readonly concessions: number; readonly rent: number }[];
}
export const PICTURE_WEEKS = 4;
const mean = (xs: readonly number[]) => (xs.length ? xs.reduce((a, x) => a + x, 0) / xs.length : 0);
const total = (xs: readonly number[]) => xs.reduce((a, x) => a + x, 0);

export type PieceKey = 'pay' | 'halls' | 'rest' | 'december' | 'kept';
export interface DollarCut {
  /** How many weeks it read. */ readonly weeks: number;
  /** What came in, and what was left, a week. */ readonly come: number; readonly net: number;
  /** Cents of each dollar that came in, in order. */ readonly pieces: readonly { readonly key: PieceKey; readonly cents: number }[];
  /** Cents paid out past the dollar, from the bank. */ readonly over: number;
  readonly kept: number;
}
/**
 * Each dollar that came in, cut by where it went. What came in is the week's change in cash plus everything paid out, so a
 * station's fee and a refund count without being named. The cuts are rounded where they fall, so the pieces always add up.
 */
export function dollarCut(history: readonly PictureWeek[]): DollarCut | null {
  const weeks = history.slice(-PICTURE_WEEKS);
  const net = mean(weeks.map((w) => w.net)), out = mean(weeks.map((w) => w.outflow)), come = net + out;
  if (!weeks.length || come <= 0) return null;
  const pay = mean(weeks.map((w) => total(Object.values(w.pay)))), halls = mean(weeks.map((w) => total(w.shows.map((s) => s.rent)))), december = mean(weeks.map((w) => w.oneTime ?? 0));
  const at = (x: number) => Math.round((100 * x) / come);
  const cuts = [at(pay), at(pay + halls), at(out - december), at(out)], gone = cuts[3]!;
  const pieces = ([['pay', cuts[0]!], ['halls', cuts[1]! - cuts[0]!], ['rest', cuts[2]! - cuts[1]!], ['december', gone - cuts[2]!], ['kept', 100 - gone]] as const)
    .filter(([, cents]) => cents > 0).map(([key, cents]) => ({ key, cents }));
  return { weeks: weeks.length, come, net, pieces, over: Math.max(0, gone - 100), kept: Math.max(0, 100 - gone) };
}
export const weeksWords = (n: number): string => (n <= 1 ? 'Last week' : `The last ${n === 2 ? 'two' : n === 3 ? 'three' : 'four'} weeks, on average`);

/** The nine prices the columns stand at: four either side of the one in force, no lower than the floor, moved along when the price chosen goes past an end. */
export function columnPrices(inForce: number, chosen: number, floor: number, step: number): number[] {
  const last = 8 * step, first = Math.max(floor, inForce - 4 * step);
  const from = chosen < first ? Math.max(floor, chosen) : chosen > first + last ? chosen - last : first;
  return Array.from({ length: 9 }, (_, k) => from + k * step);
}
/** Prices this close to the best leave the road about the same. */
const ABOUT_THE_SAME = 0.96;
/** What the road leaves at each price: every column against the best one, and the run of prices that come out about the same. */
export function roadPrices(rows: readonly { readonly price: number; readonly leaves: number }[]): {
  rows: { price: number; leaves: number; height: number }[]; flat: { from: number; to: number } | null } {
  const best = Math.max(0, ...rows.map((r) => r.leaves)), near = rows.filter((r) => best > 0 && r.leaves >= ABOUT_THE_SAME * best);
  return { rows: rows.map((r) => ({ ...r, height: best > 0 ? Math.max(0, r.leaves / best) : 0 })),
    flat: near.length > 1 ? { from: near[0]!.price, to: near.at(-1)!.price } : null };
}

/** People a drawn figure stands for. */
export const PER_FIGURE = 50;
/**
 * A hall's crowd drawn as figures: `sure` to count on, `may` up to the most who may come, `all` the seats. A house short of
 * full always shows an empty seat, and a house with anybody in it shows somebody.
 */
export function crowdFigures(capacity: number, low: number, high: number): { all: number; sure: number; may: number } {
  const all = Math.max(1, Math.round(capacity / PER_FIGURE));
  const of = (x: number) => (x >= capacity ? all : x <= 0 ? 0 : Math.min(all - 1, Math.max(1, Math.round(x / PER_FIGURE))));
  const sure = of(low);
  return { all, sure, may: Math.max(sure, of(high)) };
}

const n = (x: number) => Math.round(x).toLocaleString('en-US');
/** A hall's expected crowd, on two short lines. */
export const hallWords = (capacity: number, low: number, high: number): [string, string] => (low >= capacity ? [n(capacity), 'a full house']
  : high >= capacity ? [`${n(low)} up to`, `a full ${n(capacity)}`] : [low === high ? n(low) : `${n(low)}–${n(high)}`, `of ${n(capacity)}`]);
/** A Saturday's crowd in a sentence: what to count on, and how many more may come. Easy leads with the middle and the gate. */
export function saturdaySaid(level: 'easy' | 'standard' | 'hard', capacity: number, f: { low: number; mid: number; high: number; floorOnly: boolean }, price: number): string {
  if (f.low >= capacity) return `**A full house: ${n(capacity)}.**`;
  if (level === 'easy') return `**About ${n(f.mid)} paid, and about $${n((f.mid * price) / 100)} at the gate.** Count on ${n(f.low)}.`;
  return `**Count on ${n(f.low)}.** ${f.floorOnly ? 'Every Saturday there has sold out, so the rest may well come.' : f.high >= capacity ? 'A good night fills it.' : `As many as ${n(f.high)} may come.`}`;
}

interface Drawing { readonly id: string; readonly starPower: number; readonly status: string }
interface Figures { readonly cost: number; readonly brings: number }
/**
 * What a wrestler costs a week and what his name brings in, by the office's own rule (`valuePerCost`): the houses and the
 * stands, shared out by Drawing Power. A newcomer's cost is his guarantee and his points of a week's gate; what he'd bring in
 * is his share of the same houses with him on the roster, so the figure doesn't move when he signs. Somebody who joined during those weeks is counted from his first check, and one who
 * hasn't had a check yet has no figures.
 */
export function manFigures(roster: readonly Drawing[], history: readonly PictureWeek[]): {
  known: boolean; everybody: number; of(id: string, starPower: number): Figures | null; newcomer(starPower: number, ask: { guarantee: number; points: number }): Figures } {
  const weeks = history.slice(-PICTURE_WEEKS);
  const gate = mean(weeks.map((w) => total(w.shows.map((s) => s.gate)))), houses = gate + mean(weeks.map((w) => total(w.shows.map((s) => s.concessions))));
  const paid = mean(weeks.map((w) => total(Object.values(w.pay)))), draw = total(roster.filter((r) => r.status === 'active').map((r) => r.starPower + 1));
  const brings = (sp: number, among = draw) => (draw > 0 ? (houses * (sp + 1)) / among : 0);
  return { known: weeks.length > 0 && houses > 0 && draw > 0, everybody: paid > 0 ? houses / paid : 0,
    of: (id, sp) => {
      const first = weeks.findIndex((w) => (w.pay[id] ?? 0) > 0);
      return first < 0 ? null : { cost: mean(weeks.slice(first).map((w) => w.pay[id] ?? 0)), brings: brings(sp) };
    },
    newcomer: (sp, ask) => ({ cost: ask.guarantee + (gate * ask.points) / 100, brings: brings(sp, draw + sp + 1) }) };
}

/** The player's no to the booker (backlog 211): what he asked, and how things stood. `rate` is what the man brings in for a dollar. */
export interface KeptAsk { kind: 'hire' | 'release'; week: number; cash: number; rate: number; active: number }
type Now = Omit<KeptAsk, 'kind'>;
/** How many weeks a no holds: this one and the three after it. */
const KEPT_WEEKS = 4;
/**
 * Whether a no still stands. It holds a month, unless things change: he brings in a quarter less for each dollar he's paid
 * (or, for a signing, a quarter more), the bank has half what it had, or the roster has got shorter since.
 */
export function askSettled(no: KeptAsk | undefined, kind: KeptAsk['kind'], now: Now): boolean {
  if (!no || no.kind !== kind || now.week < no.week || now.week >= no.week + KEPT_WEEKS) return false;
  return kind === 'release' ? now.rate >= 0.75 * no.rate && now.cash > no.cash / 2 : now.rate <= 1.25 * no.rate && now.active >= no.active;
}
/** The answers on a save, less any it can't have written: a no from a week still to come, or one that says nothing. */
export function readKept(raw: unknown, week: number): Record<string, KeptAsk> | undefined {
  if (typeof raw !== 'object' || raw === null || Array.isArray(raw)) return undefined;
  const ok = Object.entries(raw as Record<string, KeptAsk | null>).flatMap(([id, x]) => x && (x.kind === 'hire' || x.kind === 'release') && Number.isInteger(x.week) && x.week > 0 && x.week <= week
    && Number.isFinite(x.cash) && Number.isFinite(x.rate) && Number.isInteger(x.active) ? [[id, { kind: x.kind, week: x.week, cash: x.cash, rate: x.rate, active: x.active }] as const] : []);
  return ok.length ? Object.fromEntries(ok) : undefined;
}
/** The answers with this one put in, or taken back (null), and the ones that have run out let go. */
export function keepAsk(all: Readonly<Record<string, KeptAsk>> | undefined, id: string, no: KeptAsk | null, week: number): Record<string, KeptAsk> | undefined {
  const next = Object.fromEntries(Object.entries(all ?? {}).filter(([k, x]) => k !== id && week < x.week + KEPT_WEEKS));
  if (no) next[id] = no;
  return Object.keys(next).length ? next : undefined;
}
