/**
 * `sim saturdays` (D192, docs/THREE-SATURDAYS-PLAN.md step 2): Three Saturdays' terms, lift and bars. Each seed starts
 * the scenario as the page does (economy 1) once, then plays weeks 23–28 under each policy:
 *
 * - `none`: the baseline: his dates taken away (he never works), the same four Saturdays booked by the office.
 * - `office`: every proposal as made, at the office's price.
 * - `cash`: the office's cards, his three Saturdays at $2.50, $3.00 or $3.50.
 * - `local`: the prospect against him on top of each date (he wins dirty, then the prospect wins by DQ twice), then the
 *   prospect on top of the final Saturday against the best man left, winning clean.
 * - `local-loss`: the same, asking his manager at the last date to put the prospect over; agreed, the prospect wins clean.
 * - `town1` … `town3`: the office's cards, his first, second or third date in Millbrook, and the final Saturday there.
 *
 *   pnpm sim saturdays --seeds 1-25 [--out out/saturdays]
 *
 * Writes saturdays.csv (a row per run) and saturdays-report.md: what his dates netted after his cut against the
 * baseline's Saturdays, the demand he brought, the final Saturday's headliner and house, the manager's answers, and the
 * share of runs meeting each ending over a grid of bars.
 */
import { writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { constantsHash, type Constants } from '@payoff/constants';
import {
  ENGINE_VERSION, HARBOR_STYLE, RULESET_VERSION, THREE_SATURDAYS, barsOf, cents, judgeThreeSaturdays, saturdaysAdvice, saturdaysFiguresOf, startThreeSaturdays, stepWeek, takeProposal, visitorDates,
  type SaturdaysPlanId, type MatchBooking, type ScenarioState, type SimEvent, type VisitorAsk, type WeekAnswers, type World,
} from '@payoff/engine';
import { bookTop } from './belt-harness';
import { pageRules, pageWorld } from './rules';
import { CsvWriter, ensureDir } from './outputs';
import { withMatches } from './card-edit';

export type SaturdaysPolicy = 'none' | 'office' | 'cash' | 'cash-counter' | 'local' | 'local-loss' | 'town0' | 'town1' | 'town2' | 'town3' | 'advice' | 'advice-money' | 'advice-star' | 'advice-town';
export const SATURDAYS_POLICIES: readonly SaturdaysPolicy[] = ['none', 'office', 'cash', 'cash-counter', 'local', 'local-loss', 'town0', 'town1', 'town2', 'town3', 'advice', 'advice-money', 'advice-star', 'advice-town'];
/** The fixed policies the advice is judged against (D202), and the ending each aims at. */
export const FIXED_AIM: Readonly<Partial<Record<SaturdaysPolicy, SaturdaysPlanId>>> = { cash: 'money', 'cash-counter': 'money', local: 'star', 'local-loss': 'star', town1: 'town', town2: 'town', town3: 'town' };
const ADVICE_PLAN: Readonly<Partial<Record<SaturdaysPolicy, SaturdaysPlanId>>> = { 'advice-money': 'money', 'advice-star': 'star', 'advice-town': 'town' };
const isAdvice = (p: SaturdaysPolicy) => p === 'advice' || p in ADVICE_PLAN;
/** The cash-in prices for his Saturdays, in cents. */
export const CASH_PRICES: readonly number[] = [250, 300, 350, 400];
const priced = (p: SaturdaysPolicy) => p === 'cash' || p === 'cash-counter';

export interface SaturdaysRun {
  seed: number; policy: SaturdaysPolicy; price: number;
  folded: boolean;
  /**
   * His dates: their net after his cut, his fee, the shipped line (three full Port Quinlan houses at the takeover's
   * price, without him), the margin over it, and the baseline's same Saturdays as actually played without him.
   */
  net: number; fee: number; without: number; margin: number; baseline: number; dates: number;
  /** The dates' demand over capacity, mean, in Port Quinlan and in Millbrook (0: none there). */
  demandHC: number; demandMB: number;
  /** The final Saturday: its town, house and capacity. */
  finalTown: string; finalHouse: number; finalCapacity: number;
  /** The main event's local with the largest gain (whether or not he faced him): Star Power now, its gain, and whether the prospect. */
  headlinerSp: number; headlinerGain: number; headlinerIsProspect: boolean;
  /** The judged headliner: the same among the main event's locals who faced him on his dates (−1000: none did), and whether the prospect. */
  metGain: number; metIsProspect: boolean;
  /** The prospect's Star Power at the start and the end. */
  pro0: number; pro: number;
  /** The prospect's first meeting with him: its house and the critic's stars (0: never met). */
  firstHouse: number; firstStars: number;
  /** The manager's answer to a loss asked for: '' (not asked), 'agreed', or his reason. */
  manager: string;
  refusals: number; fallbacks: number;
  /** The shipped verdict: each ending met, and won. */
  money: boolean; star: boolean; town: boolean; won: boolean;
  /** The advice policies (D202): the plan recommended at the takeover, the plan followed at the end, the weeks its checkpoint was behind. */
  first: string; finish: string; warned: number;
  /** The advice policies: the office's forecast house for his first date at the cash-in price, and the booker's stars for the first meeting, read that week. */
  cashForecast: number; starsForecast: number;
}

interface Ctx {
  c: Constants; policy: SaturdaysPolicy; price: number; price0: number; v: string; pro: string; tally: { fallbacks: number }; holder: () => string | null;
  scenario: ScenarioState;
  /** The advice policies: the plan followed, the first recommended, the weeks behind. */
  follow: { plan: SaturdaysPlanId | null; first: SaturdaysPlanId | null; warned: number; cash: number; stars: number };
}

/** Titles only where they still hold: the champion in it and the visitor out of it. */
function cleanTitles(matches: readonly MatchBooking[], holder: string | null, v: string): MatchBooking[] {
  return matches.map((m) => {
    if (!m.title || (holder && m.wrestlers.includes(holder) && !m.wrestlers.includes(v))) return m;
    const { title: _t, ...rest } = m;
    return rest as MatchBooking;
  });
}

/** The best man on the card for the prospect's final main event: not the prospect, by Star Power. */
function finalOpponent(world: World, matches: readonly MatchBooking[], pro: string): string | null {
  const on = [...new Set(matches.flatMap((m) => m.wrestlers))].filter((id) => id !== pro);
  return on.sort((a, b) => (world.wrestlers[b]?.starPower ?? 0) - (world.wrestlers[a]?.starPower ?? 0) || (a < b ? -1 : 1))[0] ?? null;
}

/** The advice for the week (D202), its plan followed: the advice's recommendation, or a fixed plan's. */
function adviceFor(world: World, x: Ctx, lossAgreed: boolean) {
  const f = saturdaysFiguresOf(world, x.c, x.scenario);
  if (!f) return null;
  const a = saturdaysAdvice(f, x.follow.plan, lossAgreed);
  const id = ADVICE_PLAN[x.policy] ?? a.recommended;
  return { a, p: a.plans[id] };
}

function editCards(answers: WeekAnswers, world: World, wk: number, x: Ctx, lossAgreed: boolean): WeekAnswers {
  const cards = answers.cards;
  if (cards?.big && isAdvice(x.policy)) {
    const bout = adviceFor(world, x, lossAgreed)?.p.bout;
    if (!bout) return answers;
    const opp = bout.b ?? finalOpponent(world, cards.big.matches, bout.a);
    if (!opp) return answers;
    const ms = bookTop(cards.big.matches, bout.a, opp, bout.winner, bout.finish);
    return { ...answers, cards: { ...cards, big: withMatches(cards.big, cleanTitles(ms, x.holder(), x.v)) } };
  }
  // A prospect who has left (unbooked too long, or for more money) is no one to make: the booker's card stands.
  if (!cards?.big || (x.policy !== 'local' && x.policy !== 'local-loss') || !world.promotion?.roster.includes(x.pro)) return answers;
  const dates = THREE_SATURDAYS.dates;
  let ms: MatchBooking[];
  if (dates.includes(wk)) {
    const k = dates.indexOf(wk);
    const [winner, finish]: [string, MatchBooking['finish']] = k === 0 ? [x.v, 'dirty'] : k === dates.length - 1 && lossAgreed ? [x.pro, 'clean'] : [x.pro, 'dq'];
    ms = bookTop(cards.big.matches, x.pro, x.v, winner, finish);
  } else if (wk === THREE_SATURDAYS.endWeek) {
    const opp = finalOpponent(world, cards.big.matches, x.pro);
    if (!opp) return answers;
    ms = bookTop(cards.big.matches, x.pro, opp, x.pro, 'clean');
  } else return answers;
  return { ...answers, cards: { ...cards, big: withMatches(cards.big, cleanTitles(ms, x.holder(), x.v)) } };
}

/** The owner's word for the week: the dates' towns at the takeover, the loss at the last date. */
function visitorAsk(world: World, wk: number, x: Ctx): VisitorAsk | null {
  const t = /^town(\d)$/.exec(x.policy);
  if (t && wk === THREE_SATURDAYS.startWeek) {
    const k = Number(t[1]), final = { week: THREE_SATURDAYS.endWeek, townIndex: THREE_SATURDAYS.townIndex };
    return { id: x.v, towns: k ? [{ week: THREE_SATURDAYS.dates[k - 1]!, townIndex: THREE_SATURDAYS.townIndex }, final] : [final] };
  }
  if (x.policy === 'cash-counter' && wk === THREE_SATURDAYS.startWeek) return { id: x.v, counter: true };
  // Not a man who goes at the top of the week (leaving or retiring): tick drops him before the card (seed 582).
  const stays = world.promotion?.roster.includes(x.pro) && !world.wrestlers[x.pro]?.pendingDeparture && !world.wrestlers[x.pro]?.pendingRetirement;
  if (x.policy === 'local-loss' && wk === THREE_SATURDAYS.dates.at(-1) && stays) return { id: x.v, loss: { local: x.pro } };
  return null;
}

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
    if (step.decision.kind === 'owner' && next.owner && isAdvice(x.policy)) {
      const adv = adviceFor(world, x, false);
      if (adv) {
        const plan = ADVICE_PLAN[x.policy] ?? adv.a.recommended;
        x.follow.plan = plan; x.follow.first ??= plan;
        if (wk === THREE_SATURDAYS.dates[0]) { const f = saturdaysFiguresOf(world, x.c, x.scenario); x.follow.cash = f?.cashHouse ?? 0; x.follow.stars = f?.firstStars ?? 0; }
        if (adv.p.checkpoint?.state === 'behind' || adv.p.checkpoint?.state === 'lost') x.follow.warned++;
        const price = adv.p.price;
        const priced = price ? (pageRules().admission ? { saturdayPrice: cents(price) } : { ticketPrice: cents(price) }) : {};
        next = { ...next, owner: { ...next.owner, ...(adv.p.ask ? { visitor: adv.p.ask } : {}), ...priced } };
      }
    } else if (step.decision.kind === 'owner' && next.owner) {
      const ask = visitorAsk(world, wk, x);
      // Cashing in raises the price on his dates only; the Saturday after he leaves goes back to the takeover's.
      const price = !x.price ? null : THREE_SATURDAYS.dates.includes(wk) ? x.price : wk === THREE_SATURDAYS.endWeek ? x.price0 : null;
      // Under the admission rules (D199) it's Saturday's own price, and the road keeps its own.
      const priced = price ? (pageRules().admission ? { saturdayPrice: cents(price) } : { ticketPrice: cents(price) }) : {};
      if (ask || price) next = { ...next, owner: { ...next.owner, ...(ask ? { visitor: ask } : {}), ...priced } };
    }
    if (step.decision.kind === 'cards' && !fellBack) {
      // The manager's answer is this week's: the booker's view carries it, the world before the tick doesn't yet.
      const agreed = step.decision.view.roster.find((r) => r.id === x.v)?.attraction?.lossAgreed === true;
      next = editCards(next, world, wk, x, agreed);
    }
    answers = next;
  }
  throw new Error('too many decisions');
}

