/**
 * Per-seed observations for the calibration report (brief §7a), gathered week
 * by week from each tick's result and the world before it. Everything here is
 * a count or a list of raw observations, so the aggregator can pool seeds and
 * report numerators and denominators. Pure: no I/O.
 */
import type { Constants } from '@payoff/constants';
import { heatMult, heatValue, isCompetentOwner, type RunIdentity, type SimEvent, type TickResult, type World } from '@payoff/engine';

export type CareerExit = 'retirement' | 'release' | 'departure' | 'fold' | 'censored';
export type DbBand = '<40' | '40-69' | '70+';
export const DB_BANDS: readonly DbBand[] = ['<40', '40-69', '70+'];
export const dbBand = (db: number): DbBand => (db < 40 ? '<40' : db < 70 ? '40-69' : '70+');

export interface Career {
  readonly id: string;
  readonly source: string;
  /** Week he joined the roster (0 for the starting veterans, whose careers began before the run). */
  readonly startWeek: number;
  readonly endWeek: number;
  readonly exit: CareerExit;
  readonly appearances: number;
  /** Ever in the top quartile of the active roster by Star Power at a week's end. */
  readonly topQuartile: boolean;
}

export interface SeedObservations {
  readonly identity: RunIdentity;
  readonly variant: string;
  readonly archetype: string;
  readonly competentOwner: boolean;
  readonly weeksRun: number;
  readonly status: string;
  readonly foldWeek: number | null;
  readonly finalCashCents: number;
  /** Ordinary loop shows: completed matches by starsDisplay (index = stars × 4). */
  readonly loopStarsHist: number[];
  readonly completedMatches: number;
  readonly noContests: number;
  readonly fiveStarMatches: number;
  readonly tentpoles: Array<{ year: number; prestigeBefore: number; fiveStars: number; matches: number; mainFive: boolean }>;
  /** Completed 5★ matches by card kind (Codex 0.7.0 review: where the tail is). */
  readonly fiveStarsByKind: Record<'loop' | 'big' | 'tentpole', number>;
  /** By calendar month (index 0 = January), summed over the run: blowoffs, promos that ran, clean finishes in program
   *  matches, and running programs' heat exponent E (sum and count of program-weeks) [the October–December build, O98, O100]. */
  readonly byMonth: Array<{ blowoffs: number; promos: number; cleanProgram: number; programE: number; programWeeks: number }>;
  readonly bigShows: Array<{ kind: string; year: number; prestigeBefore: number; mainFocus: number; mainStars: number | null; undercardMean: number | null }>;
  readonly refusalChecks: Record<DbBand, number>;
  readonly refusals: Record<DbBand, number>;
  /** Roster wrestler-weeks by Do Business band (exposure for per-wrestler rates). */
  readonly wrestlerWeeks: Record<DbBand, number>;
  readonly calledBluffs: number;
  readonly doubleCrosses: number;
  readonly unannouncedBlownFinishes: number;
  readonly careers: Career[];
  readonly arrivals: Record<string, number>;
  readonly signings: Record<string, number>;
  readonly unsignedExpiries: number;
  /** Attendance and capacity by town, year 1 and years ≥ 5. */
  readonly occupancy: Record<string, { y1Att: number; y1Cap: number; matureAtt: number; matureCap: number; allAtt: number; allCap: number }>;
  readonly blowoffs: Array<{ base: number; heat: number; qualityLift: number; drawLift: number }>;
  /** E at the week's start, after the blowoff, and the share of the built-up E the blowoff spent (§3.2). */
  readonly blowoffExponents: Array<{ before: number; after: number; spent: number }>;
  readonly programEnds: Array<{ reason: 'blowoff' | 'apart' | 'stale'; weeks: number }>;
  readonly topStarPower: Array<{ year: number; eligible: number; ratio: number | null }>;
  readonly mainEventShare: Array<{ year: number; topShare: number }>;
  readonly popularityYearEnd: Array<{ year: number; townId: string; popularity: number }>;
  /** Each town's promotion reputation at year end [override O103]. */
  readonly reputationYearEnd: Array<{ year: number; townId: string; reputation: number }>;
  /** Each December event budget committed, in dollars [override O103]. */
  readonly eventBudgets: Array<{ year: number; production: number; promotion: number }>;
  /** Promise gaps (delivered − promised) by show kind and spend band: count, sum, misses, cancellations [override O104]. */
  readonly promiseGaps: Record<string, { n: number; sum: number; misses: number; cancelled: number }>;
  readonly popularityAfterIncident: Array<{ townId: string; week: number; before: number; after52: number | null }>;
  readonly rosterShortages: number;
  readonly cancelledShows: number;
  readonly doBusinessYearEnd: Array<{ year: number; median: number; p10: number }>;
  readonly loyaltyYearEnd: Array<{ year: number; median: number; p10: number }>;
  /** Ordinary loop matches' median starsDisplay per year. */
  readonly loopStarsMedianByYear: Array<{ year: number; median: number; n: number }>;
  /** Active roster medians at each year end: grades, career matches, age. */
  readonly rosterYearEnd: Array<{ year: number; storytelling: number; persona: number; physicality: number; careerMatches: number }>;
  /** Mean buzz across the loop's towns at each year end. */
  readonly buzzYearEnd: Array<{ year: number; mean: number }>;
  /** Every match's finish. */
  readonly finishes: Record<string, number>;
  readonly years: World['years'];
}

