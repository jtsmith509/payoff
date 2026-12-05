/**
 * `sim style` (D158, docs/STYLE-PLAN.md step 1): the booking philosophy against Balanced, on the same seeds, roster and
 * cash. Each seed's stock world and sandbox Booker's draft are played by the AI office once under the legacy rules and
 * once per feature style under the style rules (`world.style` version 1).
 *
 * Each week of a styled run, the booker's cards are also booked as Balanced on the same view and the same draws (the
 * draws are recorded and replayed, which a style never reorders), so the share of weeks the style changed something is
 * read week by week, not from diverging worlds. A change is the loop's or the big card's featured bout, a feud's promo
 * given to another speaker, or a feud run on past its blowoff; each one should be named by the booker's line (the
 * cards' `notes`, from `styleNote`).
 *
 * Gates (the plan's): parity (Balanced under the style rules plays byte for byte as the legacy rules); style is felt
 * (each style changes something in at least FELT of the weeks it can act in); every change is explained; no style is a
 * trap (D135: year-one folds ≤ 2%, median closing cash ≥ $100,000, p10 lowest cash ≥ $25,000, Prestige ≥ 90% of
 * Balanced's).
 *
 *   pnpm sim style --seeds 1-40 [--years 2] [--out out/style]
 *
 * Writes style.csv (a row per run) and style-report.md. Read-only: worlds are played with the default hooks.
 */
import { writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { constantsHash, type Constants } from '@payoff/constants';
import {
  DEFAULT_HOOKS, ENGINE_VERSION, RULESET_VERSION, STANDARD_SCENARIO, createDraftWorld, featuredSlots, generateDraftPool, generateWorld, greedyBooker,
  officeDraft, pairKey, tick,
  type BookerView, type Card, type FeatureStyle, type RngSource, type SimEvent, type SimHooks, type WeekCards, type World,
} from '@payoff/engine';
import { CsvWriter, ensureDir } from './outputs';

export type StyleWorld = 'stock' | 'sandbox';
export type StyleArm = 'legacy' | FeatureStyle;
export const STYLES: readonly FeatureStyle[] = ['balanced', 'ring', 'feud', 'attraction'];
/** The share of the weeks a style can act in where it must change something (the plan's starting gate). */
export const FELT = 0.15;

export interface StyleRun {
  seed: number; world: StyleWorld; arm: StyleArm; weeks: number;
  folded: boolean; closingCashY1: number; lowestCashY1: number; prestigeY1: number; closingCash: number; prestige: number;
  /** Weeks the style could act in (every week; big-show weeks for Attraction-led), and those where it changed something. */
  actWeeks: number; changedWeeks: number;
  /** Changes by kind: the loop's featured bout, the big card's, a promo's speaker, and feuds run on past a due blowoff. */
  loopFeatured: number; bigFeatured: number; promos: number; runsOn: number;
  /** Changed weeks the booker's line didn't name. */
  unexplained: number;
  /** Attraction-led: big-card featured bouts of lower estimated quality than Balanced's. */
  lowerQuality: number;
  /** A hash of every event, for the parity gate. */
  eventsHash: string;
}

/** Records every draw it hands out, so the same draws can be replayed to a second booking. */
class Recorder implements RngSource {
  readonly log: Array<['u' | 'f' | 'n', number]> = [];
  constructor(private readonly src: RngSource) {}
  nextUint32(): number { const v = this.src.nextUint32(); this.log.push(['u', v]); return v; }
  nextFloat(): number { const v = this.src.nextFloat(); this.log.push(['f', v]); return v; }
  normal(): number { const v = this.src.normal(); this.log.push(['n', v]); return v; }
}
/** Hands out a recorded sequence again, refusing any other order of calls. */
class Replay implements RngSource {
  private i = 0;
  constructor(private readonly log: ReadonlyArray<['u' | 'f' | 'n', number]>) {}
  private next(kind: 'u' | 'f' | 'n'): number {
    const e = this.log[this.i++];
    if (!e || e[0] !== kind) throw new Error('sim style: Balanced drew differently from the style (a style must never move the draws)');
    return e[1];
  }
  nextUint32(): number { return this.next('u'); }
  nextFloat(): number { return this.next('f'); }
  normal(): number { return this.next('n'); }
}

const pairOf = (card: Card | undefined) => { const m = card?.matches.at(-1); return m ? pairKey(m.wrestlers[0], m.wrestlers[1]) : null; };
const speakers = (card: Card) => (card.segments ?? []).map((g) => `${g.wrestlerId}>${g.targetId ?? ''}`).join(',');
const blowoffs = (wc: WeekCards) => new Set([...(wc.big?.matches ?? [])].filter((m) => m.blowoff).map((m) => pairKey(m.wrestlers[0], m.wrestlers[1])));

/** Cheap stable hash of a string (FNV-1a, 32-bit), for the parity gate. */
function fnv(s: string, h = 0x811c9dc5): number {
  for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 0x01000193) >>> 0; }
  return h;
}

