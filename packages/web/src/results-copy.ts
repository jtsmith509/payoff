/**
 * An ordinary week's results (the text pilot, TEXT-PLAN §5): "Your calls" holds only what the owner set; the pointers
 * that aren't calls go to their own lines; each result is said once. Pure, so the wording can be tested on its own.
 */
import type { FeudEndHow } from './plans';
import { FEUD_LAPSE_WEEKS } from '@payoff/engine';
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

/** A price the owner changed, with what it drew: "Tickets $1.75 → $2.00 · 7,412 paid on the loop." */
export const priceCallText = (o: { which: 'Road' | 'Saturday'; from: number; to: number; drew: string }): string => `${o.which === 'Road' ? 'Tickets' : 'Saturday tickets'} ${money(o.from)} → ${money(o.to)} · ${o.drew}.`;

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

export function feudEndLine(ends: ReadonlyArray<{ a: string; b: string; how: FeudEndHow }>): string | null {
  return [...ends].sort((a, b) => Number(b.how === 'blowoff') - Number(a.how === 'blowoff')).map(({ a, b, how }) => {
    const pair = `${a} and ${b}`;
    switch (how) {
      case 'blowoff': return `${pair} settled their feud.`;
      case 'apart': return `${pair} stopped working together.`;
      case 'lapsed': return `${pair} went ${FEUD_LAPSE_WEEKS} weeks without a match.`;
      case 'left': return `${pair} ended their feud when one of them left the roster.`;
      case 'dropped': return `The office dropped the feud between ${pair}.`;
      case 'faded': return `The heat ran out between ${pair}.`;
    }
  }).join(' ') || null;
}

const ORDINALS = ['', 'first', 'second', 'third', 'fourth', 'fifth', 'sixth', 'seventh', 'eighth', 'ninth', 'tenth'];
/** "third", "14th", "22nd". */
const ordinal = (k: number): string => ORDINALS[k] ?? `${k}${k % 100 >= 11 && k % 100 <= 13 ? 'th' : ['th', 'st', 'nd', 'rd'][k % 10] ?? 'th'}`;
/**
 * One streak for several sold-out towns (the Version 225 review): a town on its first sell-out makes the line a first
 * one; towns that agree share their streak; towns that each sold out before, but on different runs or prices, are
 * 'mixed', left on their individual nightly rows.
 */
export function soldCommon<P>(streaks: ReadonlyArray<{ runs: number; was: P | null }>): { runs: number; was: P | null } | 'mixed' {
  if (!streaks.length || streaks.some((s) => s.runs < 2)) return { runs: 1, was: null };
  const [a] = streaks;
  return streaks.every((s) => s.runs === a!.runs && s.was === a!.was) ? { runs: a!.runs, was: a!.was } : 'mixed';
}

export function soldTake(o: { towns: readonly string[]; price: string; runs: number | 'mixed'; was: string | null }): { text: string; repeat: boolean } {
  const who = list(o.towns);
  if (o.runs === 'mixed') return { text: '', repeat: true };
  if (o.runs < 2) return { text: `${who} sold out at ${o.price}.`, repeat: false };
  if (o.was) {
    const direction = Number(o.price.slice(1)) > Number(o.was.slice(1)) ? 'up' : 'down';
    return { text: `${who} · Another sellout at ${o.price}, ${direction} from ${o.was}.`, repeat: false };
  }
  const streak = ordinal(o.runs);
  return { text: o.runs < 3 ? '' : `${who} · ${streak[0]!.toUpperCase()}${streak.slice(1)} straight sellout`, repeat: true };
}

/** Keep each forecast and comparison next to its own town. */
export function thinTake(towns: ReadonlyArray<{ name: string; paid: number; cap: number; below?: boolean; previous?: string }>): { line: string; detail: string | null } {
  const line = towns.map(t => `${t.name} · ${n(t.paid)} of ${n(t.cap)}${t.below ? ' · Below forecast' : ''}`).join(' · ');
  const detail = towns.flatMap(t => t.previous ? [`${t.name} · ${t.previous}`] : []).join('. ') || null;
  return { line, detail };
}
