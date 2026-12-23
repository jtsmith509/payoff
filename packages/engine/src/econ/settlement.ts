import type { GateShare } from './share';
import type { Constants } from '@payoff/constants';
import { defineEntry } from '../registry/types';
import { cents, splitLargestRemainder, toCents, type Cents } from '../core/money';
import { assertFinite } from '../core/numeric';
import { clampGrade } from '../core/grades';
import { standingInput } from '../core/standing';
import type { DialLevel, OwnerArchetype } from '../model/types';

/**
 * Revenue and costs settled nightly and weekly (spec §5.5–5.6; brief §3a, §3.8).
 * Each line item is computed in float dollars and converted to cents once, at
 * settlement (D6: half away from zero).
 */

/**
 * How an owner grade moves a cost [override O102]: × (1 + k × (OWNER_SKILL_PIVOT − skill)/100), clamped to [0.5, 2].
 * Below the pivot he pays more, above it less. With pivot 50 and k 0.2 this is the spec's (1.1 − 0.2 × skill/100).
 */
export function skillCostFactor(skill: number, k = 0.2, pivot = 50): number {
  return Math.min(2, Math.max(0.5, 1 + k * (pivot - clampGrade(skill)) / 100));
}

/** M1a payoff dial by owner archetype (override O13). */
export function payoffDialForArchetype(a: OwnerArchetype): DialLevel {
  return a === 'old_schooler' ? 'high' : a === 'money_man' ? 'low' : 'normal';
}

export function payoffPct(dial: DialLevel, c: Constants): number {
  return dial === 'low' ? c.PAYOFF_PCT_LOW : dial === 'high' ? c.PAYOFF_PCT_HIGH : c.PAYOFF_PCT_NORMAL;
}

function assertAttendance(attendance: number): void {
  if (!Number.isSafeInteger(attendance) || attendance < 0) throw new Error(`attendance must be a non-negative integer, got ${attendance}`);
}

// ---- revenue ---------------------------------------------------------------

export interface RevenueInput { readonly attendance: number; readonly ticketPrice: Cents }
export interface Revenue { readonly gate: Cents; readonly concessions: Cents }

export function showRevenue({ attendance, ticketPrice }: RevenueInput, c: Constants): Revenue {
  assertAttendance(attendance);
  return { gate: cents(attendance * ticketPrice), concessions: toCents(attendance * c.CONCESSION_PER_HEAD) };
}

export const revenueEntry = defineEntry<RevenueInput, Revenue>({
  id: 'econ.revenue',
  specSection: '5.5',
  description: 'A show earns the gate (attendance × ticket price) plus concessions per head.',
  formulaText: 'gate = attendance × price;  concessions = attendance × CONCESSION_PER_HEAD',
  constants: ['CONCESSION_PER_HEAD'],
  compute: showRevenue,
  boundaryCases: [
    { input: { attendance: 2400, ticketPrice: cents(150) }, expected: { gate: 360_000, concessions: 60_000 }, note: '2,400 at $1.50 → $3,600 gate, $600 concessions' },
    { input: { attendance: 0, ticketPrice: cents(150) }, expected: { gate: 0, concessions: 0 }, note: 'empty house earns nothing' },
    { input: { attendance: 3, ticketPrice: cents(50) }, expected: { gate: 150, concessions: 75 }, note: 'price floor $0.50' },
  ],
});

export const priceValidEntry = defineEntry<{ ticketPrice: Cents }, boolean>({
  id: 'econ.price.valid',
  specSection: '12',
  description: 'A ticket price is legal when it is at least the floor and a whole number of price steps.',
  formulaText: 'valid ⇔ price ≥ PRICE_FLOOR and price is a multiple of PRICE_STEP',
  constants: ['PRICE_FLOOR', 'PRICE_STEP'],
  compute: ({ ticketPrice }: { ticketPrice: Cents }, c: Constants) => isValidPrice(ticketPrice, c),
  boundaryCases: [
    { input: { ticketPrice: cents(150) }, expected: true, note: 'reference price $1.50' },
    { input: { ticketPrice: cents(50) }, expected: true, note: 'exactly the floor' },
    { input: { ticketPrice: cents(25) }, expected: false, note: 'below the floor' },
    { input: { ticketPrice: cents(160) }, expected: false, note: 'not a multiple of $0.25' },
  ],
});

export function isValidPrice(ticketPrice: Cents, c: Constants): boolean {
  const step = toCents(c.PRICE_STEP);
  return Number.isSafeInteger(ticketPrice) && ticketPrice >= toCents(c.PRICE_FLOOR) && step > 0 && ticketPrice % step === 0;
}

