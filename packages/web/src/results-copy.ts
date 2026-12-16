/**
 * An ordinary week's results (the text pilot, TEXT-PLAN §5): "Your calls" holds only what the owner set; the pointers
 * that aren't calls go to their own lines; each result is said once. Pure, so the wording can be tested on its own.
 */
import { feudEndWhy, type FeudEndHow } from './plans';
export type DecisionKind = 'call' | 'booker' | 'money' | 'territory';
export interface DecisionLine { text: string; go?: 'books' | 'inbox'; bout?: string; kind?: DecisionKind }

/** The week's decision lines by kind. A line without a kind (a report saved before the pilot) is a call, as it was shown. */
export function splitDecisions(ds: readonly DecisionLine[] | undefined): Record<'calls' | 'booker' | 'money' | 'territory', DecisionLine[]> {
  const out = { calls: [] as DecisionLine[], booker: [] as DecisionLine[], money: [] as DecisionLine[], territory: [] as DecisionLine[] };
  for (const d of ds ?? []) (d.kind === 'booker' ? out.booker : d.kind === 'money' ? out.money : d.kind === 'territory' ? out.territory : out.calls).push(d);
  return out;
}

const money = (cents: number) => `$${(cents / 100).toFixed(2)}`;
const n = (x: number) => Math.round(x).toLocaleString('en-US');
/** "A", "A and B", "A, B and C". */
const list = (xs: readonly string[]) => (xs.length < 2 ? xs.join('') : `${xs.slice(0, -1).join(', ')} and ${xs.at(-1)}`);

/** A price the owner changed, with what it drew: "Road price $1.75 → $2.00: 7,412 paid on the loop." */
export const priceCallText = (o: { which: 'Road' | 'Saturday'; from: number; to: number; drew: string }): string => `${o.which} price ${money(o.from)} → ${money(o.to)}: ${o.drew}.`;

/** The parts of the Office's answer that are the owner's own: what differs from the office's proposal for the week. */
export interface OwnerCallFields { ticketPrice: number; saturdayPrice?: number | null; saturdayBy?: string; hire?: string | null; release?: string | null; visitor?: unknown; bids?: unknown }
/** What the owner changed from the office's proposal (the text pilot's final review): a delegated week, whose answer is
 * the proposal, names nothing, though the office signed or released a man; a Saturday priced by the office's rule is the office's. */
export function ownerCalls(proposal: OwnerCallFields, own: OwnerCallFields): { road: boolean; sat: boolean; hire: string | null; release: string | null; visitor: boolean; bids: boolean } {
  const same = (a: unknown, b: unknown) => JSON.stringify(a ?? null) === JSON.stringify(b ?? null);
  const hire = own.hire ?? null, release = own.release ?? null;
  return {
    road: own.ticketPrice !== proposal.ticketPrice,
    sat: own.saturdayBy !== 'office' && (own.saturdayPrice ?? null) !== (proposal.saturdayPrice ?? null),
    hire: hire !== (proposal.hire ?? null) ? hire : null,
    release: release !== (proposal.release ?? null) ? release : null,
    visitor: !same(own.visitor, proposal.visitor),
    bids: !same(own.bids, proposal.bids),
  };
}

/** A signing or a release: "Signed Pete Rourke. Released Al Burke." Nothing when there was neither. */
export function rosterCallText(o: { hired: readonly string[]; released: readonly string[] }): string | null {
  const parts = [o.hired.length ? `Signed ${list(o.hired)}.` : null, o.released.length ? `Released ${list(o.released)}.` : null].filter(Boolean);
  return parts.length ? parts.join(' ') : null;
}

/** The feuds that ended this week in one line: blown off first, then the others by how they ended (D209). */
export function feudEndLine(ends: ReadonlyArray<{ a: string; b: string; how: FeudEndHow }>): string | null {
  const pair = (e: { a: string; b: string }) => `${e.a}–${e.b}`;
  const off = ends.filter((e) => e.how === 'blowoff').map(pair);
  const why = (how: Exclude<FeudEndHow, 'blowoff'>) => (how === 'apart' ? 'they stopped working together' : feudEndWhy(how));
  const hows = [...new Set(ends.map((e) => e.how))].filter((h): h is Exclude<FeudEndHow, 'blowoff'> => h !== 'blowoff');
  const parts = [off.length ? `${list(off)} ${off.length === 1 ? 'was' : 'were'} blown off.` : null,
    ...hows.map((h) => { const ps = ends.filter((e) => e.how === h).map(pair); return `${list(ps)} ${ps.length === 1 ? 'is' : 'are'} over: ${why(h)}.`; })].filter(Boolean);
  return parts.length ? parts.join(' ') : null;
}

