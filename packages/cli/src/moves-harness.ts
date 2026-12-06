/**
 * `sim moves` (D196 step 2, docs/MOVES-PLAN.md): signature moves on matched seeds. Each seed is played twice from the
 * same start, the booker booking every card, without the move rules and with them: Road to December from the takeover
 * to the Classic, judged as the scenario is, and the stock world for a year.
 *
 * Read from the events and the closing world: the bouts, their stars, 4★ bouts, sellouts and cash in both arms; under
 * the rules, the moves tried, hit and won with, each bout's stars against the same pairing's in the same week without
 * the rules (by what the move did in it), the blowoffs won
 * with a move, how fast a new man's move becomes reliable and known town by town, and whether one move or one man
 * takes the season's deciding falls.
 *
 *   pnpm sim moves --seeds 1-25 [--out out/moves]
 *
 * Writes moves.csv (a row per run) and moves-report.md.
 */
import { writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { constantsHash, type Constants } from '@payoff/constants';
import {
  ENGINE_VERSION, HARBOR_STYLE, MOVE_CATCHING, MOVE_KNOWN, MOVE_LEARN, MOVE_PAYOFF, MOVE_POP, MOVE_RELIABLE, MOVE_SPOIL, MOVE_TOWN, MOVE_VETERAN_MATCHES,
  RULESET_VERSION, STANDARD_SCENARIO, generateWorld, judgeRoadToDecember, scenarioOver, startRoadToDecember, withMoves, withPremises, withStyle,
  type ScenarioState, type SimEvent, type World,
} from '@payoff/engine';
import { CsvWriter, ensureDir } from './outputs';
import { play, readRun, type RoutesWorld } from './routes-harness';

interface MoveRow { id: string; move: string; hit: boolean; deciding: boolean }
type Outcome = 'hit' | 'miss' | 'none';
const OUTCOMES: readonly Outcome[] = ['hit', 'miss', 'none'];

export interface MovesRun {
  seed: number; world: RoutesWorld; on: boolean;
  folded: boolean; closingCash: number; bouts: number; meanStars: number; fourStar: number; sellouts: number; won: boolean | null;
  /** Under the rules: bouts with a try, tries, hits, deciding falls, blowoffs won with a move. */
  tried: number; tries: number; hits: number; deciding: number; payoffs: number;
  /**
   * Matched bouts: the same pairing on the same night in both arms. By what the move
   * did in the bout with the rules: hit, missed, or no try. Count and the sum of stars without the rules and with them.
   * Only on the arm with the rules.
   */
  matched?: Record<Outcome, { n: number; off: number; on: number }>;
  /** Towns that came to know a move, and that caught on, over the run. */
  known: number; catching: number;
  /** The share of the run's deciding falls taken by its most-used move, and by its busiest man. */
  topMove: number; topMan: number;
  /**
   * Developing men: under MOVE_VETERAN_MATCHES career matches when the rules first saw them. Their experience then, their
   * reliability and towns knowing the move at the start, 8 and 26 weeks on (null: gone or switched by then), and the
   * weeks to the first town that came to know it in the run (null: none did).
   */
  rookies: Array<{ matches: number; rel0: number; rel8: number | null; towns0: number; towns8: number | null; towns26: number | null; weeksToKnown: number | null }>;
  /** Veterans at the end: mean reliability and mean towns known. */
  vetReliability: number; vetTowns: number;
}

const mean = (xs: readonly number[]) => (xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : NaN);

function movesOf(_start: World, end: World, weeks: readonly SimEvent[][], worlds: readonly World[]) {
  let bouts = 0, stars = 0, tried = 0, tries = 0, hits = 0, deciding = 0, payoffs = 0, known = 0, catching = 0;
  const pairs = new Map<string, { s: number; o: Outcome } | null>();
  const byMove = new Map<string, number>(), byMan = new Map<string, number>();
  const knownAt = new Map<string, number>();
  for (const evs of weeks) for (const e of evs) {
    const p = e.payload as Record<string, unknown>;
    if (e.type === 'move_town') {
      if (p.level === 'known') { known++; if (!knownAt.has(String(p.wrestlerId))) knownAt.set(String(p.wrestlerId), e.week); }
      else catching++;
    }
    if (e.type !== 'match_result' || e.participants.length !== 2) continue;
    const s = p.starsRaw as number | null;
    if (s === null || s === undefined) continue;
    bouts++; stars += s;
    const rows = (p.moves as MoveRow[] | undefined) ?? [];
    if (rows.length) tried++;
    tries += rows.length;
    const h = rows.filter((r) => r.hit).length;
    hits += h;
    const key = `${e.showId}/${e.participants.join("+")}`;
    pairs.set(key, pairs.has(key) ? null : { s, o: h ? 'hit' : rows.length ? 'miss' : 'none' });
    for (const r of rows) if (r.deciding) {
      deciding++;
      byMove.set(r.move, (byMove.get(r.move) ?? 0) + 1);
      byMan.set(r.id, (byMan.get(r.id) ?? 0) + 1);
      if ((p.booked as { blowoff?: boolean } | undefined)?.blowoff) payoffs++;
    }
  }
  const top = (m: Map<string, number>) => (deciding ? Math.max(0, ...m.values()) / deciding : NaN);
  // Developing men: under the veteran mark when the rules first saw them (the first world that carries his move).
  const rookies: MovesRun['rookies'] = [];
  const knownTowns = (w: World | undefined, id: string, move: string) => (w?.wrestlers[id]?.move?.id === move ? Object.values(w.wrestlers[id]!.move!.towns).filter((r) => r >= MOVE_KNOWN).length : null);
  for (const [id, x] of Object.entries(end.wrestlers)) {
    const m = x.move;
    if (!m) continue;
    const k0 = worlds.findIndex((w) => w.wrestlers[id]?.move?.id === m.id);
    const first = worlds[k0]!, m0 = first.wrestlers[id]!.move!;
    const matches = first.wrestlers[id]!.careerMatches;
    if (matches >= MOVE_VETERAN_MATCHES || x.careerMatches === matches) continue; // a veteran, or he never worked
    const later = (n: number) => worlds[k0 + n];
    rookies.push({
      matches, rel0: m0.reliability, towns0: knownTowns(first, id, m.id) ?? 0,
      rel8: later(8)?.wrestlers[id]?.move?.id === m.id ? later(8)!.wrestlers[id]!.move!.reliability : null,
      towns8: knownTowns(later(8), id, m.id), towns26: knownTowns(later(26), id, m.id),
      weeksToKnown: knownAt.has(id) ? knownAt.get(id)! - m.since + 1 : null,
    });
  }
  const vets = (end.promotion?.roster ?? []).map((id) => end.wrestlers[id]!).filter((x) => x.move && x.careerMatches >= MOVE_VETERAN_MATCHES);
  return {
    bouts, meanStars: bouts ? stars / bouts : NaN, tried, tries, hits, deciding, payoffs, known, catching,
    pairs, topMove: top(byMove), topMan: top(byMan), rookies,
    vetReliability: mean(vets.map((x) => x.move!.reliability)), vetTowns: mean(vets.map((x) => Object.values(x.move!.towns).filter((r) => r >= MOVE_KNOWN).length)),
  };
}

/** Play keeping every week's world, for the rookies' checkpoints. */
function playKeeping(start: World, seed: number, c: Constants, until: (w: World) => boolean) {
  const worlds: World[] = [];
  const r = play(start, 'booker', seed, c, (w) => { worlds.push(w); return until(w); });
  return { ...r, worlds };
}

export function movesSeed(seed: number, c: Constants): MovesRun[] {
  const id = { seed, scenarioId: STANDARD_SCENARIO, engineVersion: ENGINE_VERSION, rulesetVersion: RULESET_VERSION, constantsHash: constantsHash(c) };
  const out: MovesRun[] = [];
  let road: { world: World; scenario: ScenarioState } | null;
  try { road = startRoadToDecember(id, c, { style: HARBOR_STYLE, premises: true }); } catch { road = null; }
  const stock0 = withPremises(withStyle(generateWorld(id, c), HARBOR_STYLE));
  const prev: Partial<Record<RoutesWorld, ReturnType<typeof movesOf>['pairs']>> = {};
  const push = (world: RoutesWorld, on: boolean, x: ReturnType<typeof readRun>, m: ReturnType<typeof movesOf>, won: boolean | null) => {
    const r = row(seed, world, on, x, m, won);
    if (on && prev[world]) r.matched = matchedOf(prev[world]!, m.pairs);
    prev[world] = m.pairs;
    out.push(r);
  };
  for (const on of [false, true]) {
    if (road) {
      const sc: ScenarioState = road.scenario, start = on ? withMoves(road.world) : road.world;
      const r = playKeeping(start, seed, c, (w) => scenarioOver(sc, w));
      const v = judgeRoadToDecember(sc, r.world, r.events.at(-1) ?? []);
      push('road', on, readRun(start, r.world, r.events), movesOf(start, r.world, r.events, r.worlds), v.won);
    }
    const stock = on ? withMoves(stock0) : stock0;
    const r = playKeeping(stock, seed, c, (w) => w.week >= stock.week + 52);
    push('stock', on, readRun(stock, r.world, r.events), movesOf(stock, r.world, r.events, r.worlds), null);
  }
  return out;
}

/** The same pairing on the same night in both arms, by what the move did with the rules. */
function matchedOf(off: ReturnType<typeof movesOf>['pairs'], on: ReturnType<typeof movesOf>['pairs']): NonNullable<MovesRun['matched']> {
  const out = Object.fromEntries(OUTCOMES.map((o) => [o, { n: 0, off: 0, on: 0 }])) as NonNullable<MovesRun['matched']>;
  for (const [k, b] of on) {
    const a = off.get(k);
    if (!a || !b) continue;
    const g = out[b.o];
    g.n++; g.off += a.s; g.on += b.s;
  }
  return out;
}

function row(seed: number, world: RoutesWorld, on: boolean, x: ReturnType<typeof readRun>, m: ReturnType<typeof movesOf>, won: boolean | null): MovesRun {
  const { pairs: _p, ...rest } = m;
  return { seed, world, on, folded: x.folded, closingCash: x.closingCash, fourStar: x.fourStar, sellouts: x.sellouts, won, ...rest };
}

export const MOVES_COLUMNS = ['seed', 'world', 'on', 'folded', 'closingCash', 'bouts', 'meanStars', 'fourStar', 'sellouts', 'won', 'tried', 'tries', 'hits', 'deciding', 'payoffs', 'known', 'catching', 'topMove', 'topMan', 'vetReliability', 'vetTowns'] as const;

export function runMovesHarness(seeds: readonly number[], out: string, c: Constants): { report: string; runs: MovesRun[] } {
  ensureDir(out);
  const csv = new CsvWriter(out, 'moves.csv', MOVES_COLUMNS, `moves: one row per run; seeds ${seeds.length}; engine ${ENGINE_VERSION}`);
  const runs: MovesRun[] = [];
  for (const s of seeds) for (const r of movesSeed(s, c)) { runs.push(r); const { rookies: _r, matched: _m, ...rest } = r; csv.row(rest as unknown as Record<string, unknown>); }
  csv.close();
  const report = movesReport(runs, seeds);
  writeFileSync(join(out, 'moves-report.md'), report);
  return { report, runs };
}

export function movesReport(runs: readonly MovesRun[], seeds: readonly number[]): string {
  const f = (x: number, d = 2) => (Number.isFinite(x) ? x.toFixed(d) : '—');
  const sum = (xs: readonly number[]) => xs.reduce((a, b) => a + b, 0);
  const median = (xs: readonly number[]) => { const ys = [...xs].filter(Number.isFinite).sort((a, b) => a - b); return ys.length ? ys[Math.floor(ys.length / 2)]! : NaN; };
  const pct = (a: number, b: number) => (b ? `${Math.round((100 * a) / b)}%` : '—');
  const lines: string[] = [
    `# sim moves: signature moves (D196 step 2)`, '',
    `Seeds ${seeds[0]}–${seeds.at(-1)} (${seeds.length}); engine ${ENGINE_VERSION}; MOVE_POP ${MOVE_POP}, MOVE_LEARN ${MOVE_LEARN}, MOVE_TOWN ${MOVE_TOWN}, MOVE_SPOIL ${MOVE_SPOIL}, MOVE_PAYOFF ${MOVE_PAYOFF}; a finish at reliability ${MOVE_RELIABLE} and recognition ${MOVE_KNOWN}, catching on at ${MOVE_CATCHING}; a veteran at ${MOVE_VETERAN_MATCHES} career matches. Matched seeds: both arms start from the same world, and the booker books every card on his routine calls.`, '',
    '`pnpm sim moves --seeds ' + `${seeds[0]}-${seeds.at(-1)}` + '` (packages/cli/src/moves-harness.ts). A deciding fall is a clean win by the man who hit his move; a payoff, a blowoff won that way. A bout is matched when the same two men met on the same night in both arms.', '',
  ];
  for (const world of ['road', 'stock'] as const) {
    const of = (on: boolean) => runs.filter((r) => r.world === world && r.on === on);
    if (!of(false).length) continue;
    lines.push(`## ${world === 'road' ? 'Road to December (week 40 to the Classic)' : 'The stock world, one year'}`, '');
    lines.push('| Move rules | Bouts | Mean stars | 4★ bouts | Sellouts | Median cash' + (world === 'road' ? ' | Won |' : ' |'));
    lines.push('|---|---:|---:|---:|---:|---:|' + (world === 'road' ? '---:|' : ''));
    for (const on of [false, true]) {
      const rs = of(on);
      lines.push(`| ${on ? 'on' : 'off'} | ${sum(rs.map((r) => r.bouts))} | ${f(sum(rs.map((r) => r.meanStars * r.bouts)) / sum(rs.map((r) => r.bouts)), 3)} | ${sum(rs.map((r) => r.fourStar))} | ${sum(rs.map((r) => r.sellouts))} | $${median(rs.map((r) => r.closingCash)).toLocaleString('en-US')}` + (world === 'road' ? ` | ${rs.filter((r) => r.won).length}/${rs.length} |` : ' |'));
    }
    const rs = of(true);
    const bouts = sum(rs.map((r) => r.bouts)), tries = sum(rs.map((r) => r.tries)), hits = sum(rs.map((r) => r.hits)), dec = sum(rs.map((r) => r.deciding));
    lines.push('', 'Under the rules:', '');
    lines.push('| Bouts with a try | Tries | Hit | Deciding falls | Blowoffs won with a move | Towns caught on | Towns came to know | Top move\'s share of deciding falls (median run) | Top man\'s share (median run) |');
    lines.push('|---:|---:|---:|---:|---:|---:|---:|---:|---:|');
    lines.push(`| ${pct(sum(rs.map((r) => r.tried)), bouts)} | ${tries} | ${pct(hits, tries)} | ${dec} | ${sum(rs.map((r) => r.payoffs))} | ${sum(rs.map((r) => r.catching))} | ${sum(rs.map((r) => r.known))} | ${pct(median(rs.map((r) => r.topMove)) * 100, 100)} | ${pct(median(rs.map((r) => r.topMan)) * 100, 100)} |`);
    lines.push('', 'Matched bouts: the same pairing on the same night in both arms, by what the move did with the rules. Mean stars.', '');
    lines.push('| With the rules | Bouts | Without the rules | With them | Difference |');
    lines.push('|---|---:|---:|---:|---:|');
    for (const o of OUTCOMES) {
      const n = sum(rs.map((r) => r.matched?.[o].n ?? 0)), a = sum(rs.map((r) => r.matched?.[o].off ?? 0)), b = sum(rs.map((r) => r.matched?.[o].on ?? 0));
      lines.push(`| ${o === 'hit' ? 'hit' : o === 'miss' ? 'tried and missed' : 'no try'} | ${n} | ${f(a / n)} | ${f(b / n)} | ${n ? (b >= a ? '+' : '−') + Math.abs((b - a) / n).toFixed(3) : '—'} |`);
    }
    const rk = rs.flatMap((r) => r.rookies);
    lines.push('', `Veterans at the end: reliability ${f(mean(rs.map((r) => r.vetReliability).filter(Number.isFinite)))}, towns knowing his move ${f(mean(rs.map((r) => r.vetTowns).filter(Number.isFinite)), 1)}.`, '');
    lines.push(`Developing men (under ${MOVE_VETERAN_MATCHES} career matches when the rules first saw them, and worked in the run): ${rk.length}, by experience then. Medians; towns are those knowing the move (in the territory).`, '');
    lines.push('| Career matches then | Men | Reliability then | at 8 weeks | Towns then | at 8 weeks | at 26 weeks | A town came to know it | Weeks to the first |');
    lines.push('|---|---:|---:|---:|---:|---:|---:|---:|---:|');
    for (const [lo, hi, label] of [[0, 1, 'none'], [1, 250, '1–249'], [250, 500, '250–499'], [500, MOVE_VETERAN_MATCHES, `500–${MOVE_VETERAN_MATCHES - 1}`]] as const) {
      const g = rk.filter((x) => x.matches >= lo && x.matches < hi);
      if (!g.length) continue;
      lines.push(`| ${label} | ${g.length} | ${f(median(g.map((x) => x.rel0)))} | ${f(median(g.map((x) => x.rel8 ?? NaN)))} | ${f(median(g.map((x) => x.towns0)), 0)} | ${f(median(g.map((x) => x.towns8 ?? NaN)), 0)} | ${f(median(g.map((x) => x.towns26 ?? NaN)), 0)} | ${pct(g.filter((x) => x.weeksToKnown !== null).length, g.length)} | ${f(median(g.map((x) => x.weeksToKnown ?? NaN)), 0)} |`);
    }
    lines.push('');
  }
  return lines.join('\n') + '\n';
}
