/**
 * The office's paper (D179, docs/PAPER-PLAN.md), slice 1: each wrestler's weekly check and the pay envelope's slip.
 * Read from the week's ledger as it commits, never computed again: the guarantee (or the retainer before personal
 * deals), and a payoff for each night worked with its day and town. The save keeps the last eight weeks, the check
 * numbers counting up through the run, and each wrestler's keepsakes: his first big main event, a Classic's payoff and
 * the largest check he has had from the office.
 */
import type { LedgerEntry, SimEvent, Weekday } from '@payoff/engine';

/** The first check a run writes. */
export const FIRST_CHECK = 1001;
/** How many weeks of checks the save keeps (the Books' eight weeks). */
export const PAY_WEEKS = 8;

/** One night's payoff on the slip. */
export interface PayNight {
  readonly day: Weekday;
  readonly townId: string;
  /** Dollars and cents, as cents. */
  readonly amount: number;
  /** The night's card: the loop, a big Saturday or the Classic. */
  readonly kind: 'loop' | 'big' | 'tentpole';
  /** He worked the night's main event. */
  readonly main: boolean;
}

/** A wrestler's check for one week, with its slip. */
export interface PayCheck {
  readonly id: string;
  readonly no: number;
  readonly week: number;
  /** The week's guarantee under his deal (0 under the flat retainer). */
  readonly guarantee: number;
  /** The flat retainer, before personal deals (0 under a deal). */
  readonly retainer: number;
  readonly nights: readonly PayNight[];
  readonly total: number;
}

/** Why a check is kept in his file. */
export type KeepWhy = 'first-main' | 'classic' | 'largest';
export interface Keepsake { readonly why: readonly KeepWhy[]; readonly check: PayCheck }

/** The save's pay paper. */
export interface PayBook {
  /** The next check's number. */
  readonly next: number;
  /** The last PAY_WEEKS weeks' checks, oldest first. */
  readonly weeks: ReadonlyArray<{ readonly week: number; readonly checks: readonly PayCheck[] }>;
  /** Each wrestler's kept checks, oldest first. */
  readonly keep: Readonly<Record<string, readonly Keepsake[]>>;
}

const PAY_ACCOUNTS = new Set(['guarantee', 'retainer', 'payoff']);

/**
 * A week's checks from its ledger, numbered from `from` in the order of the wrestlers' IDs: everyone the week paid,
 * a guarantee or retainer and the nights he worked. The total is what the ledger paid him, to the cent.
 */
export function checksOf(week: number, ledger: readonly LedgerEntry[], events: readonly SimEvent[], from: number): PayCheck[] {
  const by = new Map<string, { guarantee: number; retainer: number; nights: PayNight[] }>();
  // Each night's card and its main event, from the night's results.
  const night = new Map<string, { kind: PayNight['kind']; main: Set<string> }>();
  for (const e of events) {
    if (e.type !== 'match_result' || !e.day) continue;
    const p = e.payload as { cardKind?: string; index?: number; matchCount?: number };
    const n = night.get(e.day) ?? { kind: (p.cardKind === 'big' || p.cardKind === 'tentpole' ? p.cardKind : 'loop') as PayNight['kind'], main: new Set<string>() };
    if (p.index !== undefined && p.index === Number(p.matchCount) - 1) for (const x of e.participants) n.main.add(x);
    night.set(e.day, n);
  }
  for (const e of [...ledger].sort((a, b) => a.seq - b.seq)) {
    if (!e.party || !PAY_ACCOUNTS.has(e.account) || e.week !== week) continue;
    const r = by.get(e.party) ?? { guarantee: 0, retainer: 0, nights: [] };
    const amount = -e.amount;
    if (e.account === 'guarantee') r.guarantee += amount;
    else if (e.account === 'retainer') r.retainer += amount;
    else {
      const n = e.day ? night.get(e.day) : undefined;
      r.nights.push({ day: e.day ?? 'Sat', townId: e.townId ?? '', amount, kind: n?.kind ?? 'loop', main: !!n?.main.has(e.party) });
    }
    by.set(e.party, r);
  }
  return [...by.keys()].sort().map((id) => {
    const r = by.get(id)!;
    return { id, week, guarantee: r.guarantee, retainer: r.retainer, nights: r.nights, total: r.guarantee + r.retainer + r.nights.reduce((a, n) => a + n.amount, 0) };
  }).filter((x) => x.total > 0).map((x, k) => ({ ...x, no: from + k }));
}

/** The reasons a week's check joins his keepsakes, given what he has kept already. */
export function keepWhy(check: PayCheck, kept: readonly Keepsake[]): KeepWhy[] {
  const why: KeepWhy[] = [];
  if (!kept.some((k) => k.why.includes('first-main')) && check.nights.some((n) => n.main && n.kind !== 'loop')) why.push('first-main');
  if (check.nights.some((n) => n.kind === 'tentpole')) why.push('classic');
  const largest = kept.find((k) => k.why.includes('largest'));
  if (!largest || check.total > largest.check.total) why.push('largest');
  return why;
}

