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
 * The roster philosophies (step 2: Veteran-led, Develop prospects) are played the same way, with the feature style at
 * Balanced: their change is a newcomer's assignment (his bout and slot on either card), read week by week, and the AI
 * owner's hire is read against Mixed's on the same view.
 *
 * The circuit's crowds (step 4, the Smart grade) are played as one more arm, Harbor: Feud-first and Mixed as a new run
 * starts them (`withStyle`), with Harbor City mark-leaning and Millbrook smart. Against the Feud-first arm (the same
 * style, every town ordinary) it reads what the crowds' tastes do to each town's buzz, and how soon the difference shows.
 *
 * Gates (the plan's): parity (Balanced and Mixed under the style rules play byte for byte as the legacy rules); style is felt
 * (each style changes something in at least FELT of the weeks it can act in); every change is explained; no style is a
 * trap (D135: year-one folds ≤ 2%, median closing cash ≥ $100,000, p10 lowest cash ≥ $25,000, Prestige ≥ 90% of
 * Balanced's); crowd taste is learnable (Millbrook's buzz lower and Harbor City's higher than without their tastes over
 * year one, and Millbrook's finishes cost at least LEARN_RATIO of an ordinary town's within its first LEARN_VISITS shows).
 *
 *   pnpm sim style --seeds 1-40 [--years 2] [--newcomer-check on|off] [--out out/style]
 *
 * The Develop arm plays as a new game does, with the bookable newcomer (BACKLOG 52a); `--newcomer-check off` plays the old
 * choice, the best-rated newcomer whether or not he can be booked.
 *
 * Writes style.csv (a row per run) and style-report.md. Read-only: worlds are played with the default hooks.
 */
import { writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { constantsHash, type Constants } from '@payoff/constants';
import {
  CIRCUIT_TASTE, DEFAULT_HOOKS, ENGINE_VERSION, HARBOR_STYLE, RULESET_VERSION, STANDARD_SCENARIO, createDraftWorld, experienceBand, featuredSlots, generateDraftPool, generateWorld, greedyBooker,
  officeDraft, pairKey, RngRecorder, RngReplay, runningPrograms, tick, townFinishCost, withBookableNewcomer, withStyle,
  type BookerView, type Card, type FeatureStyle, type RosterStyle, type SimEvent, type SimHooks, type WeekCards, type World,
} from '@payoff/engine';
import { CsvWriter, ensureDir } from './outputs';

export type StyleWorld = 'stock' | 'sandbox';
export type RosterArm = Exclude<RosterStyle, 'mixed'>;
/** `harbor`: Feud-first and Mixed with the circuit's crowds, as a new run starts (step 4). */
export type StyleArm = 'legacy' | FeatureStyle | RosterArm | 'harbor';
export const STYLES: readonly FeatureStyle[] = ['balanced', 'ring', 'feud', 'attraction'];
/** The roster philosophies, each played with the feature style at Balanced (Mixed is the Balanced arm). */
export const ROSTERS: readonly RosterArm[] = ['veteran', 'develop'];
const isRoster = (arm: StyleArm): arm is RosterArm => arm === 'veteran' || arm === 'develop';
/** The share of the weeks a style can act in where it must change something (the plan's starting gate). */
export const FELT = 0.15;
/** Crowd taste is learnable (step 4): within a smart town's first LEARN_VISITS shows, its finishes cost at least LEARN_RATIO of an ordinary town's, in LEARN_SHARE of the seeds. */
export const LEARN_VISITS = 4, LEARN_RATIO = 1.25, LEARN_SHARE = 0.8;
/** The ordinary town the smart one is read against: Fairview, a loop town like Millbrook. */
const SMART_TOWN = 'T-B', MARK_TOWN = 'T-A', PLAIN_TOWN = 'T-C';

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
  /** The AI owner's hires, those that differ from Mixed's on the same view, and the hires' mean age. */
  hires: number; hiresChanged: number; hireAge: number;
  /** Mean weekly pay in the second year (dollars); wrestlers who arrived during the run and are on the roster at its end, and their mean Star Power. */
  payY2: number; arrivals: number; arrivalsStar: number;
  /** Year one's mean buzz in Harbor City, Millbrook and Fairview (the crowd-taste arms are read against each other). */
  buzzA: number; buzzB: number; buzzC: number;
  /** Over Millbrook's first LEARN_VISITS shows: what its finishes cost its buzz over what the same finishes would cost an ordinary town (NaN without a screwy finish). */
  earlyRatio: number;
  /** A hash of every event, for the parity gate. */
  eventsHash: string;
}

const pairOf = (card: Card | undefined) => { const m = card?.matches.at(-1); return m ? pairKey(m.wrestlers[0], m.wrestlers[1]) : null; };
const speakers = (card: Card) => (card.segments ?? []).map((g) => `${g.wrestlerId}>${g.targetId ?? ''}`).join(',');
/** A card's running order as pairs, bottom to top. */
const order = (card: Card | undefined) => (card ? card.matches.map((m) => pairKey(m.wrestlers[0], m.wrestlers[1])).join(',') : '');
/** A wrestler's bout and slot on the week's cards. */
const assignment = (wc: WeekCards, id: string) => [wc.loop, wc.big].map((card) => {
  const k = card ? card.matches.findIndex((m) => m.wrestlers.includes(id)) : -1;
  return k < 0 ? '-' : `${k}:${pairKey(card!.matches[k]!.wrestlers[0], card!.matches[k]!.wrestlers[1])}`;
}).join('|');
const blowoffs = (wc: WeekCards) => new Set([...(wc.big?.matches ?? [])].filter((m) => m.blowoff).map((m) => pairKey(m.wrestlers[0], m.wrestlers[1])));

/** Cheap stable hash of a string (FNV-1a, 32-bit), for the parity gate. */
function fnv(s: string, h = 0x811c9dc5): number {
  for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 0x01000193) >>> 0; }
  return h;
}