const ORDINALS = ['', 'first', 'second', 'third', 'fourth', 'fifth', 'sixth', 'seventh', 'eighth', 'ninth', 'tenth'];
/** "third", "14th", "22nd". */
const ordinal = (k: number): string => ORDINALS[k] ?? `${k}${k % 100 >= 11 && k % 100 <= 13 ? 'th' : ['th', 'st', 'nd', 'rd'][k % 10] ?? 'th'}`;
/**
 * The sold-out takeaway (Version 225: it said the same sentence every week). `runs` counts the visits in a row the first
 * town sold out, this one included; `was` is the last visit's price when it differs. A repeat at an unchanged price is
 * told as one and is no longer the week's lead; a sell-out after a price change is news.
 */
/**
 * One streak for several sold-out towns (the Version 225 review): a town on its first sell-out makes the line a first
 * one; towns that agree share their streak; towns that each sold out before, but on different runs or prices, are
 * 'mixed', told as again without a count.
 */
export function soldCommon<P>(streaks: ReadonlyArray<{ runs: number; was: P | null }>): { runs: number; was: P | null } | 'mixed' {
  if (!streaks.length || streaks.some((s) => s.runs < 2)) return { runs: 1, was: null };
  const [a] = streaks;
  return streaks.every((s) => s.runs === a!.runs && s.was === a!.was) ? { runs: a!.runs, was: a!.was } : 'mixed';
}

export function soldTake(o: { towns: readonly string[]; price: string; runs: number | 'mixed'; was: string | null }): { text: string; repeat: boolean } {
  const who = list(o.towns);
  if (o.runs === 'mixed') return { text: `${who} sold out again at ${o.price}: each sold out on its visit before as well, so demand there still runs above the hall.`, repeat: false };
  if (o.runs < 2) return { text: `${who} sold out at ${o.price}, so demand there ran above the hall. The price is yours to weigh against the crowd.`, repeat: false };
  if (o.was) return { text: `${who} sold out again at ${o.price}, after ${o.was} on the visit before: demand still ran above the hall.`, repeat: false };
  return { text: `${who} sold out again at ${o.price}, the ${ordinal(o.runs)} visit running at that price. A full hall turns people away; the price is yours to weigh.`, repeat: true };
}

/**
 * The hint for towns that ran thin (`lead-take`): the town and the figure in the line, what "under the forecast" means in
 * a detail. `verdict` is null on Hard or without a forecast; a fact the hint carries (the miss repeats) stays visible.
 */
export function thinTake(o: { towns: ReadonlyArray<{ name: string; paid: number; cap: number }>; verdict: 'under' | 'about' | 'some' | null; again: boolean }): { line: string; detail: string | null } {
  const one = o.towns.length === 1;
  const figs = one ? `${o.towns[0]!.name}: ${n(o.towns[0]!.paid)} of ${n(o.towns[0]!.cap)}` : o.towns.map((t) => `${t.name} ${n(t.paid)} of ${n(t.cap)}`).join(' · ');
  const sep = one ? ', ' : ': ';
  if (o.verdict === null) return { line: `${figs}.`, detail: null };
  if (o.verdict === 'about') return { line: `${figs}${sep}about what the office forecast.`, detail: `The office forecast about that crowd, so it isn't bad luck: at this price and with this card, that's what ${one ? 'the town draws' : 'those towns draw'}. The price is the lever, or a stronger card there.` };
  if (o.verdict === 'some') return { line: `${figs}${sep}partly foreseen by the office.`, detail: 'Some of that the office foresaw and some it didn\'t: compare their recent visits before you move the price.' };
  if (o.again) return { line: `${figs}${sep}under the forecast. ${one ? 'It' : 'Some of them'} came in under it on the last visit too.`, detail: `The office may be reading ${one ? 'it' : 'them'} high at this price. Compare the visits before you trust the forecast there.` };
  return { line: `${figs}${sep}under the forecast. One visit isn't a trend.`, detail: 'Under the forecast means a worse night than the price and the card called for.' };
}
