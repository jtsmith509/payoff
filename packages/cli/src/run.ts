/**
 * `sim run` (brief §7): generate a world from a seed, run it to the horizon (or
 * a fold) on the real AI, and write the outputs for one of two modes:
 *   full     shows.csv, matches.csv, characters.csv (weekly, incl. estimates), relationships.csv,
 *            refusals.csv, ledger.csv, events.jsonl (the truth log), facts.jsonl (what each event discloses,
 *            and to whom [override O88]), summary.json
 *   summary  summary.json (and a row for the run's harness.csv)
 * Both modes also write runtime.json (the Node/V8 version, platform and arch), which, like benchmark.json, is
 * not part of the byte-identical set.
 */
import { writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { constantsHash, type Constants } from '@payoff/constants';
import {
  DEFAULT_HOOKS,
  ENGINE_VERSION,
  RULESET_VERSION,
  STANDARD_SCENARIO,
  ageAt,
  estimateIndex,
  estimateKey,
  estimateValue,
  generateWorld,
  scoreboard,
  tick,
  type RunIdentity,
  type SimEvent,
  type TickResult,
  type World,
} from '@payoff/engine';
import { CsvWriter, JsonlWriter, closingDigest, currentRuntime, ensureDir, fingerprint, type Runtime } from './outputs';

export type OutputMode = 'full' | 'summary';

export interface RunOptions {
  readonly seed: number;
  readonly years: number;
  readonly mode: OutputMode;
  /** The run's own directory (created). */
  readonly dir: string;
  readonly constants: Constants;
}

export interface RunSummary {
  readonly identity: RunIdentity;
  readonly mode: OutputMode;
  readonly horizonWeeks: number;
  readonly weeksRun: number;
  readonly status: World['status'];
  readonly foldWeek: number | null;
  readonly archetype: string;
  /** The fixed staff (spec §2.4): IDs, names, years in business and grades. */
  readonly staff: Readonly<Record<'owner' | 'booker' | 'announcer', { id: string; name: string; yearsInBusiness: number; grades: Readonly<Record<string, number>> }>>;
  readonly finalCashCents: number;
  readonly counts: Readonly<Record<string, number>>;
  readonly years: World['years'];
  readonly scoreboard: ReturnType<typeof scoreboard>;
  /** World fingerprints at each year end (week 52, 104, …) and at the end of the run, for replay. */
  readonly yearHashes: ReadonlyArray<{ week: number; hash: string }>;
  readonly finalHash: string;
  /** `closingDigest` of the world at the close of every week: entry k is week k + 1 (Codex review #6). */
  readonly weekDigests: readonly string[];
}

/** runtime.json: what the run was made on (outside the deterministic outputs). */
export interface RunRuntime { readonly identity: RunIdentity; readonly runtime: Runtime }

export function runIdentity(seed: number, c: Constants): RunIdentity {
  return { seed, scenarioId: STANDARD_SCENARIO, engineVersion: ENGINE_VERSION, rulesetVersion: RULESET_VERSION, constantsHash: constantsHash(c) };
}

const choiceString = (xs: readonly boolean[] | undefined) => (xs ? xs.map((x) => (x ? 'C' : 'D')).join('') : null);
const GRADES = ['physicality', 'storytelling', 'persona'] as const;
const OBSERVERS = ['owner', 'booker', 'announcer'] as const;

/** Writers for the full trace. */
class Trace {
  readonly shows: CsvWriter;
  readonly matches: CsvWriter;
  readonly characters: CsvWriter;
  readonly relationships: CsvWriter;
  readonly refusals: CsvWriter;
  readonly ledger: CsvWriter;
  readonly events: JsonlWriter;
  readonly facts: JsonlWriter;
  constructor(dir: string, id: RunIdentity) {
    this.shows = new CsvWriter(dir, 'shows.csv', ['week', 'year', 'week_of_year', 'day', 'town_id', 'card_id', 'kind', 'matches', 'emergency', 'capacity', 'attendance', 'occupancy', 'price_cents', 'gate_cents', 'concessions_cents', 'payoff_pool_cents', 'rent_cents', 'travel_cents', 'production_cents', 'net_cents', 'appeal', 'demand', 'buzz', 'popularity', 'booth_phases', 'sells'], id);
    this.matches = new CsvWriter(dir, 'matches.csv', ['week', 'day', 'town_id', 'card_id', 'card_kind', 'match_id', 'position', 'index', 'match_count', 'wrestler_a', 'wrestler_b', 'booked_winner', 'booked_finish', 'booked_minutes', 'blowoff', 'winner', 'finish', 'minutes', 'focus', 'production', 'hype', 'choices_a', 'choices_b', 'booth', 'm_out', 'stars_raw', 'stars_display', 'perf_a', 'perf_b', 'offenders', 'sells'], id);
    this.characters = new CsvWriter(dir, 'characters.csv', [
      'week', 'id', 'name', 'source', 'status', 'alignment', 'age',
      ...GRADES.flatMap((g) => [g, `${g}_floor`, `${g}_ceiling`]), 'face', 'heel',
      'longevity', 'star_power', 'promoter_loyalty', 'do_business', 'refusal_precedent', 'suspended_weeks_left', 'weeks_unbooked', 'career_matches',
      ...OBSERVERS.flatMap((o) => GRADES.map((g) => `est_${o}_${g}`)),
    ], id);
    this.relationships = new CsvWriter(dir, 'relationships.csv', ['week', 'a', 'b', 'heat_base', 'heat_exponent', 'heat', 'affinity_a_to_b', 'affinity_b_to_a', 'coop_memory_a', 'coop_memory_b', 'program_start_week', 'program_weeks', 'story_angle_weeks_left', 'last_worked_week'], id);
    this.refusals = new CsvWriter(dir, 'refusals.csv', ['week', 'card_id', 'match_id', 'wrestler', 'opponent', 'stakes', 'p', 'refused', 'response', 'outcome', 'cost_cents', 'decision_day', 'double_cross', 'recovery'], id);
    this.ledger = new CsvWriter(dir, 'ledger.csv', ['seq', 'week', 'day', 'town_id', 'account', 'amount_cents', 'party'], id);
    this.events = new JsonlWriter(dir, 'events.jsonl', id);
    this.facts = new JsonlWriter(dir, 'facts.jsonl', id);
  }
  close(): void {
    for (const w of [this.shows, this.matches, this.characters, this.relationships, this.refusals, this.ledger, this.events, this.facts]) w.close();
  }

  week(r: TickResult): void {
    const cal = r.summary.calendar;
    const world = r.world;
    const of = (t: SimEvent['type']) => r.events.filter((e) => e.type === t);
    // shows: the night summaries, with each show event's kind and capacity (both one per show, in order)
    const shows = of('show');
    r.summary.nights.forEach((n, k) => {
      const e = shows[k]!.payload as { kind: string; capacity: number };
      this.shows.row({
        week: cal.week, year: cal.year, week_of_year: cal.weekOfYear, day: n.day, town_id: n.townId, card_id: n.cardId, kind: e.kind, matches: n.matches, emergency: n.emergency,
        capacity: e.capacity, attendance: n.attendance, occupancy: e.capacity ? n.attendance / e.capacity : null, price_cents: n.price, gate_cents: n.gate, concessions_cents: n.concessions,
        payoff_pool_cents: n.payoffPool, rent_cents: n.rent, travel_cents: n.travel, production_cents: n.production, net_cents: n.net, appeal: n.appeal, demand: n.demand,
        buzz: n.buzz, popularity: n.popularity, booth_phases: n.boothPhases, sells: n.sells,
      });
    });
    for (const e of of('match_result')) {
      const p = e.payload as Record<string, unknown> & { booked: Record<string, unknown>; shares: Record<string, number>; choices: Record<string, boolean[]> | null; perf: Record<string, number> | null };
      const [a, b] = e.participants as [string, string];
      this.matches.row({
        week: cal.week, day: e.day, town_id: p.townId, card_id: p.cardId, card_kind: p.cardKind, match_id: p.matchId, position: p.position, index: p.index, match_count: p.matchCount,
        wrestler_a: a, wrestler_b: b, booked_winner: p.booked.winner, booked_finish: p.booked.finish, booked_minutes: p.booked.minutes, blowoff: p.booked.blowoff,
        winner: p.winnerId, finish: p.finish, minutes: p.minutes, focus: p.shares.focus, production: p.shares.production, hype: p.shares.hype,
        choices_a: choiceString(p.choices?.[a]), choices_b: choiceString(p.choices?.[b]), booth: Array.isArray(p.booth) ? (p.booth as string[]).map((x) => (x === 'sell' ? 'S' : 'C')).join('') : null,
        m_out: p.mOut, stars_raw: p.starsRaw, stars_display: p.starsDisplay, perf_a: p.perf?.[a] ?? null, perf_b: p.perf?.[b] ?? null,
        offenders: (p.offenders as string[]).join(' '), sells: p.sells,
      });
    }
    // characters: every live wrestler (roster and pool), with each observer's current estimates
    const promo = world.promotion;
    if (promo) {
      const staff = promo.staff;
      const skill = { owner: staff.owner.grades.talentEvaluation / 100, booker: staff.booker.grades.talentEvaluation / 100, announcer: staff.announcer.grades.framing / 100 };
      const obsId = { owner: staff.owner.id, booker: staff.booker.id, announcer: staff.announcer.id };
      const est = estimateIndex(world.estimates);
      for (const id of [...promo.roster, ...world.talentPool.map((e) => e.id)].sort()) {
        const x = world.wrestlers[id]!;
        const ch = world.characters[id]!;
        const row: Record<string, unknown> = {
          week: cal.week, id, name: x.name, source: ch.source, status: x.status, alignment: x.alignment, age: ageAt(ch, cal.week),
          face: x.grades.face.value, heel: x.grades.heel.value, longevity: x.longevity, star_power: x.starPower, promoter_loyalty: x.promoterLoyalty,
          do_business: x.doBusiness, refusal_precedent: x.refusalPrecedent, suspended_weeks_left: x.suspendedWeeksLeft, weeks_unbooked: x.weeksUnbooked, career_matches: x.careerMatches,
        };
        for (const g of GRADES) {
          row[g] = x.grades[g].value; row[`${g}_floor`] = x.grades[g].floor; row[`${g}_ceiling`] = x.grades[g].ceiling;
          for (const o of OBSERVERS) {
            const rec = est.get(estimateKey(obsId[o], id, g));
            row[`est_${o}_${g}`] = rec ? estimateValue(x.grades[g].value, rec, skill[o]) : null;
          }
        }
        this.characters.row(row);
      }
      // relationships: every pair of current employees
      const employed = new Set([...promo.roster, staff.owner.id, staff.booker.id, staff.announcer.id]);
      for (const rel of world.relationships) {
        if (!employed.has(rel.a) || !employed.has(rel.b)) continue;
        this.relationships.row({
          week: cal.week, a: rel.a, b: rel.b, heat_base: rel.heat?.base ?? null, heat_exponent: rel.heat?.exponent ?? null, heat: rel.heat ? Math.pow(rel.heat.base, rel.heat.exponent) : null,
          affinity_a_to_b: rel.affinity.a, affinity_b_to_a: rel.affinity.b, coop_memory_a: rel.coopMemory?.a ?? null, coop_memory_b: rel.coopMemory?.b ?? null,
          program_start_week: rel.program?.startWeek ?? null, program_weeks: rel.program?.weeks ?? null, story_angle_weeks_left: rel.storyAngleWeeksLeft, last_worked_week: rel.lastWorkedWeek,
        });
      }
    }
    // refusals: one row per check, joined with its response, the bluff's decision and any recovery
    for (const chk of of('refusal_check')) {
      const p = chk.payload as { matchId: string; cardId: string; loser: string; stakes: number; refused: boolean; p: number | null };
      const resp = of('refusal').find((e) => e.payload.matchId === p.matchId && e.payload.cardId === p.cardId);
      const dc = of('double_cross_decision').find((e) => e.payload.matchId === p.matchId && resp !== undefined);
      const rec = dc?.payload.doubleCross ? of('recovery').find((e) => e.payload.matchId === p.matchId) : undefined;
      this.refusals.row({
        week: cal.week, card_id: p.cardId, match_id: p.matchId, wrestler: p.loser, opponent: chk.participants.find((x) => x !== p.loser), stakes: p.stakes, p: p.p, refused: p.refused,
        response: resp?.payload.response ?? null, outcome: resp?.payload.outcome ?? null, cost_cents: resp?.payload.cost ?? null,
        decision_day: dc?.day ?? null, double_cross: dc ? dc.payload.doubleCross : null,
        recovery: rec ? { storyAngle: rec.payload.storyAngle, suspendWeeks: rec.payload.suspendWeeks, makeItRight: rec.payload.makeItRight, fire: rec.payload.fire } : null,
      });
    }
    for (const e of r.ledger) this.ledger.row({ seq: e.seq, week: e.week, day: e.day, town_id: e.townId, account: e.account, amount_cents: e.amount, party: e.party });
    for (const e of r.events) this.events.line(e);
    for (const f of r.facts) this.facts.line(f);
  }
}

function staffSummary(w: World): RunSummary['staff'] {
  const one = (st: { id: string; yearsInBusiness: number; grades: object }) => ({ id: st.id, name: w.characters[st.id]?.name ?? st.id, yearsInBusiness: st.yearsInBusiness, grades: { ...(st.grades as Record<string, number>) } });
  const s = w.promotion!.staff;
  return { owner: one(s.owner), booker: one(s.booker), announcer: one(s.announcer) };
}

/** Run one seed. Returns the summary (also written to `summary.json`). */
export function runWorld(o: RunOptions): RunSummary {
  const c = o.constants;
  const identity = runIdentity(o.seed, c);
  ensureDir(o.dir);
  const trace = o.mode === 'full' ? new Trace(o.dir, identity) : null;
  let w = generateWorld(identity, c);
  const horizon = Math.round(o.years * 52);
  const counts: Record<string, number> = {};
  const yearHashes: Array<{ week: number; hash: string }> = [];
  const weekDigests: string[] = [];
  let foldWeek: number | null = null;
  while (w.week < horizon && w.status === 'running') {
    const r = tick(w, { constants: c, hooks: DEFAULT_HOOKS });
    for (const e of r.events) counts[e.type] = (counts[e.type] ?? 0) + 1;
    trace?.week(r);
    w = r.world;
    weekDigests.push(closingDigest(w));
    if (r.summary.calendar.weekOfYear === 52) yearHashes.push({ week: w.week, hash: fingerprint(w) });
    if (w.status === 'folded') foldWeek = w.week;
  }
  trace?.close();
  const summary: RunSummary = {
    identity, mode: o.mode, horizonWeeks: horizon, weeksRun: w.week, status: w.status, foldWeek,
    archetype: w.promotion!.staff.owner.archetype,
    staff: staffSummary(w),
    finalCashCents: w.promotion!.cash,
    counts: Object.fromEntries(Object.entries(counts).sort(([a], [b]) => (a < b ? -1 : 1))),
    years: w.years, scoreboard: scoreboard(w, c), yearHashes, finalHash: fingerprint(w), weekDigests,
  };
  writeFileSync(join(o.dir, 'summary.json'), JSON.stringify(summary, null, 2) + '\n');
  const runtime: RunRuntime = { identity, runtime: currentRuntime() };
  writeFileSync(join(o.dir, 'runtime.json'), JSON.stringify(runtime, null, 2) + '\n');
  return summary;
}

/** One harness.csv row per run (step 13 adds the calibration metrics). */
export const HARNESS_COLUMNS = ['seed', 'scenario', 'engine', 'ruleset', 'constants', 'archetype', 'weeks_run', 'status', 'fold_week', 'final_cash_cents', 'owner_score', 'booker_score', 'announcer_score', 'refusals', 'blown_finishes', 'retirements', 'departures', 'hires'] as const;

export function harnessRow(s: RunSummary): Record<string, unknown> {
  const score = (role: string) => s.scoreboard.find((b) => b.role === role)?.score ?? null;
  return {
    seed: s.identity.seed, scenario: s.identity.scenarioId, engine: s.identity.engineVersion, ruleset: s.identity.rulesetVersion, constants: s.identity.constantsHash,
    archetype: s.archetype, weeks_run: s.weeksRun, status: s.status, fold_week: s.foldWeek, final_cash_cents: s.finalCashCents,
    owner_score: score('owner'), booker_score: score('booker'), announcer_score: score('announcer'),
    refusals: s.counts.refusal ?? 0, blown_finishes: s.counts.blown_finish ?? 0, retirements: s.counts.retirement ?? 0, departures: s.counts.departure ?? 0, hires: s.counts.hire ?? 0,
  };
}

/** Seed lists for `--seeds`: `1-10`, `1,4,9`, or a mix; duplicates dropped, order kept. */
export function parseSeeds(spec: string): number[] {
  const out: number[] = [];
  for (const part of spec.split(',')) {
    const m = /^(\d+)-(\d+)$/.exec(part.trim());
    if (m) { for (let s = Number(m[1]); s <= Number(m[2]); s++) out.push(s); continue; }
    const n = Number(part);
    if (!Number.isSafeInteger(n) || n < 0) throw new Error(`bad seed "${part}"`);
    out.push(n);
  }
  return [...new Set(out)];
}