/** Develop prospects' bookable newcomer (BACKLOG 52a, I331): on, as a new game has it; `--newcomer-check off` plays the arm as 0.66.0 did. */
let newcomerCheck = true;
export function setStyleNewcomerCheck(on: boolean): void { newcomerCheck = on; }

/**
 * Whether a card's line names the newcomer actually given his regular spot (the 52a review): a line "X gets his regular
 * spot" counts as explained only when X is on the card outside a running feud. Any other line, or none, is left as it is.
 */
export function namesBookedNewcomer(view: BookerView, card: Card | undefined, note: string | undefined, c: Constants): boolean {
  const named = note ? /^(.+?) gets his regular spot/.exec(note)?.[1] : undefined;
  if (named === undefined) return true;
  const who = view.roster.find((r) => r.name === named);
  const bout = who && card?.matches.find((m) => m.wrestlers.includes(who.id));
  if (!who || !bout) return false;
  const [a, b] = bout.wrestlers;
  return !runningPrograms(view, c).some((p) => (p.a === a && p.b === b) || (p.a === b && p.b === a));
}

/** The world as an arm starts it: the legacy rules, or the style rules with the promotion's feature style. */
export function armWorld(world: World, arm: StyleArm): World {
  if (arm === 'legacy') return world;
  if (arm === 'harbor') return withStyle(world, HARBOR_STYLE);
  const [featureStyle, rosterStyle]: [FeatureStyle, RosterStyle] = isRoster(arm) ? ['balanced', arm] : [arm, 'mixed'];
  const styled: World = Object.freeze({ ...world, style: { version: 1 as const }, promotion: { ...world.promotion!, featureStyle, rosterStyle } });
  return arm === 'develop' && newcomerCheck ? withBookableNewcomer(styled) : styled;
}

