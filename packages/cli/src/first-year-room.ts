/** Q99. Run with tsx, first and last seed (inclusive), then pilot, careers, stories, belt or control. One JSON row per pair member. */
import { fileURLToPath } from 'node:url';
import { loadPinnedConstants, type Constants } from '@payoff/constants';
import {
  DEFAULT_HOOKS, HARBOR_STYLE, createDraftWorld, draftContracts, generateDraftPool, generateWorld, officeDraft, tick, withTvMarket, worldHash,
  startRoadToDecember, startFirstChampion, startVacantBelt, startChannelSix, startThreeSaturdays, startTelevisionBids,
  judgeRoadToDecember, judgeFirstChampion, judgeVacantBelt, judgeChannelSix, judgeThreeSaturdays, judgeTelevisionBids,
  type World, type SimHooks, type SimEvent,
} from '@payoff/engine';
import { airOpening } from './air-harness';
import { playWeek as championWeek } from './champion-harness';
import { playWeek as beltWeek } from './belt-harness';
import { setHarnessPromoEnds } from './rules';
import { runIdentity } from './run';

const pilot = ['today', 'town10', 'town25', 'town40', 'age3', 'age7', 'age10', 'earned50', 'earned100'] as const;
const arms = ['today', 'town10', 'town25', 'age3', 'age7', 'earned50', 'earned100'] as const;
type Arm = typeof pilot[number] | 'prestige5' | 'prestige10';
type Mode = 'promotion' | 'sandbox' | 'standard';
const rules = {
  style: HARBOR_STYLE, economy: { version: 1 }, premises: true, townMemory: true, styleFit: true,
  halls: true, admission: true, finishes: true, feuds: true, promos: true, promoEnds: true,
} as const;

export function adjust(w: World, arm: Arm): World {
  if (arm === 'today' || w.week > 1) return w;
  const size = Number(arm.replace(/^\D+/, ''));
  if (w.week === 1) return arm.startsWith('earned')
    ? { ...w, promotion: { ...w.promotion!, prestige: w.promotion!.prestige * (1 - size / 100) } } : w;
  if (arm.startsWith('prestige')) return { ...w, promotion: { ...w.promotion!, prestige: Math.max(0, w.promotion!.prestige - size) } };
  if (arm.startsWith('town')) return { ...w, towns: w.towns.map(t => ({ ...t, popularity: Math.max(0, t.popularity - size) })) };
  if (!arm.startsWith('age')) return w;
  const characters = { ...w.characters };
  for (const id of w.promotion!.roster) {
    const ch = characters[id]!;
    characters[id] = { ...ch, birthWeek: Math.min(-18 * 52, ch.birthWeek + size * 52) };
  }
  return { ...w, characters };
}

function opening(seed: number, c: Constants, mode: Mode) {
  if (mode === 'promotion') return airOpening(seed, c);
  if (mode === 'standard') return generateWorld(runIdentity(seed, c), c);
  const pool = generateDraftPool(runIdentity(seed, c), c);
  return withTvMarket(createDraftWorld(pool, officeDraft(pool, 'booker', draftContracts(pool, c, rules.economy)), c, {
    ...rules, title: true, presence: true, settledMemory: true, starPowerRules: 'walk-v1', repeatRules: 'rotate-v1',
    nightRules: 'night-v1', townRules: 'tastes-v1', tvRules: 'offers-v1',
  }));
}

function play(w: World, c: Constants, arm: Arm) {
  const hooks: SimHooks = w.tv?.status === 'offered' && w.tv.offered === w.week + 1
    ? { ...DEFAULT_HOOKS, ownerDecisions: input => ({ ...DEFAULT_HOOKS.ownerDecisions(input), television: 'accept' }) }
    : DEFAULT_HOOKS;
  const result = tick(w, { constants: c, hooks });
  return w.week === 0 ? { ...result, world: adjust(result.world, arm) } : result;
}

