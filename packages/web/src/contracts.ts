import { loadPinnedConstants } from '@payoff/constants';
import { gatePayoff, HALL_PER_SEAT, overhead, production, promotionSpend, staffSalaries, STANDARD_LOOP, sumPoints, toCents, travel, type RaiseAnswer } from '@payoff/engine';
import { signedRaises } from './raise-desk';

/** The Inbox uses the same active roster and deal order as the week's renewal decisions. */
interface Terms { guarantee: number; points: number }
interface Deal extends Terms { key: string; endsWeek: number }
type Reply = { kind: 'accept' } | { kind: 'let_go' } | ({ kind: 'counter' } & Terms);

export function contractsDue(
  roster: readonly { id: string; status: string; leaving?: true; deal?: { guarantee: number } }[],
  people: Readonly<Record<string, { deal?: Deal }>>,
  week: number,
  answers: Readonly<Record<string, Reply>>,
  /** The letter still open: an offer on it isn't the end of the talks until his last price is answered (D253). */
  open?: string | null,
) {
  const rows = roster.flatMap(({ id, status, deal: now, leaving }) => {
    // After each answer the Office view has the new terms. The world still has the expiring deal.
    const deal = people[id]?.deal;
    if (status !== 'active' || !deal || deal.endsWeek > week) return [];
    const key = 'renewal:' + deal.key, answer = key === open ? undefined : answers[key];
    const change = answer && now ? now.guarantee - deal.guarantee : 0;
    return [{ id, key, deal, answer, change, now, left: !!answer && !!leaving }];
  }).sort((a, b) => a.key < b.key ? -1 : 1);
  return { rows, left: rows.filter(x => !x.answer).length, change: rows.reduce((total, x) => total + x.change, 0) };
}

export type MoveKind = 'hire' | 'release';
export interface RosterMoves { hire: string | null; release: string | null; extraHires?: readonly string[]; extraReleases?: readonly string[] }

/** The Office's roster precedes both moves, even when the card already includes a new signing. */
export function rosterImpact(
  roster: readonly { id: string; deal?: Terms }[],
  pool: readonly { id: string; ask?: Terms }[],
  charges: Readonly<Record<string, number>> | undefined,
  before: RosterMoves,
  next: RosterMoves,
) {
  const signing = pool.find(r => r.id === next.hire)?.ask;
  const release = roster.find(r => r.id === next.release)?.deal;
  const withdrawn = [
    before.hire !== next.hire ? before.hire : null,
    before.release !== next.release ? before.release : null,
  ].filter((id): id is string => !!id);
  return {
    dirty: before.hire !== next.hire || before.release !== next.release,
    count: roster.length + Number(!!next.hire) - Number(!!next.release),
    change: (next.hire && !signing) || (next.release && !release) ? null : (signing?.guarantee ?? 0) - (release?.guarantee ?? 0),
    charge: next.hire ? charges?.[next.hire] ?? null : null,
    signing, release, withdrawn,
  };
}

/** Keep the first name in its original place so one choice produces the same receipt. */
export function namesFor(o: RosterMoves | null | undefined, kind: MoveKind): string[] {
  const first = o?.[kind];
  return first ? [first, ...((kind === 'hire' ? o?.extraHires : o?.extraReleases) ?? [])] : [];
}

export function choices(hires: string[], releases: string[]): RosterMoves {
  return { hire: hires[0] ?? null, release: releases[0] ?? null,
    ...(hires.length > 1 ? { extraHires: hires.slice(1) } : {}),
    ...(releases.length > 1 ? { extraReleases: releases.slice(1) } : {}) };
}

export function changePick(o: RosterMoves, kind: MoveKind, id: string, many: boolean): RosterMoves {
  const ids = namesFor(o, kind);
  const next = ids.includes(id) ? ids.filter(i => i !== id) : many || !ids.length ? [...ids, id] : ids;
  return kind === 'hire' ? choices(next, namesFor(o, 'release')) : choices(namesFor(o, 'hire'), next);
}

export function samePicks(a: RosterMoves, b: RosterMoves): boolean {
  return (['hire', 'release'] as const).every(k => {
    const names = namesFor(a, k), other = namesFor(b, k);
    return names.length === other.length && names.every(id => other.includes(id));
  });
}

interface Incumbent { id: string; division?: string; status?: string; deal?: Terms & { worth?: number }; raisePoints?: number }
interface Prospect { id: string; division?: string; ask?: Terms }

/** What the Office does about pay: raises to full worth, and the answers of salary talks (D257). */
export type PayMoves = RosterMoves & { raises?: readonly string[]; raiseTalks?: readonly RaiseAnswer[] };

/** The original Office roster precedes the signings and releases, even when revising a confirmed week. */
export function batch(roster: readonly Incumbent[], pool: readonly Prospect[], moves: PayMoves) {
  const signed = signedRaises(moves);
  const cuts = new Set(namesFor(moves, 'release')), adds = new Set(namesFor(moves, 'hire'));
  const stay = roster.filter(r => !cuts.has(r.id));
  const raises: { guarantee: number; worth: number }[] = [];
  const divisions = new Set<string>();
  let canBook = false;
  const available = (division = 'men') => {
    if (divisions.has(division)) canBook = true;
    divisions.add(division);
  };
  const contracts = stay.flatMap(r => {
    const sidelined = r.status === 'suspended' || r.status === 'away';
    if (!sidelined) available(r.division);
    if (!r.deal) return [];
    if (signed[r.id]) return [{ ...signed[r.id]!, sidelined }];
    if (!sidelined && moves.raises?.includes(r.id) && r.raisePoints !== undefined && r.deal.worth !== undefined) {
      raises.push({ guarantee: r.deal.guarantee, worth: r.deal.worth });
      return [{ guarantee: r.deal.worth, points: r.raisePoints, sidelined }];
    }
    return [{ ...r.deal, sidelined }];
  });
  for (const r of pool) if (adds.has(r.id) && r.ask) {
    available(r.division);
    contracts.push({ ...r.ask, sidelined: false });
  }
  const paid = contracts.filter(x => !x.sidelined);
  return { count: stay.length + adds.size, canBook, paid, raises, points: sumPoints(contracts.map(t => t.points)),
    guarantees: paid.reduce((n, t) => n + t.guarantee, 0) };
}

/** A comparable five-night illustration before there are receipts. Standard costs, reference price,
 * normal spending and the twelve highest shares. An idle signing still adds a guarantee. */
const standard = loadPinnedConstants();
export function sampleWeek(terms: readonly Terms[], cash: number) {
  const c = standard, gate = toCents(2000), nights = STANDARD_LOOP.length;
  const card = [...terms].sort((a,b) => b.points - a.points).slice(0, 2 * c.MAX_CARD_MATCHES);
  const workers = card.length;
  const payout = card.reduce((n,t) => n + gatePayoff(gate, t.points), 0);
  const hallRent = STANDARD_LOOP.reduce((n,t) => n + toCents(t.capacity * HALL_PER_SEAT), 0);
  const staff = staffSalaries(c);
  const extras = toCents(c.CONCESSION_PER_HEAD * Math.round(gate / 100 / c.PRICE_REF));
  const proceeds = nights * (gate + extras - payout - travel(workers + 2, c.OWNER_SKILL_PIVOT, c) - production('normal', c));
  const net = proceeds - hallRent - staff.announcer - staff.booker - promotionSpend('normal', c) - overhead(c.OWNER_SKILL_PIVOT, c)
    - terms.reduce((n,t) => n + t.guarantee, 0);
  return { gate, workers, nights, payout, net, weeks: net < 0 ? Math.floor(cash / -net) : null };
}