export function playStyle(start: World, years: number, c: Constants, arm: StyleArm): Omit<StyleRun, 'seed' | 'world' | 'arm'> {
  const t = { actWeeks: 0, changedWeeks: 0, loopFeatured: 0, bigFeatured: 0, promos: 0, runsOn: 0, unexplained: 0, lowerQuality: 0, hires: 0, hiresChanged: 0 };
  const hireAges: number[] = [];
  const quality = (view: BookerView, card: Card | undefined) => {
    const m = card?.matches.at(-1);
    const x = view.roster.find((r) => r.id === m?.wrestlers[0]), y = view.roster.find((r) => r.id === m?.wrestlers[1]);
    return x && y ? (x.est.physicality + y.est.physicality + x.est.storytelling + y.est.storytelling) / 4 : 0;
  };
  const hooks: SimHooks = {
    ...DEFAULT_HOOKS,
    bookCards: (input) => {
      const view = input.view;
      if (!view.style && !view.rosterStyle) return DEFAULT_HOOKS.bookCards(input);
      const rec = new RngRecorder(input.rng);
      const styled = greedyBooker(view, input.constants, rec);
      const balanced = greedyBooker({ ...view, style: undefined, rosterStyle: undefined }, input.constants, new RngReplay(rec.log));
      const cal = view.calendar;
      // Every changed card carries the booker's line.
      const loopCard = order(styled.loop) !== order(balanced.loop) || speakers(styled.loop) !== speakers(balanced.loop);
      const bigCard = order(styled.big) !== order(balanced.big) || [...blowoffs(styled)].join() !== [...blowoffs(balanced)].join();
      const named = (!loopCard || (!!styled.notes?.loop && namesBookedNewcomer(view, styled.loop, styled.notes.loop, input.constants)))
        && (!bigCard || (!!styled.notes?.big && namesBookedNewcomer(view, styled.big, styled.notes.big, input.constants)));
      if (view.rosterStyle) {
        // A roster philosophy acts in the weeks with a newcomer on the roster: his bout and slot on either card.
        const newcomers = view.roster.filter((r) => experienceBand(r.careerMatches) === 'newcomer');
        if (newcomers.length) t.actWeeks++;
        if (newcomers.some((r) => assignment(styled, r.id) !== assignment(balanced, r.id))) t.changedWeeks++;
        if (loopCard || bigCard) {
          if (pairOf(styled.loop) !== pairOf(balanced.loop)) t.loopFeatured++;
          if (styled.big && pairOf(styled.big) !== pairOf(balanced.big)) t.bigFeatured++;
          if (!named) t.unexplained++;
        }
        return styled;
      }
      const canAct = view.style === 'attraction' ? cal.isBigShowWeek : true;
      if (canAct) t.actWeeks++;
      const loopChanged = featuredSlots(view, 'loop') > 0 && pairOf(styled.loop) !== pairOf(balanced.loop);
      const bigChanged = !!styled.big && pairOf(styled.big) !== pairOf(balanced.big);
      const promoChanged = speakers(styled.loop) !== speakers(balanced.loop);
      const ran = [...blowoffs(balanced)].filter((k) => !blowoffs(styled).has(k));
      if (loopChanged) t.loopFeatured++;
      if (bigChanged) t.bigFeatured++;
      if (promoChanged) t.promos++;
      if (ran.length) t.runsOn++;
      if (loopChanged || bigChanged || promoChanged || ran.length) {
        t.changedWeeks++;
        if (!named) t.unexplained++;
        if (view.style === 'attraction' && bigChanged && quality(view, styled.big) < quality(view, balanced.big)) t.lowerQuality++;
      }
      return styled;
    },
    ownerDecisions: (input) => {
      const d = DEFAULT_HOOKS.ownerDecisions(input);
      if (d.hire) {
        t.hires++;
        hireAges.push(input.view.pool.find((p) => p.id === d.hire)?.age ?? NaN);
        if (input.view.rosterStyle && DEFAULT_HOOKS.ownerDecisions({ ...input, view: { ...input.view, rosterStyle: undefined } }).hire !== d.hire) t.hiresChanged++;
      }
      return d;
    },
  };
  let w = armWorld(start, arm);
  const opening = new Set(w.promotion!.roster);
  let folded = false, closingCashY1 = 0, prestigeY1 = 0, lowest: number = w.promotion!.cash;
  const payY2: number[] = [];
  let h = 0x811c9dc5;
  const buzz: Record<string, number> = { [MARK_TOWN]: 0, [SMART_TOWN]: 0, [PLAIN_TOWN]: 0 };
  let visits = 0, early = 0, earlyPlain = 0;
  for (let i = 0; i < years * 52; i++) {
    const r = tick(w, { constants: c, hooks });
    const dc = w.promotion!.staff.announcer.grades.damageControl, smart = w.style ? w.towns.find((t) => t.id === SMART_TOWN)?.smart : undefined;
    for (const n of r.summary.nights) {
      if (n.townId !== SMART_TOWN || visits >= LEARN_VISITS) continue;
      const card = r.summary.cards.loop.id === n.cardId ? r.summary.cards.loop : r.summary.cards.big;
      const fin = card?.matches.map((m) => m.finish) ?? [];
      visits++;
      early += townFinishCost(fin, dc, smart, c);
      earlyPlain += townFinishCost(fin, dc, undefined, c);
    }
    if (i < 52) for (const t of r.summary.towns) if (t.townId in buzz) buzz[t.townId]! += t.buzzAfter / 52;
    w = r.world;
    h = fnv(JSON.stringify(r.events as readonly SimEvent[]), h);
    if (w.status !== 'running' || !w.promotion) { folded = true; break; }
    if (i < 52) lowest = Math.min(lowest, w.promotion.cash);
    if (i === 51) { closingCashY1 = w.promotion.cash; prestigeY1 = w.promotion.prestige; }
    if (i >= 52) payY2.push(Object.values(w.history.at(-1)?.pay ?? {}).reduce((a, v) => a + v, 0));
  }
  const arrived = (w.promotion?.roster ?? []).filter((id) => !opening.has(id)).map((id) => w.wrestlers[id]!.starPower);
  const avg = (xs: readonly number[]) => (xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : NaN);
  const d = (cents: number) => Math.round(cents / 100);
  return {
    weeks: w.week - start.week, folded, closingCashY1: d(closingCashY1), lowestCashY1: d(lowest), prestigeY1: Math.round(prestigeY1),
    closingCash: d(w.promotion?.cash ?? 0), prestige: Math.round(w.promotion?.prestige ?? 0), ...t, hireAge: avg(hireAges.filter(Number.isFinite)),
    payY2: d(avg(payY2)), arrivals: arrived.length, arrivalsStar: avg(arrived),
    buzzA: buzz[MARK_TOWN]!, buzzB: buzz[SMART_TOWN]!, buzzC: buzz[PLAIN_TOWN]!, earlyRatio: earlyPlain < 0 ? early / earlyPlain : NaN, eventsHash: h.toString(16),
  };
}

