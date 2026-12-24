/**
 * `sim premise` (D178, docs/LEVERAGE-PLAN.md slice 1): feud premises under the AI office. Each seed's stock world and
 * sandbox Booker's draft are played as a new game starts them (the style rules, Feud-first and Mixed, with the circuit's
 * crowds), four ways:
 * - **without:** no premise rules (engine 0.38.0's play);
 * - **quiet:** the premise rules on, but the booker's picks dropped from his cards: the rules alone must change nothing;
 * - **premises:** the premise rules as a new game has them: the booker sells each program he starts on the first premise
 *   that fits it strongly (else fairly), and books premise feuds to their route where his rules allow;
 * - **against:** the same picks, but each premise feud's bouts booked against the route (the favoured wins clean, Last
 *   Word's promos dropped): what ignoring the premise costs.
 *
 * Read from the events: the premises picked, by kind; each premise week's verdict (route, stall, neither); blowoffs and
 * payoffs; and each program's peak heat exponent (programs of at least MIN_RUN weeks), premise feuds against the rest.
 * Plus the mechanism on its own: six build weeks of the same chapter with no premise, on the route and stalled, by fit.
 *
 * Gates: parity (quiet plays byte for byte as without, every run); the route pays in the mechanism (strong fit on its
 * route ≥ ROUTE_GAIN over no premise) and a stall costs (below no premise); in play, premise feuds peak at least as hot as
 * the AI's other feuds, and hotter than the same picks booked against their route; the AI uses them (a premise picked in
 * most runs) and rarely stalls its own (≤ AI_STALLS of premise weeks); not a trap (D135: folds no more than without,
 * median closing cash and Prestige ≥ 95% of without's).
 *
 *   pnpm sim premise --seeds 1-40 [--years 1] [--out out/premise]
 *
 * Writes premise.csv (a row per run) and premise-report.md.
 */
import { writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { constantsHash, type Constants } from '@payoff/constants';
import {
  DEFAULT_HOOKS, ENGINE_VERSION, HARBOR_STYLE, PREMISE_KINDS, PREMISE_OPEN, PREMISE_PAYOFF, PREMISE_ROUTE, PREMISE_STALL, PREMISE_TITLE, RULESET_VERSION, STANDARD_SCENARIO,
  buildup, createDraftWorld, generateDraftPool, generateWorld, officeDraft, pairKey, tick, withPremises, withStyle,
  type PremiseFit, type PremiseKind, type SimEvent, type SimHooks, type WeekCards, type World,
} from '@payoff/engine';
import { CsvWriter, ensureDir } from './outputs';

export type PremiseWorld = 'stock' | 'sandbox';
export type PremiseArm = 'without' | 'quiet' | 'premises' | 'against';
export const ARMS: readonly PremiseArm[] = ['without', 'quiet', 'premises', 'against'];
/** A program counts toward peak heat once it has run this many weeks. */
export const MIN_RUN = 3;
/** The route must out-build no premise by this much over six weeks (the plan's starting gate: +10%). */
export const ROUTE_GAIN = 0.1;
/** The AI books against its own premises in at most this share of premise weeks. */
export const AI_STALLS = 0.15;

export interface PremiseRun {
  seed: number; world: PremiseWorld; arm: PremiseArm; weeks: number;
  folded: boolean; closingCash: number; prestige: number;
  /** Premises opened, by kind. */
  size: number; lastWord: number; oldGuard: number;
  /** Premise weeks by verdict. */
  route: number; stall: number; neither: number;
  /** Premise feuds blown off, and those that gave the crowd the payoff. */
  blowoffs: number; payoffs: number;
  /** Programs of MIN_RUN weeks or more: premise feuds and the rest, and the mean of their peak heat exponents. */
  premiseFeuds: number; premisePeak: number; otherFeuds: number; otherPeak: number;
  eventsHash: string;
}

function fnv(s: string, h = 0x811c9dc5): number {
  for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 0x01000193) >>> 0; }
  return h;
}

