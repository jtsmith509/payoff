/**
 * The talent harness (D164 step 1, `docs/TALENT-PLAN.md`): how much exceptional talent each start has, how long it
 * lasts, what a great talker's promo adds to a feud's heat, and what standing and Look do to the draw.
 *
 * For each seed:
 * - **Opening rosters:** the stock world, Road to December, the sandbox's standard and mixed pools (whole pool and the
 *   booker's draft). Current grades (Ring, Talk, Look) by band, the best grade, ceilings in the A range, and the
 *   owner's own estimates at the takeover.
 * - **Long runs:** the stock world and the standard booker's draft, played by the AI office: A-range grades at the end
 *   of years 1, 3 and 5; every run of weeks a grade spends in the A range; loop stars and tentpole 5★ nights.
 * - **The promo fixture:** a feud partway through a stock run, one week replayed four ways on the same draws: with and
 *   without a promo, given by a speaker whose Talk is set to 50 and to 95. The lift is the promo's heat beyond the week
 *   without it, so the speaker's own matches don't count toward it.
 * - **The draw fixture:** one mid-card wrestler, one week replayed three ways: as he is, with Look 95, and with Look 95
 *   and a proven name's Star Power. Total attendance against capacity, and sellouts.
 * - **The attraction fixture (D164 step 5):** Road to December's touring giant; each week he works, replayed on the same
 *   cards and draws without his record. Attendance on his cards' shows with room, and how often his bout was advertised.
 *
 * Read-only: worlds are played with the default hooks, and fixtures change copies.
 */
