import type { Constants } from '@payoff/constants';
import { defineEntry } from '../registry/types';
import { cents, toCents, type Cents } from '../core/money';
import { RngStream, seedKeyedStream } from '../core/rng';
import { traitValue } from '../rel/relationships';
import type { Character, Deal, WeekRecord, WrestlerState } from '../model/types';
import type { Economy, World } from '../model/world';

/**
 * Personal deals (D156, D157; docs/SALARY-PLAN.md). In an economy-1 world each roster wrestler holds a deal: a weekly
 * guarantee in place of the flat retainer, and points, his share weight in the nightly payoff in place of
 * (1 + ln(1 + Star Power)). The payoff pool itself is unchanged.
 *
 * A wrestler's worth (what he would sign for now) comes from his Star Power, his temperament and the market:
 *   guarantee = BASE × (1 + S/S_REF)^ALPHA × market × temperament      (whole dollars, at least FLOOR)
 *   points    = (1 + S/S_REF)^BETA × temperament                         (three decimals)
 *   market    = clamp((loop gate per show / GATE_REF)^GATE_EXP × (1 + PRESTIGE_K × min(1, Prestige / PRESTIGE_REF)), MIN, MAX)
 *   temperament = clamp(1 + EGO_K·(Ego−50)/50 + BIZ_K·(Business Sense−50)/50 − LOYAL_K·(Loyalty−50)/50 + personal, T_MIN, T_MAX)
 * The market's main signal is the ordinary (loop) show's gate over the books' last weeks, like for like: big shows and
 * the tentpole are left out, and with no loop shows on the books it is the reference. Prestige adds only a capped
 * premium. Profit is never an input. Division is never an input.
 *
 * The numbers are versioned with the economy and kept out of the pinned constants (as `DRAFT` is), so a world's
 * constants hash doesn't move with them.
 */
export const PAYROLL = Object.freeze({
  1: Object.freeze({
    /** A deal's term in weeks. */
    TERM: 52,
    /** An opening roster's first deals end from this many weeks in, spread through the term by roster order. */
    FIRST_TERM_MIN: 8,
    BASE: 15,
    FLOOR: 15,
    S_REF: 200,
    ALPHA: 1.6,
    BETA: 0.5,
    GATE_REF: 2200,
    GATE_EXP: 1.0,
    PRESTIGE_REF: 2000,
    PRESTIGE_K: 0.25,
    MARKET_MIN: 0.7,
    MARKET_MAX: 2.0,
    EGO_K: 0.15,
    BIZ_K: 0.1,
    LOYAL_K: 0.1,
    PERSONAL_SD: 0.06,
    PERSONAL_MAX: 0.12,
    T_MIN: 0.7,
    T_MAX: 1.4,
  }),
});
export type PayrollTable = (typeof PAYROLL)[1];

export const ECONOMY_VERSIONS = [1] as const;

export function payrollOf(economy: Economy): PayrollTable {
  const t = PAYROLL[economy.version];
  if (!t) throw new Error(`payroll: no table for economy version ${String(economy.version)}`);
  return t;
}

/** The mean gate per loop show over the books' weeks (dollars), or null with none. */
export function loopGatePerShow(history: readonly WeekRecord[]): number | null {
  let sum = 0, n = 0;
  for (const wk of history) for (const s of wk.shows) if (s.kind === 'loop') { sum += s.gate / 100; n++; }
  return n ? sum / n : null;
}

/** The market factor (D157): the loop gate against its reference, with a capped Prestige premium, clamped. */
export function marketFactor(gatePerShow: number | null, prestige: number, t: PayrollTable): number {
  const gate = gatePerShow === null ? 1 : Math.pow(Math.max(0, gatePerShow) / t.GATE_REF, t.GATE_EXP);
  const premium = 1 + t.PRESTIGE_K * Math.min(1, Math.max(0, prestige) / t.PRESTIGE_REF);
  return Math.min(t.MARKET_MAX, Math.max(t.MARKET_MIN, gate * premium));
}

/** His personal factor: one standard normal draw keyed by the seed and his ID (`deal_personal`), scaled and capped. */
export function personalFactor(seed: number, wrestlerId: string, t: PayrollTable): number {
  const z = new RngStream(seedKeyedStream(seed, 'deal_personal', wrestlerId)).normal();
  return Math.max(-t.PERSONAL_MAX, Math.min(t.PERSONAL_MAX, z * t.PERSONAL_SD));
}

export function temperament(ch: Pick<Character, 'traits' | 'source'>, personal: number, t: PayrollTable): number {
  const v = 1 + t.EGO_K * (traitValue(ch, 'ego') - 50) / 50 + t.BIZ_K * (traitValue(ch, 'businessSense') - 50) / 50 - t.LOYAL_K * (traitValue(ch, 'loyalty') - 50) / 50 + personal;
  return Math.min(t.T_MAX, Math.max(t.T_MIN, v));
}

export interface WorthInput { readonly starPower: number; readonly market: number; readonly temperament: number }
export interface Worth { readonly guarantee: Cents; readonly points: number }

/** What he would sign for now (D156). */
export function worth({ starPower, market, temperament: temp }: WorthInput, t: PayrollTable): Worth {
  const s = 1 + Math.max(0, starPower) / t.S_REF;
  const dollars = Math.max(t.FLOOR, Math.round(t.BASE * Math.pow(s, t.ALPHA) * market * temp));
  const points = Math.round(Math.pow(s, t.BETA) * temp * 1000) / 1000;
  return { guarantee: toCents(dollars), points };
}