/** The book after a week commits: its checks, the next number, and the keepsakes (the largest moves to the new one). */
export function recordPay(book: PayBook | undefined, week: number, ledger: readonly LedgerEntry[], events: readonly SimEvent[]): PayBook {
  const was = book ?? { next: FIRST_CHECK, weeks: [], keep: {} };
  const checks = checksOf(week, ledger, events, was.next);
  const keep: Record<string, readonly Keepsake[]> = { ...was.keep };
  for (const c of checks) {
    const kept = keep[c.id] ?? [];
    const why = keepWhy(c, kept);
    if (!why.length) continue;
    const rest = why.includes('largest') ? kept.map((k) => ({ ...k, why: k.why.filter((w) => w !== 'largest') })).filter((k) => k.why.length) : kept;
    keep[c.id] = [...rest, { why, check: c }];
  }
  return {
    next: was.next + checks.length,
    weeks: [...was.weeks.filter((w) => w.week !== week), { week, checks }].slice(-PAY_WEEKS),
    keep,
  };
}

/** A wrestler's check for a week, if the book has it. */
export const checkFor = (book: PayBook | undefined, id: string, week: number): PayCheck | null =>
  book?.weeks.find((w) => w.week === week)?.checks.find((c) => c.id === id) ?? null;

/** His latest check in the book. */
export function latestCheck(book: PayBook | undefined, id: string): PayCheck | null {
  for (const w of [...(book?.weeks ?? [])].reverse()) { const c = w.checks.find((x) => x.id === id); if (c) return c; }
  return null;
}

/** After a reload the same numbered check is two objects. Keep its reasons, and any other checks, even on a tie. */
export function fileChecks(book: PayBook | undefined, id: string): { latest: Keepsake | null; kept: readonly Keepsake[] } {
  const check = latestCheck(book, id), kept = book?.keep[id] ?? [];
  if (!check) return { latest: null, kept };
  const same = kept.find(k => k.check.no === check.no && k.check.week === check.week && k.check.id === id);
  return { latest: { check, why: same?.why ?? [] }, kept: kept.filter(k => k !== same) };
}

const ONES = ['', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve', 'thirteen', 'fourteen', 'fifteen', 'sixteen', 'seventeen', 'eighteen', 'nineteen'];
const TENS = ['', '', 'twenty', 'thirty', 'forty', 'fifty', 'sixty', 'seventy', 'eighty', 'ninety'];
function under1000(n: number): string {
  const h = Math.floor(n / 100), r = n % 100;
  const rest = r < 20 ? ONES[r]! : `${TENS[Math.floor(r / 10)]}${r % 10 ? `-${ONES[r % 10]}` : ''}`;
  return [h ? `${ONES[h]} hundred` : '', rest].filter(Boolean).join(' ');
}
/** The amount in words as a check writes it: "Two hundred forty-five and 50/100". */
export function amountWords(cents: number): string {
  const dollars = Math.floor(cents / 100), c = cents % 100;
  const parts: string[] = [];
  const m = Math.floor(dollars / 1_000_000), t = Math.floor((dollars % 1_000_000) / 1000), u = dollars % 1000;
  if (m) parts.push(`${under1000(m)} million`);
  if (t) parts.push(`${under1000(t)} thousand`);
  if (u) parts.push(under1000(u));
  const w = parts.length ? parts.join(' ') : 'no';
  return `${w[0]!.toUpperCase()}${w.slice(1)} and ${String(c).padStart(2, '0')}/100`;
}

/** What the file says about a keepsake. */
export const KEEP_WORDS: Record<KeepWhy, string> = { 'first-main': 'First main event on a big night', classic: 'The Classic\'s payoff', largest: 'The largest check from the office' };

const isNum = (x: unknown): x is number => typeof x === 'number' && Number.isFinite(x);
const validCheck = (x: unknown): x is PayCheck => {
  const c = x as PayCheck;
  return !!c && typeof c === 'object' && typeof c.id === 'string' && isNum(c.no) && isNum(c.week) && isNum(c.guarantee) && isNum(c.retainer) && isNum(c.total)
    && Array.isArray(c.nights) && c.nights.every((n) => !!n && typeof n.day === 'string' && typeof n.townId === 'string' && isNum(n.amount) && typeof n.main === 'boolean' && ['loop', 'big', 'tentpole'].includes(n.kind));
};
/** A saved pay book, or null when it isn't one (the save loads without it, and the next week starts a new book). */
export function validPayBook(x: unknown): x is PayBook {
  const b = x as PayBook;
  return !!b && typeof b === 'object' && isNum(b.next) && Array.isArray(b.weeks)
    && b.weeks.every((w) => !!w && isNum(w.week) && Array.isArray(w.checks) && w.checks.every(validCheck))
    && !!b.keep && typeof b.keep === 'object' && Object.values(b.keep).every((ks) => Array.isArray(ks) && ks.every((k) => Array.isArray(k.why) && validCheck(k.check)));
}
