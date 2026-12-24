/**
 * `sim champion` (D168, docs/CHAMPION-PLAN.md step 4): the First Champion's finale thresholds, from runs with several
 * booking policies, so several sensible styles can succeed. Each seed starts the scenario as the page does (economy 1),
 * commissions the belt at the April Saturday as the office proposes, and plays to week 25 with a policy:
 *
 * - `office`: every proposal as made: the booker crowns and defends on the highest eligible bout.
 * - `main`: the title bout moved to the main event's slot on the crowning night and the defense (the player who books
 *   the belt on top, as the Feuds tab's Book this pairing does).
 * - `main-cheap`: `main`, with the ticket price cut by a fifth for the two title nights' weeks (chasing the house).
 * - `main-dear`, `main-dearer`: `main`, with the price a quarter or a half above the office's those weeks (cashing in).
 *
 *   pnpm sim champion --seeds 1-40 [--out out/champion]
 *
 * Writes champion.csv (a row per run) and champion-report.md: the distribution of the defense's official stars and the
 * big show's house share, and how often each goal is met over a grid of thresholds, by policy.
 */
import { writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { constantsHash, type Constants } from '@payoff/constants';
import {
  ENGINE_VERSION, FIRST_CHAMPION, RULESET_VERSION, barsOf, STANDARD_SCENARIO, cents, firstChampionCommission, judgeFirstChampion, startFirstChampion, stepWeek, takeProposal,
  type MatchBooking, type SimEvent, type WeekAnswers, type World,
} from '@payoff/engine';
import { pageRules, pageWorld } from './rules';
import { CsvWriter, ensureDir } from './outputs';

export type ChampionPolicy = 'office' | 'main' | 'main-cheap' | 'main-dear' | 'main-dearer';
export const CHAMPION_POLICIES: readonly ChampionPolicy[] = ['office', 'main', 'main-cheap', 'main-dear', 'main-dearer'];
/** The ticket price on the two title nights' weeks, against the office's: a fifth off, a quarter on, half on. */
const PRICE_FACTOR: Partial<Record<ChampionPolicy, number>> = { 'main-cheap': 0.8, 'main-dear': 1.25, 'main-dearer': 1.5 };

export interface ChampionRun {
  seed: number; policy: ChampionPolicy;
  folded: boolean; crowned: boolean; crownedWeek: number | null;
  /** The third Saturday: a title match with a champion in it, its official stars, and the big show's house. */
  defended: boolean; stars: number | null; attendance: number; capacity: number; share: number;
  /** The big shows' gates: the April Saturday (week 17, office price), the crowning and the defense. */
  gateApril: number; gateCrown: number; gateDefense: number;
  /** The crowning night's house. */
  crownShare: number;
  startCash: number; cash: number; cashOk: boolean;
  /** The scenario's verdict at the shipped thresholds. */
  won: boolean;
  /** A policy's change the week's rules turned down (the office's answers were played instead). */
  fallbacks: number;
}

/**
 * The title bout moved to the main event's slot: the two bookings swap who's in them; the slots keep their IDs and lengths,
 * but a draw or a stipulation (and its fall score, D207) keeps its own length, and so the other bout keeps its own.
 */
function titleOnTop(matches: readonly MatchBooking[]): MatchBooking[] {
  const k = matches.findIndex((m) => m.title), n = matches.length - 1;
  if (k < 0 || k === n) return [...matches];
  const t = matches[k]!, top = matches[n]!;
  const who = (m: MatchBooking) => ({ wrestlers: m.wrestlers, plannedWinner: m.plannedWinner, finish: m.finish, ...(m.blowoff ? { blowoff: m.blowoff } : {}), ...(m.stip ? { stip: m.stip } : {}), ...(m.falls ? { falls: m.falls } : {}), ...(m.title ? { title: m.title } : {}) });
  const slot = (m: MatchBooking) => { const { wrestlers: _w, plannedWinner: _p, finish: _f, blowoff: _b, stip: _s, falls: _fs, title: _t, ...rest } = m; return rest; };
  const out = [...matches];
  // A draw or a stipulation needs its length (D207): then the two bouts take their lengths with them, the card's total kept.
  const own = [t, top].some((m) => m.finish === 'draw' || !!m.stip);
  out[n] = { ...slot(top), ...who(t), minutes: own ? t.minutes : top.minutes } as MatchBooking;
  out[k] = { ...slot(t), ...who(top), minutes: own ? top.minutes : t.minutes } as MatchBooking;
  return out;
}

const titleWeek = (wk: number) => wk === FIRST_CHAMPION.crownWeek || wk === FIRST_CHAMPION.defenseWeek;

/** One week under a policy; a change the rules refuse falls back to the office's answers for that decision. */
export function playWeek(world: World, c: Constants, policy: ChampionPolicy, tally: { fallbacks: number }): { world: World; events: readonly SimEvent[] } {
  const wk = world.week + 1;
  let answers: WeekAnswers = {};
  for (let guard = 0; guard < 50; guard++) {
    const step = stepWeek(world, c, answers);
    if (step.kind === 'done') return { world: step.result.world, events: step.result.events };
    if (step.kind === 'invalid' || step.kind === 'error') {
      if (step.kind === 'invalid' && answers.cards && tally.fallbacks >= 0) { tally.fallbacks++; answers = { ...answers, cards: undefined }; const again = stepWeek(world, c, answers); if (again.kind === 'decision') { answers = takeProposal(answers, again.decision); continue; } }
      throw new Error(`seed week ${wk}: ${step.message}`);
    }
    let next = takeProposal(answers, step.decision);
    if (step.decision.kind === 'owner' && next.owner) {
      let o = next.owner;
      if (wk === FIRST_CHAMPION.announceWeek && !world.promotion?.title) o = { ...o, commission: firstChampionCommission() };
      if (PRICE_FACTOR[policy] && titleWeek(wk)) {
        const stepC = Math.round(c.PRICE_STEP * 100), floor = Math.round(c.PRICE_FLOOR * 100);
        // Under the admission rules (D199) the title nights' price is Saturday's own; the road keeps its price.
        const base = pageRules().admission ? (o.saturdayPrice ?? world.promotion!.saturdayPrice ?? o.ticketPrice) : o.ticketPrice;
        const p = cents(Math.max(floor, Math.round((base * PRICE_FACTOR[policy]!) / stepC) * stepC));
        o = pageRules().admission ? { ...o, saturdayPrice: p } : { ...o, ticketPrice: p };
      }
      next = { ...next, owner: o };
    }
    if (step.decision.kind === 'cards' && next.cards?.big && policy !== 'office' && titleWeek(wk)) {
      next = { ...next, cards: { ...next.cards, big: { ...next.cards.big, matches: titleOnTop(next.cards.big.matches) } } };
    }
    answers = next;
  }
  throw new Error('too many decisions');
}

export function runChampion(seed: number, c: Constants, policy: ChampionPolicy): ChampionRun {
  const identity = { seed, scenarioId: STANDARD_SCENARIO, engineVersion: ENGINE_VERSION, rulesetVersion: RULESET_VERSION, constantsHash: constantsHash(c) };
  const { world: start, scenario } = startFirstChampion(identity, c, { economy: { version: 1 }, ...pageRules() });
  let w = start, last: readonly SimEvent[] = [], crownShare = 0;
  const tally = { fallbacks: 0 }, gates = { april: 0, crown: 0, defense: 0 };
  while (w.week < FIRST_CHAMPION.endWeek && w.status === 'running') {
    const r = playWeek(w, c, policy, tally);
    w = r.world; last = r.events;
    const show = last.find((e) => e.type === 'show' && e.payload.kind !== 'loop');
    const bs = show ? last.find((e) => e.type === 'night_settled' && e.day === show.day) : undefined;
    if (bs && w.week === FIRST_CHAMPION.announceWeek) gates.april = (bs.payload.gate as number) ?? 0;
    if (bs && w.week === FIRST_CHAMPION.crownWeek) gates.crown = (bs.payload.gate as number) ?? 0;
    if (bs && w.week === FIRST_CHAMPION.defenseWeek) gates.defense = (bs.payload.gate as number) ?? 0;
    if (w.week === FIRST_CHAMPION.crownWeek) { const s = last.find((e) => e.type === 'show' && e.payload.kind !== 'loop'); const cap = (s?.payload.capacity as number) ?? 0; crownShare = cap > 0 ? ((s!.payload.attendance as number) / cap) : 0; }
  }
  const v = judgeFirstChampion(scenario, w, last);
  const bout = last.filter((e) => (e.type === 'title_defense' && e.payload.holder != null) || (e.type === 'title_change' && e.payload.from != null)).at(-1);
  const result = bout ? last.find((e) => e.type === 'match_result' && e.payload.matchId === bout.payload.matchId && e.day === bout.day) : undefined;
  const show = last.find((e) => e.type === 'show' && e.payload.kind !== 'loop');
  const attendance = (show?.payload.attendance as number | undefined) ?? 0, capacity = (show?.payload.capacity as number | undefined) ?? 0;
  const first = w.promotion?.title?.lineage[0];
  return {
    seed, policy, folded: w.status === 'folded' || !w.promotion, crowned: !!first, crownedWeek: first?.won ?? null,
    defended: !!bout, stars: (result?.payload.starsDisplay as number | null | undefined) ?? null, attendance, capacity, share: capacity > 0 ? attendance / capacity : 0, crownShare, gateApril: gates.april, gateCrown: gates.crown, gateDefense: gates.defense,
    startCash: scenario.startCash, cash: w.promotion?.cash ?? 0, cashOk: v.goals.find((g) => g.id === 'cash')!.met, won: v.won, fallbacks: tally.fallbacks,
  };
}

const pct = (n: number, d: number) => (d ? `${Math.round((100 * n) / d)}%` : '—');
function quantile(xs: readonly number[], q: number): number {
  if (!xs.length) return NaN;
  const s = [...xs].sort((a, b) => a - b), i = (s.length - 1) * q, lo = Math.floor(i), hi = Math.ceil(i);
  return s[lo]! + (s[hi]! - s[lo]!) * (i - lo);
}
export const STAR_GRID = [2.25, 2.5, 2.75, 3, 3.25] as const;
export const HOUSE_GRID = [0.7, 0.8, 0.85, 0.9, 0.95] as const;
const defenseOk = (r: ChampionRun, stars: number, house: number) => r.defended && r.stars !== null && r.stars >= stars && r.capacity > 0 && r.share >= house;

export function renderChampionReport(runs: readonly ChampionRun[], seeds: readonly number[], c: Constants): string {
  const out: string[] = [];
  out.push('# The First Champion — threshold harness', '');
  out.push(`Engine ${ENGINE_VERSION}, ruleset ${RULESET_VERSION}, constants \`${constantsHash(c)}\`. ${seeds.length} territories (seeds ${seeds[0]}–${seeds.at(-1)}), economy 1, the belt commissioned at week ${FIRST_CHAMPION.announceWeek} and crowned at week ${FIRST_CHAMPION.crownWeek}; the shipped bar is a title match rated ${barsOf(FIRST_CHAMPION, pageWorld()).defenseStars}★ or better (${FIRST_CHAMPION.defenseStars}★ without the move rules; the house is not judged).`, '');
  out.push('## By policy', '', '| Policy | Crowned | Crowned at week 21 | Defended at week 25 | Stars p25 / median / p75 | House p10 / median | Crowning house median | Defense gate ÷ April gate, median | Cash up | Won (shipped) | Fallbacks |', '|---|---|---|---|---|---|---|---|---|---|---|');
  for (const p of CHAMPION_POLICIES) {
    const rs = runs.filter((r) => r.policy === p), st = rs.filter((r) => r.stars !== null).map((r) => r.stars!), sh = rs.map((r) => r.share);
    out.push(`| ${p} | ${pct(rs.filter((r) => r.crowned).length, rs.length)} | ${pct(rs.filter((r) => r.crownedWeek === FIRST_CHAMPION.crownWeek).length, rs.length)} | ${pct(rs.filter((r) => r.defended).length, rs.length)} | ${[0.25, 0.5, 0.75].map((q) => quantile(st, q).toFixed(2)).join(' / ')} | ${[0.1, 0.5].map((q) => `${Math.round(100 * quantile(sh, q))}%`).join(' / ')} | ${Math.round(100 * quantile(rs.map((r) => r.crownShare), 0.5))}% | ${quantile(rs.filter((r) => r.gateApril > 0).map((r) => r.gateDefense / r.gateApril), 0.5).toFixed(2)}× | ${pct(rs.filter((r) => r.cashOk).length, rs.length)} | ${pct(rs.filter((r) => r.won).length, rs.length)} | ${rs.reduce((s, r) => s + r.fallbacks, 0)} |`);
  }
  out.push('', '## The defense goal over the threshold grid', '', 'Share of runs whose third Saturday has a title match with a champion in it, at or above the stars and the house share.', '');
  for (const p of CHAMPION_POLICIES) {
    const rs = runs.filter((r) => r.policy === p);
    out.push(`### ${p}`, '', `| Stars \\ house | ${HOUSE_GRID.map((x) => `${Math.round(100 * x)}%`).join(' | ')} |`, `|---|${HOUSE_GRID.map(() => '---').join('|')}|`);
    for (const s of STAR_GRID) out.push(`| ${s}★ | ${HOUSE_GRID.map((hh) => pct(rs.filter((r) => defenseOk(r, s, hh)).length, rs.length)).join(' | ')} |`);
    out.push('');
  }
  out.push('## The whole verdict over the threshold grid', '', 'Crowned, the defense goal, and more cash than at the takeover, all three.', '');
  for (const p of CHAMPION_POLICIES) {
    const rs = runs.filter((r) => r.policy === p);
    out.push(`### ${p}`, '', `| Stars \\ house | ${HOUSE_GRID.map((x) => `${Math.round(100 * x)}%`).join(' | ')} |`, `|---|${HOUSE_GRID.map(() => '---').join('|')}|`);
    for (const s of STAR_GRID) out.push(`| ${s}★ | ${HOUSE_GRID.map((hh) => pct(rs.filter((r) => !r.folded && r.crowned && r.cashOk && defenseOk(r, s, hh)).length, rs.length)).join(' | ')} |`);
    out.push('');
  }
  return out.join('\n');
}

export function runChampionHarness(seeds: readonly number[], c: Constants, outDir: string): { runs: ChampionRun[]; report: string } {
  ensureDir(outDir);
  const runs: ChampionRun[] = [];
  const csv = new CsvWriter(outDir, 'champion.csv', ['seed', 'policy', 'folded', 'crowned', 'crownedWeek', 'defended', 'stars', 'attendance', 'capacity', 'share', 'crownShare', 'gateApril', 'gateCrown', 'gateDefense', 'startCash', 'cash', 'cashOk', 'won', 'fallbacks'], `champion harness: one row per run; engine ${ENGINE_VERSION}`);
  for (const seed of seeds) for (const p of CHAMPION_POLICIES) {
    const r = runChampion(seed, c, p);
    runs.push(r);
    csv.row({ ...r, crownedWeek: r.crownedWeek ?? '', stars: r.stars ?? '', share: r.share.toFixed(4), crownShare: r.crownShare.toFixed(4) });
  }
  csv.close();
  const report = renderChampionReport(runs, seeds, c);
  writeFileSync(join(outDir, 'champion-report.md'), report);
  return { runs, report };
}
