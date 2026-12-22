/**
 * Scratch adaptation of packages/cli/src/opening-pay-harness.ts for BACKLOG 118.
 * The only intervention is in reprice(), after setup and before the first Office.
 * Money is in cents until the CSV boundary, except for the whole-dollar trade.
 */
import assert from 'node:assert/strict';
import { isDeepStrictEqual } from 'node:util';
import { loadPinnedConstants } from '../packages/constants/src/index';
import {
  DEFAULT_HOOKS, DRAFT, RngStream, WEEKS_PER_YEAR, ageAt, cardRankScore, careerOpening, committedPoints,
  createDraftWorld, draftContracts, experienceBand, gatePayoff, generateDraftPool, marketOf, officeDraft,
  payrollOf, seedKeyedStream, tick, toCents, withTvMarket, worthOf,
  type DraftPool, type ScenarioState, type World, type Worth,
} from '../packages/engine/src/index';
import { runIdentity } from '../packages/cli/src/run';
import { CHANNEL6 } from '../packages/web/src/scenarios';

const c = loadPinnedConstants();
export const rules = ['today', 'earlier', 'offset', 'exchange'] as const;
type Rule = typeof rules[number];
interface Input {
  ask: Worth;
  u: number;
  age: number;
  starPower: number;
  direct: boolean;
  past: (power: number) => Worth;
}

export function price(rule: Rule, { ask, u, age, starPower, direct, past }: Input): Worth {
  if (rule === 'today') return ask;
  if (rule === 'earlier') {
    if (u >= 2 / 3) return ask;
    if (age < 30) return past(0.75 * starPower);
    if (age >= 35) return past(1.25 * starPower);
    return ask;
  }
  // Use exactly the same dollar change with and without compensation in points.
  const g = ask.guarantee / 100;
  const change = Math.min(100, Math.round(g / 4)) * (u < 1 / 3 ? -1 : u < 2 / 3 ? 0 : 1);
  const dollars = Math.max(15, g + change);
  const scale = direct ? 100 : 1000;
  const units = Math.round(ask.points * scale);
  const giveUp = rule === 'exchange' ? (dollars - g) * (direct ? 1 : 4) : 0;
  return { guarantee: toCents(dollars), points: (units - giveUp) / scale };
}

function reprice(start: World, rule: Rule): World {
  const { seed } = start.identity, table = payrollOf(start.economy!, c), market = marketOf(start, table);
  const direct = start.economy!.version === 2;
  const wrestlers = { ...start.wrestlers };
  for (const id of start.promotion!.roster) {
    const w = wrestlers[id]!, ch = start.characters[id]!, deal = w.deal!;
    const past = (starPower: number) => worthOf(seed, { id, starPower }, ch, market, table);
    const ask = past(w.starPower);
    // These three starts all open at current worth. Fail if an authored exception is introduced.
    assert.equal(deal.guarantee, ask.guarantee);
    assert.equal(deal.points, ask.points);
    const u = new RngStream(seedKeyedStream(seed, 'opening_terms', id)).nextFloat();
    const terms = price(rule, { ask, u, age: ageAt(ch, 0), starPower: w.starPower, direct, past });
    assert.ok(terms.guarantee >= table.FLOOR * 100 && terms.guarantee % 100 === 0);
    assert.ok(terms.points > 0 && Number.isFinite(terms.points));
    wrestlers[id] = { ...w, deal: { ...deal, ...terms } };
  }
  if (direct) assert.ok(committedPoints(start.promotion!.roster.map(id => wrestlers[id]!)) <= c.CONTRACT_POINT_CAP,
    'Matched picks exceed the limit: ' + seed + ' ' + rule);
  return rule === 'today' ? start : { ...start, wrestlers };
}

