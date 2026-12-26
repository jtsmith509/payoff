/**
 * `sim bids` (D197, docs/TV-BIDS-PLAN.md step 2): the Television Bids' fees, teaching, the new market's demand and the
 * endings' bars. Each seed starts the scenario as a new game does (economy 1, Port Quinlan's style, the premise, town,
 * style-fit and move rules, Presence) once, then plays weeks 40–51 under each policy, the office booking every card:
 *
 * - `local`: stays with Channel 6, the booker picking each broadcast.
 * - `hour`: the challenger's hour, the booker picking both bouts and the interview.
 * - `hour-prospect`: the hour building a prospect (the takeover's bottom-third Star Power man with the best Look):
 *   his bout as the second bout and his interview whenever he's on the loop card.
 * - `hour-giveaway`: the hour giving away the rematch: the loop card's main event and semi-main every week.
 * - `hour-station`: counters the challenger for a fourth station in week 40 and takes it in week 41, building the prospect.
 * - `late`: the network's half-hour, the booker picking, no new-market Saturday.
 * - `late-market`: the same, with the new market's Saturday in week 50.
 * - `late-stars`: the half-hour showing the main event and the card's biggest star talking, the new market in week 50.
 * - `late-slot`: counters the network for the earlier slot in week 40 and takes it in week 41, as `late-stars`.
 * - `forecast`: takes, in week 40, the offer the page's figures favour (backlog 67): the most deal money, a week's net
 *   through the Classic plus what the guaranteed weeks after it net, with Channel 6 on a tie; on the network, the new
 *   market's Saturday in week 50 (its line says the Saturday can be booked); the booker picking each broadcast.
 * - `advice` (D201): each week reads the page's figures (`bidsFiguresOf`) and does what Easy's advice (`bidsAdvice`)
 *   recommends: its plan's counter, answer, new-market Saturday and broadcast (`bidsBroadcast`), switching when told.
 * - `advice-money`, `advice-face`, `advice-market`: the same, following one plan throughout.
 *
 *   pnpm sim bids --seeds 1-40 [--out out/bids]
 *
 * The advice was tuned on seeds 1–40 and is judged on 101–160 (docs/BIDS-REPORT.md: 41–100 were looked at during the
 * tuning and retired).
 *
 * Every policy prices the Classic's week at what the hall will bear: the week is run at each price on a ladder (from
 * $0.50 under the office's price to $2.50 over it) and the best Classic gate kept. Under the admission rules (D199) the
 * ladder is Saturday's own price and the road keeps its own (the 0.54.0 review: it swept the road's, which the Classic
 * doesn't charge). The sweep sees each price's result before choosing, so it is an upper bound on a player's Classic.
 *
 * Its rules default to the page's New Game (the 0.54.0 review): the move, hall and admission rules, each switched off
 * with `--moves off`, `--halls off` or `--admission off`. The report's first line names the profile it ran.
 *
 * Writes bids.csv (a row per run) and bids-report.md: each policy's net with its guaranteed weeks, the Classic's house,
 * the best-known wrestler away from home, the new market's house, the counter's answers, the wins over grids of bars,
 * and how the advice chose and ended against D201's pass bar.
 */
import { writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { constantsHash, type Constants } from '@payoff/constants';
import {
  BIDS_ADVICE, DEFAULT_HOOKS, ENGINE_VERSION, bidsAdvice, bidsBroadcast, bidsFiguresOf, RULESET_VERSION, STANDARD_SCENARIO, TV_BIDS, bidsBars, barsOf, bookerBroadcast, guaranteedAfter, judgeTelevisionBids,
  startTelevisionBids, tick,
  type BidsDecision, type BidsFigures, type BidsPlanId, type BroadcastPick, type OfferId, type Card, type Cents, type FrozenWeek, type ScenarioState, type SimHooks, type SimEvent, type World,
} from '@payoff/engine';
import { CsvWriter, ensureDir } from './outputs';
import { harnessAdmission, harnessFeuds, harnessFinishes, harnessHalls, harnessMoves, harnessPromoEnds, harnessPromos, pageRules, pageWorld, setHarnessAdmission, setHarnessFeuds, setHarnessFinishes, setHarnessHalls, setHarnessMoves, setHarnessPromoEnds, setHarnessPromos } from './rules';

export type AdvicePolicy = 'advice' | 'advice-money' | 'advice-face' | 'advice-market';
export type BidsPolicy = 'local' | 'hour' | 'hour-prospect' | 'hour-giveaway' | 'hour-station' | 'late' | 'late-market' | 'late-stars' | 'late-slot' | 'forecast' | AdvicePolicy;
export const FIXED_POLICIES: readonly BidsPolicy[] = ['local', 'hour', 'hour-prospect', 'hour-giveaway', 'hour-station', 'late', 'late-market', 'late-stars', 'late-slot', 'forecast'];
export const ADVICE_POLICIES: readonly AdvicePolicy[] = ['advice', 'advice-money', 'advice-face', 'advice-market'];
export const BIDS_POLICIES: readonly BidsPolicy[] = [...FIXED_POLICIES, ...ADVICE_POLICIES];
/**
 * The ending each fixed policy plays for (D201's pass bar): the hour's policies a face, the half-hour's stars and the new
 * market's Saturday the market, staying put and taking the deal money (`forecast` plays as `late-market` but chose by
 * money) the money.
 */
export const FIXED_AIM: Readonly<Record<Exclude<BidsPolicy, AdvicePolicy>, BidsPlanId>> = {
  local: 'money', late: 'money', forecast: 'money',
  hour: 'face', 'hour-prospect': 'face', 'hour-giveaway': 'face', 'hour-station': 'face',
  'late-market': 'market', 'late-stars': 'market', 'late-slot': 'market',
};
const isAdvice = (p: BidsPolicy): p is AdvicePolicy => (ADVICE_POLICIES as readonly string[]).includes(p);
/** The new market's Saturday in the policies that book one. */
export const MARKET_WEEK = 50;

export interface BidsRun {
  seed: number; policy: BidsPolicy; folded: boolean;
  /** The deal the run ended on: 'local', 'challenger' or 'network'. */
  took: string;
  /** The run's net (cash against week 40's), the guaranteed weeks after it, and the two together (cents). */
  run: number; after: number; net: number;
  /** The Classic: its house over capacity, and its demand over capacity (above 1, seats it could have sold again). */
  classic: number; classicDemand: number;
  /** The Classic's price (cents), its gate (cents), and the gate over the line (a full house at week 40's price). */
  classicPrice: number; classicGate: number; classicFloor: number; classicOverLine: number;
  /** The deal's episodes from week 40 that aired the Classic's main-event pairing, and those that settled it on the air. */
  classicAired: number; classicSettled: number;
  /** The best-known wrestler away from home: his recognition in his TV_BIDS.faceTowns-th best town besides Port Quinlan. */
  face: number;
  /** Whether the face is the policy's prospect. */
  faceIsProspect: boolean;
  /** The new market's Saturday house (0: none). */
  market: number;
  /** The counter: '' (none), 'agreed' or 'refused', and the record it was answered by. */
  counter: string; record: number;
  /** The advice policies: the plan the run ended on, the plan recommended at the letters, and the weeks a checkpoint warned. */
  plan: string; first: string; warned: number;
  /** The plan's checkpoint figure at its mid-run checkpoint week (the face's recognition, the market's estimate). */
  mid: number;
  /** The deal's mean audience over its episodes in the run. */
  audience: number;
  /** As judged at the shipped bars. */
  money: boolean; faceMet: boolean; marketMet: boolean; floor: boolean; won: boolean;
}

/**
 * The scenario as the page's New Game starts it (the 0.54.0 review): a new game's rules with the hall, admission,
 * finishes, feud and promo rules on unless a flag turned one off, the move rules parked, and Presence as Channel 6's.
 */
export function bidsStart(seed: number, c: Constants): { world: World; scenario: ScenarioState } {
  // The page's New Game since 0.60.0 (D203): the hall and admission rules, the move rules parked.
  if (harnessMoves() === null) setHarnessMoves(false);
  if (harnessHalls() === null) setHarnessHalls(true);
  if (harnessAdmission() === null) setHarnessAdmission(harnessHalls() === 'on');
  // And the finishes rules since 0.63.0 (D207).
  if (harnessFinishes() === null) setHarnessFinishes(true);
  // And the feud rules since 0.64.0 (D209).
  if (harnessFeuds() === null) setHarnessFeuds(true);
  // And the promo rules since 0.65.0 (D211).
  if (harnessPromos() === null) setHarnessPromos(true);
  // And the promo ends since 0.66.0 (D218).
  if (harnessPromoEnds() === null) setHarnessPromoEnds(true);
  const id = { seed, scenarioId: STANDARD_SCENARIO, engineVersion: ENGINE_VERSION, rulesetVersion: RULESET_VERSION, constantsHash: constantsHash(c) };
  return startTelevisionBids(id, c, { economy: { version: 1 }, ...pageRules(), presence: true });
}

/** The plan's prospect: among the bottom third by Star Power, the best Look (the Presence rules' camera favourite). */
export function bidsProspect(world: World): string | null {
  const active = (world.promotion?.roster ?? []).filter((id) => world.wrestlers[id]?.status === 'active' && !world.wrestlers[id]?.attraction);
  const bySp = [...active].sort((a, b) => world.wrestlers[a]!.starPower - world.wrestlers[b]!.starPower || (a < b ? -1 : 1));
  const low = bySp.slice(0, Math.max(1, Math.floor(bySp.length / 3)));
  return [...low].sort((a, b) => world.wrestlers[b]!.grades.persona.value - world.wrestlers[a]!.grades.persona.value || (a < b ? -1 : 1))[0] ?? null;
}

const PLANS: Record<Exclude<BidsPolicy, 'forecast' | AdvicePolicy>, Record<number, BidsDecision>> = {
  local: { 40: { accept: 'local' } },
  hour: { 40: { accept: 'challenger' } },
  'hour-prospect': { 40: { accept: 'challenger' } },
  'hour-giveaway': { 40: { accept: 'challenger' } },
  'hour-station': { 40: { counter: { offer: 'challenger', term: 'station' } }, 41: { accept: 'challenger' } },
  late: { 40: { accept: 'network' } },
  'late-market': { 40: { accept: 'network', market: MARKET_WEEK } },
  'late-stars': { 40: { accept: 'network', market: MARKET_WEEK } },
  'late-slot': { 40: { counter: { offer: 'network', term: 'slot' } }, 41: { accept: 'network', market: MARKET_WEEK } },
};

/**
 * What the page's figures say each answer is worth in the letters' week (backlog 67): a week's net (fee less production)
 * for every week through the Classic, plus the guaranteed weeks after it at that net, as the money ending counts them.
 * Channel 6's is its own deal's, renewed past the Classic.
 */
export function forecastMoney(world: World): Record<'local' | OfferId, number> {
  const b = world.bids!, tv = world.tv, week = b.letters, inRun = b.endWeek - week;
  const out = { local: tv ? (tv.fee - tv.production) * inRun + guaranteedAfter(tv, b.endWeek).net : 0 } as Record<'local' | OfferId, number>;
  for (const o of b.offers) {
    const until = week + o.weeks, after = Math.max(0, until - Math.max(b.endWeek, week));
    out[o.id] = (o.fee - o.production) * (Math.min(until, b.endWeek) - week) + after * (o.fee - o.production);
  }
  return out;
}

/** The forecast policy's answer: the most money by the page's figures, Channel 6 on a tie; on the network, its market's Saturday. */
export function forecastPlan(world: World): Record<number, BidsDecision> {
  const money = forecastMoney(world), b = world.bids!;
  const best = (Object.keys(money) as Array<'local' | OfferId>).reduce((a, k) => (money[k] > money[a] ? k : a), 'local' as 'local' | OfferId);
  const net = b.offers.find((o) => o.id === best);
  const reaches = !!net && !!world.market && net.stations.some((st) => (st.reach[world.market!.id] ?? 0) > 0);
  return { [b.letters]: best === 'local' ? { accept: 'local' } : { accept: best, ...(reaches ? { market: MARKET_WEEK } : {}) } };
}

/** The policy's broadcast on a network (null: the booker's); Channel 6's weeks are always the booker's. */
function pickFor(policy: BidsPolicy, prospect: string | null, card: Card, frozen: FrozenWeek, protect: ReadonlyArray<readonly [string, string]>, bouts: 1 | 2): BroadcastPick | null {
  const ms = card.matches;
  if (!ms.length) return null;
  const base = bookerBroadcast(card, frozen, protect, bouts);
  if ((policy === 'hour-prospect' || policy === 'hour-station') && prospect) {
    const m = ms.find((x) => x.wrestlers.includes(prospect));
    if (!m) return base;
    return { ...base, interview: prospect, ...(bouts === 2 && m.id !== base.matchId ? { second: m.id } : {}) };
  }
  if (policy === 'hour-giveaway') {
    const main = ms.at(-1)!, semi = ms.length >= 2 ? ms.at(-2)! : null;
    return { matchId: main.id, interview: base.interview, ...(bouts === 2 ? { second: semi?.id ?? null } : {}) };
  }
  if (policy === 'late-stars' || policy === 'late-slot') {
    const main = ms.at(-1)!;
    const star = [...new Set(ms.flatMap((x) => [...x.wrestlers]))].sort((a, b) => (frozen.wrestlers[b]?.starPower ?? 0) - (frozen.wrestlers[a]?.starPower ?? 0) || (a < b ? -1 : 1))[0] ?? null;
    return { matchId: main.id, interview: star, ...(bouts === 2 ? { second: null } : {}) };
  }
  return null;
}

/** The best-known wrestler away from home: max over wrestlers of his k-th best away town's recognition. */
function faceLevel(world: World, k: number): { level: number; id: string | null } {
  const away = world.towns.slice(1).map((t) => t.id);
  let best = { level: 0, id: null as string | null };
  for (const [id, by] of Object.entries(world.tv?.recognition ?? {}).sort(([a], [b]) => (a < b ? -1 : 1))) {
    const v = away.map((t) => by[t] ?? 0).sort((a, b) => b - a)[k - 1] ?? 0;
    if (v > best.level) best = { level: v, id };
  }
  return best;
}

const tentpoleGate = (events: readonly SimEvent[]): number => {
  const s = events.find((e) => e.type === 'show' && e.payload.kind === 'tentpole');
  return s ? Math.round((s.payload.attendance as number) * (s.payload.price as number)) : -1;
};

/**
 * The Classic's week at the price on the ladder that grosses the most there (ties to the lower price). Under the
 * admission rules the ladder is Saturday's own price, from the one it charges now, and the road's is left as the
 * office set it (the 0.54.0 review).
 */
export function bestClassic(world: World, c: Constants, hooks: SimHooks): ReturnType<typeof tick> {
  let best: ReturnType<typeof tick> | null = null, bestGate = -Infinity;
  const adm = !!world.admission, promo = world.promotion!;
  const base = adm ? (promo.saturdayPrice ?? promo.ticketPrice) : promo.ticketPrice, step = Math.round(c.PRICE_STEP * 100), floor = Math.round(c.PRICE_FLOOR * 100);
  for (let p = Math.max(floor, base - 2 * step); p <= base + 10 * step; p += step) {
    const h: SimHooks = { ...hooks, ownerDecisions: (i) => ({ ...hooks.ownerDecisions(i), ...(adm ? { saturdayPrice: p as Cents } : { ticketPrice: p as Cents }) }) };
    const r = tick(world, { constants: c, hooks: h });
    const g = tentpoleGate(r.events);
    if (g > bestGate) { best = r; bestGate = g; }
  }
  return best!;
}

export function playBids(start: { world: World; scenario: ScenarioState }, policy: BidsPolicy, c: Constants, prospect: string | null): BidsRun {
  const plan = isAdvice(policy) ? {} : policy === 'forecast' ? forecastPlan(start.world) : PLANS[policy];
  let world = start.world;
  let last: readonly SimEvent[] = [];
  let counter = '', record = 0;
  // The advice policies (D201): the plan followed, its face, and the weeks its checkpoint slipped.
  let following: BidsPlanId | undefined = policy === 'advice-money' ? 'money' : policy === 'advice-face' ? 'face' : policy === 'advice-market' ? 'market' : undefined;
  let adviceFace: string | undefined, first = '', warned = 0, mid = 0, behind = false;
  const bars = bidsBars(start.scenario, start.world);
  while (world.week < start.scenario.endWeek && world.status === 'running') {
    const wk = world.week + 1;
    let ask: BidsDecision | undefined = plan[wk];
    let fig: BidsFigures | null = null;
    if (isAdvice(policy)) {
      fig = bidsFiguresOf(world, c, start.scenario.startCash, bars);
      if (fig) {
        const adv = bidsAdvice(fig, { ...(adviceFace ? { face: adviceFace } : {}), ...(following ? { following } : {}) });
        if (!first) first = adv.recommended;
        if (policy === 'advice') following = adv.recommended;
        const p = adv.plans[following!];
        adviceFace = p.face ?? adviceFace;
        behind = p.checkpoint?.state === 'behind';
        if (p.checkpoint?.state === 'behind') warned++;
        if (wk === BIDS_ADVICE.faceCheck.week) mid = Math.round((p.checkpoint?.now ?? 0) * 1000) / 1000;
        ask = p.decision ?? undefined;
      }
    }
    const hooks: SimHooks = {
      ...DEFAULT_HOOKS,
      ownerDecisions: (i) => ({ ...DEFAULT_HOOKS.ownerDecisions(i), ...(ask ? { bids: ask } : {}) }),
      chooseBroadcast: (i) => (!i.tv.network ? (fig && following ? bidsBroadcast(following, fig, i.card.matches, 1) : null) : fig && following ? bidsBroadcast(following, fig, i.card.matches, i.tv.network.slot.bouts, { ...(adviceFace ? { face: adviceFace } : {}), behind }) : pickFor(policy, prospect, i.card, i.frozen, i.protect, i.tv.network.slot.bouts)),
    };
    const r = wk === start.scenario.endWeek ? bestClassic(world, c, hooks) : tick(world, { constants: c, hooks });
    world = r.world; last = r.events;
    const ans = r.events.find((e) => e.type === 'tv_bid_answer');
    if (ans) { counter = ans.payload.agreed ? 'agreed' : 'refused'; record = ans.payload.score as number; }
  }
  const v = judgeTelevisionBids(start.scenario, world, last);
  const met = (id: string) => v.goals.find((g) => g.id === id)?.met === true;
  const show = last.find((e) => e.type === 'show' && e.payload.kind === 'tentpole');
  const cap = (show?.payload.capacity as number | undefined) ?? 0;
  const after = guaranteedAfter(world.tv, start.scenario.endWeek).net;
  const run = (world.promotion?.cash ?? 0) - start.scenario.startCash;
  const face = faceLevel(world, TV_BIDS.faceTowns);
  const mk = world.bids?.market, market = world.market;
  const marketShow = mk && market ? world.history.find((h) => h.week === mk.week)?.shows.find((s) => s.townId === market.id) : undefined;
  const eps = (world.tv?.episodes ?? []).filter((e) => e.week >= TV_BIDS.startWeek);
  const mainEvent = last.find((e) => e.type === 'match_result' && e.payload.cardKind === 'tentpole' && e.payload.index === (e.payload.matchCount as number) - 1);
  const key = (ws: readonly string[]) => [...ws].sort().join('|');
  const mk2 = mainEvent ? key(mainEvent.participants) : '';
  const aired = eps.flatMap((e) => [e.bout, e.second ?? null]).filter((b) => b && key(b.wrestlers) === mk2);
  return {
    seed: start.scenario.seed, policy, took: world.bids?.chosen?.offer ?? 'local', folded: world.status === 'folded' || !world.promotion,
    run, after, net: run + after, classic: cap > 0 ? ((show?.payload.attendance as number | undefined) ?? 0) / cap : 0,
    classicPrice: (show?.payload.price as number | undefined) ?? 0, classicFloor: start.scenario.classicLine ?? 0, classicGate: Math.max(0, tentpoleGate(last)),
    classicOverLine: start.scenario.classicLine ? Math.round((Math.max(0, tentpoleGate(last)) / start.scenario.classicLine) * 1000) / 1000 : 0,
    classicAired: aired.length, classicSettled: aired.filter((b) => b!.decisive).length,
    classicDemand: cap > 0 ? Math.round((((show?.payload.demand as number | null | undefined) ?? 0) / cap) * 100) / 100 : 0,
    face: Math.round(face.level * 1000) / 1000, faceIsProspect: !!prospect && face.id === prospect, market: marketShow?.attendance ?? 0,
    counter, record, plan: following ?? '', first, warned, mid, audience: eps.length ? Math.round((eps.reduce((a, e) => a + e.audience, 0) / eps.length) * 100) / 100 : 0,
    money: met('money'), faceMet: met('face'), marketMet: met('market'), floor: met('house'), won: v.won,
  };
}

const mean = (xs: readonly number[]) => (xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : 0);
const median = (xs: readonly number[]) => { const s = [...xs].sort((a, b) => a - b); return s.length ? (s.length % 2 ? s[(s.length - 1) / 2]! : (s[s.length / 2 - 1]! + s[s.length / 2]!) / 2) : 0; };
const dollars = (cents: number) => `${cents < 0 ? '−' : ''}$${Math.round(Math.abs(cents) / 100).toLocaleString('en-US')}`;
const pct = (k: number, n: number) => `${Math.round((100 * k) / Math.max(1, n))}%`;

const MONEY_BARS = [1_600_000, 2_000_000, 2_400_000, 2_800_000, 3_200_000, 3_600_000];
const FACE_BARS = [0.3, 0.35, 0.4, 0.45, 0.5, 0.55, 0.6];
const MARKET_BARS = [1_200, 1_300, 1_500, 1_800, 2_100, 2_400];
const FLOORS = [1, 1.1, 1.2, 1.3, 1.4, 1.5];

/** The rules the runs started under, as the report's first line says them (the 0.54.0 review). */
export const rulesProfile = (): string => { const w = pageWorld(); return `moves ${w.moves ? 'on' : 'off'}, halls ${w.halls ? 'on' : 'off'}, admission ${w.admission ? 'on' : 'off'}, finishes ${w.finishes ? 'on' : 'off'}, feuds ${w.feuds ? 'on' : 'off'}, promos ${w.promos ? 'on' : 'off'}, promo ends ${w.promoEnds ? 'on' : 'off'}${!w.moves && w.halls && w.admission && w.finishes && w.feuds && w.promos && w.promoEnds ? ' (the page\'s New Game)' : !w.moves && w.halls && w.admission && w.finishes && w.feuds && w.promos ? ' (0.65.0\'s New Game)' : !w.moves && w.halls && w.admission && w.finishes && w.feuds ? ' (0.64.0\'s New Game)' : !w.moves && w.halls && w.admission && w.finishes ? ' (0.63.0\'s New Game)' : !w.moves && w.halls && w.admission ? ' (0.62.0\'s New Game)' : w.moves && w.halls && w.admission && !w.finishes ? ' (0.59.0\'s New Game)' : ''}`; };

export function renderBidsReport(runs: readonly BidsRun[], seeds: readonly number[]): string {
  const by = (p: BidsPolicy) => runs.filter((r) => r.policy === p);
  const x = barsOf(TV_BIDS, pageWorld());
  const lines = [
    '# sim bids: the Television Bids\' terms and bars (D197)', '',
    `Rules: ${rulesProfile()}.`, '',
    `Seeds ${seeds[0]}–${seeds.at(-1)}; engine ${ENGINE_VERSION}; a new game's rules, the office booking every card. Shipped bars: money ${dollars(x.classicMoney.net)} with a Classic gate ${dollars(x.classicMoney.extra)} above the floor, a face at ${x.faceRecognition} in ${x.faceTowns} towns, the new market ${x.marketHouse.toLocaleString('en-US')}, the Classic's gate at ${x.classicFloor === 1 ? '' : `${x.classicFloor} times `}a full house at week ${x.startWeek}'s price; the Classic's week priced at what the hall will bear${pageWorld().admission ? ' (Saturday\'s own price, the road\'s left as set)' : ''}. That sweep sees each price's result before it chooses, so its Classic is an upper bound on a player's.`, '',
    '## By policy', '',
    '| Policy | Runs | Net (median) | Net (mean) | Guaranteed after | Classic (mean) | Classic demand ÷ seats (median) | Classic price (median) | Gate ÷ line (median) | Classic main event aired (runs, episodes) | ≥ floor | Face (mean) | Face is prospect | Market (mean) | Audience | Counter agreed | Won |',
    '|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|',
    ...BIDS_POLICIES.map((p) => {
      const rs = by(p), n = rs.length;
      const ct = rs.filter((r) => r.counter);
      return `| ${p} | ${n} | ${dollars(median(rs.map((r) => r.net)))} | ${dollars(mean(rs.map((r) => r.net)))} | ${dollars(mean(rs.map((r) => r.after)))} | ${(100 * mean(rs.map((r) => r.classic))).toFixed(1)}% | ${median(rs.map((r) => r.classicDemand)).toFixed(2)} | $${(median(rs.map((r) => r.classicPrice)) / 100).toFixed(2)} | ${median(rs.map((r) => r.classicOverLine)).toFixed(2)} | ${pct(rs.filter((r) => r.classicAired > 0).length, n)}, ${mean(rs.map((r) => r.classicAired)).toFixed(1)} (${mean(rs.map((r) => r.classicSettled)).toFixed(1)} settled) | ${pct(rs.filter((r) => r.floor).length, n)} | ${mean(rs.map((r) => r.face)).toFixed(3)} | ${pct(rs.filter((r) => r.faceIsProspect).length, n)} | ${Math.round(mean(rs.filter((r) => r.market > 0).map((r) => r.market)))} | ${mean(rs.map((r) => r.audience)).toFixed(2)} | ${ct.length ? `${pct(ct.filter((r) => r.counter === 'agreed').length, ct.length)} (record ${mean(ct.map((r) => r.record)).toFixed(2)})` : '–'} | ${pct(rs.filter((r) => r.won).length, n)} |`;
    }),
    '', '## The forecast policy\'s answers', '',
    `Taking the offer with the most deal money by the page's figures (backlog 67): ${(['local', 'challenger', 'network'] as const).map((k) => `${k} ${pct(by('forecast').filter((r) => r.took === k).length, by('forecast').length)}`).join(', ')}.`,
    '', '## Endings met at the shipped bars (each with the floor)', '',
    '| Policy | Money | Face | Market | Won |', '|---|---:|---:|---:|---:|',
    ...BIDS_POLICIES.map((p) => { const rs = by(p), n = rs.length; return `| ${p} | ${pct(rs.filter((r) => r.money).length, n)} | ${pct(rs.filter((r) => r.faceMet).length, n)} | ${pct(rs.filter((r) => r.marketMet).length, n)} | ${pct(rs.filter((r) => r.won).length, n)} |`; }),
    '', `## Money: net with guaranteed weeks at or above the bar, with the money gate`, '',
    `| Policy | ${MONEY_BARS.map(dollars).join(' | ')} |`, `|---|${MONEY_BARS.map(() => '---:').join('|')}|`,
    ...BIDS_POLICIES.map((p) => { const rs = by(p); return `| ${p} | ${MONEY_BARS.map((b) => pct(rs.filter((r) => r.classicGate >= r.classicFloor + x.classicMoney.extra && r.net >= b).length, rs.length)).join(' | ')} |`; }),
    '', `## A face: recognition in ${x.faceTowns} towns besides Port Quinlan at or above the bar, with the floor`, '',
    `| Policy | ${FACE_BARS.join(' | ')} |`, `|---|${FACE_BARS.map(() => '---:').join('|')}|`,
    ...BIDS_POLICIES.map((p) => { const rs = by(p); return `| ${p} | ${FACE_BARS.map((b) => pct(rs.filter((r) => r.floor && r.face >= b).length, rs.length)).join(' | ')} |`; }),
    '', '## The new market: its Saturday at or above the bar, with the floor', '',
    `| Policy | ${MARKET_BARS.map((b) => b.toLocaleString('en-US')).join(' | ')} |`, `|---|${MARKET_BARS.map(() => '---:').join('|')}|`,
    ...BIDS_POLICIES.filter((p) => p.startsWith('late')).map((p) => { const rs = by(p); return `| ${p} | ${MARKET_BARS.map((b) => pct(rs.filter((r) => r.floor && r.market >= b).length, rs.length)).join(' | ')} |`; }),
    '', '## The Classic\'s floor: its gate at or above the line times', '',
    `| Policy | ${FLOORS.map((f) => `×${f}`).join(' | ')} |`, `|---|${FLOORS.map(() => '---:').join('|')}|`,
    ...BIDS_POLICIES.map((p) => { const rs = by(p); return `| ${p} | ${FLOORS.map((f) => pct(rs.filter((r) => r.classicOverLine >= f).length, rs.length)).join(' | ')} |`; }),
    '', '## Won at each floor (the other bars as shipped)', '',
    `| Policy | ${FLOORS.map((f) => `×${f}`).join(' | ')} |`, `|---|${FLOORS.map(() => '---:').join('|')}|`,
    ...BIDS_POLICIES.map((p) => { const rs = by(p); return `| ${p} | ${FLOORS.map((f) => pct(rs.filter((r) => r.classicOverLine >= f && ((r.net >= x.classicMoney.net && r.classicGate >= Math.round(r.classicFloor * f) + x.classicMoney.extra) || r.face >= x.faceRecognition || r.market >= x.marketHouse)).length, rs.length)).join(' | ')} |`; }),
    ...adviceSection(runs),
    '', 'Per run: bids.csv.',
  ];
  return lines.join('\n') + '\n';
}

/**
 * Easy's advice (D201): how each advice policy chose and ended, and the pass bar on these runs: `advice` within 5 points
 * of the best fixed policy and at 60% or more; on the seeds `forecast` loses, `advice` wins half or more; each plan's
 * policy meets its own ending more often than any fixed policy aimed elsewhere (`FIXED_AIM`). Empty without the advice
 * policies in the runs.
 */
function adviceSection(runs: readonly BidsRun[]): string[] {
  const by = (p: BidsPolicy) => runs.filter((r) => r.policy === p);
  if (!ADVICE_POLICIES.every((p) => by(p).length)) return [];
  const rate = (rs: readonly BidsRun[], k: 'won' | 'money' | 'faceMet' | 'marketMet') => (rs.length ? (100 * rs.filter((r) => r[k]).length) / rs.length : 0);
  const fixed = FIXED_POLICIES.filter((p) => by(p).length);
  const best = [...fixed].sort((a, b) => rate(by(b), 'won') - rate(by(a), 'won'))[0]!;
  const adv = rate(by('advice'), 'won'), top = rate(by(best), 'won');
  const fc = new Map(by('forecast').map((r) => [r.seed, r.won]));
  const lost = by('advice').filter((r) => fc.get(r.seed) === false), lostWon = lost.filter((r) => r.won).length;
  const ending = { money: 'money', face: 'faceMet', market: 'marketMet' } as const;
  const share = (rs: readonly BidsRun[], k: 'first' | 'plan', v: string) => pct(rs.filter((r) => r[k] === v).length, rs.length);
  const bar3 = (['money', 'face', 'market'] as const).map((plan) => {
    const own = rate(by(`advice-${plan}`), ending[plan]);
    const rank = (ps: readonly BidsPolicy[]) => [...ps].sort((a, b) => rate(by(b), ending[plan]) - rate(by(a), ending[plan]))[0];
    const elsewhere = rank(fixed.filter((p) => FIXED_AIM[p as keyof typeof FIXED_AIM] !== plan)), same = rank(fixed.filter((p) => FIXED_AIM[p as keyof typeof FIXED_AIM] === plan));
    const e = elsewhere ? rate(by(elsewhere), ending[plan]) : 0, sm = same ? rate(by(same), ending[plan]) : 0;
    return `| ${plan} | ${own.toFixed(1)}% | ${elsewhere ?? '–'} ${e.toFixed(1)}% | ${same ?? '–'} ${sm.toFixed(1)}% | ${own > e ? 'yes' : 'no'} |`;
  });
  return [
    '', '## Easy\'s advice (D201)', '',
    'Each advice policy reads the page\'s figures every week (`bidsFiguresOf`) and does what `bidsAdvice` says: `advice` follows the recommended plan, switching when it says to; `advice-money`, `advice-face` and `advice-market` follow one plan throughout.', '',
    '| Policy | Runs | First recommended (money · face · market) | Finished on (money · face · market) | Counter agreed | Weeks warned (mean) | Money | Face | Market | ≥ floor | Won |',
    '|---|---:|---|---|---:|---:|---:|---:|---:|---:|---:|',
    ...ADVICE_POLICIES.map((p) => {
      const rs = by(p), n = rs.length;
      return `| ${p} | ${n} | ${(['money', 'face', 'market'] as const).map((v) => share(rs, 'first', v)).join(' · ')} | ${(['money', 'face', 'market'] as const).map((v) => share(rs, 'plan', v)).join(' · ')} | ${pct(rs.filter((r) => r.counter === 'agreed').length, n)} | ${mean(rs.map((r) => r.warned)).toFixed(1)} | ${pct(rs.filter((r) => r.money).length, n)} | ${pct(rs.filter((r) => r.faceMet).length, n)} | ${pct(rs.filter((r) => r.marketMet).length, n)} | ${pct(rs.filter((r) => r.floor).length, n)} | ${pct(rs.filter((r) => r.won).length, n)} |`;
    }),
    '', '### The pass bar on these seeds', '',
    `1. **\`advice\` within 5 points of the best fixed policy, and at least 60%:** ${adv.toFixed(1)}% against ${best} ${top.toFixed(1)}%: ${adv >= top - 5 && adv >= 60 ? 'met' : 'missed'}.`,
    `2. **On the seeds \`forecast\` loses, \`advice\` wins half or more:** ${lostWon} of ${lost.length}: ${lost.length === 0 || lostWon >= lost.length / 2 ? 'met' : 'missed'}.`,
    '3. **Each plan meets its own ending more often than any fixed policy aimed elsewhere** (the fixed policies aimed at the same ending beside it):', '',
    '| Plan | Its policy | Best fixed aimed elsewhere | Best fixed aimed at it | Met |', '|---|---:|---|---|---|',
    ...bar3,
  ];
}

export function runBidsHarness(seeds: readonly number[], c: Constants, outDir: string, policies: readonly BidsPolicy[] = BIDS_POLICIES): { runs: BidsRun[]; report: string } {
  ensureDir(outDir);
  const cols: Array<keyof BidsRun> = ['seed', 'policy', 'took', 'folded', 'run', 'after', 'net', 'classic', 'classicDemand', 'classicPrice', 'classicGate', 'classicOverLine', 'classicAired', 'classicSettled', 'face', 'faceIsProspect', 'market', 'counter', 'record', 'plan', 'first', 'warned', 'mid', 'audience', 'money', 'faceMet', 'marketMet', 'floor', 'won'];
  const csv = new CsvWriter(outDir, 'bids.csv', cols, 'sim bids');
  const runs: BidsRun[] = [];
  for (const seed of seeds) {
    let start;
    try { start = bidsStart(seed, c); } catch { continue; }
    const prospect = bidsProspect(start.world);
    for (const p of policies) { const r = playBids(start, p, c, prospect); runs.push(r); csv.row({ ...r }); }
  }
  csv.close();
  const report = renderBidsReport(runs, seeds);
  writeFileSync(join(outDir, 'bids-report.md'), report);
  return { runs, report };
}