const median = (xs: readonly number[]) => { const s = [...xs].sort((a, b) => a - b); return s.length ? s[Math.floor((s.length - 1) / 2)]! : NaN; };
const pct = (xs: readonly number[], p: number) => { const s = [...xs].sort((a, b) => a - b); return s.length ? s[Math.floor(p * (s.length - 1))]! : NaN; };
const bands = (): Record<DbBand, number> => ({ '<40': 0, '40-69': 0, '70+': 0 });

/** Collects one seed's observations; call `week` after every tick, then `finish`. */
export class SeedCollector {
  private readonly o: { -readonly [K in keyof Omit<SeedObservations, 'weeksRun' | 'status' | 'foldWeek' | 'finalCashCents' | 'years' | 'careers'>]: SeedObservations[K] } & { careers: Career[] };
  private readonly open = new Map<string, { source: string; startWeek: number; appearances: number; top: boolean }>();
  private readonly pendingPop: Array<{ townId: string; week: number; before: number; after52: number | null }> = [];
  private yearStars: number[] = [];
  private mainCounts = new Map<string, number>();
  private mainTotal = 0;

  constructor(world0: World, variant: string, private readonly c: Constants) {
    const p = world0.promotion!;
    this.o = {
      identity: world0.identity, variant, archetype: p.staff.owner.archetype, competentOwner: isCompetentOwner(world0.characters[p.staff.owner.id]!),
      loopStarsHist: new Array<number>(21).fill(0), completedMatches: 0, noContests: 0, fiveStarMatches: 0, tentpoles: [], bigShows: [],
      fiveStarsByKind: { loop: 0, big: 0, tentpole: 0 }, byMonth: Array.from({ length: 12 }, () => ({ blowoffs: 0, promos: 0, cleanProgram: 0, programE: 0, programWeeks: 0 })),
      refusalChecks: bands(), refusals: bands(), wrestlerWeeks: bands(), calledBluffs: 0, doubleCrosses: 0, unannouncedBlownFinishes: 0,
      careers: [], arrivals: {}, signings: {}, unsignedExpiries: 0, occupancy: {}, blowoffs: [], blowoffExponents: [], programEnds: [],
      topStarPower: [], mainEventShare: [], popularityYearEnd: [], reputationYearEnd: [], eventBudgets: [], promiseGaps: {}, popularityAfterIncident: this.pendingPop, rosterShortages: 0, cancelledShows: 0,
      doBusinessYearEnd: [], loyaltyYearEnd: [], loopStarsMedianByYear: [], rosterYearEnd: [], buzzYearEnd: [], finishes: {},
    };
    for (const id of p.roster) this.open.set(id, { source: world0.characters[id]!.source, startWeek: 0, appearances: 0, top: false });
  }