import { constantsHash, loadPinnedConstants, type Constants } from '@payoff/constants';
import {
  ATTRACTION_APPEAL, BAND_EDGES, DEFAULT_HOOKS, ENGINE_VERSION, RULESET_VERSION, STANDARD_SCENARIO, createDraftWorld, generateDraftPool, generateWorld, heatValue,
  officeDraft, pairKey, startRoadToDecember, stepWeek, tick, type SimHooks, type World, type WrestlerState,
} from '@payoff/engine';
import { writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { CsvWriter, ensureDir } from './outputs';

const SKILLS = ['physicality', 'storytelling', 'persona'] as const;
type Skill = (typeof SKILLS)[number];
const SKILL_NAME: Record<Skill, string> = { physicality: 'Ring', storytelling: 'Talk', persona: 'Look' };
const A_EDGE = BAND_EDGES[12]!; // A−
const B_EDGE = BAND_EDGES[9]!; // B−
const C_EDGE = BAND_EDGES[6]!; // C−

export type TalentStart = 'stock' | 'road' | 'sandbox' | 'sandbox-pool' | 'mixed' | 'mixed-pool';
export type TalentWhen = 'takeover' | 'y1' | 'y3' | 'y5';

/** One roster (or pool) at one moment. */
export interface TalentRow {
  seed: number; start: TalentStart; when: TalentWhen; wrestlers: number;
  /** Current grades (three per wrestler) in the C range, B range and A range. */
  cGrades: number; bGrades: number; aGrades: number;
  /** A-range current grades by skill. */
  aRing: number; aTalk: number; aLook: number;
  best: number; bestSkill: string;
  /** A-range ceilings (three per wrestler). */
  aCeilings: number;
  /** The owner's estimates at the takeover: A-range estimates and the best (NaN where the office has none). */
  estA: number; estBest: number;
}

/** A run of consecutive weeks one wrestler's grade spent in the A range, in a long run. */
export interface EliteSpell { seed: number; start: TalentStart; skill: Skill; weeks: number; censored: boolean }

export interface StarsTally { loop: number[]; tentpoleNights: number; tentpole5: number }

export interface PromoFixture {
  seed: number; pair: string;
  /** The feud's heat exponent after the week: no promo, and a promo by a speaker at Talk 50 and at Talk 95. */
  none50: number; avg: number; none95: number; ace: number;
}

export interface DrawFixture {
  seed: number; who: string;
  /** Attendance over the week's shows that none of the three versions sold out, and their capacity. */
  base: number; look: number; proven: number; capacity: number;
  /** Shows sold out in each version, of all the week's shows. */
  shows: number; soldBase: number; soldLook: number; soldProven: number;
}

const clone = <T>(x: T): T => structuredClone(x);
const idOf = (seed: number, c: Constants) => ({ seed, scenarioId: STANDARD_SCENARIO, engineVersion: ENGINE_VERSION, rulesetVersion: RULESET_VERSION, constantsHash: constantsHash(c) });

function rowOf(seed: number, start: TalentStart, when: TalentWhen, ws: readonly WrestlerState[], est: Array<Record<Skill, number>> | null): TalentRow {
  const row: TalentRow = { seed, start, when, wrestlers: ws.length, cGrades: 0, bGrades: 0, aGrades: 0, aRing: 0, aTalk: 0, aLook: 0, best: 0, bestSkill: '', aCeilings: 0, estA: NaN, estBest: NaN };
  for (const x of ws) for (const s of SKILLS) {
    const g = x.grades[s];
    if (g.value >= A_EDGE) { row.aGrades++; row[s === 'physicality' ? 'aRing' : s === 'storytelling' ? 'aTalk' : 'aLook']++; }
    else if (g.value >= B_EDGE) row.bGrades++;
    else if (g.value >= C_EDGE) row.cGrades++;
    if (g.ceiling >= A_EDGE) row.aCeilings++;
    if (g.value > row.best) { row.best = Math.round(g.value * 10) / 10; row.bestSkill = SKILL_NAME[s]; }
  }
  if (est) {
    row.estA = est.reduce((a, e) => a + SKILLS.filter((s) => e[s] >= A_EDGE).length, 0);
    row.estBest = Math.round(Math.max(0, ...est.flatMap((e) => SKILLS.map((s) => e[s]))) * 10) / 10;
  }
  return row;
}

const rosterOf = (w: World): WrestlerState[] => (w.promotion?.roster ?? []).map((id) => w.wrestlers[id]!).filter(Boolean);

/** The owner's estimates of his roster at the takeover, from the office's first decision. */
function ownerEstimates(w: World, c: Constants): Array<Record<Skill, number>> | null {
  const s = stepWeek(w, c, {});
  if (s.kind !== 'decision' || s.decision.kind !== 'owner') return null;
  return s.decision.view.roster.map((r) => ({ physicality: r.est.physicality, storytelling: r.est.storytelling, persona: r.est.persona }));
}

/** Play a world for `years` with the AI office, recording checkpoints, elite spells and stars. */
function playLong(seed: number, start: TalentStart, w0: World, years: number, c: Constants, rows: TalentRow[], spells: EliteSpell[], stars: StarsTally): World {
  let w = w0;
  const open = new Map<string, number>(); // `${id}|${skill}` → weeks so far
  const close = (key: string, censored: boolean) => {
    const n = open.get(key)!;
    open.delete(key);
    spells.push({ seed, start, skill: key.split('|')[1] as Skill, weeks: n, censored });
  };
  for (let i = 0; i < 52 * years && w.status === 'running'; i++) {
    const r = tick(w, { constants: c, hooks: DEFAULT_HOOKS });
    w = r.world;
    for (const e of r.events) if (e.type === 'match_result') {
      const p = e.payload as { cardKind?: string; starsRaw?: number | null; starsDisplay?: number | null };
      if (p.cardKind === 'loop' && typeof p.starsRaw === 'number') stars.loop.push(p.starsRaw);
    }
    const tent = r.events.filter((e) => e.type === 'match_result' && (e.payload as { cardKind?: string }).cardKind === 'tentpole');
    if (tent.length) { stars.tentpoleNights++; if (tent.some((e) => ((e.payload as { starsDisplay?: number | null }).starsDisplay ?? 0) >= 5)) stars.tentpole5++; }
    const now = new Set<string>();
    for (const x of rosterOf(w)) for (const s of SKILLS) if (x.grades[s].value >= A_EDGE) { const k = `${x.id}|${s}`; now.add(k); open.set(k, (open.get(k) ?? 0) + 1); }
    for (const k of [...open.keys()]) if (!now.has(k)) close(k, false);
    if ((i + 1) % 52 === 0 && [1, 3, 5].includes((i + 1) / 52)) rows.push(rowOf(seed, start, `y${(i + 1) / 52}` as TalentWhen, rosterOf(w), null));
  }
  for (const k of [...open.keys()]) close(k, true);
  return w;
}

/** Replace the loop card's promos with one: `a` on the microphone at `b`, or none. Skipped (null) if they aren't both on the loop card. */
function promoHooks(a: string, b: string, on: boolean, seen: { both: boolean }): SimHooks {
  return {
    ...DEFAULT_HOOKS,
    bookCards: (input) => {
      const cards = DEFAULT_HOOKS.bookCards(input);
      const names = new Set(cards.loop.matches.flatMap((m) => m.wrestlers));
      seen.both = names.has(a) && names.has(b);
      return { ...cards, loop: { ...cards.loop, segments: on && seen.both ? [{ id: `${cards.loop.id}-S1`, wrestlerId: a, targetId: b }] : [] } };
    },
  };
}

function withTalk(w: World, id: string, v: number): World {
  const x = clone(w);
  const ws = x.wrestlers[id] as { grades: Record<Skill, { value: number; floor: number; ceiling: number }> };
  ws.grades.storytelling = { ...ws.grades.storytelling, value: v, ceiling: Math.max(ws.grades.storytelling.ceiling, v) };
  return x;
}

/** The promo fixture: the hottest running feud after `weeks` AI weeks, both on the loop card, replayed four ways. */
function promoFixture(seed: number, w0: World, c: Constants): PromoFixture | null {
  const roster = new Set(w0.promotion?.roster ?? []);
  const feuds = w0.relationships.filter((r) => r.heat && r.program && roster.has(r.a) && roster.has(r.b) && w0.wrestlers[r.a]?.status === 'active' && w0.wrestlers[r.b]?.status === 'active')
    .sort((x, y) => heatValue(y.heat!.base, y.heat!.exponent) - heatValue(x.heat!.base, x.heat!.exponent));
  for (const f of feuds.slice(0, 4)) {
    const run = (talk: number, on: boolean): number | null => {
      const seen = { both: false };
      const r = tick(withTalk(w0, f.a, talk), { constants: c, hooks: promoHooks(f.a, f.b, on, seen) });
      if (!seen.both) return null;
      return r.world.relationships.find((x) => x.key === f.key)?.heat?.exponent ?? null;
    };
    const none50 = run(50, false), avg = run(50, true), none95 = run(95, false), ace = run(95, true);
    if (none50 === null || avg === null || none95 === null || ace === null) continue;
    return { seed, pair: pairKey(f.a, f.b), none50, avg, none95, ace };
  }
  return null;
}

/** The draw fixture: a median-Star-Power wrestler as he is, with Look 95, and with Look 95 and a proven name's standing. */
function drawFixture(seed: number, w0: World, c: Constants): DrawFixture | null {
  const ros = rosterOf(w0).filter((x) => x.status === 'active').sort((a, b) => a.starPower - b.starPower || (a.id < b.id ? -1 : 1));
  if (ros.length < 4) return null;
  const who = ros[Math.floor(ros.length / 2)]!.id, top = ros.at(-1)!.starPower;
  const week = (w: World) => tick(w, { constants: c, hooks: DEFAULT_HOOKS }).events.filter((e) => e.type === 'show').map((e) => e.payload as { attendance: number; capacity: number });
  const set = (look: number, sp: number | null) => {
    const x = clone(w0);
    const ws = x.wrestlers[who] as { grades: Record<Skill, { value: number; floor: number; ceiling: number }>; starPower: number };
    ws.grades.persona = { ...ws.grades.persona, value: look, ceiling: Math.max(ws.grades.persona.ceiling, look) };
    if (sp !== null) ws.starPower = sp;
    return x;
  };
  const v = [week(w0), week(set(95, null)), week(set(95, top * 1.5))];
  if (v.some((x) => x.length !== v[0]!.length)) return null;
  const room = v[0]!.map((_, k) => k).filter((k) => v.every((x) => x[k]!.attendance < x[k]!.capacity));
  const att = (x: typeof v[number]) => room.reduce((a, k) => a + x[k]!.attendance, 0);
  const sold = (x: typeof v[number]) => x.filter((s) => s.attendance >= s.capacity).length;
  return { seed, who, base: att(v[0]!), look: att(v[1]!), proven: att(v[2]!), capacity: room.reduce((a, k) => a + v[0]![k]!.capacity, 0), shows: v[0]!.length, soldBase: sold(v[0]!), soldLook: sold(v[1]!), soldProven: sold(v[2]!) };
}

/** One week Road's touring giant worked, replayed without his record on the same cards (D164 step 5). */
export interface AttractionFixture {
  seed: number; week: number;
  /** His cards' shows that neither version sold out: attendance with and without the record, and their capacity. */
  shows: number; withRecord: number; without: number; capacity: number;
  /** His cards' shows in all, those where his bout was among the three advertised, and sellouts with the record. */
  allShows: number; advertised: number; sold: number;
  /** The shows with room where he was advertised: attendance with and without the record. */
  advShows: number; advWith: number; advWithout: number;
}

/** The attraction fixture: Road to December's touring giant, each week he works, with and without his record. */
function attractionFixture(seed: number, c: Constants): AttractionFixture[] {
  const road = startRoadToDecember(idOf(seed, c), c);
  const g = road.scenario.attraction;
  if (!g) return [];
  const out: AttractionFixture[] = [];
  let w = road.world;
  while (w.week < road.scenario.endWeek && w.status === 'running') {
    let cards: ReturnType<SimHooks['bookCards']> | undefined;
    const capture: SimHooks = { ...DEFAULT_HOOKS, bookCards: (input) => (cards = DEFAULT_HOOKS.bookCards(input)) };
    const r = tick(w, { constants: c, hooks: capture });
    const his = new Set([cards!.loop, cards!.big].filter((x) => x?.matches.some((m) => m.wrestlers.includes(g))).map((x) => x!.id));
    if (his.size) {
      const bare = clone(w);
      delete (bare.wrestlers[g] as { attraction?: unknown }).attraction;
      const plain = tick(bare, { constants: c, hooks: { ...DEFAULT_HOOKS, bookCards: () => cards! } }).events.filter((e) => e.type === 'show');
      const lifted = r.events.filter((e) => e.type === 'show');
      type Show = { cardId: string; attendance: number; capacity: number; appeal: number };
      const pairs = lifted.map((e, k) => [e.payload as Show, plain[k]!.payload as Show] as const).filter(([a]) => his.has(a.cardId));
      const room = pairs.filter(([a, b]) => a.attendance < a.capacity && b.attendance < b.capacity);
      const adv = room.filter(([a, b]) => a.appeal > b.appeal);
      out.push({
        seed, week: w.week + 1, shows: room.length, withRecord: room.reduce((t, [a]) => t + a.attendance, 0), without: room.reduce((t, [, b]) => t + b.attendance, 0),
        capacity: room.reduce((t, [a]) => t + a.capacity, 0), allShows: pairs.length, advertised: pairs.filter(([a, b]) => a.appeal > b.appeal).length, sold: pairs.filter(([a]) => a.attendance >= a.capacity).length,
        advShows: adv.length, advWith: adv.reduce((t, [a]) => t + a.attendance, 0), advWithout: adv.reduce((t, [, b]) => t + b.attendance, 0),
      });
    }
    w = r.world;
  }
  return out;
}

export interface TalentSeed { rows: TalentRow[]; spells: EliteSpell[]; stars: Record<'stock' | 'sandbox', StarsTally>; promo: PromoFixture | null; draw: DrawFixture | null; attraction: AttractionFixture[] }

export function talentSeed(seed: number, years: number, c: Constants): TalentSeed {
  const id = idOf(seed, c);
  const rows: TalentRow[] = [], spells: EliteSpell[] = [];
  const stars = { stock: { loop: [], tentpoleNights: 0, tentpole5: 0 } as StarsTally, sandbox: { loop: [], tentpoleNights: 0, tentpole5: 0 } as StarsTally };
  const stock = generateWorld(id, c);
  rows.push(rowOf(seed, 'stock', 'takeover', rosterOf(stock), ownerEstimates(stock, c)));
  const road = startRoadToDecember(id, c).world;
  rows.push(rowOf(seed, 'road', 'takeover', rosterOf(road), ownerEstimates(road, c)));
  const pool = generateDraftPool(id, c), picks = officeDraft(pool, 'booker');
  rows.push(rowOf(seed, 'sandbox-pool', 'takeover', pool.candidates.map((x) => pool.wrestlers[x.id]!), null));
  const sandbox = createDraftWorld(pool, picks, c, { title: true });
  rows.push(rowOf(seed, 'sandbox', 'takeover', rosterOf(sandbox), ownerEstimates(sandbox, c)));
  const mixed = generateDraftPool(id, c, { recipe: 3 });
  rows.push(rowOf(seed, 'mixed-pool', 'takeover', mixed.candidates.map((x) => mixed.wrestlers[x.id]!), null));
  const mixedWorld = createDraftWorld(mixed, officeDraft(mixed, 'booker'), c, { title: true });
  rows.push(rowOf(seed, 'mixed', 'takeover', rosterOf(mixedWorld), ownerEstimates(mixedWorld, c)));
  let promo: PromoFixture | null = null, draw: DrawFixture | null = null, attraction: AttractionFixture[] = [];
  if (years > 0) {
    // The fixtures run on the stock world after 20 AI weeks, partway through its first feuds.
    let w20 = stock;
    for (let i = 0; i < 20 && w20.status === 'running'; i++) w20 = tick(w20, { constants: c, hooks: DEFAULT_HOOKS }).world;
    if (w20.status === 'running') { promo = promoFixture(seed, w20, c); draw = drawFixture(seed, w20, c); }
    attraction = attractionFixture(seed, c);
    playLong(seed, 'stock', stock, years, c, rows, spells, stars.stock);
    playLong(seed, 'sandbox', sandbox, years, c, rows, spells, stars.sandbox);
  }
  return { rows, spells, stars, promo, draw, attraction };
}

const median = (xs: readonly number[]): number => { if (!xs.length) return NaN; const s = [...xs].sort((a, b) => a - b); const m = s.length >> 1; return s.length % 2 ? s[m]! : (s[m - 1]! + s[m]!) / 2; };
const fmt = (n: number, d = 0): string => (Number.isFinite(n) ? n.toLocaleString('en-US', { maximumFractionDigits: d, minimumFractionDigits: d }) : '—');
const pct = (n: number): string => (Number.isFinite(n) ? `${(n * 100).toFixed(1)}%` : '—');

const START_NAME: Record<TalentStart, string> = {
  stock: 'Stock territory', road: 'Road to December', sandbox: 'Standard sandbox, booker\'s draft', 'sandbox-pool': 'Standard sandbox, whole pool',
  mixed: 'Mixed sandbox, booker\'s draft', 'mixed-pool': 'Mixed sandbox, whole pool',
};

export function renderTalentReport(all: readonly TalentSeed[], seeds: readonly number[], years: number): string {
  const rows = all.flatMap((s) => s.rows), spells = all.flatMap((s) => s.spells);
  const L: string[] = [];
  L.push('# Talent report (D164 step 1)', '', `Engine ${ENGINE_VERSION}. Seeds ${seeds[0]}–${seeds.at(-1)} (${seeds.length}); long runs ${years} year${years === 1 ? '' : 's'}, the AI office playing. Grades are Ring (Physicality), Talk (Storytelling) and Look (Persona); A− starts at ${fmt(A_EDGE, 2)}.`, '');
  L.push('## Opening rosters', '', 'Current grades, three per wrestler. The owner\'s estimates are his office\'s read at the takeover.', '',
    '| Start | Wrestlers | C range | B range | A range (Ring · Talk · Look) | Starts with any A | Best grade | A-range ceilings | Owner\'s A-range estimates | Owner\'s best estimate |', '|---|---|---|---|---|---|---|---|---|---|');
  for (const start of ['stock', 'road', 'sandbox-pool', 'sandbox', 'mixed-pool', 'mixed'] as const) {
    const rs = rows.filter((r) => r.start === start && r.when === 'takeover');
    if (!rs.length) continue;
    const g = rs.reduce((a, r) => a + 3 * r.wrestlers, 0), sum = (k: keyof TalentRow) => rs.reduce((a, r) => a + (r[k] as number), 0);
    const best = Math.max(...rs.map((r) => r.best)), bestRow = rs.find((r) => r.best === best)!;
    const est = rs.filter((r) => Number.isFinite(r.estBest));
    L.push(`| ${START_NAME[start]} | ${fmt(sum('wrestlers'))} | ${pct(sum('cGrades') / g)} | ${pct(sum('bGrades') / g)} | ${sum('aGrades')} (${sum('aRing')} · ${sum('aTalk')} · ${sum('aLook')}) | ${rs.filter((r) => r.aGrades > 0).length} of ${rs.length} | ${fmt(best, 1)} (${bestRow.bestSkill}) | ${sum('aCeilings')} | ${est.length ? sum('estA') : '—'} | ${est.length ? fmt(Math.max(...est.map((r) => r.estBest)), 1) : '—'} |`);
  }
  L.push('');
  if (years > 0) {
    L.push('## The long runs', '', 'A-range current grades on the roster at the end of each year, and the runs that had any.', '',
      '| Start | Year | Runs | A-range grades (Ring · Talk · Look) | Runs with any | Best grade |', '|---|---|---|---|---|---|');
    for (const start of ['stock', 'sandbox'] as const) for (const when of ['y1', 'y3', 'y5'] as const) {
      const rs = rows.filter((r) => r.start === start && r.when === when);
      if (!rs.length) continue;
      const sum = (k: keyof TalentRow) => rs.reduce((a, r) => a + (r[k] as number), 0);
      const best = Math.max(...rs.map((r) => r.best)), bestRow = rs.find((r) => r.best === best)!;
      L.push(`| ${START_NAME[start]} | ${when.slice(1)} | ${rs.length} | ${sum('aGrades')} (${sum('aRing')} · ${sum('aTalk')} · ${sum('aLook')}) | ${rs.filter((r) => r.aGrades > 0).length} | ${fmt(best, 1)} (${bestRow.bestSkill}) |`);
    }
    L.push('', '### How long a grade stays in the A range', '', 'Every run of consecutive weeks a roster wrestler\'s grade spent at A− or better; a spell still running when the run ended (or he left) is counted as it stood.', '',
      '| Start | Skill | Spells | Median weeks | Longest | 52 weeks or more |', '|---|---|---|---|---|---|');
    for (const start of ['stock', 'sandbox'] as const) for (const skill of SKILLS) {
      const ss = spells.filter((s) => s.start === start && s.skill === skill);
      L.push(`| ${START_NAME[start]} | ${SKILL_NAME[skill]} | ${ss.length} | ${ss.length ? fmt(median(ss.map((s) => s.weeks))) : '—'} | ${ss.length ? Math.max(...ss.map((s) => s.weeks)) : '—'} | ${ss.filter((s) => s.weeks >= 52).length} |`);
    }
    L.push('', '### Stars (calibration check)', '', '| Start | Loop matches | Median loop stars | Loop matches at 4★ or more | Tentpole nights | With a 5★ match |', '|---|---|---|---|---|---|');
    for (const start of ['stock', 'sandbox'] as const) {
      const t = { loop: all.flatMap((s) => s.stars[start].loop), nights: all.reduce((a, s) => a + s.stars[start].tentpoleNights, 0), five: all.reduce((a, s) => a + s.stars[start].tentpole5, 0) };
      L.push(`| ${START_NAME[start]} | ${fmt(t.loop.length)} | ${fmt(median(t.loop), 2)}★ | ${pct(t.loop.filter((x) => x >= 4).length / t.loop.length)} | ${t.nights} | ${pct(t.five / t.nights)} |`);
    }
    L.push('', 'The packaged calibration (`docs/CALIBRATION-REPORT.md`) is the reference for these targets; this is a quick check on the same rules.', '');
    const promos = all.map((s) => s.promo).filter((p): p is PromoFixture => p !== null);
    L.push('## The promo fixture', '', 'A running feud after 20 stock weeks, replayed four ways on the same draws. The promo\'s lift is the feud\'s heat exponent after the week with the promo, less the week without it, with the speaker\'s Talk set to 50 and to 95; his own matches move both sides alike, so they cancel.', '',
      '| Fixtures | Median lift, Talk 50 | Median lift, Talk 95 | Talk 95 ÷ Talk 50 (median of fixtures) |', '|---|---|---|---|');
    const lifts = promos.map((p) => ({ avg: p.avg - p.none50, ace: p.ace - p.none95 }));
    L.push(`| ${promos.length} | ${fmt(median(lifts.map((x) => x.avg)), 4)} | ${fmt(median(lifts.map((x) => x.ace)), 4)} | ${fmt(median(lifts.filter((x) => x.avg > 0).map((x) => x.ace / x.avg)), 3)}× |`, '');
    const draws = all.map((s) => s.draw).filter((d): d is DrawFixture => d !== null);
    const room = draws.filter((d) => d.base > 0);
  const ch = (k: 'look' | 'proven') => median(room.map((d) => d[k] / d.base - 1));
    L.push('## The draw fixture', '', 'One median-Star-Power wrestler after 20 stock weeks, one week replayed three ways on the same draws: as he is, with Look 95, and with Look 95 and Star Power 1.5× the roster\'s best (a proven name). The booker books each version as he sees it. Attendance is compared over the shows none of the three sold out, so a full building doesn\'t hide the effect.', '',
      '| Fixtures | Shows with room (of all) | Their capacity (median) | Their attendance (median) | Look 95: change | Look 95 and proven: change | Sellouts: as he is · Look 95 · proven |', '|---|---|---|---|---|---|---|');
    L.push(`| ${draws.length} | ${room.length ? fmt(draws.reduce((a, d) => a + d.shows - Math.max(d.soldBase, d.soldLook, d.soldProven), 0)) : 0} (${fmt(draws.reduce((a, d) => a + d.shows, 0))}) | ${fmt(median(room.map((d) => d.capacity)))} | ${fmt(median(room.map((d) => d.base)))} | ${pct(ch('look'))} | ${pct(ch('proven'))} | ${draws.reduce((a, d) => a + d.soldBase, 0)} · ${draws.reduce((a, d) => a + d.soldLook, 0)} · ${draws.reduce((a, d) => a + d.soldProven, 0)} |`, '');
    const att = all.flatMap((s) => s.attraction);
    const seen = att.filter((a) => a.without > 0);
    const sum = (k: keyof AttractionFixture) => att.reduce((t, a) => t + (a[k] as number), 0);
    L.push('## The attraction fixture', '', `Road to December's touring giant (opening 3), each week he works, replayed on the same cards and draws without his record (ATTRACTION_APPEAL ${ATTRACTION_APPEAL}). Attendance is compared over his cards' shows that neither version sold out. The designer's target is about +10% on the house where he's advertised.`, '',
      '| Weeks he worked | His shows (with room) | Advertised (with room) | Attendance without · with | Change: all his shows | Change: where he\'s advertised | Change: median week | Sellouts with him |', '|---|---|---|---|---|---|---|---|');
    L.push(`| ${att.length} (${new Set(att.map((a) => a.seed)).size} seeds) | ${sum('allShows')} (${sum('shows')}) | ${sum('advertised')} (${sum('advShows')}) | ${fmt(sum('without'))} · ${fmt(sum('withRecord'))} | ${pct(sum('withRecord') / Math.max(1, sum('without')) - 1)} | ${pct(sum('advWith') / Math.max(1, sum('advWithout')) - 1)} | ${pct(median(seen.map((a) => a.withRecord / a.without - 1)))} | ${sum('sold')} |`, '');
  }
  return L.join('\n');
}

export function runTalentHarness(seeds: readonly number[], years: number, out: string): { report: string } {
  const c = loadPinnedConstants();
  const dir = ensureDir(out);
  const cols = ['seed', 'start', 'when', 'wrestlers', 'cGrades', 'bGrades', 'aGrades', 'aRing', 'aTalk', 'aLook', 'best', 'bestSkill', 'aCeilings', 'estA', 'estBest'] as const;
  const csv = new CsvWriter(dir, 'talent.csv', [...cols], `talent harness: one row per roster and moment; engine ${ENGINE_VERSION}`);
  const all: TalentSeed[] = [];
  for (const seed of seeds) {
    const s = talentSeed(seed, years, c);
    all.push(s);
    for (const r of s.rows) csv.row(r as unknown as Record<string, unknown>);
  }
  csv.close();
  const report = renderTalentReport(all, seeds, years);
  writeFileSync(join(dir, 'talent-report.md'), report);
  return { report };
}