const settings = {
  premises: true, presence: true, townMemory: true, styleFit: true, settledMemory: true,
  halls: true, admission: true, finishes: true, feuds: true, promos: true, promoEnds: true,
} as const;
const drafts = {
  sandbox: { economy: { version: 1 }, title: true },
  promotion: { economy: { version: 2 }, career: careerOpening([], null) },
} as const;
type Opening = keyof typeof drafts | 'channel6';

function rosters(pool: DraftPool, world: keyof typeof drafts) {
  const contracts = draftContracts(pool, c, drafts[world].economy);
  const booker = officeDraft(pool, 'booker', contracts);
  const ranked = pool.candidates.filter(x => booker.includes(x.id));
  const small = ranked.slice(0, DRAFT.MIN).map(x => x.id);
  const drop = ranked.filter(x => x.tier === 'star').at(-1);
  const large = pool.candidates.filter(x => x !== drop && (booker.includes(x.id) || x.tier === 'prospect')).map(x => x.id);
  assert.equal(booker.length, DRAFT.RECOMMENDED);
  assert.equal(large.length, DRAFT.MAX);
  return [small, booker, large];
}

function play(opening: World, baseline: World, scenario?: ScenarioState) {
  const direct = opening.economy!.version === 2, table = payrollOf(opening.economy!, c);
  const earned = new Map(opening.promotion!.roster.map(id => [id, {
    guarantees: 0, payoffs: 0, firstWeek: 0, headlineGate: 0, openingWeeks: 0, costDifference: 0, pullWeeks: 0,
  }]));
  const counts = {
    renewalsY1: 0, countersTakenY1: 0, refusedY1: 0, letGoY1: 0, raisesY1: 0, hiresY1: 0,
    departuresY1: 0, notRenewedY1: 0, jumpedY1: 0, releasesY1: 0, retirementsY1: 0,
    rosterWeeksY1: 0, pullWeeksY1: 0,
  };
  const pulled = new Set<string>();
  let w = opening, low: number = w.promotion!.cash;
  let guarantees = 0, payoffs = 0, earlyPay = 0, revenue = 0, pull = 0;
  const pointsOf = (world: World) => committedPoints(world.promotion!.roster.map(id => world.wrestlers[id]!));
  const openingPoints = direct ? pointsOf(opening) : null;
  let peakPoints = openingPoints;
  let verdict: { verdictWeek: number; verdictCash: number; won: boolean; tvMet: boolean; cashMet: boolean; houseMet: boolean } | undefined;
  while (w.status === 'running' && w.week < WEEKS_PER_YEAR) {
    const before = w;
    const step = tick(w, { constants: c, hooks: DEFAULT_HOOKS });
    w = step.world;
    low = Math.min(low, step.summary.closingCash);
    if (direct) {
      peakPoints = Math.max(peakPoints!, pointsOf(w));
      assert.ok(peakPoints <= c.CONTRACT_POINT_CAP);
    }
    if (scenario && !verdict && CHANNEL6.over(scenario, w)) {
      const result = CHANNEL6.judge(scenario, w, step.events);
      const met = (id: string) => result.goals.find(x => x.id === id)!.met;
      verdict = { verdictWeek: w.week, verdictCash: w.promotion!.cash / 100, won: result.won,
        tvMet: met('renewed'), cashMet: met('cash'), houseMet: met('house') };
    }
    // A fold skips the loyalty phase. Subtract the fading balance to isolate this week's new pull.
    if (w.status !== 'folded') for (const id of w.promotion!.roster) {
      const x = w.wrestlers[id]!;
      counts.rosterWeeksY1++;
      if ((x.weeksShort ?? 0) <= table.UNDERPAY_GRACE) continue;
      const loss = x.payPull! - (before.wrestlers[id]?.payPull ?? 0) * (1 - table.UNDERPAY_FADE);
      assert.ok(loss > 0 && loss <= table.UNDERPAY_CAP + 1e-9);
      pull += loss;
      pulled.add(id);
      counts.pullWeeksY1++;
      const person = earned.get(id);
      if (person) person.pullWeeks++;
    }
    for (const e of step.ledger) {
      if (e.account === 'gate' || e.account === 'concessions') revenue += e.amount;
      if (e.account !== 'guarantee' && e.account !== 'payoff') continue;
      if (e.account === 'guarantee') guarantees -= e.amount;
      else payoffs -= e.amount;
      if (w.week <= 12) earlyPay -= e.amount;
      const id = e.party!, x = earned.get(id);
      if (!x) continue;
      if (w.week === 1) x.firstWeek -= e.amount;
      if (e.account === 'guarantee') x.guarantees -= e.amount;
      else x.payoffs -= e.amount;
      // Reprice only dates actually paid under this opening key. Pool weights have no fixed gate value.
      const ask = baseline.wrestlers[id]!.deal!;
      if (w.wrestlers[id]!.deal?.key !== ask.key) continue;
      if (e.account === 'guarantee') {
        x.openingWeeks++;
        x.costDifference += -e.amount - ask.guarantee;
      } else if (direct) {
        const gate = step.summary.nights.find(n => n.day === e.day)!.gate;
        x.costDifference += -e.amount - gatePayoff(gate, ask.points);
      }
    }
    for (const e of step.events) {
      if (e.type === 'hire') counts.hiresY1++;
      if (e.type === 'release') counts.releasesY1++;
      if (e.type === 'retirement') counts.retirementsY1++;
      if (e.type === 'departure') {
        counts.departuresY1++;
        if (e.payload.reason === 'jumped') counts.jumpedY1++;
        if (e.payload.reason === 'not_renewed') counts.notRenewedY1++;
      }
      if (e.type === 'deal') {
        if (e.payload.how === 'raised') counts.raisesY1++;
        else if (e.payload.kind === 'renewed') {
          counts.renewalsY1++;
          if (e.payload.how === 'countered') counts.countersTakenY1++;
        } else if (e.payload.how === 'refused') counts.refusedY1++;
        else if (e.payload.how === 'let_go') counts.letGoY1++;
      }
      if (e.type !== 'match_result' || e.payload.position !== 'main') continue;
      const night = step.summary.nights.find(n => n.day === e.day)!;
      for (const id of e.participants) {
        const x = earned.get(id);
        if (x) x.headlineGate += night.gate / e.participants.length;
      }
    }
  }
  assert.ok(!scenario || verdict);
  return { earned, totals: {
    openingPoints, peakPoints, weeks: w.week, foldedY1: w.status === 'folded', startingCash: opening.promotion!.cash / 100,
    closingCashY1: w.promotion!.cash / 100, lowestCashY1: low / 100, pay12: earlyPay / 100, revenueY1: revenue / 100,
    guaranteesY1: guarantees / 100, payoffsY1: payoffs / 100, payY1: (guarantees + payoffs) / 100,
    ...counts, peoplePulledY1: pulled.size, pullPointsY1: Number(pull.toFixed(6)),
    verdictWeek: verdict?.verdictWeek, verdictCash: verdict?.verdictCash, won: verdict?.won,
    tvMet: verdict?.tvMet, cashMet: verdict?.cashMet, houseMet: verdict?.houseMet,
  } };
}