// ---- nightly costs ---------------------------------------------------------

/** The talent's share of the night's gate: the archetype's dial, moved by the owner's Negotiation [override O102]. */
export function payoffPool(gate: Cents, dial: DialLevel, c: Constants, negotiation = c.OWNER_SKILL_PIVOT): Cents {
  return toCents((gate / 100) * Math.min(c.PAYOFF_SHARE_CAP, payoffPct(dial, c) * skillCostFactor(negotiation, c.NEGOTIATION_PAYOFF_K, c.OWNER_SKILL_PIVOT)));
}

export const payoffPoolEntry = defineEntry<{ gate: Cents; dial: DialLevel; negotiation?: number }, Cents>({
  id: 'econ.costs.payoff_pool',
  specSection: '5.6',
  description: "The night's talent pool is a dial-set share of the gate (30/35/40%), set by owner archetype in M1a.",
  formulaText: 'pool = gate × min(PAYOFF_SHARE_CAP, PAYOFF_PCT[dial] × (1 + NEGOTIATION_PAYOFF_K × (OWNER_SKILL_PIVOT − Negotiation)/100));  dial by archetype: Old-Schooler high, Money Man low, others normal  [overrides O13, O102, O104]',
  constants: ['PAYOFF_PCT_LOW', 'PAYOFF_PCT_NORMAL', 'PAYOFF_PCT_HIGH', 'NEGOTIATION_PAYOFF_K', 'OWNER_SKILL_PIVOT', 'PAYOFF_SHARE_CAP'],
  compute: ({ gate, dial, negotiation }: { gate: Cents; dial: DialLevel; negotiation?: number }, c: Constants) => payoffPool(gate, dial, c, negotiation),
  boundaryCases: [
    { input: { gate: cents(360_000), dial: 'normal' }, expected: 183_600, note: '51% of $3,600 = $1,836 (a pivot-grade negotiator; PAYOFF_PCT tuned, O102)' },
    { input: { gate: cents(360_000), dial: 'low' }, expected: 165_600, note: '46% (Money Man)' },
    { input: { gate: cents(360_000), dial: 'high' }, expected: 201_600, note: '56% (Old-Schooler)' },
    { input: { gate: cents(360_000), dial: 'high', negotiation: 20 }, expected: 266_112, note: 'an Old-Schooler negotiating at 20: 56% × 1.32 = 73.9%' },
    { input: { gate: cents(360_000), dial: 'high', negotiation: 0 }, expected: 270_000, note: '…at 0: 56% × 1.48 = 82.9%, capped at 75% of the gate (D112) [override O104]' },
    { input: { gate: cents(1), dial: 'normal' }, expected: 1, note: '0.51¢ rounds to 1¢' },
    { input: { gate: cents(50), dial: 'normal' }, expected: 26, note: '25.5¢ rounds half away from zero to 26¢' },
  ],
});

/** One percent of the gate per point (economy 2), rounded once per deal. Points are stored to the hundredth. */
export function gatePayoff(gate: Cents, points: number): Cents {
  const share = BigInt(Math.round(points * 100));
  return cents(Number((BigInt(gate) * share + 5_000n) / 10_000n));
}

export interface ShareRecipient { readonly id: string; readonly points: number }

/** Pay each worker's points first. The even split leaves fewer odd cents than workers. */
export function shareGate(gate: Cents, share: GateShare, worked: readonly ShareRecipient[]): readonly { readonly id: string; readonly amount: Cents }[] {
  if (!worked.length) return [];
  const budget = Number(BigInt(gate) * BigInt(share) / 100n);
  const promised = worked.map(r => gatePayoff(gate, r.points));
  const left = budget - promised.reduce((a, b) => a + b, 0);
  if (left < 0) {
    // A full card can round up past the cap. Undo only upward roundings, smallest fraction first.
    const fractions = worked.map(({ points }, i) => ({ i, part: gate % 10_000 * Math.round(points * 100) % 10_000 }))
      .filter(x => x.part >= 5_000).sort((a, b) => a.part - b.part);
    if (fractions.length < -left) throw new Error('Promised points exceed the gate share');
    for (const { i } of fractions.slice(0, -left)) promised[i] = cents(promised[i]! - 1);
  }
  const extra = Math.floor(Math.max(0, left) / worked.length);
  return worked.map(({ id }, i) => ({ id, amount: cents(promised[i]! + extra) }));
}