/** The world as an arm starts it: the legacy rules, or the style rules with the promotion's feature style. */
export function armWorld(world: World, arm: StyleArm): World {
  if (arm === 'legacy') return world;
  return Object.freeze({ ...world, style: { version: 1 as const }, promotion: { ...world.promotion!, featureStyle: arm } });
}

export function playStyle(start: World, years: number, c: Constants, arm: StyleArm): Omit<StyleRun, 'seed' | 'world' | 'arm'> {
  const t = { actWeeks: 0, changedWeeks: 0, loopFeatured: 0, bigFeatured: 0, promos: 0, runsOn: 0, unexplained: 0, lowerQuality: 0 };
  const quality = (view: BookerView, card: Card | undefined) => {
    const m = card?.matches.at(-1);
    const x = view.roster.find((r) => r.id === m?.wrestlers[0]), y = view.roster.find((r) => r.id === m?.wrestlers[1]);
    return x && y ? (x.est.physicality + y.est.physicality + x.est.storytelling + y.est.storytelling) / 4 : 0;
  };
  const hooks: SimHooks = {
    ...DEFAULT_HOOKS,
    bookCards: (input) => {
      const view = input.view;
      if (!view.style) return DEFAULT_HOOKS.bookCards(input);
      const rec = new Recorder(input.rng);
      const styled = greedyBooker(view, input.constants, rec);
      const balanced = greedyBooker({ ...view, style: undefined }, input.constants, new Replay(rec.log));
      const cal = view.calendar;
      const canAct = view.style === 'attraction' ? cal.isBigShowWeek : true;
      if (canAct) t.actWeeks++;
      const loopChanged = featuredSlots(view.style, 'loop') > 0 && pairOf(styled.loop) !== pairOf(balanced.loop);
      const bigChanged = !!styled.big && pairOf(styled.big) !== pairOf(balanced.big);
      const promoChanged = speakers(styled.loop) !== speakers(balanced.loop);
      const ran = [...blowoffs(balanced)].filter((k) => !blowoffs(styled).has(k));
      if (loopChanged) t.loopFeatured++;
      if (bigChanged) t.bigFeatured++;
      if (promoChanged) t.promos++;
      if (ran.length) t.runsOn++;
      if (loopChanged || bigChanged || promoChanged || ran.length) {
        t.changedWeeks++;
        // Each changed card carries the booker's line.
        const named = (!(loopChanged || promoChanged) || !!styled.notes?.loop) && (!(bigChanged || ran.length) || !!styled.notes?.big);
        if (!named) t.unexplained++;
        if (view.style === 'attraction' && bigChanged && quality(view, styled.big) < quality(view, balanced.big)) t.lowerQuality++;
      }
      return styled;
    },
  };
  let w = armWorld(start, arm);
  let folded = false, closingCashY1 = 0, prestigeY1 = 0, lowest: number = w.promotion!.cash;
  let h = 0x811c9dc5;
  for (let i = 0; i < years * 52; i++) {
    const r = tick(w, { constants: c, hooks });
    w = r.world;
    h = fnv(JSON.stringify(r.events as readonly SimEvent[]), h);
    if (w.status !== 'running' || !w.promotion) { folded = true; break; }
    if (i < 52) lowest = Math.min(lowest, w.promotion.cash);
    if (i === 51) { closingCashY1 = w.promotion.cash; prestigeY1 = w.promotion.prestige; }
  }
  const d = (cents: number) => Math.round(cents / 100);
  return {
    weeks: w.week - start.week, folded, closingCashY1: d(closingCashY1), lowestCashY1: d(lowest), prestigeY1: Math.round(prestigeY1),
    closingCash: d(w.promotion?.cash ?? 0), prestige: Math.round(w.promotion?.prestige ?? 0), ...t, eventsHash: h.toString(16),
  };
}