function compare(world: Opening, base: World, fresh: World, pool?: DraftPool, scenario?: ScenarioState) {
  return rules.map(rule => {
    const start = reprice(base, rule), rebuilt = reprice(fresh, rule);
    const loaded: World = JSON.parse(JSON.stringify(start));
    const roster = start.promotion!.roster;
    const key = { seed: start.identity.seed, world, rosterSize: roster.length, rule };
    const { earned, totals } = play(start, base, scenario);
    const wrestlers = roster.map(id => {
      const w = start.wrestlers[id]!, deal = w.deal!, ask = base.wrestlers[id]!.deal!, x = earned.get(id)!;
      const candidate = pool?.candidates.find(p => p.id === id);
      return {
        ...key, id, name: w.ringName ?? w.name, age: Math.floor(ageAt(start.characters[id]!, 0)),
        experience: experienceBand(w.careerMatches), role: candidate?.tier, rating: candidate?.score ?? cardRankScore(w),
        starPower: w.starPower, ask: ask.guarantee / 100, askPoints: ask.points,
        guarantee: deal.guarantee / 100, points: deal.points, dealKey: deal.key, signedWeek: deal.signedWeek, endsWeek: deal.endsWeek,
        reloadIdentical: isDeepStrictEqual(deal, rebuilt.wrestlers[id]?.deal) && isDeepStrictEqual(deal, loaded.wrestlers[id]?.deal),
        paidOpeningWeeks: x.openingWeeks, openingCostDifference: x.costDifference / 100, firstWeek: x.firstWeek / 100,
        guaranteesY1: x.guarantees / 100, payoffsY1: x.payoffs / 100, payY1: (x.guarantees + x.payoffs) / 100,
        headlineGateY1: x.headlineGate / 100, pullWeeksY1: x.pullWeeks,
      };
    });
    const run = {
      ...key, openingWeeklyPayroll: wrestlers.reduce((s, x) => s + x.guarantee, 0),
      reloadDifferences: wrestlers.filter(x => !x.reloadIdentical).length, ...totals,
    };
    assert.equal(run.reloadDifferences, 0);
    return { run, wrestlers };
  });
}