/** One appearance in the night's split. `points`, set in an economy-1 world (D156), replaces the Star Power term. */
export interface PayoffRecipient { readonly id: string; readonly wPos: number; readonly starPower: number; readonly points?: number }

/** Payoff weight of one appearance: w_pos × (1 + ln(1 + S)) (spec §5.6), or w_pos × his deal's points (D156). */
export function payoffWeight(wPos: number, starPower: number, points?: number): number {
  return assertFinite(wPos, 'w_pos') * (points === undefined ? 1 + standingInput(starPower) : assertFinite(points, 'points'));
}

/** Split the pool among that night's card. Recipients are sorted by ID first so exact ties are stable (I17). */
export function splitPayoffs(pool: Cents, recipients: readonly PayoffRecipient[]): Array<{ id: string; amount: Cents }> {
  const sorted = [...recipients].sort((a, b) => (a.id < b.id ? -1 : a.id > b.id ? 1 : 0));
  for (let i = 1; i < sorted.length; i++) if (sorted[i]!.id === sorted[i - 1]!.id) throw new Error(`splitPayoffs: ${sorted[i]!.id} appears twice on one night`);
  const parts = splitLargestRemainder(pool, sorted.map((r) => payoffWeight(r.wPos, r.starPower, r.points)));
  return sorted.map((r, i) => ({ id: r.id, amount: parts[i]! }));
}

export const payoffSplitEntry = defineEntry<{ pool: Cents; recipients: PayoffRecipient[] }, Array<{ id: string; amount: Cents }>>({
  id: 'econ.costs.payoff_split',
  specSection: '5.6',
  description: "Splits the night's talent pool among that night's card by card position and Star Power, exactly to the cent.",
  formulaText: [
    'weight_i = w_pos(slot_i) × (1 + ln(1 + S_i)),  S_i frozen at the start of the week',
    'parts by the largest-remainder method on weights quantized to millionths; ties → lower wrestler ID',
    'unbooked and suspended wrestlers earn nothing that night',
  ].join('\n'),
  constants: [],
  compute: ({ pool, recipients }: { pool: Cents; recipients: PayoffRecipient[] }, _c: Constants) => splitPayoffs(pool, recipients),
  boundaryCases: [
    {
      input: { pool: cents(1000), recipients: [{ id: 'B', wPos: 1, starPower: 0 }, { id: 'A', wPos: 1, starPower: 0 }] },
      expected: [{ id: 'A', amount: 500 }, { id: 'B', amount: 500 }],
      note: 'main-event pair with no Star Power splits evenly; output sorted by ID',
    },
    {
      input: { pool: cents(1001), recipients: [{ id: 'A', wPos: 1, starPower: 0 }, { id: 'B', wPos: 1, starPower: 0 }] },
      expected: [{ id: 'A', amount: 501 }, { id: 'B', amount: 500 }],
      note: 'odd cent goes to the lower ID',
    },
    {
      input: { pool: cents(1150), recipients: [{ id: 'M', wPos: 1, starPower: 0 }, { id: 'O', wPos: 0.15, starPower: 0 }] },
      expected: [{ id: 'M', amount: 1000 }, { id: 'O', amount: 150 }],
      note: 'main eventer vs opener: 1.0 : 0.15',
    },
    {
      input: { pool: cents(300), recipients: [{ id: 'S', wPos: 1, starPower: Math.E - 1 }, { id: 'R', wPos: 1, starPower: 0 }] },
      expected: [{ id: 'R', amount: 100 }, { id: 'S', amount: 200 }],
      note: 'Star Power e − 1 doubles the weight (1 + ln e = 2)',
    },
  ],
});

/** A hall's terms under the hall rules (D198): its flat fee a show in dollars, and the venue's share of the gate. */
export interface HallTerms { readonly flat: number; readonly share: number }

/**
 * A show's rent: the hall's flat fee plus the venue's share of the gate. `hall` is the hall's own terms under the hall
 * rules (D198, `hallFee`); without it every hall charges `RENT_PER_SHOW` and `RENT_GATE_SHARE`.
 */
export function rent(gate: Cents, c: Constants, hall?: HallTerms): Cents {
  return toCents((hall?.flat ?? c.RENT_PER_SHOW) + (hall?.share ?? c.RENT_GATE_SHARE) * (gate / 100));
}

/** The hall rules (D198): a hall's terms by its seats; `undefined` (the flat `RENT_PER_SHOW` and `RENT_GATE_SHARE`) without them. */
export function hallFee(halls: { readonly perSeat: number; readonly gateShare: number } | undefined, seats: number): HallTerms | undefined {
  return halls ? { flat: Math.round(halls.perSeat * seats), share: halls.gateShare } : undefined;
}