/** The scenario's start for a seed, once, under the rules New Game starts it with (Port Quinlan's style, the premise, town, ring-style and settled rules, and the switched ones). */
export function saturdaysStart(seed: number, c: Constants): { world: World; scenario: ScenarioState } {
  const identity = { seed, scenarioId: THREE_SATURDAYS.id, engineVersion: ENGINE_VERSION, rulesetVersion: RULESET_VERSION, constantsHash: constantsHash(c) };
  return startThreeSaturdays(identity, c, { economy: { version: 1 }, style: HARBOR_STYLE, premises: true, townMemory: true, styleFit: true, settledMemory: true, ...(pageRules().moves ? { moves: true } : {}), ...(pageRules().halls ? { halls: true } : {}), ...(pageRules().admission ? { admission: true } : {}), ...(pageRules().finishes ? { finishes: true } : {}), ...(pageRules().feuds ? { feuds: true } : {}), ...(pageRules().promos ? { promos: true } : {}), ...(pageRules().promoEnds ? { promoEnds: true } : {}) });
}

/** The start with his dates taken away: he never works, and the four Saturdays are the office's. */
function withoutHim(world: World, v: string): World {
  const w = world.wrestlers[v]!;
  return Object.freeze({ ...world, wrestlers: Object.freeze({ ...world.wrestlers, [v]: Object.freeze({ ...w, attraction: Object.freeze({ ...w.attraction!, dates: 0 }) }) }) });
}