export function studySeed(seed: number) {
  const identity = runIdentity(seed, c);
  const pool = generateDraftPool(identity, c), again = generateDraftPool(identity, c);
  const samples = (['sandbox', 'promotion'] as const).flatMap(world => rosters(pool, world).flatMap(picks => {
    const start = (p: DraftPool) => withTvMarket(createDraftWorld(p, picks, c, {
      ...settings, ...drafts[world], style: { featureStyle: 'balanced', rosterStyle: 'mixed' },
    }));
    return compare(world, start(pool), start(again), pool);
  }));
  const story = () => CHANNEL6.start(seed, c, undefined, { ...settings, economy: { version: 1 }, style: CHANNEL6.style });
  const { world, scenario } = story();
  return samples.concat(compare('channel6', world, story().world, undefined, scenario));
}

export type Sample = ReturnType<typeof studySeed>[number];

/** Matched Promotion Mode starts for I404. Freeze the original picks and check the engine against rule 3. */
export function promotionTrials(seed: number, walk = true) {
  const pool = generateDraftPool(runIdentity(seed, c), c);
  return rosters(pool, 'promotion').flatMap(picks => {
    const start = (career: NonNullable<World['career']>) => withTvMarket(createDraftWorld(pool, picks, c, {
      ...settings, ...(walk ? { starPowerRules: 'walk-v1' as const } : {}), economy: drafts.promotion.economy, career, style: { featureStyle: 'balanced', rosterStyle: 'mixed' },
    }));
    const today = start(drafts.promotion.career);
    const uncredited = reprice(today, 'exchange');
    const fixed = start(careerOpening([]));
    for (const id of picks) {
      const { traded, ...deal } = fixed.wrestlers[id]!.deal!;
      assert.deepEqual(deal, uncredited.wrestlers[id]!.deal);
      assert.equal(traded ?? 0, today.wrestlers[id]!.deal!.guarantee - deal.guarantee);
    }
    return Object.entries({ today, uncredited, fixed }).map(([arm, opening]) => {
      assert.equal(opening.starPowerRules, walk ? 'walk-v1' : undefined);
      const terms = picks.map(id => {
        const deal = opening.wrestlers[id]!.deal!;
        return { rating: pool.candidates.find(x => x.id === id)!.score, guarantee: deal.guarantee / 100,
          given: (today.wrestlers[id]!.deal!.guarantee - deal.guarantee) / 100 };
      });
      return { seed, picks: picks.length, arm, terms, ...play(opening, today).totals };
    });
  });
}