export const rentEntry = defineEntry<{ gate: Cents }, Cents>({
  id: 'econ.costs.rent',
  specSection: '5.6',
  description: 'Venue rent per show: a flat fee plus a share of the gate.',
  formulaText: 'rent = RENT_PER_SHOW + RENT_GATE_SHARE × gate',
  constants: ['RENT_PER_SHOW', 'RENT_GATE_SHARE'],
  compute: ({ gate }: { gate: Cents }, c: Constants) => rent(gate, c),
  boundaryCases: [
    { input: { gate: cents(360_000) }, expected: 61_000, note: '$250 + 10% of $3,600 = $610 (costs ×5, O87)' },
    { input: { gate: cents(0) }, expected: 25_000, note: 'empty house still pays the flat $250' },
  ],
});

export function travel(crew: number, financialMgmt: number, c: Constants): Cents {
  if (!Number.isSafeInteger(crew) || crew < 0) throw new Error(`travel: crew must be a non-negative integer, got ${crew}`);
  return toCents(c.TRAVEL_PER_CREW * crew * skillCostFactor(financialMgmt, c.FINANCE_COST_K, c.OWNER_SKILL_PIVOT));
}

export const travelEntry = defineEntry<{ crew: number; financialMgmt: number }, Cents>({
  id: 'econ.costs.travel',
  specSection: '5.6',
  description: "Travel per show: a cost per crew member, cheaper with the owner's Financial Mgmt.",
  formulaText: 'travel = TRAVEL_PER_CREW × crew × (1 + FINANCE_COST_K × (OWNER_SKILL_PIVOT − FinancialMgmt)/100) [override O102; defaults give 1.1 − 0.2 × FM/100];  crew = wrestlers on that night\'s card + booker + announcer  [override O18]',
  constants: ['TRAVEL_PER_CREW', 'FINANCE_COST_K', 'OWNER_SKILL_PIVOT'],
  compute: ({ crew, financialMgmt }: { crew: number; financialMgmt: number }, c: Constants) => travel(crew, financialMgmt, c),
  boundaryCases: [
    { input: { crew: 14, financialMgmt: 60 }, expected: 21_000, note: '14 crew × $15 × 1.0 = $210 at the pivot (Financial Mgmt 60, O102)' },
    { input: { crew: 14, financialMgmt: 50 }, expected: 24_150, note: 'ten points below the pivot: × 1.15' },
    { input: { crew: 14, financialMgmt: 100 }, expected: 10_500, note: 'top Financial Mgmt: × 0.4, clamped to 0.5' },
    { input: { crew: 14, financialMgmt: 0 }, expected: 39_900, note: 'zero Financial Mgmt: × 1.9' },
  ],
});

export function production(dial: DialLevel, c: Constants): Cents {
  const m = dial === 'low' ? c.PRODUCTION_DIAL_LOW : dial === 'high' ? c.PRODUCTION_DIAL_HIGH : c.PRODUCTION_DIAL_NORMAL;
  return toCents(c.PRODUCTION_PER_SHOW * m);
}

export const productionEntry = defineEntry<{ dial: DialLevel }, Cents>({
  id: 'econ.costs.production',
  specSection: '5.6',
  description: 'Production cost per show, scaled by the production dial.',
  formulaText: 'production = PRODUCTION_PER_SHOW × dial (0.7 / 1.0 / 1.5)',
  constants: ['PRODUCTION_PER_SHOW', 'PRODUCTION_DIAL_LOW', 'PRODUCTION_DIAL_NORMAL', 'PRODUCTION_DIAL_HIGH'],
  compute: ({ dial }: { dial: DialLevel }, c: Constants) => production(dial, c),
  boundaryCases: [
    { input: { dial: 'normal' }, expected: 10_000, note: '$100 (costs ×5, O87)' },
    { input: { dial: 'low' }, expected: 7_000, note: '$70' },
    { input: { dial: 'high' }, expected: 15_000, note: '$150' },
  ],
});

// ---- weekly costs ----------------------------------------------------------

export function retainer(negotiation: number, c: Constants): Cents {
  return toCents(c.RETAINER_WEEKLY * skillCostFactor(negotiation, c.NEGOTIATION_COST_K, c.OWNER_SKILL_PIVOT));
}