export const worthEntry = defineEntry<WorthInput, Worth>({
  id: 'econ.payroll.worth',
  specSection: '5.6',
  description: "A wrestler's worth in an economy-1 world (D156, D157): the weekly guarantee and the points he would sign for now.",
  formulaText: [
    'guarantee = max(FLOOR, round(BASE × (1 + S/S_REF)^ALPHA × market × temperament)) whole dollars',
    'points = round3((1 + S/S_REF)^BETA × temperament)',
    'numbers from PAYROLL[economy version], not the pinned constants',
  ].join('\n'),
  constants: [],
  compute: (i: WorthInput, _c: Constants) => worth(i, PAYROLL[1]),
  boundaryCases: [
    { input: { starPower: 0, market: 1, temperament: 1 }, expected: { guarantee: 1_500, points: 1 }, note: 'a green prospect: $15, one point' },
    { input: { starPower: 600, market: 1, temperament: 1 }, expected: { guarantee: 13_800, points: 2 }, note: 'S = 3 × S_REF: 4^1.6 ≈ 9.2 times the base ($138), twice the points' },
    { input: { starPower: 600, market: 1.5, temperament: 1.2 }, expected: { guarantee: 24_800, points: 2.4 }, note: 'a hot market and a proud man: $248' },
    { input: { starPower: 0, market: 0.7, temperament: 0.7 }, expected: { guarantee: 1_500, points: 0.7 }, note: 'never under the $15 floor' },
  ],
});

export const marketEntry = defineEntry<{ gatePerShow: number | null; prestige: number }, number>({
  id: 'econ.payroll.market',
  specSection: '5.6',
  description: 'The market factor in a wrestler\'s worth (D157): the ordinary show\'s gate, with a smaller capped premium for Prestige.',
  formulaText: 'market = clamp((loop gate per show / GATE_REF)^GATE_EXP × (1 + PRESTIGE_K × min(1, Prestige / PRESTIGE_REF)), MARKET_MIN, MARKET_MAX); no loop shows on the books → the gate term is 1',
  constants: [],
  compute: ({ gatePerShow, prestige }: { gatePerShow: number | null; prestige: number }, _c: Constants) => marketFactor(gatePerShow, prestige, PAYROLL[1]),
  boundaryCases: [
    { input: { gatePerShow: null, prestige: 0 }, expected: 1, note: 'an empty history: the reference' },
    { input: { gatePerShow: 2200, prestige: 2000 }, expected: 1.25, note: 'the reference gate, full Prestige premium' },
    { input: { gatePerShow: 2200, prestige: 9000 }, expected: 1.25, note: 'the premium is capped' },
    { input: { gatePerShow: 0, prestige: 0 }, expected: 0.7, note: 'an empty house is floored' },
    { input: { gatePerShow: 8800, prestige: 0 }, expected: 2, note: 'and a boom is capped' },
  ],
});

/** The market a world offers now: its loop gate on the books and its Prestige. */
export function marketOf(world: Pick<World, 'history' | 'promotion'>, t: PayrollTable): number {
  return marketFactor(loopGatePerShow(world.history), world.promotion?.prestige ?? 0, t);
}

/** A deal at his worth, signed in `week` and ending in `endsWeek`; `n` is his signing number. */
export function dealFor(seed: number, w: Pick<WrestlerState, 'id' | 'starPower'>, ch: Pick<Character, 'traits' | 'source'>, market: number, week: number, endsWeek: number, n: number, t: PayrollTable): Deal {
  const temp = temperament(ch, personalFactor(seed, w.id, t), t);
  const v = worth({ starPower: w.starPower, market, temperament: temp }, t);
  if (!(v.guarantee > 0) || !Number.isFinite(v.points) || !(v.points > 0)) throw new Error(`payroll: a deal for ${w.id} must have a positive guarantee and finite positive points`);
  return Object.freeze({ key: `${w.id}/${n}`, guarantee: cents(v.guarantee), points: v.points, signedWeek: week, endsWeek });
}

/** The signing number of the deal after `prev` (1 for his first). */
export function nextSigning(prev: Deal | undefined): number {
  return prev ? Number(prev.key.slice(prev.key.lastIndexOf('/') + 1)) + 1 : 1;
}

/**
 * Give a world its economy (D156): marks it, and gives every roster wrestler his first deal at his worth, the terms
 * spread through the next TERM weeks by roster order (FIRST_TERM_MIN at the earliest) so renewals don't all fall at once.
 * Call it on a world at its start, before any week has run. A world already with an economy is returned as it is.
 */
export function withEconomy(world: World, economy: Economy | undefined): World {
  if (!economy || world.economy) return world;
  const t = payrollOf(economy);
  const promo = world.promotion;
  if (!promo) return Object.freeze({ ...world, economy: Object.freeze({ version: economy.version }) });
  const market = marketOf(world, t);
  const roster = [...promo.roster].sort();
  const span = t.TERM - t.FIRST_TERM_MIN;
  const wrestlers = { ...world.wrestlers };
  roster.forEach((id, i) => {
    const w = world.wrestlers[id]!;
    const ends = world.week + t.FIRST_TERM_MIN + Math.round((span * (i + 1)) / roster.length);
    wrestlers[id] = Object.freeze({ ...w, deal: dealFor(world.identity.seed, w, world.characters[id]!, market, world.week, ends, 1, t) });
  });
  return Object.freeze({ ...world, wrestlers: Object.freeze(wrestlers), economy: Object.freeze({ version: economy.version }) });
}