/** The Saturdays' net in weeks `weeks` from the books, before any fee. */
function saturdaysNet(world: World, weeks: readonly number[]): number {
  return weeks.reduce((s, week) => {
    const sh = world.history.find((h) => h.week === week)?.shows.find((x) => x.kind !== 'loop');
    return s + (sh ? sh.gate + sh.concessions - sh.payoffPool - sh.rent : 0);
  }, 0);
}

export function runSaturdays(seed: number, c: Constants, policy: SaturdaysPolicy, price: number, start: { world: World; scenario: ScenarioState }, baseline: number): SaturdaysRun {
  const { scenario } = start;
  const v = scenario.visitor!, pro = scenario.prospect!;
  let w = policy === 'none' ? withoutHim(start.world, v) : start.world;
  const x: Ctx = { c, policy, price, price0: scenario.takeoverPrice ?? start.world.promotion!.ticketPrice, v, pro, tally: { fallbacks: 0 }, holder: () => w.promotion?.title?.holder ?? null, scenario, follow: { plan: null, first: null, warned: 0, cash: 0, stars: 0 } };
  let last: readonly SimEvent[] = [], refusals = 0, manager = '';
  const demand = { hc: [] as number[], mb: [] as number[] };
  const mb = start.world.towns[THREE_SATURDAYS.townIndex]!.id;
  while (w.week < scenario.endWeek && w.status === 'running') {
    const r = playWeek(w, x);
    w = r.world; last = r.events;
    refusals += last.filter((e) => e.type === 'refusal').length;
    const ans = last.find((e) => e.type === 'visitor' && e.payload.local !== undefined);
    if (ans) manager = ans.payload.agreed ? 'agreed' : String(ans.payload.reason);
    if (THREE_SATURDAYS.dates.includes(w.week)) {
      const sh = last.find((e) => e.type === 'show' && e.payload.kind !== 'loop');
      if (sh) (sh.payload.townId === mb ? demand.mb : demand.hc).push((sh.payload.demand as number) / (sh.payload.capacity as number));
    }
  }
  const verdict = judgeThreeSaturdays(scenario, w, last);
  const dates = visitorDates(w, v);
  const show = last.find((e) => e.type === 'show' && e.payload.kind !== 'loop');
  const main = show ? last.filter((e) => e.type === 'match_result' && e.payload.cardId === show.payload.cardId).sort((a, b) => (b.payload.index as number) - (a.payload.index as number))[0] : undefined;
  const gain = (id: string) => (w.wrestlers[id]?.starPower ?? 0) - (scenario.takeoverStarPower?.[id] ?? w.wrestlers[id]?.starPower ?? 0);
  const headliner = main ? [...main.participants].filter((id) => id !== v).sort((a, b) => gain(b) - gain(a) || (a < b ? -1 : 1))[0] : undefined;
  const first = w.wrestlers[v]?.attraction?.met?.find((m) => m.id === pro);
  const metIds = new Set((w.wrestlers[v]?.attraction?.met ?? []).map((m) => m.id));
  const metHead = main ? [...main.participants].filter((id) => id !== v && metIds.has(id)).sort((a, b) => gain(b) - gain(a) || (a < b ? -1 : 1))[0] : undefined;
  const mean = (xs: number[]) => (xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : 0);
  const met = (id: string) => verdict.goals.find((g) => g.id === id)?.met ?? false;
  const net = policy === 'none' ? saturdaysNet(w, THREE_SATURDAYS.dates) : dates.reduce((s, d) => s + d.net, 0);
  const without = (scenario.without ?? 0) * THREE_SATURDAYS.dates.length;
  return {
    seed, policy, price, folded: w.status === 'folded' || !w.promotion,
    net, fee: dates.reduce((s, d) => s + d.fee, 0), without, margin: net - without, baseline, dates: dates.length,
    demandHC: mean(demand.hc), demandMB: mean(demand.mb),
    finalTown: w.towns.find((t) => t.id === show?.payload.townId)?.name ?? '', finalHouse: (show?.payload.attendance as number | undefined) ?? 0, finalCapacity: (show?.payload.capacity as number | undefined) ?? 0,
    headlinerSp: headliner ? w.wrestlers[headliner]?.starPower ?? 0 : 0, headlinerGain: headliner ? gain(headliner) : 0, headlinerIsProspect: headliner === pro,
    metGain: metHead ? gain(metHead) : -1000, metIsProspect: metHead === pro,
    pro0: start.world.wrestlers[pro]!.starPower, pro: w.wrestlers[pro]?.starPower ?? 0,
    firstHouse: first?.house ?? 0, firstStars: first?.stars ?? 0,
    manager, refusals, fallbacks: x.tally.fallbacks,
    money: met('money'), star: met('star'), town: met('town'), won: verdict.won,
    first: x.follow.first ?? '', finish: x.follow.plan ?? '', warned: x.follow.warned, cashForecast: x.follow.cash, starsForecast: x.follow.stars,
  };
}