export const retainerEntry = defineEntry<{ negotiation: number }, Cents>({
  id: 'econ.costs.retainer',
  specSection: '5.6',
  description: "Weekly retainer for each roster wrestler (none while suspended), cheaper with the owner's Negotiation.",
  formulaText: 'retainer = RETAINER_WEEKLY × (1.1 − 0.2 × Negotiation/100), per roster wrestler not suspended, once a week',
  constants: ['RETAINER_WEEKLY', 'NEGOTIATION_COST_K', 'OWNER_SKILL_PIVOT'],
  compute: ({ negotiation }: { negotiation: number }, c: Constants) => retainer(negotiation, c),
  boundaryCases: [
    { input: { negotiation: 60 }, expected: 7_500, note: '$75 × 1.0 at the pivot (Negotiation 60, O102)' },
    { input: { negotiation: 50 }, expected: 8_625, note: 'ten points below: × 1.15 = $86.25' },
    { input: { negotiation: 100 }, expected: 3_750, note: 'top Negotiation: × 0.4, clamped to 0.5' },
    { input: { negotiation: 25 }, expected: 11_438, note: '$75 × 1.525 = $114.375, rounded half away' },
  ],
});

export function staffSalaries(c: Constants): { booker: Cents; announcer: Cents } {
  return { booker: toCents(c.STAFF_BOOKER_WEEKLY), announcer: toCents(c.STAFF_ANNOUNCER_WEEKLY) };
}

export const staffEntry = defineEntry<Record<string, never>, { booker: Cents; announcer: Cents }>({
  id: 'econ.costs.staff',
  specSection: '5.6',
  description: 'Weekly salaries of the booker and the announcer.',
  formulaText: 'booker = STAFF_BOOKER_WEEKLY;  announcer = STAFF_ANNOUNCER_WEEKLY',
  constants: ['STAFF_BOOKER_WEEKLY', 'STAFF_ANNOUNCER_WEEKLY'],
  compute: (_i: Record<string, never>, c: Constants) => staffSalaries(c),
  boundaryCases: [{ input: {}, expected: { booker: 75_000, announcer: 37_500 }, note: '$750 and $375 a week (costs ×5, O87)' }],
});

export function promotionSpend(dial: DialLevel, c: Constants): Cents {
  return toCents(dial === 'low' ? c.PROMOTION_SPEND_LOW : dial === 'high' ? c.PROMOTION_SPEND_HIGH : c.PROMOTION_SPEND_NORMAL);
}

export const promotionSpendEntry = defineEntry<{ dial: DialLevel }, Cents>({
  id: 'econ.costs.promotion',
  specSection: '5.6',
  description: 'Weekly promotion spend set by the promotion dial.',
  formulaText: 'promotion = low $25 / normal $75 / high $200 per week',
  constants: ['PROMOTION_SPEND_LOW', 'PROMOTION_SPEND_NORMAL', 'PROMOTION_SPEND_HIGH'],
  compute: ({ dial }: { dial: DialLevel }, c: Constants) => promotionSpend(dial, c),
  boundaryCases: [
    { input: { dial: 'normal' }, expected: 37_500, note: '$375 (costs ×5, O87)' },
    { input: { dial: 'low' }, expected: 12_500, note: '$125' },
    { input: { dial: 'high' }, expected: 100_000, note: '$1,000' },
  ],
});

export function overhead(financialMgmt: number, c: Constants): Cents {
  return toCents(c.OVERHEAD_WEEKLY * skillCostFactor(financialMgmt, c.FINANCE_COST_K, c.OWNER_SKILL_PIVOT));
}

export const overheadEntry = defineEntry<{ financialMgmt: number }, Cents>({
  id: 'econ.costs.overhead',
  specSection: '5.6',
  description: "Weekly overhead, cheaper with the owner's Financial Mgmt.",
  formulaText: 'overhead = OVERHEAD_WEEKLY × (1.1 − 0.2 × FinancialMgmt/100)',
  constants: ['OVERHEAD_WEEKLY', 'FINANCE_COST_K', 'OWNER_SKILL_PIVOT'],
  compute: ({ financialMgmt }: { financialMgmt: number }, c: Constants) => overhead(financialMgmt, c),
  boundaryCases: [
    { input: { financialMgmt: 60 }, expected: 50_000, note: '$500 × 1.0 at the pivot (O102)' },
    { input: { financialMgmt: 50 }, expected: 57_500, note: 'ten points below: × 1.15' },
    { input: { financialMgmt: 100 }, expected: 25_000, note: 'top Financial Mgmt: × 0.5 (clamped)' },
  ],
});
