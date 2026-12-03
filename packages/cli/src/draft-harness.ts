/**
 * `sim draft` (D135 S2): the sandbox's balance harness. For each seed it generates the draft pool, drafts it four ways
 * as the office would (Booker's picks, a star-heavy draft, a depth-first draft and a weak one), runs each through 52
 * weeks with the AI office, and runs the paired stock world (`generateWorld`, the same seed) for the same year.
 *
 *   pnpm sim draft --seeds 1-50 [--out out/draft]
 *
 * Writes draft.csv (a row per run) and draft-report.md (each draft's distribution, and the gates for Booker's picks).
 *
 * The mixed setup (D143, recipe 3, build 2's first cycle) gets its own columns in draft-mixed.csv and its own section:
 * the pool's tiers and sides by division, the Booker's mixed picks (cost, allowance left, legal pairs, injury cover),
 * the warm-up (legal bouts, gain), opening Star Power by division, and the women's prospect stream through a year,
 * with the correctness checks (replay, identities, billed names, deterministic arrivals).
 *
 * Cycle 2 (D144) adds the mixed season: the Booker's mixed picks played 52 weeks by the AI office, with zero-tolerance
 * checks (cross-division bouts committed or run, cross-division targeted promos, a woman in a men's title bout), D142's
 * economic gates against the paired stock run, emergency cards by cause, and the women's visibility measures: D142's
 * provisional Saturday main/semi and blowoff rates among runs with enough depth, and D145's headliner test (a woman
 * headlines a Saturday, and then has a next opponent).
 */
import { writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { constantsHash, loadPinnedConstants, type Constants } from '@payoff/constants';
import {
  DEFAULT_HOOKS, DRAFT, ENGINE_VERSION, MIXED, RULESET_VERSION, STANDARD_SCENARIO, createDraftWorld, divisionOf, divisionProblems, draftCover, draftFingerprint, draftProblem, draftSpend,
  cardRankScore, generateDraftPool, generateWorld, officeDraft, tick, tierOf, worldHash, type Allowance, type DraftStrategy, type SimHooks, type World,
} from '@payoff/engine';
import { CsvWriter, ensureDir } from './outputs';

export const DRAFT_STRATEGIES: readonly DraftStrategy[] = ['booker', 'stars', 'depth', 'weak'];

/** One run's year. Money in dollars. */
export interface DraftRun {
  seed: number; draft: DraftStrategy | 'stock'; archetype: string; roster: number; tiers: string; spent: number;
  folded: boolean; foldWeek: number | null; closingCash: number; lowestCash: number; prestige: number;
  emergencyCards: number; januaryNet: number; januaryLosingWeeks: number; hires: number; releases: number; rosterEnd: number;
}

/** Play a world from week 0 through week 52 with the AI office, measuring as it goes. */
export function playYear(start: World, c: Constants): Omit<DraftRun, 'seed' | 'draft' | 'roster' | 'tiers' | 'spent'> {
  let w = start, lowest: number = start.promotion!.cash, emergencyCards = 0, januaryNet = 0, januaryLosingWeeks = 0, hires = 0, releases = 0, foldWeek: number | null = null;
  while (w.week < 52 && w.status === 'running') {
    const before = w.promotion!.cash;
    const r = tick(w, { constants: c, hooks: DEFAULT_HOOKS });
    for (const e of r.events) {
      if (e.type === 'show' && e.payload.emergency === true) emergencyCards++;
      if (e.type === 'hire') hires++;
      if (e.type === 'release') releases++;
    }
    w = r.world;
    if (w.status !== 'running' || !w.promotion) { foldWeek = w.week; break; }
    lowest = Math.min(lowest, w.promotion.cash);
    if (w.week <= 4) { const net = w.promotion.cash - before; januaryNet += net; if (net < 0) januaryLosingWeeks++; }
  }
  return {
    archetype: start.promotion!.staff.owner.archetype, folded: foldWeek !== null, foldWeek,
    closingCash: Math.round((w.promotion?.cash ?? 0) / 100), lowestCash: Math.round(Math.min(lowest, w.promotion?.cash ?? 0) / 100),
    prestige: Math.round(w.promotion?.prestige ?? 0), emergencyCards, januaryNet: Math.round(januaryNet / 100), januaryLosingWeeks,
    hires, releases, rosterEnd: w.promotion?.roster.length ?? 0,
  };
}

export function runSeed(seed: number, c: Constants): DraftRun[] {
  const id = { seed, scenarioId: STANDARD_SCENARIO, engineVersion: ENGINE_VERSION, rulesetVersion: RULESET_VERSION, constantsHash: constantsHash(c) };
  const pool = generateDraftPool(id, c);
  const out: DraftRun[] = DRAFT_STRATEGIES.map((draft) => {
    const picks = officeDraft(pool, draft);
    const tier = (x: string) => pool.candidates.find((y) => y.id === x)!.tier;
    const tiers = `${picks.filter((x) => tier(x) === 'star').length}/${picks.filter((x) => tier(x) === 'regular').length}/${picks.filter((x) => tier(x) === 'prospect').length}`;
    return { seed, draft, roster: picks.length, tiers, spent: draftSpend(pool, picks).spent / 100, ...playYear(createDraftWorld(pool, picks, c), c) };
  });
  const stock = generateWorld(id, c);
  out.push({ seed, draft: 'stock', roster: stock.promotion!.roster.length, tiers: '', spent: 0, ...playYear(stock, c) });
  return out;
}

const quantile = (xs: readonly number[], q: number): number => {
  if (!xs.length) return NaN;
  const s = [...xs].sort((a, b) => a - b), k = (s.length - 1) * q, lo = Math.floor(k), hi = Math.ceil(k);
  return s[lo]! + (s[hi]! - s[lo]!) * (k - lo);
};
const money = (x: number) => `${x < 0 ? '−' : ''}$${Math.round(Math.abs(x)).toLocaleString('en-US')}`;

/** The provisional gates for Booker's picks (D135 S2). */
export function gates(runs: readonly DraftRun[]): Array<{ measure: string; gate: string; value: string; pass: boolean }> {
  const b = runs.filter((r) => r.draft === 'booker'), s = runs.filter((r) => r.draft === 'stock');
  const folds = b.filter((r) => r.folded).length / Math.max(1, b.length);
  const cash = quantile(b.map((r) => r.closingCash), 0.5);
  const low = quantile(b.map((r) => r.lowestCash), 0.1);
  const prestige = quantile(b.map((r) => r.prestige), 0.5), stockPrestige = quantile(s.map((r) => r.prestige), 0.5);
  return [
    { measure: 'Folds', gate: 'at most 2%', value: `${(folds * 100).toFixed(1)}%`, pass: folds <= 0.02 },
    { measure: 'Median closing cash', gate: 'at least $100,000', value: money(cash), pass: cash >= 100_000 },
    { measure: '10th percentile of the lowest in-season cash', gate: 'at least $25,000', value: money(low), pass: low >= 25_000 },
    { measure: 'Median Prestige', gate: 'at least 90% of the paired stock run', value: `${Math.round(prestige)} (stock ${Math.round(stockPrestige)}: ${Math.round((prestige / stockPrestige) * 100)}%)`, pass: prestige >= 0.9 * stockPrestige },
  ];
}

export function renderDraftReport(runs: readonly DraftRun[], seeds: readonly number[]): string {
  const rows = (['booker', 'stars', 'depth', 'weak', 'stock'] as const).map((d) => {
    const xs = runs.filter((r) => r.draft === d);
    const q = (f: (r: DraftRun) => number, p: number) => quantile(xs.map(f), p);
    return `| ${d} | ${Math.round(q((r) => r.roster, 0.5))} | ${xs.filter((r) => r.folded).length} | ${money(q((r) => r.closingCash, 0.5))} | ${money(q((r) => r.closingCash, 0.1))} | ${money(q((r) => r.lowestCash, 0.1))} | ${Math.round(q((r) => r.prestige, 0.5))} | ${xs.reduce((s, r) => s + r.emergencyCards, 0)} | ${money(q((r) => r.januaryNet, 0.5))} | ${(xs.reduce((s, r) => s + r.hires, 0) / Math.max(1, xs.length)).toFixed(1)} |`;
  });
  const g = gates(runs);
  return [
    '# Sandbox draft harness (D135 S2)',
    '',
    `Engine ${ENGINE_VERSION}; ${seeds.length} seeds (${seeds[0]}–${seeds.at(-1)}); each drafted four ways by the office and played 52 weeks by the AI office, beside the paired stock world on the same seed. The allowance is ${money(DRAFT.ALLOWANCE / 100)}; charges ${money(DRAFT.CHARGES.star / 100)} a star, ${money(DRAFT.CHARGES.regular / 100)} a regular, ${money(DRAFT.CHARGES.prospect / 100)} a prospect; signings draw on what's left through week ${DRAFT.EARLY_WEEKS}.`,
    '',
    '## The gates for Booker\'s picks',
    '',
    '| Measure | Gate | Value | |',
    '|---|---|---|---|',
    ...g.map((x) => `| ${x.measure} | ${x.gate} | ${x.value} | ${x.pass ? 'pass' : '**miss**'} |`),
    '',
    '## Each draft',
    '',
    '| Draft | Roster | Folds | Median closing cash | 10th pct closing cash | 10th pct lowest cash | Median Prestige | Emergency cards | Median January net | Hires a year |',
    '|---|---|---|---|---|---|---|---|---|---|',
    ...rows,
    '',
  ].join('\n');
}

/** One mixed pool (recipe 3) and its Booker's picks: D143's cycle 1 columns. Money in dollars. */
export interface MixedRow {
  seed: number;
  /** Tiers star/regular/prospect, and faces/heels, by division. */
  menTiers: string; womenTiers: string; menSides: string; womenSides: string;
  pickedMen: number; pickedWomen: number; pickedWomenTiers: string; spent: number; allowanceLeft: number; legal: boolean;
  pairs: number; womenBoutsOneOut: number; menBoutsOneOut: number;
  warmupBouts: number; warmupIllegal: number; warmupWomenBouts: number; gain: number;
  spMenMedian: number; spWomenMedian: number; spWomenTop: number; spMenTop: number;
  arrivals: number; arrivalWeeks: string; arrivalTiers: string; arrivalsSigned: number;
  replayMismatch: number; identityCollisions: number; billedCollisions: number; arrivalsDiffer: boolean;
  /** Women placed by the closest-miss fallback rather than their band. */
  womenFallbacks: number;
  // The mixed season (D144): the Booker's mixed picks through 52 weeks with the AI office.
  /** Cross-division bouts and targeted promos on the cards as they locked; bouts run across divisions; women in title bouts. */
  illegalCommitted: number; illegalRun: number; titleIneligible: number;
  folded: boolean; foldWeek: number | null; closingCash: number; lowestCash: number; prestige: number;
  /** Emergency cards by cause: booked short (too few legal pairs at booking), short after drops at the bell; cancelled shows. */
  shortBooked: number; shortDropped: number; cancelled: number; dropped: number;
  hires: number; womenHired: number; releases: number; womenReleased: number; womenEnd: number; womenLow: number;
  /** Weeks with at least two women available, and the women's Saturday main or semi events and blowoffs. */
  womenWeeks: number; womenMainSemi: number; womenMains: number; womenBlowoffs: number;
  /** D145: the first woman to headline a Saturday, the week, her credible challengers then, and a next opponent after. */
  headliner: string; headlineWeek: number | null; challengers: number; nextOpponentWeek: number | null;
}

/** What a mixed season measures, collected as the year runs (D144). */
interface MixedSeason {
  illegalCommitted: number; illegalRun: number; titleIneligible: number;
  folded: boolean; foldWeek: number | null; closingCash: number; lowestCash: number; prestige: number;
  shortBooked: number; shortDropped: number; cancelled: number; dropped: number;
  hires: number; womenHired: number; releases: number; womenReleased: number; womenEnd: number; womenLow: number;
  womenWeeks: number; womenMainSemi: number; womenMains: number; womenBlowoffs: number;
  headliner: string; headlineWeek: number | null; challengers: number; nextOpponentWeek: number | null;
}
/** A challenger is credible at D145's test when her Star Power is at least this share of the headliner's. */
export const CREDIBLE_SHARE = 0.6;
/** D145's next opponent: a new feud with another woman within this many weeks of the headliner's feud ending. */
export const NEXT_OPPONENT_WEEKS = 8;

/** One of the women's arrivals: who she is, as the stream drew her, and her tier on the day she arrived. */
interface MixedArrival { week: number; id: string; tier: string; key: string }

/**
 * A year of a mixed world, with the women's arrivals and who the office signed. Each arrival is keyed by what the
 * stream alone decides: her week, legal name, birth week, traits and drawn grade ranges. Her ID, side and billed name
 * can follow the week's decisions (the next character number, and the women already on the roster), and so can her
 * grades' values (her first week's development draws on the roster's shared stream), so they're left out.
 */
function mixedYear(start: World, c: Constants, hooks: SimHooks, cuts: Allowance['cuts']): { w: World; arrivals: MixedArrival[]; signed: Set<string>; season: MixedSeason } {
  let w = start;
  const arrivals: MixedArrival[] = [], signed = new Set<string>();
  const season: MixedSeason = {
    illegalCommitted: 0, illegalRun: 0, titleIneligible: 0, folded: false, foldWeek: null, closingCash: 0, lowestCash: start.promotion!.cash, prestige: 0,
    shortBooked: 0, shortDropped: 0, cancelled: 0, dropped: 0, hires: 0, womenHired: 0, releases: 0, womenReleased: 0, womenEnd: 0, womenLow: Infinity,
    womenWeeks: 0, womenMainSemi: 0, womenMains: 0, womenBlowoffs: 0, headliner: '', headlineWeek: null, challengers: 0, nextOpponentWeek: null,
  };
  // D145: the headliner's feud partner when she headlined, and the week that feud ended.
  let headlinePartner: string | null = null, headlineFeudEnded: number | null = null;
  while (w.week < 52 && w.status === 'running') {
    const isWoman = (x: string, wd: World = w) => divisionOf(wd.characters[x]) === 'women';
    const womenOn = (wd: World) => wd.promotion!.roster.filter((x) => isWoman(x, wd));
    const availableWomen = womenOn(w).filter((x) => w.wrestlers[x]!.status === 'active');
    if (availableWomen.length >= 2) season.womenWeeks++;
    season.womenLow = Math.min(season.womenLow, womenOn(w).length);
    const r = tick(w, { constants: c, hooks });
    const div = (x: string) => r.world.characters[x]?.division ?? w.characters[x]?.division;
    const woman = (x: string) => (div(x) ?? 'men') === 'women';
    for (const card of [r.summary.cards.loop, ...(r.summary.cards.big ? [r.summary.cards.big] : [])]) {
      season.illegalCommitted += divisionProblems(card, div).length;
      if (card.matches.length < c.MIN_CARD_MATCHES) season.shortBooked++;
    }
    const bookedShort = new Set([r.summary.cards.loop, ...(r.summary.cards.big ? [r.summary.cards.big] : [])].filter((cd) => cd.matches.length < c.MIN_CARD_MATCHES).map((cd) => cd.id));
    for (const e of r.events) {
      if (e.type === 'match_result') {
        const [a, b] = e.participants;
        if (a && b && woman(a) !== woman(b)) season.illegalRun++;
        if (a && b && woman(a) && woman(b) && e.payload.cardKind !== 'loop') {
          if (e.payload.position === 'main' || e.payload.position === 'semi') season.womenMainSemi++;
          if (e.payload.position === 'main') {
            season.womenMains++;
            if (season.headlineWeek === null) {
              // D145: the first woman to headline a Saturday (the winner), and her credible challengers that week.
              const star = (x: string) => r.world.wrestlers[x]?.starPower ?? 0;
              const top = typeof e.payload.winnerId === 'string' ? e.payload.winnerId : a;
              const partner = top === a ? b : a;
              season.headliner = top; season.headlineWeek = r.world.week; headlinePartner = partner;
              season.challengers = womenOn(r.world).filter((x) => x !== top && x !== partner && r.world.wrestlers[x]!.status !== 'released' && star(x) >= CREDIBLE_SHARE * star(top)).length;
            }
          }
          const booked = e.payload.booked as { blowoff?: boolean } | undefined;
          if (booked?.blowoff === true) season.womenBlowoffs++;
        }
      }
      if ((e.type === 'title_change' || e.type === 'title_defense') && e.participants.some((x) => woman(x))) season.titleIneligible++;
      if (e.type === 'show' && e.payload.emergency === true && !bookedShort.has(e.payload.cardId as string)) season.shortDropped++;
      if (e.type === 'show_cancelled') season.cancelled++;
      if (e.type === 'match_dropped') season.dropped++;
      if (e.type === 'hire' && typeof e.payload.wrestlerId === 'string') { season.hires++; if (woman(e.payload.wrestlerId)) season.womenHired++; }
      if (e.type === 'release' && typeof e.payload.wrestlerId === 'string') { season.releases++; if (woman(e.payload.wrestlerId)) season.womenReleased++; }
      // D145: the headliner's feud ends (blowoff or apart), then a new feud with another woman is her next opponent.
      if (season.headlineWeek !== null && season.nextOpponentWeek === null) {
        const her = season.headliner;
        if (e.type === 'program_end' && e.participants.includes(her) && headlineFeudEnded === null) headlineFeudEnded = r.world.week;
        if (e.type === 'program_start' && e.participants.includes(her)) {
          const other = e.participants.find((x) => x !== her);
          if (other && other !== headlinePartner && woman(other)) season.nextOpponentWeek = r.world.week;
        }
      }
    }
    for (const e of r.events) {
      if (e.type === 'arrival') {
        const id = e.participants[0], ch = id ? r.world.characters[id] : undefined, s = id ? r.world.wrestlers[id] : undefined;
        if (!id || !ch || !s || ch.division !== 'women') continue;
        // Her drawn range (floor and ceiling): the values have already had a week's development, which shares a stream
        // with the rest of the roster and so follows the week's decisions.
        const g = Object.fromEntries(Object.entries(s.grades).map(([k, v]) => [k, [v.floor, v.ceiling].map((x) => Math.round(x * 1e6) / 1e6)]));
        arrivals.push({ week: r.world.week, id, tier: tierOf(cardRankScore(s), cuts), key: JSON.stringify([r.world.week, ch.name, ch.birthWeek, ch.traits, g]) });
      }
      // The hire event names the owner first; the wrestler signed is in its payload.
      if (e.type === 'hire' && typeof e.payload.wrestlerId === 'string') signed.add(e.payload.wrestlerId);
    }
    w = r.world;
    if (w.status !== 'running' || !w.promotion) { season.folded = true; season.foldWeek = w.week; break; }
    season.lowestCash = Math.min(season.lowestCash, w.promotion.cash);
  }
  // A next opponent counts only within NEXT_OPPONENT_WEEKS of the headliner's feud ending (or of headlining, if it never ended).
  if (season.nextOpponentWeek !== null && season.headlineWeek !== null && season.nextOpponentWeek - (headlineFeudEnded ?? season.headlineWeek) > NEXT_OPPONENT_WEEKS) season.nextOpponentWeek = null;
  season.closingCash = Math.round((w.promotion?.cash ?? 0) / 100);
  season.lowestCash = Math.round(Math.min(season.lowestCash, w.promotion?.cash ?? 0) / 100);
  season.prestige = Math.round(w.promotion?.prestige ?? 0);
  season.womenEnd = w.promotion ? w.promotion.roster.filter((x) => divisionOf(w.characters[x]) === 'women').length : 0;
  if (season.womenLow === Infinity) season.womenLow = 0;
  return { w, arrivals, signed, season };
}

export function runMixedSeed(seed: number, c: Constants): MixedRow {
  const id = { seed, scenarioId: STANDARD_SCENARIO, engineVersion: ENGINE_VERSION, rulesetVersion: RULESET_VERSION, constantsHash: constantsHash(c) };
  // The pool's own warm-up, watched as it runs: every bout within one division.
  let bouts = 0, illegal = 0, womenBouts = 0;
  const pool = generateDraftPool(id, c, {
    recipe: 3,
    observeWarmup: (r) => {
      for (const e of r.events) {
        if (e.type !== 'match_result') continue;
        bouts++;
        const ds = new Set(e.participants.map((x) => divisionOf(r.world.characters[x])));
        if (ds.size > 1) illegal++; else if (ds.has('women')) womenBouts++;
      }
    },
  });
  const div = (x: string) => divisionOf(pool.characters.find((ch) => ch.id === x));
  const cand = new Map(pool.candidates.map((x) => [x.id, x]));
  const tiers = (xs: readonly string[]) => (['star', 'regular', 'prospect'] as const).map((t) => xs.filter((x) => cand.get(x)?.tier === t).length).join('/');
  const sides = (xs: readonly string[]) => `${xs.filter((x) => pool.wrestlers[x]!.alignment === 'face').length}/${xs.filter((x) => pool.wrestlers[x]!.alignment === 'heel').length}`;
  const ids = pool.candidates.map((x) => x.id), men = ids.filter((x) => div(x) === 'men'), women = ids.filter((x) => div(x) === 'women');
  const picks = officeDraft(pool, 'booker');
  const pickedWomen = picks.filter((x) => div(x) === 'women');
  const cover = draftCover(picks.map(div), c.MAX_CARD_MATCHES);
  const { spent, left } = draftSpend(pool, picks);
  const world = createDraftWorld(pool, picks, c);
  const sp = (xs: readonly string[]) => xs.map((x) => pool.wrestlers[x]!.starPower);
  // Replay: the pool and the world rebuild to the same prints.
  const again = generateDraftPool(id, c, { recipe: 3 });
  const replayMismatch = (again.fingerprint !== pool.fingerprint ? 1 : 0) + (draftFingerprint(again, 3) !== pool.fingerprint ? 1 : 0)
    + (worldHash(createDraftWorld(again, picks, c)) !== worldHash(world) ? 1 : 0);
  // A year with the AI office, and again with another office (no refusals): the same women arrive either way.
  const a = mixedYear(world, c, DEFAULT_HOOKS, pool.allowance.cuts);
  const b = mixedYear(world, c, { ...DEFAULT_HOOKS, refusalCheck: () => ({ refused: false }) }, pool.allowance.cuts);
  const who = (y: typeof a) => y.arrivals.map((x) => x.key).join('\n');
  const everyone = [...Object.values(a.w.characters), ...a.w.pastProspects.map((p) => p.character)];
  const billed = [...Object.values(a.w.wrestlers), ...a.w.pastProspects.map((p) => p.wrestler)].map((x) => (x.ringName ?? x.name).toLowerCase());
  return {
    seed, menTiers: tiers(men), womenTiers: tiers(women), menSides: sides(men), womenSides: sides(women),
    pickedMen: picks.length - pickedWomen.length, pickedWomen: pickedWomen.length, pickedWomenTiers: tiers(pickedWomen), spent: spent / 100, allowanceLeft: left / 100,
    legal: draftProblem(pool, picks) === null, pairs: cover.pairs, womenBoutsOneOut: cover.womenBoutsOneOut, menBoutsOneOut: cover.menBoutsOneOut,
    warmupBouts: bouts, warmupIllegal: illegal, warmupWomenBouts: womenBouts, gain: Math.round(pool.typicalWeeklyGain * 1000) / 1000,
    spMenMedian: Math.round(quantile(sp(men), 0.5)), spWomenMedian: Math.round(quantile(sp(women), 0.5)), spMenTop: Math.round(Math.max(...sp(men))), spWomenTop: Math.round(Math.max(...sp(women))),
    arrivals: a.arrivals.length, arrivalWeeks: a.arrivals.map((x) => x.week).join(' '),
    arrivalTiers: (['star', 'regular', 'prospect'] as const).map((t) => a.arrivals.filter((x) => x.tier === t).length).join('/'),
    arrivalsSigned: a.arrivals.filter((x) => a.signed.has(x.id)).length,
    replayMismatch, identityCollisions: everyone.length - new Set(everyone.map((x) => x.id)).size + (everyone.length - new Set(everyone.map((x) => x.name)).size),
    billedCollisions: billed.length - new Set(billed).size, arrivalsDiffer: who(a) !== who(b), womenFallbacks: pool.womenFallbacks ?? 0,
    ...a.season,
  };
}

/** The mixed setup's section of the report: D143's cycle 1 sign-off, and D144's mixed season against the paired stock run. */
export function renderMixedSection(rows: readonly MixedRow[], stockPrestige: ReadonlyMap<number, number> = new Map()): string {
  const n = rows.length;
  const count = (f: (r: MixedRow) => boolean) => rows.filter(f).length;
  const q = (f: (r: MixedRow) => number, p: number) => quantile(rows.map(f), p);
  const dist = (f: (r: MixedRow) => string) => {
    const m = new Map<string, number>();
    for (const r of rows) m.set(f(r), (m.get(f(r)) ?? 0) + 1);
    return [...m].sort((x, y) => y[1] - x[1]).map(([k, v]) => `${k} (${v})`).join(', ');
  };
  const check = (label: string, gate: string, bad: number) => `| ${label} | ${gate} | ${bad} | ${bad === 0 ? 'pass' : '**miss**'} |`;
  return [
    '## The mixed setup (D143, recipe 3): build 2\'s first cycle',
    '',
    `${n} pools of ${MIXED.MEN} men and ${DRAFT.POOL_SIZE - MIXED.MEN} women, each drafted by the Booker's mixed picks; a year of the women's prospect stream (week ${MIXED.DIVISIONS.prospects.from}, then every ${MIXED.DIVISIONS.prospects.every}), played twice with different offices. The first of those years is the mixed season below (D144).`,
    '',
    '### Correctness',
    '',
    '| Check | Gate | Pools missing | |',
    '|---|---|---|---|',
    check('Pool and world replay (fingerprint twice, world hash)', 'none', count((r) => r.replayMismatch > 0)),
    check('Identity collisions (ids, legal names) after a year', 'none', count((r) => r.identityCollisions > 0)),
    check('Billed-name collisions after a year, archived prospects included', 'none', count((r) => r.billedCollisions > 0)),
    check('Warm-up bouts across divisions', 'none', count((r) => r.warmupIllegal > 0)),
    check('Women\'s arrivals differ between offices', 'none', count((r) => r.arrivalsDiffer)),
    check('Booker\'s mixed picks over the allowance or illegal', 'none', count((r) => !r.legal)),
    check('Women\'s slots unfilled (1/3/2, 3 faces and 3 heels)', 'none', count((r) => r.womenTiers !== '1/3/2' || r.womenSides !== '3/3')),
    check('Women placed by the closest-miss fallback', 'none', count((r) => r.womenFallbacks > 0)),
    '',
    'The warm-up is watched inside the pool\'s own generation, on its reference roster. Arrivals are compared by what the stream alone decides: the week, legal name, birth week, traits and drawn grade ranges (floor and ceiling). An arrival\'s ID, side and billed name can follow the week\'s decisions (the next character number, and the women already on the roster), and so can her grades\' values, which have a week\'s development from the roster\'s shared stream by the time she\'s seen; so they aren\'t compared. Tiers on arrival are read on the week she arrives.',
    '',
    '### The pool and the default draft',
    '',
    '| Measure | Distribution or median |',
    '|---|---|',
    `| Men's tiers (star/regular/prospect) | ${dist((r) => r.menTiers)} |`,
    `| Women's tiers | ${dist((r) => r.womenTiers)} |`,
    `| Men's sides (faces/heels) | ${dist((r) => r.menSides)} |`,
    `| Booker's picks, men + women | ${dist((r) => `${r.pickedMen} + ${r.pickedWomen}`)} |`,
    `| Booker's women by tier | ${dist((r) => r.pickedWomenTiers)} |`,
    `| Draft cost | ${dist((r) => money(r.spent))} |`,
    `| Allowance left | ${dist((r) => money(r.allowanceLeft))} |`,
    `| Legal pairs (show uses up to 6) | ${dist((r) => String(r.pairs))} |`,
    `| Women's bouts with one woman out | ${dist((r) => String(r.womenBoutsOneOut))} |`,
    `| Warm-up: women's bouts of all bouts (median) | ${Math.round(q((r) => r.warmupWomenBouts, 0.5))} of ${Math.round(q((r) => r.warmupBouts, 0.5))} |`,
    `| Typical weekly gain (median, 10th–90th) | ${q((r) => r.gain, 0.5).toFixed(2)} (${q((r) => r.gain, 0.1).toFixed(2)}–${q((r) => r.gain, 0.9).toFixed(2)}) |`,
    `| Opening Star Power, median: men · women | ${Math.round(q((r) => r.spMenMedian, 0.5))} · ${Math.round(q((r) => r.spWomenMedian, 0.5))} |`,
    `| Opening Star Power, top: men · women | ${Math.round(q((r) => r.spMenTop, 0.5))} · ${Math.round(q((r) => r.spWomenTop, 0.5))} |`,
    '',
    '### The women\'s prospect stream, year one',
    '',
    '| Measure | Distribution |',
    '|---|---|',
    `| Arrivals | ${dist((r) => String(r.arrivals))} |`,
    `| Weeks | ${dist((r) => r.arrivalWeeks)} |`,
    `| Tier on arrival (star/regular/prospect) | ${dist((r) => r.arrivalTiers)} |`,
    `| Signed by the AI office | ${dist((r) => String(r.arrivalsSigned))} |`,
    '',
    renderMixedSeason(rows, stockPrestige),
  ].join('\n');
}

/** The mixed season (D144): legality, D142's economic gates, emergency cards by cause, and the women's visibility. */
export function renderMixedSeason(rows: readonly MixedRow[], stockPrestige: ReadonlyMap<number, number>): string {
  const n = rows.length;
  const count = (f: (r: MixedRow) => boolean) => rows.filter(f).length;
  const sum = (f: (r: MixedRow) => number) => rows.reduce((t, r) => t + f(r), 0);
  const q = (f: (r: MixedRow) => number, p: number) => Math.round(quantile(rows.map(f), p) * 10) / 10;
  const pct = (k: number, of: number) => (of === 0 ? '—' : `${Math.round((100 * k) / of)}%`);
  const check = (label: string, bad: number) => `| ${label} | none | ${bad} | ${bad === 0 ? 'pass' : '**miss**'} |`;
  const ratios = rows.filter((r) => stockPrestige.has(r.seed) && stockPrestige.get(r.seed)! > 0).map((r) => r.prestige / stockPrestige.get(r.seed)!);
  const prestigeRatio = ratios.length ? quantile(ratios, 0.5) : NaN;
  const gate = (measure: string, target: string, value: string, pass: boolean) => `| ${measure} | ${target} | ${value} | ${pass ? 'pass' : '**miss**'} |`;
  const folds = count((r) => r.folded);
  const deep = rows.filter((r) => r.womenWeeks >= 40);
  const headlined = rows.filter((r) => r.headlineWeek !== null);
  return [
    '### The mixed season (D144): build 2\'s second cycle',
    '',
    `Each pool's Booker's mixed picks, played 52 weeks by the AI office: the live booker pairs within a division, substitutes come from the division, and the AI owner keeps both divisions booked. Prestige is compared with the paired stock run (the same seed's \`generateWorld\`).`,
    '',
    '| Check | Gate | Runs missing | |',
    '|---|---|---|---|',
    check('Cross-division bouts or targeted promos on the cards as they locked', count((r) => r.illegalCommitted > 0)),
    check('Bouts run across divisions (after substitutions)', count((r) => r.illegalRun > 0)),
    check('A woman in a men\'s title bout', count((r) => r.titleIneligible > 0)),
    '',
    '| Gate (D142, provisional) | Target | Result | |',
    '|---|---|---|---|',
    gate('Folds', 'at most 2%', `${folds} of ${n} (${pct(folds, n)})`, folds <= 0.02 * n),
    gate('Median closing cash', 'at least $100,000', money(q((r) => r.closingCash, 0.5)), q((r) => r.closingCash, 0.5) >= 100_000),
    gate('10th-percentile lowest cash', 'at least $25,000', money(q((r) => r.lowestCash, 0.1)), q((r) => r.lowestCash, 0.1) >= 25_000),
    gate('Median Prestige against the paired stock run', 'at least 90%', Number.isNaN(prestigeRatio) ? '—' : `${Math.round(100 * prestigeRatio)}%`, !Number.isNaN(prestigeRatio) && prestigeRatio >= 0.9),
    '',
    '| Emergency cards and cancellations, by cause | Runs with any | Total |',
    '|---|---|---|',
    `| Card booked short (fewer legal pairs than the minimum) | ${count((r) => r.shortBooked > 0)} | ${sum((r) => r.shortBooked)} |`,
    `| Show run short after bouts dropped at the bell | ${count((r) => r.shortDropped > 0)} | ${sum((r) => r.shortDropped)} |`,
    `| Bouts dropped with no substitute from the division | ${count((r) => r.dropped > 0)} | ${sum((r) => r.dropped)} |`,
    `| Shows cancelled | ${count((r) => r.cancelled > 0)} | ${sum((r) => r.cancelled)} |`,
    '',
    '| The roster | Median (10th–90th) |',
    '|---|---|',
    `| Hires · of them women | ${q((r) => r.hires, 0.5)} (${q((r) => r.hires, 0.1)}–${q((r) => r.hires, 0.9)}) · ${q((r) => r.womenHired, 0.5)} (${q((r) => r.womenHired, 0.1)}–${q((r) => r.womenHired, 0.9)}) |`,
    `| Releases · of them women | ${q((r) => r.releases, 0.5)} · ${q((r) => r.womenReleased, 0.5)} (runs releasing a woman: ${count((r) => r.womenReleased > 0)}) |`,
    `| Women on the roster: fewest in the year · at the end | ${q((r) => r.womenLow, 0.5)} (${q((r) => r.womenLow, 0.1)}–${q((r) => r.womenLow, 0.9)}) · ${q((r) => r.womenEnd, 0.5)} (${q((r) => r.womenEnd, 0.1)}–${q((r) => r.womenEnd, 0.9)}) |`,
    '',
    `**The women's visibility (D142, provisional tuning measures).** Among runs with at least two women available for at least 40 weeks (${deep.length} of ${n}; the other ${n - deep.length} don't meet the condition):`,
    '',
    '| Measure | Target | Result |',
    '|---|---|---|',
    `| A women's Saturday main event or semi-main | 90% of runs | ${count((r) => r.womenWeeks >= 40 && r.womenMainSemi > 0)} of ${deep.length} (${pct(count((r) => r.womenWeeks >= 40 && r.womenMainSemi > 0), deep.length)}) |`,
    `| A completed women's blowoff in year 1 | 75% of runs | ${count((r) => r.womenWeeks >= 40 && r.womenBlowoffs > 0)} of ${deep.length} (${pct(count((r) => r.womenWeeks >= 40 && r.womenBlowoffs > 0), deep.length)}) |`,
    `| Women's Saturday main events per run | — | median ${q((r) => r.womenMains, 0.5)} (10th–90th ${q((r) => r.womenMains, 0.1)}–${q((r) => r.womenMains, 0.9)}) |`,
    '',
    `**D145's test: a Saturday headliner with a credible next opponent.** A woman headlines when she wins a women's Saturday main event; a challenger is credible when her Star Power is at least ${Math.round(CREDIBLE_SHARE * 100)}% of the headliner's; a next opponent is a new feud with another woman within ${NEXT_OPPONENT_WEEKS} weeks of the headliner's feud ending.`,
    '',
    '| Measure | Result |',
    '|---|---|',
    `| Runs where a woman headlined a Saturday | ${headlined.length} of ${n} (${pct(headlined.length, n)}); first headline, median week ${headlined.length ? q((r) => r.headlineWeek ?? 0, 0.5) : '—'} |`,
    `| …with at least one credible challenger on the roster that week | ${count((r) => r.headlineWeek !== null && r.challengers > 0)} of ${headlined.length} (${pct(count((r) => r.headlineWeek !== null && r.challengers > 0), headlined.length)}) |`,
    `| …and a next opponent booked in time | ${count((r) => r.nextOpponentWeek !== null)} of ${headlined.length} (${pct(count((r) => r.nextOpponentWeek !== null), headlined.length)}) |`,
    '',
  ].join('\n');
}

export function runDraftHarness(seeds: readonly number[], out: string): { runs: DraftRun[]; report: string } {
  const c = loadPinnedConstants();
  const dir = ensureDir(out);
  const cols = ['seed', 'draft', 'archetype', 'roster', 'tiers', 'spent', 'folded', 'foldWeek', 'closingCash', 'lowestCash', 'prestige', 'emergencyCards', 'januaryNet', 'januaryLosingWeeks', 'hires', 'releases', 'rosterEnd'] as const;
  const csv = new CsvWriter(dir, 'draft.csv', [...cols], `draft harness: one row per run; engine ${ENGINE_VERSION}`);
  const runs: DraftRun[] = [];
  for (const seed of seeds) for (const r of runSeed(seed, c)) { runs.push(r); csv.row(r as unknown as Record<string, unknown>); }
  csv.close();
  const mixedCols = ['seed', 'menTiers', 'womenTiers', 'menSides', 'womenSides', 'pickedMen', 'pickedWomen', 'pickedWomenTiers', 'spent', 'allowanceLeft', 'legal', 'pairs', 'womenBoutsOneOut', 'menBoutsOneOut',
    'warmupBouts', 'warmupIllegal', 'warmupWomenBouts', 'gain', 'spMenMedian', 'spWomenMedian', 'spMenTop', 'spWomenTop', 'arrivals', 'arrivalWeeks', 'arrivalTiers', 'arrivalsSigned',
    'replayMismatch', 'identityCollisions', 'billedCollisions', 'arrivalsDiffer', 'womenFallbacks',
    'illegalCommitted', 'illegalRun', 'titleIneligible', 'folded', 'foldWeek', 'closingCash', 'lowestCash', 'prestige', 'shortBooked', 'shortDropped', 'cancelled', 'dropped',
    'hires', 'womenHired', 'releases', 'womenReleased', 'womenEnd', 'womenLow', 'womenWeeks', 'womenMainSemi', 'womenMains', 'womenBlowoffs', 'headliner', 'headlineWeek', 'challengers', 'nextOpponentWeek'] as const;
  const mcsv = new CsvWriter(dir, 'draft-mixed.csv', [...mixedCols], `draft harness, the mixed setup (D143): one row per pool; engine ${ENGINE_VERSION}`);
  const mixed: MixedRow[] = [];
  for (const seed of seeds) { const r = runMixedSeed(seed, c); mixed.push(r); mcsv.row(r as unknown as Record<string, unknown>); }
  mcsv.close();
  const stockPrestige = new Map(runs.filter((r) => r.draft === 'stock').map((r) => [r.seed, r.prestige] as const));
  const report = `${renderDraftReport(runs, seeds)}\n${renderMixedSection(mixed, stockPrestige)}`;
  writeFileSync(join(dir, 'draft-report.md'), report);
  return { runs, report };
}