  week(before: World, r: TickResult): void {
    const o = this.o, c = this.c, cal = r.summary.calendar, after = r.world;
    const of = (t: SimEvent['type']) => r.events.filter((e) => e.type === t);
    // matches
    const showAtt = new Map<string, { att: number; cap: number }>();
    for (const e of of('show')) showAtt.set(`${e.day}|${e.payload.townId as string}`, { att: e.payload.attendance as number, cap: e.payload.capacity as number });
    const dcMatches = new Set(of('double_cross_decision').filter((e) => e.payload.doubleCross).map((e) => `${e.day}|${e.payload.matchId as string}`));
    const bigCards = new Map<string, Array<{ index: number; count: number; focus: number; stars: number | null; booked: { blowoff: boolean }; pair: readonly string[] }>>();
    for (const e of of('match_result')) {
      const p = e.payload as Record<string, unknown> & { starsDisplay: number | null; finish: string; cardKind: string; booked: { blowoff: boolean }; shares: { focus: number } };
      o.finishes[p.finish] = (o.finishes[p.finish] ?? 0) + 1;
      if (p.finish === 'no_contest') o.noContests++;
      else {
        o.completedMatches++;
        if (p.starsDisplay === 5) { o.fiveStarMatches++; o.fiveStarsByKind[p.cardKind as 'loop' | 'big' | 'tentpole']++; }
        if (p.cardKind === 'loop' && p.starsDisplay !== null) { o.loopStarsHist[Math.round(p.starsDisplay * 4)]!++; this.yearStars.push(p.starsDisplay); }
      }
      if (p.position === 'main') { for (const id of e.participants) this.mainCounts.set(id, (this.mainCounts.get(id) ?? 0) + 1); this.mainTotal++; }
      if (p.cardKind !== 'loop') {
        const list = bigCards.get(p.cardId as string) ?? [];
        list.push({ index: p.index as number, count: p.matchCount as number, focus: p.shares.focus, stars: p.finish === 'no_contest' ? 0 : p.starsDisplay, booked: p.booked, pair: e.participants });
        bigCards.set(p.cardId as string, list);
      }
    }
    for (const e of of('blown_finish')) if (!dcMatches.has(`${e.day}|${e.payload.matchId as string}`)) o.unannouncedBlownFinishes++;
    // the month's build: blowoffs, promos, clean finishes in program matches, and running programs' heat
    const mo = o.byMonth[cal.month - 1]!;
    mo.blowoffs += of('blowoff').length;
    mo.promos += of('segment').filter((e) => e.payload.ran).length;
    for (const e of of('match_result')) {
      if (e.payload.finish !== 'clean') continue;
      const [a, b] = e.participants as [string, string];
      if (before.relationships.some((x) => x.program && ((x.a === a && x.b === b) || (x.a === b && x.b === a)))) mo.cleanProgram++;
    }
    for (const rel of after.relationships) if (rel.program && rel.heat) { mo.programE += rel.heat.exponent; mo.programWeeks++; }
    // big shows: concentration and the tentpole
    for (const [cardId, ms] of bigCards) {
      const kind = r.summary.cards.big?.id === cardId ? r.summary.cards.big.kind : 'big';
      const main = ms.find((m) => m.index === m.count - 1);
      const under = ms.filter((m) => m !== main && m.stars !== null).map((m) => m.stars!);
      o.bigShows.push({ kind, year: cal.year, prestigeBefore: r.summary.prestigeBefore, mainFocus: main?.focus ?? 0, mainStars: main?.stars ?? null, undercardMean: under.length ? under.reduce((a, b) => a + b, 0) / under.length : null });
      if (kind === 'tentpole') o.tentpoles.push({ year: cal.year, prestigeBefore: r.summary.prestigeBefore, fiveStars: ms.filter((m) => m.stars === 5).length, matches: ms.length, mainFive: main?.stars === 5 });
      // heat at each planned blowoff (start-of-week heat, as the match saw it)
      for (const m of ms.filter((x) => x.booked.blowoff)) {
        const rel = before.relationships.find((x) => (x.a === m.pair[0] && x.b === m.pair[1]) || (x.a === m.pair[1] && x.b === m.pair[0]));
        if (!rel?.heat) continue;
        const heat = heatValue(rel.heat.base, rel.heat.exponent);
        o.blowoffs.push({ base: rel.heat.base, heat, qualityLift: heatMult(heat, c) - 1, drawLift: Math.pow(heat, c.HEAT_APPEAL_EXP) - 1 });
      }
    }
    // refusals and double-crosses
    for (const e of of('refusal_check')) {
      const id = e.payload.loser as string;
      const b = dbBand((before.wrestlers[id] ?? after.wrestlers[id])!.doBusiness); // a prospect signed this week isn't in the world before
      o.refusalChecks[b]++;
      if (e.payload.refused) o.refusals[b]++;
    }
    for (const e of of('double_cross_decision')) { o.calledBluffs++; if (e.payload.doubleCross) o.doubleCrosses++; }
    // heat: exponents at blowoff; program ends
    for (const e of of('blowoff')) {
      o.blowoffExponents.push({ before: e.payload.exponentBefore as number, after: e.payload.exponentAfter as number, spent: e.payload.reset as number });
      const rel = before.relationships.find((x) => x.key === e.payload.key);
      o.programEnds.push({ reason: 'blowoff', weeks: (rel?.program?.weeks ?? 0) + 1 });
    }
    for (const e of of('program_end')) { const weeks = e.payload.weeks as number; o.programEnds.push({ reason: weeks >= c.MAX_RUN ? 'stale' : 'apart', weeks }); }
    // occupancy
    for (const [k, v] of showAtt) {
      const town = k.split('|')[1]!;
      const t = (o.occupancy[town] ??= { y1Att: 0, y1Cap: 0, matureAtt: 0, matureCap: 0, allAtt: 0, allCap: 0 });
      t.allAtt += v.att; t.allCap += v.cap;
      if (cal.year === 1) { t.y1Att += v.att; t.y1Cap += v.cap; }
      if (cal.year >= 5) { t.matureAtt += v.att; t.matureCap += v.cap; }
    }
    o.rosterShortages += of('roster_shortage').length;
    o.cancelledShows += of('show_cancelled').length;
    // talent flow and careers
    for (const e of of('arrival')) { const s = e.payload.source as string; o.arrivals[s] = (o.arrivals[s] ?? 0) + 1; }
    o.unsignedExpiries += of('unsigned_expiry').length;
    for (const e of of('hire')) {
      const id = e.payload.wrestlerId as string, s = after.characters[id]!.source;
      o.signings[s] = (o.signings[s] ?? 0) + 1;
      this.open.set(id, { source: s, startWeek: cal.week, appearances: 0, top: false });
    }
    for (const [id, n] of Object.entries(r.summary.appearances)) { const x = this.open.get(id); if (x) x.appearances += n; }
    const close = (id: string, exit: CareerExit) => {
      const x = this.open.get(id);
      if (!x) return;
      o.careers.push({ id, source: x.source, startWeek: x.startWeek, endWeek: cal.week, exit, appearances: x.appearances, topQuartile: x.top });
      this.open.delete(id);
    };
    for (const e of of('retirement')) close(e.participants[0]!, 'retirement');
    for (const e of of('departure')) close(e.participants[0]!, 'departure');
    for (const e of of('release')) close(e.payload.wrestlerId as string, 'release');
    // roster snapshot: exposure by Do Business band, top quartile by Star Power
    const active = after.promotion!.roster.map((id) => after.wrestlers[id]!).filter((x) => x.status === 'active' || x.status === 'suspended');
    for (const x of active) o.wrestlerWeeks[dbBand(x.doBusiness)]++;
    const sp = active.map((x) => x.starPower).sort((a, b) => b - a);
    const cutoff = sp[Math.max(0, Math.ceil(sp.length / 4) - 1)] ?? Infinity;
    for (const x of active) { const car = this.open.get(x.id); if (car && x.starPower >= cutoff && x.starPower > 0) car.top = true; }
    for (const t of r.summary.towns) for (const p of t.promises) {
      const band = p.spend < 300 ? '<$300' : p.spend < 1_000 ? '$300–1k' : p.spend < 5_000 ? '$1k–5k' : '≥$5k';
      const g = (o.promiseGaps[`${p.kind} ${band}`] ??= { n: 0, sum: 0, misses: 0, cancelled: 0 });
      g.n++; g.sum += p.gap; if (p.gap < 0) g.misses++; if (p.cancelled) g.cancelled++;
    }
    for (const e of of('event_budget')) o.eventBudgets.push({ year: e.payload.year as number, production: (e.payload.production as number) / 100, promotion: (e.payload.promotion as number) / 100 });
    // popularity after a double-cross: the incident town now and 52 weeks later
    for (const e of of('recovery')) {
      const t = before.towns.find((x) => x.id === e.payload.townId)!;
      this.pendingPop.push({ townId: t.id, week: cal.week, before: t.popularity, after52: null });
    }
    for (const p of this.pendingPop) if (p.after52 === null && cal.week === p.week + 52) p.after52 = after.towns.find((x) => x.id === p.townId)!.popularity;
    // year end
    if (cal.weekOfYear === 52) {
      for (const t of after.towns) o.popularityYearEnd.push({ year: cal.year, townId: t.id, popularity: t.popularity });
      for (const t of after.towns) o.reputationYearEnd.push({ year: cal.year, townId: t.id, reputation: t.reputation });
      if (cal.year >= 3) {
        const top10 = sp.slice(0, 10);
        o.topStarPower.push({ year: cal.year, eligible: sp.length, ratio: sp.length >= 10 && median(top10) > 0 ? top10[0]! / median(top10) : null });
      }
      if (this.mainTotal > 0) o.mainEventShare.push({ year: cal.year, topShare: Math.max(...this.mainCounts.values()) / this.mainTotal });
      this.mainCounts = new Map(); this.mainTotal = 0;
      const dbs = active.map((x) => x.doBusiness), pls = active.map((x) => x.promoterLoyalty);
      o.doBusinessYearEnd.push({ year: cal.year, median: median(dbs), p10: pct(dbs, 0.1) });
      o.loyaltyYearEnd.push({ year: cal.year, median: median(pls), p10: pct(pls, 0.1) });
      o.loopStarsMedianByYear.push({ year: cal.year, median: median(this.yearStars), n: this.yearStars.length });
      this.yearStars = [];
      o.rosterYearEnd.push({
        year: cal.year, storytelling: median(active.map((x) => x.grades.storytelling.value)), persona: median(active.map((x) => x.grades.persona.value)),
        physicality: median(active.map((x) => x.grades.physicality.value)), careerMatches: median(active.map((x) => x.careerMatches)),
      });
      o.buzzYearEnd.push({ year: cal.year, mean: after.towns.reduce((a, t) => a + t.buzz, 0) / after.towns.length });
    }
  }

  finish(world: World): SeedObservations {
    const folded = world.status === 'folded';
    for (const id of [...this.open.keys()]) {
      const x = this.open.get(id)!;
      this.o.careers.push({ id, source: x.source, startWeek: x.startWeek, endWeek: world.week, exit: folded ? 'fold' : 'censored', appearances: x.appearances, topQuartile: x.top });
    }
    this.open.clear();
    return { ...this.o, weeksRun: world.week, status: world.status, foldWeek: folded ? world.week : null, finalCashCents: world.promotion!.cash, years: world.years };
  }
}