export function styleSeed(seed: number, years: number, c: Constants): StyleRun[] {
  const id = { seed, scenarioId: STANDARD_SCENARIO, engineVersion: ENGINE_VERSION, rulesetVersion: RULESET_VERSION, constantsHash: constantsHash(c) };
  const pool = generateDraftPool(id, c);
  const starts: Array<[StyleWorld, World]> = [['stock', generateWorld(id, c)], ['sandbox', createDraftWorld(pool, officeDraft(pool, 'booker'), c, { title: true })]];
  const out: StyleRun[] = [];
  for (const [world, start] of starts) for (const arm of ['legacy', ...STYLES] as const) out.push({ seed, world, arm, ...playStyle(start, years, c, arm) });
  return out;
}

const median = (xs: readonly number[]) => { const s = [...xs].sort((a, b) => a - b); const n = s.length; return n ? (n % 2 ? s[(n - 1) / 2]! : (s[n / 2 - 1]! + s[n / 2]!) / 2) : NaN; };
const quantile = (xs: readonly number[], q: number) => { const s = [...xs].sort((a, b) => a - b); return s.length ? s[Math.min(s.length - 1, Math.max(0, Math.floor(q * (s.length - 1))))]! : NaN; };
const fmt = (n: number) => (Number.isFinite(n) ? Math.round(n).toLocaleString('en-US') : '—');
const pct = (n: number) => `${(n * 100).toFixed(1)}%`;
const NAME: Record<StyleArm, string> = { legacy: 'legacy rules', balanced: 'Balanced', ring: 'Ring-first', feud: 'Feud-first', attraction: 'Attraction-led' };