const pct = (n: number, d: number) => (d ? `${Math.round((100 * n) / d)}%` : '—');
function quantile(xs: readonly number[], q: number): number {
  if (!xs.length) return NaN;
  const s = [...xs].sort((a, b) => a - b), i = (s.length - 1) * q, lo = Math.floor(i), hi = Math.ceil(i);
  return s[lo]! + (s[hi]! - s[lo]!) * (i - lo);
}
const money = (v: number) => `${v < 0 ? '−' : ''}$${Math.round(Math.abs(v) / 100).toLocaleString('en-US')}`;
const label = (r: Pick<SaturdaysRun, 'policy' | 'price'>) => `${r.policy}${r.price ? ` at $${(r.price / 100).toFixed(2)}` : ''}`;
/** The bars the report tries: money over the line (cents), a local's gain, and the town's house. */
export const MONEY_GRID = [0, 100_000, 150_000, 200_000, 250_000, 300_000, 350_000, 400_000, 450_000, 500_000] as const;
export const GAIN_GRID = [5, 8, 10, 12, 15] as const;
export const STAR_HOUSE_GRID = [2_600, 2_800, 3_000, 3_200] as const;
export const HOUSE_GRID = [1_800, 2_000, 2_100, 2_200, 2_400] as const;
const GROUPS: readonly { policy: SaturdaysPolicy; price: number }[] = SATURDAYS_POLICIES.flatMap((p): { policy: SaturdaysPolicy; price: number }[] => (priced(p) ? CASH_PRICES.map((price) => ({ policy: p, price })) : [{ policy: p, price: 0 }]));