// Paid, available, shows and full houses. Use the room actually booked, including hall changes.
const empty = () => [0, 0, 0, 0] as [number, number, number, number];
export function career(seed: number, c: Constants, mode: Mode, arm: Arm, weeks = 156) {
  let w = adjust(opening(seed, c, mode), arm);
  const open = worldHash(w), y1 = empty(), y3 = empty(), towns: Record<string, ReturnType<typeof empty>> = {};
  let profit = 0, letter = false, earned = 0;
  while (w.week < weeks && w.status === 'running') {
    const r = play(w, c, arm);
    w = r.world;
    if (w.week === 1) earned = w.promotion!.prestige;
    if (w.week <= 52) {
      profit += r.summary.closingCash - r.summary.openingCash;
      if (w.tv) letter = true;
    }
    if (w.week > 52 && w.week <= 104) continue;
    const shows = r.events.filter(e => e.type === 'show');
    if (shows.length !== r.summary.nights.length) throw Error('Missing show');
    for (const [i, n] of r.summary.nights.entries()) {
      const cap = shows[i]!.payload.capacity as number;
      if (!(cap > 0 && n.attendance <= cap)) throw Error('Bad house');
      for (const row of w.week <= 52 ? [y1, towns[n.townId] ??= empty()] : [y3]) {
        row[0] += n.attendance; row[1] += cap; row[2]++; row[3] += Number(cap === n.attendance);
      }
    }
  }
  return { seed, mode, arm, open, y1, y3, towns, letter, earned, profit: profit / 100, closed: w.status === 'folded' ? w.week : null, hash: worldHash(w) };
}

const stories = {
  road: [startRoadToDecember, judgeRoadToDecember], first: [startFirstChampion, judgeFirstChampion],
  belt: [startVacantBelt, judgeVacantBelt], channel: [startChannelSix, judgeChannelSix],
  saturdays: [startThreeSaturdays, judgeThreeSaturdays], bids: [startTelevisionBids, judgeTelevisionBids],
} as const;
type Story = keyof typeof stories;

export function story(seed: number, c: Constants, mode: Story, arm: Arm, beltPrice = 0) {
  const [start, judge] = stories[mode];
  const options = {
    ...rules, settledMemory: mode === 'saturdays', presence: mode === 'channel' || mode === 'bids',
    ...(mode === 'channel' ? { tvRules: 'offers-v1' as const } : {}),
    ...(arm !== 'today' ? { studyOpening: (w: World) => adjust(w, arm) } : {}),
  };
  const { world, scenario } = start(runIdentity(seed, c), c, options);
  let w = world, last: readonly SimEvent[] = [];
  // A plain simulation never commissions the first belt. Use the existing title policies at owner prices.
  const tally = { fallbacks: 0 };
  while (w.week < scenario.endWeek && w.status === 'running') {
    const r = mode === 'first' ? championWeek(w, c, 'main', tally)
      : mode === 'belt' ? beltWeek(w, { c, policy: 'veteran', price: beltPrice, vet: scenario.veteran!, pro: scenario.prospect!, titleId: world.promotion!.title!.id ?? 'heavyweight', tally })
      : play(w, c, arm);
    w = r.world; last = r.events;
  }
  const verdict = judge(scenario, w, last);
  return { seed, mode, arm, ...(beltPrice ? { beltPrice } : {}), open: worldHash(world), hash: worldHash(w), won: verdict.won, fallbacks: tally.fallbacks, met: verdict.goals.map(g => g.met) };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const [, , first, last, group] = process.argv, c = loadPinnedConstants();
  if (![first, last].every(v => Number.isSafeInteger(Number(v))) || Number(first) > Number(last)
    || !['pilot', 'careers', 'stories', 'belt', 'control'].includes(group!)) throw Error('first last pilot|careers|stories|belt|control');
  // The belt harness must put a price override on Saturday alone under the page's admission rules.
  if (group === 'belt') setHarnessPromoEnds(true);
  for (let seed = Number(first); seed <= Number(last); seed++) {
    const cells = group === 'pilot' ? pilot : group === 'control' ? ['today'] as const : arms;
    for (const arm of cells) {
      if (group === 'belt') {
        console.log(JSON.stringify(story(seed, c, 'belt', arm, 200)));
        continue;
      }
      if (group !== 'stories') {
        for (const mode of ['promotion', 'sandbox'] as const) console.log(JSON.stringify(career(seed, c, mode, arm, group === 'pilot' ? 52 : 156)));
        if (arm === 'today') console.log(JSON.stringify(career(seed, c, 'standard', arm, 52)));
      }
      if (group === 'stories' || group === 'control') {
        for (const mode of Object.keys(stories) as Story[]) console.log(JSON.stringify(story(seed, c, mode, arm)));
      }
    }
  }
}