/** The cards with each premise feud booked against its route (the `against` arm): its favoured wins clean, and Last Word loses its promo. */
function againstRoute(cards: WeekCards, premiseOf: (a: string, b: string) => { kind: PremiseKind; favoured: string } | undefined): WeekCards {
  const fix = (card: WeekCards['loop'] | undefined) => {
    if (!card) return card;
    const matches = card.matches.map((m) => {
      const p = premiseOf(m.wrestlers[0], m.wrestlers[1]);
      if (!p || m.blowoff || p.kind === 'lastWord' || m.title !== undefined) return m;
      return { ...m, plannedWinner: p.favoured, finish: 'clean' as const };
    });
    const segments = (card.segments ?? []).filter((g) => !(g.targetId && premiseOf(g.wrestlerId, g.targetId)?.kind === 'lastWord'));
    const { segments: _s, ...rest } = card;
    return { ...rest, matches, ...(segments.length ? { segments } : {}) };
  };
  return { ...cards, loop: fix(cards.loop)!, ...(cards.big ? { big: fix(cards.big)! } : {}) };
}

export function playPremise(start: World, years: number, c: Constants, arm: PremiseArm): Omit<PremiseRun, 'seed' | 'world' | 'arm'> {
  let w = withStyle(start, HARBOR_STYLE);
  if (arm !== 'without') w = withPremises(w, 2);
  const rels = () => new Map(w.relationships.map((r) => [r.key, r] as const));
  let byKey = rels();
  const hooks: SimHooks = {
    ...DEFAULT_HOOKS,
    bookCards: (input) => {
      const cards = DEFAULT_HOOKS.bookCards(input);
      if (arm === 'quiet') { const { premises: _p, ...rest } = cards; return rest; }
      if (arm !== 'against') return cards;
      const opening = new Map((cards.premises ?? []).map((p) => [pairKey(p.a, p.b), p] as const));
      const view = new Map(input.view.roster.map((r) => [r.id, r] as const));
      return againstRoute(cards, (a, b) => {
        const k = pairKey(a, b);
        const running = byKey.get(k)?.program?.premise;
        if (running) return running;
        const p = opening.get(k);
        if (!p) return undefined;
        // A new pick favours whom the booker's read does: re-read it the same way the tick will.
        const x = view.get(a), y = view.get(b);
        if (!x || !y) return undefined;
        const fav = p.kind === 'lastWord' ? (x.est.storytelling >= y.est.storytelling ? a : b)
          : p.kind === 'oldGuard' ? (x.careerMatches >= y.careerMatches ? b : a)
          : ((x.weightLb ?? 0) > (y.weightLb ?? 0) ? b : a);
        return { kind: p.kind, favoured: fav };
      });
    },
  };
  const t = { size: 0, lastWord: 0, oldGuard: 0, route: 0, stall: 0, neither: 0, blowoffs: 0, payoffs: 0 };
  const peaks = new Map<string, { peak: number; weeks: number; premise: boolean }>();
  const done: Array<{ peak: number; weeks: number; premise: boolean }> = [];
  let folded = false, h = 0x811c9dc5;
  for (let i = 0; i < years * 52; i++) {
    const r = tick(w, { constants: c, hooks });
    for (const e of r.events as readonly SimEvent[]) {
      const p = e.payload as Record<string, unknown>;
      const key = p.key as string | undefined;
      if (e.type === 'program_start' && typeof p.premise === 'string') t[p.premise as PremiseKind]++;
      if (e.type === 'heat' && key) {
        const cur = peaks.get(key) ?? { peak: 0, weeks: 0, premise: false };
        const premise = typeof p.premise === 'string';
        if (premise && p.opened === true && p.programWeeks !== 1) t[p.premise as PremiseKind]++;
        if (premise && p.verdict) t[p.verdict as 'route' | 'stall' | 'neither']++;
        if (premise && p.paidOff !== undefined) { t.blowoffs++; if (p.paidOff) t.payoffs++; }
        peaks.set(key, { peak: Math.max(cur.peak, p.exponentAfter as number, p.exponentBefore as number), weeks: (p.programWeeks as number | null) ?? cur.weeks, premise: cur.premise || premise });
      }
      if ((e.type === 'blowoff' || e.type === 'program_end') && key && peaks.has(key)) { done.push(peaks.get(key)!); peaks.delete(key); }
    }
    w = r.world;
    byKey = rels();
    h = fnv(JSON.stringify(r.events), h);
    if (w.status !== 'running' || !w.promotion) { folded = true; break; }
  }
  done.push(...peaks.values());
  const feuds = done.filter((f) => f.weeks >= MIN_RUN);
  const mean = (xs: readonly number[]) => (xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : NaN);
  const prem = feuds.filter((f) => f.premise), other = feuds.filter((f) => !f.premise);
  return {
    weeks: w.week - start.week, folded, closingCash: Math.round((w.promotion?.cash ?? 0) / 100), prestige: Math.round(w.promotion?.prestige ?? 0), ...t,
    premiseFeuds: prem.length, premisePeak: mean(prem.map((f) => f.peak)), otherFeuds: other.length, otherPeak: mean(other.map((f) => f.peak)), eventsHash: h.toString(16),
  };
}