export function renderSaturdaysReport(runs: readonly SaturdaysRun[], seeds: readonly number[], c: Constants): string {
  // The bars these runs are judged on: the move and hall rules' bars when the harness ran under them (the 0.53.0 review).
  const x = barsOf(THREE_SATURDAYS, pageWorld());
  const pw = pageWorld();
  const rules = pw.admission && pw.halls && !pw.moves ? ' (the hall and admission rules\' bars, without moves)' : pw.admission && pw.halls && pw.moves ? ' (the move, hall and admission rules\' bars)' : pw.halls && pw.moves ? ' (the move and hall rules\' bars)' : pw.halls ? ' (hall rules without the move rules: uncalibrated, so the bars before both)' : pw.moves ? ' (the move rules\' bars)' : '';
  const n = (v: number) => Math.round(v).toLocaleString('en-US');
  const out: string[] = [];
  out.push('# Three Saturdays — terms, lift and bars', '');
  out.push(`Engine ${ENGINE_VERSION}, ruleset ${RULESET_VERSION}, constants \`${constantsHash(c)}\`. ${seeds.length} territories (seeds ${seeds[0]}–${seeds.at(-1)}), economy 1; weeks ${x.startWeek}–${x.endWeek}, his dates in weeks ${x.dates.join(', ')}, judged on the final Saturday (week ${x.endWeek}). His terms: ${money(x.deal.guarantee)} plus ${Math.round(x.deal.share * 100)}% of each gate over ${money(x.deal.over)}; the counter ${money(x.counter.guarantee)} plus ${Math.round(x.counter.share * 100)}%. His lift ${x.appeal} (the touring giant's 0.125). His manager puts a local over at the last date for ${money(x.manager.fee)} after a first meeting of ${x.manager.stars}★ before ${n(x.manager.house)}. The shipped bars${rules}: money ${money(x.money)} over three full houses at the takeover's price without him; a local in the final main event ${x.starGain} Star Power up on the takeover, before ${n(x.starHouse)}; Millbrook's final house ${n(x.townHouse)}.`, '');
  out.push('`none` takes his dates away (the baseline: the same Saturdays as the office books them without him). The **line** is what the money ending measures against: three full Port Quinlan houses at the takeover\'s price.', '');
  out.push('## By policy', '', '| Policy | His dates net p25 / median / p75 | Over the line, median | Below the line | Baseline − line, median | His fee median | Demand ÷ capacity: Port Quinlan / Millbrook | Final house median (town) | Judged headliner (faced him): found, gain median, prospect | Prospect SP start → end | Manager | Refusals | Fallbacks | Money / star / town / won (shipped) |', '|---|---|---|---|---|---|---|---|---|---|---|---|---|---|');
  for (const g of GROUPS) {
    const rs = runs.filter((r) => r.policy === g.policy && r.price === g.price);
    if (!rs.length) continue;
    const med = (f: (r: SaturdaysRun) => number) => quantile(rs.map(f), 0.5);
    const towns = [...new Set(rs.map((r) => r.finalTown))].join(', ');
    const answers = [...new Set(rs.map((r) => r.manager).filter(Boolean))].map((a) => `${a} ${rs.filter((r) => r.manager === a).length}`).join(', ') || '—';
    const hc = rs.filter((r) => r.demandHC > 0), mbr = rs.filter((r) => r.demandMB > 0);
    out.push(`| ${label(g)} | ${[0.25, 0.5, 0.75].map((q) => money(quantile(rs.map((r) => r.net), q))).join(' / ')} | ${money(med((r) => r.margin))} | ${pct(rs.filter((r) => r.margin < 0).length, rs.length)} | ${money(med((r) => r.baseline - r.without))} | ${money(med((r) => r.fee))} | ${hc.length ? quantile(hc.map((r) => r.demandHC), 0.5).toFixed(2) : '—'} / ${mbr.length ? quantile(mbr.map((r) => r.demandMB), 0.5).toFixed(2) : '—'} | ${n(med((r) => r.finalHouse))} (${towns}) | ${(() => { const f = rs.filter((r) => r.metGain > -1000); return `${f.length}/${rs.length}, ${f.length ? quantile(f.map((r) => r.metGain), 0.5).toFixed(1) : '—'}, ${pct(rs.filter((r) => r.metIsProspect).length, rs.length)}`; })()} | ${n(med((r) => r.pro0))} → ${n(med((r) => r.pro))} | ${answers} | ${rs.reduce((s, r) => s + r.refusals, 0)} | ${rs.reduce((s, r) => s + r.fallbacks, 0)} | ${pct(rs.filter((r) => r.money).length, rs.length)} / ${pct(rs.filter((r) => r.star).length, rs.length)} / ${pct(rs.filter((r) => r.town).length, rs.length)} / ${pct(rs.filter((r) => r.won).length, rs.length)} |`);
  }
  const by = (p: SaturdaysPolicy) => runs.filter((r) => r.policy === p);
  out.push('', '## Each ending over its bars', '', '*Money:* his dates net at least the column over the line.', '', `| Policy | ${MONEY_GRID.map(money).join(' | ')} |`, `|---|${MONEY_GRID.map(() => '---').join('|')}|`);
  for (const g of GROUPS.filter((q) => q.policy !== 'none')) {
    const rs = runs.filter((r) => r.policy === g.policy && r.price === g.price);
    out.push(`| ${label(g)} | ${MONEY_GRID.map((m) => pct(rs.filter((r) => !r.folded && r.dates > 0 && r.margin >= m).length, rs.length)).join(' | ')} |`);
  }
  out.push('', `*A local star:* the judged headliner (a local in the main event who faced him on his dates) up the row's Star Power on the takeover, before the column's house.`, '');
  for (const p of ['office', 'local', 'local-loss'] as const) {
    const rs = by(p);
    out.push(`**${p}**`, '', `| Gain | ${STAR_HOUSE_GRID.map(n).join(' | ')} |`, `|---|${STAR_HOUSE_GRID.map(() => '---').join('|')}|`);
    for (const gn of GAIN_GRID) out.push(`| +${gn} | ${STAR_HOUSE_GRID.map((h) => pct(rs.filter((r) => !r.folded && r.metGain >= gn && r.finalHouse >= h).length, rs.length)).join(' | ')} |`);
    out.push('');
  }
  out.push('*A town:* the final Saturday in Millbrook at or above the column (`town0` has none of his dates there: the town ending needs one).', '', `| Policy | ${HOUSE_GRID.map(n).join(' | ')} |`, `|---|${HOUSE_GRID.map(() => '---').join('|')}|`);
  for (const p of ['town0', 'town1', 'town2', 'town3'] as const) {
    const rs = by(p);
    out.push(`| ${p} | ${HOUSE_GRID.map((h) => pct(rs.filter((r) => !r.folded && r.finalTown === 'Millbrook' && r.finalHouse >= h).length, rs.length)).join(' | ')} |`);
  }
  out.push(...adviceSection(runs));
  return out.join('\n');
}

