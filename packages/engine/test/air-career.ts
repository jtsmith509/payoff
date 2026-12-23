/** A new career with Channel 6 already on the air and the broadcast's offers in force (I439), for the broadcast tests. */
import { constantsHash, loadPinnedConstants } from '@payoff/constants';
import {
  DEFAULT_HOOKS, ENGINE_VERSION, RULESET_VERSION, STANDARD_SCENARIO, createDraftWorld, draftContracts, generateDraftPool, officeDraft, openTelevision,
  pairKey, stepWeek, takeProposal, tick, weekNights, withTvMarket, withTvPresence, calendarWeek,
  type BookerPair, type Card, type Episode, type MatchBooking, type OfferContext, type Town, type WeekAnswers, type World,
} from '../src/index';

export const C = loadPinnedConstants();

/** On the air from week 3 to the end of the first year, on a new career's rules. */
export function airCareer(seed = 7, tvRules = true): World {
  const identity = { seed, scenarioId: STANDARD_SCENARIO, engineVersion: ENGINE_VERSION, rulesetVersion: RULESET_VERSION, constantsHash: constantsHash(C) };
  const pool = generateDraftPool(identity, C), economy = { version: 1 } as const;
  const w = withTvMarket(createDraftWorld(pool, officeDraft(pool, 'booker', draftContracts(pool, C, economy)), C, {
    title: true, economy, style: { featureStyle: 'balanced', rosterStyle: 'mixed' }, premises: true, presence: true, townMemory: true, styleFit: true, settledMemory: true,
    halls: true, admission: true, finishes: true, feuds: true, promos: true, promoEnds: true, starPowerRules: 'walk-v1', repeatRules: 'rotate-v1', nightRules: 'night-v1', townRules: 'tastes-v1',
  }));
  const m = w.tvMarket!;
  const tv = withTvPresence(openTelevision({ station: m.station, offered: 1, from: 3, review: 9, decide: 40, until: 53, production: m.production, pilotFee: m.pilotFee, fee: m.fee }));
  return Object.freeze({ ...w, tv, ...(tvRules ? { tvRules: 'offers-v1' as const } : {}) });
}

/** Plays whole weeks on the booker's and the office's own choices. */
export function playTo(world: World, week: number): World {
  let w = world;
  while (w.week < week && w.status === 'running') w = tick(w, { constants: C, hooks: DEFAULT_HOOKS }).world;
  return w;
}

/** The week's desk, with the cards as the booker books them; every hall is `full` full before the broadcast. */
export function deskOf(world: World, full = 0.7): OfferContext {
  let answers: WeekAnswers = {}, next = stepWeek(world, C, answers);
  while (next.kind === 'decision' && next.decision.kind !== 'cards') { answers = takeProposal(answers, next.decision); next = stepWeek(world, C, answers); }
  if (next.kind !== 'decision' || next.decision.kind !== 'cards') throw new Error(`deskOf: expected the cards, got ${JSON.stringify(next).slice(0, 200)}`);
  const { view, proposal } = next.decision, cal = view.calendar;
  const wanted: Record<string, number> = {};
  for (const n of weekNights(cal)) wanted[`${cal.week}/${n.day}`] = Math.round(full * world.towns[n.townIndex]!.capacity);
  const after = weekNights(calendarWeek(cal.week + 1)).find((n) => n.card === 'big');
  if (after) wanted[`${cal.week + 1}/${after.day}`] = Math.round(1.2 * world.towns[after.townIndex]!.capacity);
  const prices = { road: world.promotion!.ticketPrice, saturday: world.promotion!.saturdayPrice ?? world.promotion!.ticketPrice };
  return { calendar: cal, view, card: proposal.loop, ...(proposal.big ? { big: proposal.big } : {}), tv: world.tv!, towns: world.towns, wanted, prices, constants: C };
}

/** The same desk with these pairs in running feuds, and only these. */
export function feuding(ctx: OfferContext, ...feuds: ReadonlyArray<readonly [string, string, number?]>): OfferContext {
  const pairs = new Map<string, BookerPair>([...ctx.view.pairs].map(([k, p]) => [k, { ...p, program: null }] as const));
  for (const [a, b, heat] of feuds) {
    const k = pairKey(a, b), p = pairs.get(k);
    if (!p) throw new Error(`feuding: ${a} and ${b} can't be matched`);
    pairs.set(k, { ...p, program: { startWeek: ctx.calendar.week - 4, weeks: 4, loopMeetings: 3 } as unknown as BookerPair['program'], ...(heat !== undefined ? { estHeat: heat, exponent: Math.log(heat) / Math.log(p.estBase) } : {}) });
  }
  return { ...ctx, view: { ...ctx.view, pairs } };
}

/** The desk with earlier broadcasts, newest last. */
export const aired = (ctx: OfferContext, episodes: readonly Episode[]): OfferContext => ({ ...ctx, tv: { ...ctx.tv, episodes } });

/** A broadcast of an interview, `ago` weeks before this one. */
export const spoke = (ctx: OfferContext, ago: number, id: string, reason: 'star' | 'feud' = 'star'): Episode => ({
  week: ctx.calendar.week - ago, day: 'Mon', townId: ctx.towns[0]!.id, pickedBy: 'owner', bout: null, interview: null, audience: 20,
  offer: { reason, form: 'interview', names: [id], result: 'fair', hoped: [3, 25], flopChance: 0.17, did: {} },
});

export const bout = (ctx: OfferContext, k: number, wrestlers: readonly [string, string]): MatchBooking => ({ ...ctx.card.matches[k]!, id: `x${k}`, wrestlers, plannedWinner: wrestlers[0], finish: 'clean' });
export const cardOf = (card: Card, matches: readonly MatchBooking[]): Card => { const { allocation: _a, segments: _s, ...rest } = card; return { ...rest, matches }; };
export const tasting = (towns: readonly Town[], at: number, taste: Town['taste']): Town[] => towns.map((t, k) => { const { taste: _t, ...rest } = t; return k === at && taste ? { ...rest, taste } : rest; });