export function premiseSeed(seed: number, years: number, c: Constants): PremiseRun[] {
  const id = { seed, scenarioId: STANDARD_SCENARIO, engineVersion: ENGINE_VERSION, rulesetVersion: RULESET_VERSION, constantsHash: constantsHash(c) };
  const pool = generateDraftPool(id, c);
  const starts: Array<[PremiseWorld, World]> = [['stock', generateWorld(id, c)], ['sandbox', createDraftWorld(pool, officeDraft(pool, 'booker'), c, { title: true })]];
  return starts.flatMap(([world, start]) => ARMS.map((arm) => ({ seed, world, arm, ...playPremise(start, years, c, arm) })));
}

/** The mechanism alone (D178): heat exponent after six build weeks of a 1.0 chapter (average planning), by how they were booked. */
export function mechanism(c: Constants): { none: number; byFit: Record<PremiseFit, { route: number; stall: number }> } {
  const run = (open: number, each: number) => {
    let e = 0;
    for (let k = 0; k < 6; k++) e = buildup({ exponent: e, chapter: each * (k === 0 ? open : 1), longTermPlanning: 50, storyAngle: false }, c);
    return e;
  };
  const fits: PremiseFit[] = ['strong', 'fair', 'weak'];
  return { none: run(1, 1), byFit: Object.fromEntries(fits.map((f) => [f, { route: run(PREMISE_OPEN[f], PREMISE_ROUTE), stall: run(PREMISE_OPEN[f], PREMISE_STALL) }])) as Record<PremiseFit, { route: number; stall: number }> };
}

const median = (xs: readonly number[]) => { const s = [...xs].filter(Number.isFinite).sort((a, b) => a - b); const n = s.length; return n ? (n % 2 ? s[(n - 1) / 2]! : (s[n / 2 - 1]! + s[n / 2]!) / 2) : NaN; };
const sum = (xs: readonly number[]) => xs.reduce((a, b) => a + b, 0);
const fmt = (n: number) => (Number.isFinite(n) ? Math.round(n).toLocaleString('en-US') : '—');
const f2 = (n: number) => (Number.isFinite(n) ? n.toFixed(2) : '—');
const pct = (n: number) => (Number.isFinite(n) ? `${(n * 100).toFixed(1)}%` : '—');
const NAME: Record<PremiseArm, string> = { without: 'without the premise rules', quiet: 'the rules, no premises picked', premises: 'premises (the booker\'s picks, to the route)', against: 'the same picks, booked against the route' };