/**
 * Easy's advice against the fixed policies (D202): the advice policies' plans and endings, then the pass bar set before
 * the work: (1) `advice` ties or beats every fixed policy (D219; it was 5 points or more over the best and 60% or more
 * until BACKLOG 72 closed); (2) on the seeds that policy loses,
 * a third or more won; (3) each plan's policy meets its ending at least as often as the fixed policy aimed at it (money:
 * `cash` at $3.50; the star: `local-loss`; Millbrook: the best `town` route).
 */
export function adviceSection(runs: readonly SaturdaysRun[]): string[] {
  const adv = runs.filter((r) => isAdvice(r.policy));
  if (!adv.length) return [];
  const out: string[] = ['', '## Easy\'s advice (D202)', ''];
  const share = (rs: readonly SaturdaysRun[], f: (r: SaturdaysRun) => boolean) => pct(rs.filter(f).length, rs.length);
  const plans = ['money', 'star', 'town'] as const;
  out.push('| Policy | Runs | First recommended (money · star · town) | Finished on (money · star · town) | Weeks behind (mean) | Manager | Money | Star | Town | Won |', '|---|---:|---|---|---:|---|---:|---:|---:|---:|');
  for (const p of ['advice', 'advice-money', 'advice-star', 'advice-town'] as const) {
    const rs = runs.filter((r) => r.policy === p);
    if (!rs.length) continue;
    const answers = [...new Set(rs.map((r) => r.manager).filter(Boolean))].map((a) => `${a} ${rs.filter((r) => r.manager === a).length}`).join(', ') || '—';
    out.push(`| ${p} | ${rs.length} | ${plans.map((k) => share(rs, (r) => r.first === k)).join(' · ')} | ${plans.map((k) => share(rs, (r) => r.finish === k)).join(' · ')} | ${(rs.reduce((a, r) => a + r.warned, 0) / rs.length).toFixed(1)} | ${answers} | ${share(rs, (r) => r.money)} | ${share(rs, (r) => r.star)} | ${share(rs, (r) => r.town)} | ${share(rs, (r) => r.won)} |`);
  }
  const fixed = GROUPS.filter((g) => !isAdvice(g.policy) && g.policy !== 'none');
  const of = (g: { policy: SaturdaysPolicy; price: number }) => runs.filter((r) => r.policy === g.policy && r.price === g.price);
  const rate = (rs: readonly SaturdaysRun[], f: (r: SaturdaysRun) => boolean) => (rs.length ? rs.filter(f).length / rs.length : 0);
  const best = fixed.map((g) => ({ g, won: rate(of(g), (r) => r.won) })).sort((a, b) => b.won - a.won)[0];
  const a = runs.filter((r) => r.policy === 'advice');
  if (!best || !a.length) return out;
  const p1 = (x: number) => `${(100 * x).toFixed(1)}%`;
  const aw = rate(a, (r) => r.won);
  const lost = new Set(of(best.g).filter((r) => !r.won).map((r) => r.seed));
  const wonThere = a.filter((r) => lost.has(r.seed) && r.won).length;
  out.push('', '**The pass bar** (set before the work; bar 1 lowered by D219):', '');
  // Bar 1 lowered by the owner (D219, BACKLOG 72): no checkpoint signal cleared 5 points over the best fixed policy on
  // both judgment sets, so the advice need only tie or beat it, on each set.
  out.push(`1. \`advice\` ${p1(aw)} against the best fixed policy, \`${label(best.g)}\`, at ${p1(best.won)}: ${aw >= best.won ? 'met' : 'missed'} (ties or beats every fixed policy, D219).`);
  out.push(`2. On the ${lost.size} seeds \`${label(best.g)}\` loses, \`advice\` wins ${wonThere}: ${wonThere >= lost.size / 3 ? 'met' : 'missed'} (${(lost.size / 3).toFixed(1)} needed).`);
  const ref: Record<(typeof plans)[number], { policy: SaturdaysPolicy; price: number }[]> = {
    money: [{ policy: 'cash', price: 350 }], star: [{ policy: 'local-loss', price: 0 }], town: [{ policy: 'town1', price: 0 }, { policy: 'town2', price: 0 }, { policy: 'town3', price: 0 }],
  };
  out.push('3. Each plan at its own ending:', '', '| Plan | Its policy | The fixed policy aimed at it | Met |', '|---|---:|---|---|');
  for (const k of plans) {
    const mine = rate(runs.filter((r) => r.policy === `advice-${k}`), (r) => r[k]);
    const theirs = ref[k].map((g) => ({ g, v: rate(of(g), (r) => r[k]) })).sort((x, y) => y.v - x.v)[0]!;
    out.push(`| ${k} | ${p1(mine)} | ${label(theirs.g)} ${p1(theirs.v)} | ${mine >= theirs.v ? 'yes' : 'no'} |`);
  }
  return out;
}

