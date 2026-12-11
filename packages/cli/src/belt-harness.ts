/**
 * `sim belt` (D177, docs/STYLE-PLAN.md step 5b): The Vacant Belt's thresholds, and whether its two strategies give the
 * owner different reasons to take a risk. Each seed starts the scenario as the page does (economy 1, Harbor City's
 * Feud-first and Mixed, or the policy's own roster philosophy) and plays weeks 14–21 with a policy:
 *
 * - `office`: every proposal as made.
 * - `veteran`: crown the reliable veteran. He headlines the loop each week and wins; on April's Saturday he wins the
 *   vacant title on top of the card, and on May's he defends it on top.
 * - `prospect`: build the prospect. He and the veteran headline the loop each week and the prospect wins; he takes the
 *   vacant title from the veteran on top of April's Saturday and beats him again on May's.
 * - `prospect-may`: the prospect's build, the title held back for May: April's Saturday is their non-title match (the
 *   prospect wins), and he wins the vacant title from the veteran on top of May's.
 *
 * Each policy runs at the office's ticket price on the two Saturdays, and at $1.75, $2.00 and $2.25 there.
 *
 *   pnpm sim belt --seeds 1-40 [--out out/belt]
 *
 * Writes belt.csv (a row per run) and belt-report.md: May's gate and the champion's Star Power, the share of runs that
 * meet each goal over a grid of bars, by policy and price.
 */
import { writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { constantsHash, type Constants } from '@payoff/constants';
import {
  ENGINE_VERSION, RULESET_VERSION, STANDARD_SCENARIO, VACANT_BELT, cents, judgeVacantBelt, startVacantBelt, stepWeek, takeProposal,
  type Card, type MatchBooking, type RosterStyle, type SimEvent, type WeekAnswers, type World,
} from '@payoff/engine';
import { pageRules } from './rules';
import { CsvWriter, ensureDir } from './outputs';

export type BeltPolicy = 'office' | 'veteran' | 'prospect' | 'prospect-may';
export const BELT_POLICIES: readonly BeltPolicy[] = ['office', 'veteran', 'prospect', 'prospect-may'];
/** The two Saturdays' ticket price in cents (0: the office's). */
export const BELT_PRICES: readonly number[] = [0, 175, 200, 225];

export interface BeltRun {
  seed: number; policy: BeltPolicy; price: number;
  folded: boolean;
  /** Who holds the belt at the end: the veteran, the prospect, someone else, or nobody. */
  champion: 'veteran' | 'prospect' | 'other' | 'none';
  crownedWeek: number | null;
  /** May's Saturday: its gate and house. */
  gate: number; attendance: number; capacity: number; demand: number;
  /** April's Saturday's gate. */
  gateApril: number;
  /** The champion's Star Power at the end (0: none), and the veteran's and the prospect's, at the start and the end. */
  sp: number; vet0: number; vet: number; pro0: number; pro: number;
  /** May's show's appeal (the card's draw before the price), and its main event's official stars. */
  appeal: number; mainStars: number | null;
  startCash: number; cash: number;
  /** Refusals that changed the result the policy booked, and a policy's changes the rules turned down. */
  refusals: number; fallbacks: number;
  won: boolean;
}

/**
 * The top slot given to `a` and `b`, `winner` winning by `finish`. Whoever held the top and isn't one of the pair takes
 * the place the pair's other man left (or leaves the card, if he wasn't on it), so nobody is booked twice. The slots keep
 * their IDs, lengths and title flags; a changed bout loses its blowoff (its pair has changed), its stipulation and its fall
 * score (D207).
 */
export function bookTop(matches: readonly MatchBooking[], a: string, b: string, winner: string, finish: MatchBooking['finish']): MatchBooking[] {
  const n = matches.length - 1;
  if (n < 0) return [...matches];
  const top = matches[n]!.wrestlers;
  const incoming = [a, b].filter((id) => !top.includes(id)), displaced = top.filter((id) => id !== a && id !== b);
  const swap = new Map(incoming.map((id, k) => [id, displaced[k]!] as const));
  const out = matches.map((m, k) => {
    if (k === n || !m.wrestlers.some((id) => swap.has(id))) return m;
    const w = m.wrestlers.map((id) => swap.get(id) ?? id) as [string, string];
    const { blowoff: _b, stip: _s, falls: _f, ...rest } = m;
    return { ...rest, wrestlers: w, plannedWinner: swap.get(m.plannedWinner) ?? m.plannedWinner } as MatchBooking;
  });
  const { blowoff: _b, stip: _s, falls: _f, ...t } = matches[n]!;
  out[n] = { ...t, wrestlers: [a, b], plannedWinner: winner, finish } as MatchBooking;
  return out;
}

/** The card with its matches, its segments kept to wrestlers still on it. */
function withMatches(card: Card, matches: MatchBooking[]): Card {
  const on = new Set(matches.flatMap((m) => m.wrestlers));
  const segments = card.segments?.filter((g) => on.has(g.wrestlerId) && (g.targetId === undefined || on.has(g.targetId)));
  return { ...card, matches, ...(card.segments ? { segments } : {}) };
}

/** The card's title match moved to the top (`on`), or taken off the card (`off`). */
function titleTop(matches: readonly MatchBooking[], on: boolean, titleId: string): MatchBooking[] {
  const n = matches.length - 1;
  return matches.map((m, k) => {
    const { title: _t, ...rest } = m;
    return (on && k === n ? { ...rest, title: titleId } : rest) as MatchBooking;
  });
}

/** The veteran's opponent on top: the booker's main event's other man, or his best-placed bout's. */
function opponent(matches: readonly MatchBooking[], vet: string, avoid: string): string | null {
  for (let k = matches.length - 1; k >= 0; k--) for (const id of matches[k]!.wrestlers) if (id !== vet && id !== avoid) return id;
  return null;
}

interface Ctx { c: Constants; policy: BeltPolicy; price: number; vet: string; pro: string; titleId: string; tally: { fallbacks: number } }

function editCards(answers: WeekAnswers, wk: number, x: Ctx, holder: string | null): WeekAnswers {
  const cards = answers.cards;
  if (!cards || x.policy === 'office') return answers;
  const big = wk === VACANT_BELT.aprilWeek || wk === VACANT_BELT.endWeek;
  const top = (ms: readonly MatchBooking[], titled: boolean): MatchBooking[] => {
    let pair: [string, string, string];
    if (x.policy === 'veteran') {
      const opp = holder && holder !== x.vet ? holder : opponent(ms, x.vet, x.pro) ?? opponent(ms, x.vet, x.vet);
      if (!opp) return [...ms];
      pair = [x.vet, opp, x.vet];
    } else pair = [x.pro, x.vet, x.pro];
    const t = bookTop(ms, pair[0], pair[1], pair[2], 'clean');
    if (!titled) return t;
    // The title goes on top while it's vacant or held by one of the pair; a champion elsewhere keeps his own bout.
    if (holder && !pair.includes(holder)) return t;
    return titleTop(t, x.policy !== 'prospect-may' || wk === VACANT_BELT.endWeek, x.titleId);
  };
  return {
    ...answers,
    cards: {
      ...cards,
      loop: withMatches(cards.loop, top(cards.loop.matches, false)),
      ...(cards.big && big ? { big: withMatches(cards.big, top(cards.big.matches, true)) } : {}),
    },
  };
}

/** One week under a policy; a change the rules refuse falls back to the office's answers for that decision. */
function playWeek(world: World, x: Ctx): { world: World; events: readonly SimEvent[] } {
  const wk = world.week + 1;
  let answers: WeekAnswers = {};
  let fellBack = false;
  for (let guard = 0; guard < 60; guard++) {
    const step = stepWeek(world, x.c, answers);
    if (step.kind === 'done') return { world: step.result.world, events: step.result.events };
    if (step.kind === 'invalid' && answers.cards && !fellBack) {
      fellBack = true; x.tally.fallbacks++;
      answers = { ...answers, cards: undefined };
      continue;
    }
    if (step.kind !== 'decision') throw new Error(`week ${wk}: ${step.message}`);
    let next = takeProposal(answers, step.decision);
    if (step.decision.kind === 'owner' && next.owner && x.price && (wk === VACANT_BELT.aprilWeek || wk === VACANT_BELT.endWeek)) {
      // Under the admission rules (D199) it's Saturday's own price; the road keeps its own.
      next = { ...next, owner: { ...next.owner, ...(pageRules().admission ? { saturdayPrice: cents(x.price) } : { ticketPrice: cents(x.price) }) } };
    }
    if (step.decision.kind === 'cards' && !fellBack) next = editCards(next, wk, x, world.promotion?.title?.holder ?? null);
    answers = next;
  }
  throw new Error('too many decisions');
}

export function runBelt(seed: number, c: Constants, policy: BeltPolicy, price: number, rosterStyle: RosterStyle = 'mixed'): BeltRun {
  const identity = { seed, scenarioId: STANDARD_SCENARIO, engineVersion: ENGINE_VERSION, rulesetVersion: RULESET_VERSION, constantsHash: constantsHash(c) };
  const { world: start, scenario } = startVacantBelt(identity, c, { economy: { version: 1 }, ...pageRules(), style: { featureStyle: 'feud', rosterStyle } });
  const vet = scenario.veteran!, pro = scenario.prospect!;
  const x: Ctx = { c, policy, price, vet, pro, titleId: start.promotion!.title!.id ?? 'heavyweight', tally: { fallbacks: 0 } };
  let w = start, last: readonly SimEvent[] = [], gateApril = 0, refusals = 0;
  while (w.week < VACANT_BELT.endWeek && w.status === 'running') {
    const r = playWeek(w, x);
    w = r.world; last = r.events;
    refusals += last.filter((e) => e.type === 'refusal').length;
    if (w.week === VACANT_BELT.aprilWeek) {
      const sh = last.find((e) => e.type === 'show' && e.payload.kind !== 'loop');
      const st = sh ? last.find((e) => e.type === 'night_settled' && e.day === sh.day) : undefined;
      gateApril = (st?.payload.gate as number | undefined) ?? 0;
    }
  }
  const v = judgeVacantBelt(scenario, w, last);
  const holder = w.promotion?.title?.holder ?? null;
  const show = last.find((e) => e.type === 'show' && e.payload.kind !== 'loop');
  const st = show ? last.find((e) => e.type === 'night_settled' && e.day === show.day) : undefined;
  const results = last.filter((e) => e.type === 'match_result' && show && e.day === show.day);
  const main = results.find((e) => (e.payload.position as string | undefined) === 'main_event') ?? results.at(-1);
  const reign = holder ? w.promotion!.title!.lineage.at(-1) : undefined;
  return {
    seed, policy, price, folded: w.status === 'folded' || !w.promotion,
    champion: !holder ? 'none' : holder === vet ? 'veteran' : holder === pro ? 'prospect' : 'other', crownedWeek: reign?.won ?? null,
    gate: (st?.payload.gate as number | undefined) ?? 0, attendance: (show?.payload.attendance as number | undefined) ?? 0, capacity: (show?.payload.capacity as number | undefined) ?? 0, demand: Math.round((show?.payload.demand as number | undefined) ?? 0), gateApril,
    sp: holder ? w.wrestlers[holder]!.starPower : 0, vet0: start.wrestlers[vet]!.starPower, vet: w.wrestlers[vet]?.starPower ?? 0, pro0: start.wrestlers[pro]!.starPower, pro: w.wrestlers[pro]?.starPower ?? 0,
    appeal: (show?.payload.appeal as number | undefined) ?? 0, mainStars: (main?.payload.starsDisplay as number | null | undefined) ?? null,
    startCash: scenario.startCash, cash: w.promotion?.cash ?? 0, refusals, fallbacks: x.tally.fallbacks, won: v.won,
  };
}

const pct = (n: number, d: number) => (d ? `${Math.round((100 * n) / d)}%` : '—');
function quantile(xs: readonly number[], q: number): number {
  if (!xs.length) return NaN;
  const s = [...xs].sort((a, b) => a - b), i = (s.length - 1) * q, lo = Math.floor(i), hi = Math.ceil(i);
  return s[lo]! + (s[hi]! - s[lo]!) * (i - lo);
}
export const GATE_GRID = [600_000, 700_000, 800_000, 900_000, 1_000_000] as const;
export const SP_GRID = [400, 450, 500, 550, 600] as const;
const money = (v: number) => `$${Math.round(v / 100).toLocaleString('en-US')}`;
const label = (p: BeltPolicy, price: number) => `${p}${price ? ` at $${(price / 100).toFixed(2)}` : ''}`;

export function renderBeltReport(runs: readonly BeltRun[], seeds: readonly number[], c: Constants): string {
  const out: string[] = [];
  out.push('# The Vacant Belt — threshold harness', '');
  out.push(`Engine ${ENGINE_VERSION}, ruleset ${RULESET_VERSION}, constants \`${constantsHash(c)}\`. ${seeds.length} territories (seeds ${seeds[0]}–${seeds.at(-1)}), economy 1, Feud-first and Mixed; weeks ${VACANT_BELT.startWeek}–${VACANT_BELT.endWeek}, judged on May's Saturday (week ${VACANT_BELT.endWeek}). The shipped bars: May's gate ${money(VACANT_BELT.houseGate)} or more, and a champion with Star Power ${VACANT_BELT.starPower} or more.`, '');
  out.push('## By policy and price', '', '| Policy | Champion: veteran / prospect / other / none | Gate p25 / median / p75 | House median | Demand ÷ capacity, median | Champion SP p25 / median / p75 | Veteran SP start → end | Prospect SP start → end | Appeal median | Refusals | Fallbacks | Won (shipped) |', '|---|---|---|---|---|---|---|---|---|---|---|---|');
  const groups = BELT_POLICIES.flatMap((p) => BELT_PRICES.map((pr) => [p, pr] as const));
  for (const [p, pr] of groups) {
    const rs = runs.filter((r) => r.policy === p && r.price === pr);
    if (!rs.length) continue;
    const champ = (k: BeltRun['champion']) => pct(rs.filter((r) => r.champion === k).length, rs.length);
    const sp = rs.filter((r) => r.champion !== 'none').map((r) => r.sp);
    const med = (f: (r: BeltRun) => number) => quantile(rs.map(f), 0.5);
    out.push(`| ${label(p, pr)} | ${champ('veteran')} / ${champ('prospect')} / ${champ('other')} / ${champ('none')} | ${[0.25, 0.5, 0.75].map((q) => money(quantile(rs.map((r) => r.gate), q))).join(' / ')} | ${Math.round(100 * med((r) => (r.capacity ? r.attendance / r.capacity : 0)))}% | ${med((r) => (r.capacity ? r.demand / r.capacity : 0)).toFixed(2)} | ${[0.25, 0.5, 0.75].map((q) => Math.round(quantile(sp, q))).join(' / ')} | ${Math.round(med((r) => r.vet0))} → ${Math.round(med((r) => r.vet))} | ${Math.round(med((r) => r.pro0))} → ${Math.round(med((r) => r.pro))} | ${med((r) => r.appeal).toFixed(2)} | ${rs.reduce((s, r) => s + r.refusals, 0)} | ${rs.reduce((s, r) => s + r.fallbacks, 0)} | ${pct(rs.filter((r) => r.won).length, rs.length)} |`);
  }
  out.push('', '## The whole verdict over the bars', '', 'A champion, May\'s gate at or above the column, and his Star Power at or above the row.', '');
  for (const [p, pr] of groups) {
    const rs = runs.filter((r) => r.policy === p && r.price === pr);
    if (!rs.length) continue;
    out.push(`### ${label(p, pr)}`, '', `| SP \\ gate | ${GATE_GRID.map(money).join(' | ')} |`, `|---|${GATE_GRID.map(() => '---').join('|')}|`);
    for (const s of SP_GRID) out.push(`| ${s} | ${GATE_GRID.map((g) => pct(rs.filter((r) => !r.folded && r.champion !== 'none' && r.gate >= g && r.sp >= s).length, rs.length)).join(' | ')} |`);
    out.push('');
  }
  return out.join('\n');
}

export function runBeltHarness(seeds: readonly number[], c: Constants, outDir: string): { runs: BeltRun[]; report: string } {
  ensureDir(outDir);
  const runs: BeltRun[] = [];
  const cols: (keyof BeltRun)[] = ['seed', 'policy', 'price', 'folded', 'champion', 'crownedWeek', 'gate', 'attendance', 'capacity', 'demand', 'gateApril', 'sp', 'vet0', 'vet', 'pro0', 'pro', 'appeal', 'mainStars', 'startCash', 'cash', 'refusals', 'fallbacks', 'won'];
  const csv = new CsvWriter(outDir, 'belt.csv', cols, `vacant belt harness: one row per run; engine ${ENGINE_VERSION}`);
  for (const seed of seeds) for (const p of BELT_POLICIES) for (const pr of BELT_PRICES) {
    const r = runBelt(seed, c, p, pr);
    runs.push(r);
    csv.row({ ...r, crownedWeek: r.crownedWeek ?? '', mainStars: r.mainStars ?? '', sp: r.sp.toFixed(1), vet0: r.vet0.toFixed(1), vet: r.vet.toFixed(1), pro0: r.pro0.toFixed(1), pro: r.pro.toFixed(1), appeal: r.appeal.toFixed(3) });
  }
  csv.close();
  const report = renderBeltReport(runs, seeds, c);
  writeFileSync(join(outDir, 'belt-report.md'), report);
  return { runs, report };
}