export function renderPremiseReport(runs: readonly PremiseRun[], seeds: readonly number[], years: number, c: Constants): { report: string; passed: boolean } {
  const L: string[] = [];
  const range = seeds.length ? `${Math.min(...seeds)}–${Math.max(...seeds)}` : '—';
  L.push('# Feud premises report (D178, slice 1)', '', `Generated by \`sim premise\`: seeds ${range} (${seeds.length}), ${years} year${years === 1 ? '' : 's'}, engine ${ENGINE_VERSION}. Each seed's stock world and sandbox Booker's draft are played by the AI office as a new game starts them (Feud-first and Mixed, the circuit's crowds), four ways (see \`packages/cli/src/premise-harness.ts\`). The effects: route × ${PREMISE_ROUTE}, stall × ${PREMISE_STALL}, the payoff + ${PREMISE_PAYOFF} to the winner's Star Power take, the opening week × ${PREMISE_OPEN.strong} / ${PREMISE_OPEN.fair} / ${PREMISE_OPEN.weak} by fit.`, '');
  const m = mechanism(c);
  L.push('## The mechanism', '', 'Heat exponent after six build weeks of a 1.0 chapter, from nothing, at average planning:', '', '| Booked | Strong fit | Fair fit | Weak fit |', '|---|---|---|---|');
  L.push(`| No premise | ${f2(m.none)} | ${f2(m.none)} | ${f2(m.none)} |`);
  L.push(`| On its route every week | ${f2(m.byFit.strong.route)} | ${f2(m.byFit.fair.route)} | ${f2(m.byFit.weak.route)} |`);
  L.push(`| Stalled every week | ${f2(m.byFit.strong.stall)} | ${f2(m.byFit.fair.stall)} | ${f2(m.byFit.weak.stall)} |`, '');
  const gates: Array<[string, string, string, boolean]> = [];
  const routeGain = m.byFit.strong.route / m.none - 1;
  gates.push(['The route pays (mechanism)', `strong fit on its route ≥ +${pct(ROUTE_GAIN)} over no premise`, `+${pct(routeGain)}`, routeGain >= ROUTE_GAIN]);
  gates.push(['A stall costs (mechanism)', 'stalled < no premise, at every fit', `${f2(m.byFit.strong.stall)} / ${f2(m.byFit.fair.stall)} / ${f2(m.byFit.weak.stall)} vs ${f2(m.none)}`, (['strong', 'fair', 'weak'] as const).every((f) => m.byFit[f].stall < m.none)]);
  gates.push(['A weak fit opens weaker, and can still be built', 'weak on its route: below strong, above no premise', `${f2(m.byFit.weak.route)}`, m.byFit.weak.route < m.byFit.strong.route && m.byFit.weak.route > m.none]);

  for (const world of ['stock', 'sandbox'] as const) {
    const of = (arm: PremiseArm) => runs.filter((r) => r.world === world && r.arm === arm);
    L.push(`## The ${world === 'stock' ? 'stock world' : 'sandbox draft'}`, '', '| Arm | Folds | Median closing cash | Median Prestige | Premises (Size / Last Word / Old Guard) | Route / stall / neither weeks | Payoffs / blowoffs | Premise feuds · mean peak E | Other feuds · mean peak E |', '|---|---|---|---|---|---|---|---|---|');
    for (const arm of ARMS) {
      const rs = of(arm);
      const pf = sum(rs.map((r) => r.premiseFeuds)), of_ = sum(rs.map((r) => r.otherFeuds));
      const wmean = (sel: (r: PremiseRun) => [number, number]) => { const xs = rs.map(sel).filter(([n, v]) => n > 0 && Number.isFinite(v)); const n = sum(xs.map(([k]) => k)); return n ? sum(xs.map(([k, v]) => k * v)) / n : NaN; };
      L.push(`| ${NAME[arm]} | ${rs.filter((r) => r.folded).length} | $${fmt(median(rs.map((r) => r.closingCash)))} | ${fmt(median(rs.map((r) => r.prestige)))} | ${sum(rs.map((r) => r.size))} / ${sum(rs.map((r) => r.lastWord))} / ${sum(rs.map((r) => r.oldGuard))} | ${sum(rs.map((r) => r.route))} / ${sum(rs.map((r) => r.stall))} / ${sum(rs.map((r) => r.neither))} | ${sum(rs.map((r) => r.payoffs))} / ${sum(rs.map((r) => r.blowoffs))} | ${pf} · ${f2(wmean((r) => [r.premiseFeuds, r.premisePeak]))} | ${of_} · ${f2(wmean((r) => [r.otherFeuds, r.otherPeak]))} |`);
    }
    L.push('');
    const without = of('without'), quiet = of('quiet'), prem = of('premises'), against = of('against');
    const same = quiet.every((q) => without.find((x) => x.seed === q.seed)?.eventsHash === q.eventsHash);
    gates.push([`Parity (${world})`, 'the rules with no premise picked play byte for byte as without them', `${quiet.filter((q) => without.find((x) => x.seed === q.seed)?.eventsHash === q.eventsHash).length} of ${quiet.length} runs`, same]);
    const used = prem.filter((r) => r.size + r.lastWord + r.oldGuard > 0).length;
    gates.push([`The AI uses them (${world})`, 'a premise picked in at least half the runs', `${used} of ${prem.length}`, used * 2 >= prem.length]);
    const wk = sum(prem.map((r) => r.route + r.stall + r.neither)), st = sum(prem.map((r) => r.stall));
    gates.push([`The AI keeps them on track (${world})`, `stalls ≤ ${pct(AI_STALLS)} of premise weeks`, `${pct(wk ? st / wk : NaN)} (${st} of ${wk})`, wk > 0 && st / wk <= AI_STALLS]);
    const peak = (rs: readonly PremiseRun[], sel: 'premise' | 'other') => { const xs = rs.map((r) => (sel === 'premise' ? [r.premiseFeuds, r.premisePeak] : [r.otherFeuds, r.otherPeak]) as [number, number]).filter(([n, v]) => n > 0 && Number.isFinite(v)); const n = sum(xs.map(([k]) => k)); return n ? sum(xs.map(([k, v]) => k * v)) / n : NaN; };
    const pp = peak(prem, 'premise'), po = peak(prem, 'other'), pa = peak(against, 'premise');
    gates.push([`Premise feuds run hot (${world})`, 'their mean peak E ≥ the AI\'s other feuds\'', `${f2(pp)} vs ${f2(po)}`, pp >= po]);
    gates.push([`Ignoring the route costs (${world})`, 'premise feuds booked against it peak lower', `${f2(pa)} vs ${f2(pp)}`, pa < pp]);
    const folds = (rs: readonly PremiseRun[]) => rs.filter((r) => r.folded).length;
    const cash = median(prem.map((r) => r.closingCash)) / median(without.map((r) => r.closingCash));
    const prest = median(prem.map((r) => r.prestige)) / median(without.map((r) => r.prestige));
    gates.push([`Not a trap (${world})`, 'folds ≤ without\'s; median closing cash and Prestige ≥ 95% of without\'s', `folds ${folds(prem)} vs ${folds(without)}; cash ${pct(cash)}; Prestige ${pct(prest)}`, folds(prem) <= folds(without) && cash >= 0.95 && prest >= 0.95]);
  }
  L.push('## Reading it', '', `- The booker sells a program he starts on the first premise that fits it strongly, else fairly (${PREMISE_KINDS.map((k) => PREMISE_TITLE[k]).join(', ')}, in that order), and keeps a premise feud's bout on its route by choosing his second idea for it when his first would stall it.`, '- Peak E is the heat exponent a feud reached (heat = base ^ E). Premise feuds are the AI\'s good fits, so they aren\'t a random sample of feuds: the against arm reads the same kind of pick booked the wrong way.', '');
  L.push('## Gates', '', '| Gate | Target | Result | |', '|---|---|---|---|');
  for (const [g, target, result, ok] of gates) L.push(`| ${g} | ${target} | ${result} | ${ok ? 'pass' : '**fail**'} |`);
  const passed = gates.every((g) => g[3]);
  L.push('', passed ? 'Every gate passes.' : `${gates.filter((g) => !g[3]).length} gate(s) fail.`, '');
  return { report: L.join('\n'), passed };
}

export function runPremiseHarness(seeds: readonly number[], years: number, outDir: string, c: Constants): { report: string; passed: boolean } {
  ensureDir(outDir);
  const runs = seeds.flatMap((s) => premiseSeed(s, years, c));
  const cols = ['seed', 'world', 'arm', 'weeks', 'folded', 'closingCash', 'prestige', 'size', 'lastWord', 'oldGuard', 'route', 'stall', 'neither', 'blowoffs', 'payoffs', 'premiseFeuds', 'premisePeak', 'otherFeuds', 'otherPeak', 'eventsHash'] as const;
  const csv = new CsvWriter(outDir, 'premise.csv', cols, `sim premise, engine ${ENGINE_VERSION}`);
  for (const r of runs) csv.row({ ...r, folded: r.folded ? 1 : 0 });
  csv.close();
  const out = renderPremiseReport(runs, seeds, years, c);
  writeFileSync(join(outDir, 'premise-report.md'), out.report);
  return out;
}