export function runSaturdaysHarness(seeds: readonly number[], c: Constants, outDir: string): { runs: SaturdaysRun[]; report: string } {
  ensureDir(outDir);
  const runs: SaturdaysRun[] = [];
  const cols: (keyof SaturdaysRun)[] = ['seed', 'policy', 'price', 'folded', 'net', 'fee', 'without', 'margin', 'baseline', 'dates', 'demandHC', 'demandMB', 'finalTown', 'finalHouse', 'finalCapacity', 'headlinerSp', 'headlinerGain', 'headlinerIsProspect', 'metGain', 'metIsProspect', 'pro0', 'pro', 'firstHouse', 'firstStars', 'manager', 'refusals', 'fallbacks', 'money', 'star', 'town', 'won', 'first', 'finish', 'warned', 'cashForecast', 'starsForecast'];
  const csv = new CsvWriter(outDir, 'saturdays.csv', cols, `three saturdays harness: one row per run; engine ${ENGINE_VERSION}`);
  for (const seed of seeds) {
    const start = saturdaysStart(seed, c);
    const none = runSaturdays(seed, c, 'none', 0, start, 0);
    const baseline = none.net;
    const rows = [{ ...none, baseline }];
    for (const g of GROUPS) if (g.policy !== 'none') rows.push(runSaturdays(seed, c, g.policy, g.price, start, baseline));
    for (const r of rows) {
      runs.push(r);
      csv.row({ ...r, demandHC: r.demandHC.toFixed(3), demandMB: r.demandMB.toFixed(3), headlinerSp: r.headlinerSp.toFixed(1), headlinerGain: r.headlinerGain.toFixed(1), metGain: r.metGain.toFixed(1), firstStars: r.firstStars.toFixed(2), pro0: r.pro0.toFixed(1), pro: r.pro.toFixed(1) });
    }
  }
  csv.close();
  const report = renderSaturdaysReport(runs, seeds, c);
  writeFileSync(join(outDir, 'saturdays-report.md'), report);
  return { runs, report };
}