export function styleSeed(seed: number, years: number, c: Constants): StyleRun[] {
  const id = { seed, scenarioId: STANDARD_SCENARIO, engineVersion: ENGINE_VERSION, rulesetVersion: RULESET_VERSION, constantsHash: constantsHash(c) };
  const pool = generateDraftPool(id, c);
  const starts: Array<[StyleWorld, World]> = [['stock', generateWorld(id, c)], ['sandbox', createDraftWorld(pool, officeDraft(pool, 'booker'), c, { title: true })]];
  const out: StyleRun[] = [];
  for (const [world, start] of starts) for (const arm of ['legacy', ...STYLES, ...ROSTERS, 'harbor'] as const) out.push({ seed, world, arm, ...playStyle(start, years, c, arm) });
  return out;
}

const median = (xs: readonly number[]) => { const s = [...xs].sort((a, b) => a - b); const n = s.length; return n ? (n % 2 ? s[(n - 1) / 2]! : (s[n / 2 - 1]! + s[n / 2]!) / 2) : NaN; };
const quantile = (xs: readonly number[], q: number) => { const s = [...xs].sort((a, b) => a - b); return s.length ? s[Math.min(s.length - 1, Math.max(0, Math.floor(q * (s.length - 1))))]! : NaN; };
const fmt = (n: number) => (Number.isFinite(n) ? Math.round(n).toLocaleString('en-US') : '—');
const pct = (n: number) => `${(n * 100).toFixed(1)}%`;
const NAME: Record<StyleArm, string> = { legacy: 'legacy rules', balanced: 'Balanced (and Mixed)', ring: 'Ring-first', feud: 'Feud-first', attraction: 'Attraction-led', veteran: 'Veteran-led', develop: 'Develop prospects', harbor: 'Feud-first with the circuit\'s crowds' };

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
  L.push('', '## What each roster philosophy changes', '', `Played with the feature style at Balanced. Weeks it can act in: those with a newcomer (fewer than NEWCOMER_MATCHES career matches) on the roster. A change is a newcomer's bout or slot on either card; the hires are the AI owner's, read against Mixed's on the same view. ${newcomerCheck ? 'Develop prospects plays as a new game does, with the bookable newcomer (BACKLOG 52a): the best-rated newcomer free that week with a legal, free opponent; a change is explained only when the booker\'s line names the newcomer he booked, outside a running feud.' : 'Develop prospects plays the old choice (`--newcomer-check off`): the best-rated newcomer, whether or not he can be booked.'}`, '');
  L.push('| World | Philosophy | Weeks with a newcomer | Newcomer\'s assignment changed | Share | Featured bouts changed | Unexplained | Hires | Hires changed | Mean age of hires |', '|---|---|---|---|---|---|---|---|---|---|');
  for (const world of ['stock', 'sandbox'] as const) {
    for (const arm of ['balanced', ...ROSTERS] as const) {
      const rs = of(world, arm);
      const sum = (k: keyof StyleRun) => rs.reduce((a, r) => a + (r[k] as number), 0);
      const ages = rs.map((r) => r.hireAge).filter(Number.isFinite);
      const share = sum('changedWeeks') / Math.max(1, sum('actWeeks'));
      L.push(arm === 'balanced'
        ? `| ${world} | Mixed | — | — | — | — | — | ${fmt(sum('hires'))} | — | ${ages.length ? (ages.reduce((a, b) => a + b, 0) / ages.length).toFixed(1) : '—'} |`
        : `| ${world} | ${NAME[arm]} | ${fmt(sum('actWeeks'))} | ${fmt(sum('changedWeeks'))} | ${pct(share)} | ${fmt(sum('loopFeatured') + sum('bigFeatured'))} | ${fmt(sum('unexplained'))} | ${fmt(sum('hires'))} | ${fmt(sum('hiresChanged'))} | ${ages.length ? (ages.reduce((a, b) => a + b, 0) / ages.length).toFixed(1) : '—'} |`);
      if (arm === 'balanced') continue;
      gates.push([`${world}, ${NAME[arm]}: changes a newcomer's assignment in the weeks it can act in`, `≥ ${pct(FELT)}`, pct(share), share >= FELT]);
      gates.push([`${world}, ${NAME[arm]}: every changed card named by the booker's line`, '0 unexplained', fmt(sum('unexplained')), sum('unexplained') === 0]);
    }
  }
  L.push('', '## Pay and newcomers by philosophy', '', 'Mean weekly pay in the second year; the wrestlers who arrived during the run and are on the roster at its end, and their mean Star Power (medians across seeds).', '');
  L.push('| World | Arm | Weekly pay, year two | Arrivals still on the roster | Their mean Star Power |', '|---|---|---|---|---|');
  for (const world of ['stock', 'sandbox'] as const) {
    for (const arm of ['balanced', ...ROSTERS] as const) {
      const rs = of(world, arm);
      L.push(`| ${world} | ${arm === 'balanced' ? 'Mixed' : NAME[arm]} | ${fmt(median(rs.map((r) => r.payY2)))} | ${median(rs.map((r) => r.arrivals)).toFixed(1)} | ${median(rs.map((r) => r.arrivalsStar).filter(Number.isFinite)).toFixed(1)} |`);
    }
  }
  L.push('', '## Year one and the end of the run', '', '| World | Arm | Folds | Median closing cash, year one | p10 lowest cash, year one | Median Prestige, year one | Median closing cash, end | Median Prestige, end |', '|---|---|---|---|---|---|---|---|');
  for (const world of ['stock', 'sandbox'] as const) {
    const bal = of(world, 'balanced');
    for (const arm of ['legacy', ...STYLES, ...ROSTERS, 'harbor'] as const) {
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
    gates.push([`${world}: Balanced and Mixed under the style rules play as the legacy rules`, 'every seed', `${same} of ${bal.length}`, same === bal.length]);
  }
  L.push('', '## Crowd taste (step 4)', '', `The Harbor arm is Feud-first and Mixed with the circuit's crowds (Harbor City Smart ${CIRCUIT_TASTE[MARK_TOWN]}, Millbrook Smart ${CIRCUIT_TASTE[SMART_TOWN]}, the others ordinary), read against the Feud-first arm on the same seeds. Year one's mean buzz by town (medians across seeds; the paired gap is Harbor's minus Feud-first's, seed by seed), and over Millbrook's first ${LEARN_VISITS} shows what its finishes cost against an ordinary town's for the same cards.`, '');
  L.push('| World | Arm | Harbor City buzz | Millbrook buzz | Fairview buzz | Millbrook\'s early cost against an ordinary town |', '|---|---|---|---|---|---|');
  for (const world of ['stock', 'sandbox'] as const) {
    for (const arm of ['feud', 'harbor'] as const) {
      const rs = of(world, arm), ratios = rs.map((r) => r.earlyRatio).filter(Number.isFinite);
      L.push(`| ${world} | ${NAME[arm]} | ${median(rs.map((r) => r.buzzA)).toFixed(3)} | ${median(rs.map((r) => r.buzzB)).toFixed(3)} | ${median(rs.map((r) => r.buzzC)).toFixed(3)} | ${ratios.length ? `${median(ratios).toFixed(2)}× (${ratios.length} of ${rs.length} seeds with a screwy finish)` : '—'} |`);
    }
    const harbor = of(world, 'harbor'), feud = of(world, 'feud');
    const gap = (k: 'buzzA' | 'buzzB' | 'buzzC') => median(harbor.map((r, i) => r[k] - feud[i]![k]));
    L.push(`| ${world} | paired gap | ${gap('buzzA') >= 0 ? '+' : ''}${gap('buzzA').toFixed(3)} | ${gap('buzzB') >= 0 ? '+' : ''}${gap('buzzB').toFixed(3)} | ${gap('buzzC') >= 0 ? '+' : ''}${gap('buzzC').toFixed(3)} | |`);
    gates.push([`${world}: Millbrook's smart crowd leaves it less buzz than an ordinary crowd would, year one`, 'paired gap ≤ −0.010', gap('buzzB').toFixed(3), gap('buzzB') <= -0.01]);
    gates.push([`${world}: Harbor City's mark-leaning crowd leaves it more buzz, year one`, 'paired gap ≥ +0.005', gap('buzzA').toFixed(3), gap('buzzA') >= 0.005]);
    const learned = harbor.filter((r) => r.earlyRatio >= LEARN_RATIO).length / harbor.length;
    gates.push([`${world}: Millbrook's finishes cost ≥ ${LEARN_RATIO}× an ordinary town's within its first ${LEARN_VISITS} shows`, `≥ ${pct(LEARN_SHARE)} of seeds`, pct(learned), learned >= LEARN_SHARE]);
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
  const cols = ['seed', 'world', 'arm', 'weeks', 'folded', 'closingCashY1', 'lowestCashY1', 'prestigeY1', 'closingCash', 'prestige', 'actWeeks', 'changedWeeks', 'loopFeatured', 'bigFeatured', 'promos', 'runsOn', 'unexplained', 'lowerQuality', 'hires', 'hiresChanged', 'hireAge', 'payY2', 'arrivals', 'arrivalsStar', 'buzzA', 'buzzB', 'buzzC', 'earlyRatio', 'eventsHash'] as const;
  const csv = new CsvWriter(outDir, 'style.csv', cols, `sim style, engine ${ENGINE_VERSION}`);
  for (const r of runs) csv.row({ ...r, folded: r.folded ? 1 : 0 });
  csv.close();
  const out = renderStyleReport(runs, seeds, years);
  writeFileSync(join(outDir, 'style-report.md'), out.report);
  return out;
}