export function renderStyleReport(runs: readonly StyleRun[], seeds: readonly number[], years: number): { report: string; passed: boolean } {
  const of = (world: StyleWorld, arm: StyleArm) => runs.filter((r) => r.world === world && r.arm === arm);
  const L: string[] = [];
  const gates: Array<[string, string, string, boolean]> = [];
  L.push('# Promotion style: the booking philosophy against Balanced (D158, step 1)', '');
  L.push(`Engine ${ENGINE_VERSION}. Seeds ${seeds[0]}–${seeds.at(-1)} (${seeds.length}), ${years} year${years === 1 ? '' : 's'} each, the AI office playing. Each seed's stock world and sandbox Booker's draft (with its vacant championship) are played under the legacy rules and under the style rules once per feature style. Each styled week is also booked as Balanced on the same view and draws, so the changes are read week by week. Money in dollars.`, '');
  L.push('## What each style changes', '', 'Weeks it can act in: every week, and for Attraction-led the big-show weeks. A change is a different featured bout on the loop or the big card, a feud\'s promo given to the other wrestler, or a feud run on past a due blowoff. Every changed card should carry the booker\'s line.', '');
  L.push('| World | Style | Weeks it can act in | Changed | Share | Loop featured | Big featured | Promo speaker | Feuds run on | Unexplained | Lower-quality big main |', '|---|---|---|---|---|---|---|---|---|---|---|');
  for (const world of ['stock', 'sandbox'] as const) {
    for (const arm of ['ring', 'feud', 'attraction'] as const) {
      const rs = of(world, arm);
      const sum = (k: keyof StyleRun) => rs.reduce((a, r) => a + (r[k] as number), 0);
      const share = sum('changedWeeks') / Math.max(1, sum('actWeeks'));
      L.push(`| ${world} | ${NAME[arm]} | ${fmt(sum('actWeeks'))} | ${fmt(sum('changedWeeks'))} | ${pct(share)} | ${fmt(sum('loopFeatured'))} | ${fmt(sum('bigFeatured'))} | ${fmt(sum('promos'))} | ${fmt(sum('runsOn'))} | ${fmt(sum('unexplained'))} | ${fmt(sum('lowerQuality'))} |`);
      gates.push([`${world}, ${NAME[arm]}: changes something in the weeks it can act in`, `≥ ${pct(FELT)}`, pct(share), share >= FELT]);
      gates.push([`${world}, ${NAME[arm]}: every change named by the booker's line`, '0 unexplained', fmt(sum('unexplained')), sum('unexplained') === 0]);
    }
  }
  L.push('', '## Year one and the end of the run', '', '| World | Arm | Folds | Median closing cash, year one | p10 lowest cash, year one | Median Prestige, year one | Median closing cash, end | Median Prestige, end |', '|---|---|---|---|---|---|---|---|');
  for (const world of ['stock', 'sandbox'] as const) {
    const bal = of(world, 'balanced');
    for (const arm of ['legacy', ...STYLES] as const) {
      const rs = of(world, arm);
      const folds = rs.filter((r) => r.folded).length;
      L.push(`| ${world} | ${NAME[arm]} | ${folds} of ${rs.length} | ${fmt(median(rs.map((r) => r.closingCashY1)))} | ${fmt(quantile(rs.map((r) => r.lowestCashY1), 0.1))} | ${fmt(median(rs.map((r) => r.prestigeY1)))} | ${fmt(median(rs.map((r) => r.closingCash)))} | ${fmt(median(rs.map((r) => r.prestige)))} |`);
      if (arm === 'legacy' || arm === 'balanced') continue;
      const foldShare = rs.filter((r) => r.folded && r.weeks <= 52).length / rs.length;
      gates.push([`${world}, ${NAME[arm]}: year-one folds (D135)`, '≤ 2%', pct(foldShare), foldShare <= 0.02]);
      gates.push([`${world}, ${NAME[arm]}: median closing cash, year one (D135)`, '≥ $100,000', fmt(median(rs.map((r) => r.closingCashY1))), median(rs.map((r) => r.closingCashY1)) >= 100_000]);
      gates.push([`${world}, ${NAME[arm]}: p10 lowest cash, year one (D135)`, '≥ $25,000', fmt(quantile(rs.map((r) => r.lowestCashY1), 0.1)), quantile(rs.map((r) => r.lowestCashY1), 0.1) >= 25_000]);
      const pr = median(rs.map((r) => r.prestigeY1)) / median(bal.map((r) => r.prestigeY1));
      gates.push([`${world}, ${NAME[arm]}: Prestige against Balanced, year one`, '≥ 90%', pct(pr), pr >= 0.9]);
    }
    const legacy = of(world, 'legacy');
    const same = bal.filter((r, i) => r.eventsHash === legacy[i]!.eventsHash).length;
    gates.push([`${world}: Balanced under the style rules plays as the legacy rules`, 'every seed', `${same} of ${bal.length}`, same === bal.length]);
  }
  L.push('', '## Gates', '', '| Gate | Target | Result | |', '|---|---|---|---|');
  for (const [g, target, result, ok] of gates) L.push(`| ${g} | ${target} | ${result} | ${ok ? 'pass' : '**fail**'} |`);
  const passed = gates.every((g) => g[3]);
  L.push('', passed ? 'Every gate passes.' : `${gates.filter((g) => !g[3]).length} gate(s) fail.`, '');
  return { report: L.join('\n'), passed };
}

export function runStyleHarness(seeds: readonly number[], years: number, outDir: string, c: Constants): { report: string; passed: boolean } {
  ensureDir(outDir);
  const runs = seeds.flatMap((s) => styleSeed(s, years, c));
  const cols = ['seed', 'world', 'arm', 'weeks', 'folded', 'closingCashY1', 'lowestCashY1', 'prestigeY1', 'closingCash', 'prestige', 'actWeeks', 'changedWeeks', 'loopFeatured', 'bigFeatured', 'promos', 'runsOn', 'unexplained', 'lowerQuality', 'eventsHash'] as const;
  const csv = new CsvWriter(outDir, 'style.csv', cols, `sim style, engine ${ENGINE_VERSION}`);
  for (const r of runs) csv.row({ ...r, folded: r.folded ? 1 : 0 });
  csv.close();
  const out = renderStyleReport(runs, seeds, years);
  writeFileSync(join(outDir, 'style-report.md'), out.report);
  return out;
}
