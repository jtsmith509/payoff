/**
 * `sim promos` (D211): the promo rules measured. Each seed is a new sandbox year (a new game's rules with the feud
 * rules, the office's draft, the booker booking every card), played under a promo policy, an owner's wrapper over the
 * booker's cards:
 *
 *   off      no promo rules (today's promos: the [segment] term);
 *   booker   his promos as booked (a feud's promo sells the match; at most one self push);
 *   match    every promo switched to selling the match, in its side's tone;
 *   self     every promo switched to a self push, in its side's tone;
 *   develop  one wrestler with no feud gets an off-side self push every loop week for DEVELOP_WEEKS weeks, then a turn;
 *            his new side's grade over the next DEVELOP_WEEKS weeks is read against the same seed turned cold.
 *
 * Read: the season's money (the promotion's cash, end less start), the feud money (big-show gates in a week with a
 * blowoff), the speakers' mean Star Power at the year's end, and the tentpole's 5★ rate.
 *
 *   pnpm sim promos --seeds 1-40 [--policy off|booker|match|self|develop] [--weeks 52] [--out out/promos]
 *
 * Writes promos.csv (a row per run) and promos-report.md.
 */
import { writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { constantsHash, type Constants } from '@payoff/constants';
import {
  DEFAULT_HOOKS, ENGINE_VERSION, HARBOR_STYLE, RULESET_VERSION, STANDARD_SCENARIO, cardMinutes, createDraftWorld, fitToShow, generateDraftPool,
  officeDraft, showMinutes, tick, withPromos, type PromoEffect, type SegmentBooking, type SimEvent, type SimHooks, type WeekCards, type World,
} from '@payoff/engine';
import { CsvWriter, ensureDir } from './outputs';

export type PromoPolicy = 'off' | 'booker' | 'match' | 'self' | 'develop';
export const PROMO_POLICIES: readonly PromoPolicy[] = ['off', 'booker', 'match', 'self', 'develop'];
/** The develop arm's weeks of off-side promos before the turn, and the weeks after it that are read. */
export const DEVELOP_WEEKS = 8;

export interface PromosRun {
  seed: number; policy: PromoPolicy; weeks: number;
  /** The promotion's cash at the end less at the start, in cents. */
  money: number;
  /** Big-show gates in weeks with a blowoff, in cents. */
  feudMoney: number;
  /** The mean Star Power, at the end, of the wrestlers who cut a promo this year. */
  speakerStarPower: number;
  /** Promos run under the rules (a promo_effect each), and of those the self pushes. */
  promos: number; selfPushes: number;
  tentpoles: number; tentpole5: number;
  /** The develop arm: his promos, and his new side's mean grade over the weeks after the turn, warm and cold. */
  developed?: { id: string; promos: number; newSide: number; coldNewSide: number };
}

const newGame = (seed: number, c: Constants, promos: boolean): World => {
  const id = { seed, scenarioId: STANDARD_SCENARIO, engineVersion: ENGINE_VERSION, rulesetVersion: RULESET_VERSION, constantsHash: constantsHash(c) };
  const pool = generateDraftPool(id, c);
  const w: World = { ...createDraftWorld(pool, officeDraft(pool, 'booker'), c, { title: true, economy: { version: 1 }, style: HARBOR_STYLE, premises: true, townMemory: true, styleFit: true, settledMemory: true, halls: true, admission: true, finishes: true }), feuds: { version: 1 } };
  return promos ? withPromos(w) : w;
};

const sideTone = (side: 'face' | 'heel'): 'over' | 'heat' => (side === 'face' ? 'over' : 'heat');

/** The booker's cards with every loop promo switched to one focus, in its side's tone. */
function switched(cards: WeekCards, focus: 'self' | 'match', side: (id: string) => 'face' | 'heel'): WeekCards {
  const sw = (s: SegmentBooking): SegmentBooking => ({ ...s, focus, tone: sideTone(side(s.wrestlerId)) });
  return { ...cards, loop: { ...cards.loop, ...(cards.loop.segments ? { segments: cards.loop.segments.map(sw) } : {}) } };
}

interface Played { w: World; events: SimEvent[]; startCash: number; weekly: Array<readonly SimEvent[]>; developed?: { id: string; promos: number; grades: number[] } }

/**
 * One year. `develop`: 'warm' gives the chosen wrestler his off-side promos and then the turn; 'cold' only the turn,
 * in the same week.
 */
function play(seed: number, policy: PromoPolicy, c: Constants, weeks: number, develop?: 'warm' | 'cold'): Played {
  let w = newGame(seed, c, policy !== 'off');
  const startCash = w.promotion!.cash;
  let dev: string | undefined;
  let devPromos = 0;
  let k = 0;
  const side = (id: string) => w.wrestlers[id]!.alignment;
  const here = (id: string) => (w.promotion?.roster ?? []).includes(id) && w.wrestlers[id]?.status === 'active';
  let turned = false;
  const hooks: SimHooks = {
    ...DEFAULT_HOOKS,
    // The turn, the week after his promos, if he's still with the promotion and active (else the run reads nothing).
    ownerDecisions: (i) => ({ ...DEFAULT_HOOKS.ownerDecisions(i), ...(develop && dev && k === DEVELOP_WEEKS && here(dev) ? { turns: [dev] } : {}) }),
    bookCards: (ctx) => {
      const cards = DEFAULT_HOOKS.bookCards(ctx);
      if (policy === 'match' || policy === 'self') return switched(cards, policy, side);
      if (!develop) return cards;
      // His man: active, with no feud, the median Star Power of those (the lower ID on a tie), picked in the first week.
      if (dev === undefined) {
        const feuding = new Set([...ctx.view.pairs.values()].filter((p) => p.program).flatMap((p) => [p.a, p.b]));
        const free = ctx.view.roster.filter((r) => !feuding.has(r.id) && !(ctx.view.feuding ?? []).includes(r.id)).sort((a, b) => a.starPower - b.starPower || (a.id < b.id ? -1 : 1));
        dev = free[Math.floor(free.length / 2)]?.id;
      }
      // A week he's out (injured, away) he cuts nothing.
      if (develop === 'cold' || dev === undefined || k >= DEVELOP_WEEKS || !ctx.view.roster.some((r) => r.id === dev)) return cards;
      const off = side(dev) === 'face' ? 'heat' : 'over';
      const segments: SegmentBooking[] = [...(cards.loop.segments ?? []).filter((s) => s.wrestlerId !== dev), { id: `${cards.loop.id}-DV`, wrestlerId: dev, focus: 'self', tone: off }];
      const matches = fitToShow(cards.loop.matches, segments.length, 'loop', c);
      if (cardMinutes({ matches, segments }, c) > showMinutes('loop', c)) return cards;
      devPromos++;
      return { ...cards, loop: { ...cards.loop, matches, segments } };
    },
  };
  const events: SimEvent[] = [];
  const weekly: Array<readonly SimEvent[]> = [];
  const grades: number[] = [];
  for (; k < weeks && w.status === 'running'; k++) {
    const r = tick(w, { constants: c, hooks });
    events.push(...r.events);
    weekly.push(r.events);
    w = r.world;
    if (dev && k === DEVELOP_WEEKS) turned = r.events.some((e) => e.type === 'turn' && e.payload.wrestlerId === dev);
    if (dev && turned && k >= DEVELOP_WEEKS && k < 2 * DEVELOP_WEEKS && w.wrestlers[dev]) { const x = w.wrestlers[dev]!; grades.push(x.grades[x.alignment].value); }
  }
  return { w, events, startCash, weekly, ...(dev ? { developed: { id: dev, promos: devPromos, grades } } : {}) };
}

const mean = (xs: readonly number[]) => xs.reduce((a, b) => a + b, 0) / Math.max(1, xs.length);

export function promosRun(seed: number, policy: PromoPolicy, c: Constants, weeks = 52): PromosRun {
  const p = play(seed, policy, c, weeks, policy === 'develop' ? 'warm' : undefined);
  const { w, events } = p;
  const effects = events.filter((e) => e.type === 'promo_effect').map((e) => e.payload as unknown as PromoEffect);
  const speakers = [...new Set(events.filter((e) => e.type === 'segment').map((e) => e.payload.wrestlerId as string))].filter((id) => w.wrestlers[id]);
  // Feud money: the big shows' gates in a week with a blowoff (a night's gate follows its show).
  let feudMoney = 0;
  for (const wk of p.weekly) {
    if (!wk.some((e) => e.type === 'blowoff')) continue;
    let kind = 'loop';
    for (const e of wk) {
      if (e.type === 'show') kind = e.payload.kind as string;
      else if (e.type === 'night_settled' && kind !== 'loop') feudMoney += e.payload.gate as number;
    }
  }
  const results = events.filter((e) => e.type === 'match_result' && e.participants.length === 2);
  const tentpoleIds = new Set(events.filter((e) => e.type === 'show' && e.payload.kind === 'tentpole').map((e) => e.payload.cardId as string));
  const tentpole5 = [...tentpoleIds].filter((id) => results.some((e) => e.payload.cardId === id && ((e.payload.starsDisplay as number | null) ?? 0) >= 5)).length;
  const run: PromosRun = {
    seed, policy, weeks: p.weekly.length,
    money: (w.promotion?.cash ?? 0) - p.startCash, feudMoney,
    speakerStarPower: mean(speakers.map((id) => w.wrestlers[id]!.starPower)),
    promos: effects.length, selfPushes: effects.filter((e) => e.focus === 'self').length,
    tentpoles: tentpoleIds.size, tentpole5,
  };
  if (policy !== 'develop' || !p.developed?.grades.length) return run;
  const cold = play(seed, 'develop', c, weeks, 'cold');
  if (!cold.developed?.grades.length) return run;
  return { ...run, developed: { id: p.developed.id, promos: p.developed.promos, newSide: mean(p.developed.grades), coldNewSide: mean(cold.developed?.grades ?? []) } };
}

export const PROMOS_COLUMNS = ['seed', 'policy', 'weeks', 'money', 'feudMoney', 'speakerStarPower', 'promos', 'selfPushes', 'tentpoles', 'tentpole5', 'devId', 'devPromos', 'devNewSide', 'devColdNewSide'] as const;

export function runPromosHarness(seeds: readonly number[], out: string, c: Constants, opts: { policies?: readonly PromoPolicy[]; weeks?: number } = {}): { report: string; runs: PromosRun[] } {
  ensureDir(out);
  const csv = new CsvWriter(out, 'promos.csv', PROMOS_COLUMNS, `promos: one row per run; seeds ${seeds.length}; engine ${ENGINE_VERSION}`);
  const runs: PromosRun[] = [];
  for (const s of seeds) for (const pol of opts.policies ?? PROMO_POLICIES) {
    const r = promosRun(s, pol, c, opts.weeks ?? 52);
    runs.push(r);
    const { developed: d, ...row } = r;
    csv.row({ ...row, devId: d?.id ?? '', devPromos: d?.promos ?? '', devNewSide: d?.newSide ?? '', devColdNewSide: d?.coldNewSide ?? '' });
  }
  csv.close();
  const report = promosReport(runs, seeds);
  writeFileSync(join(out, 'promos-report.md'), report);
  return { report, runs };
}

/** The report: a row per policy, then the four targets with their measures. */
export function promosReport(runs: readonly PromosRun[], seeds: readonly number[]): string {
  const of = (p: PromoPolicy) => runs.filter((r) => r.policy === p);
  const m = (rs: readonly PromosRun[], k: keyof PromosRun) => mean(rs.map((r) => r[k] as number));
  const sd = (rs: readonly PromosRun[], k: keyof PromosRun) => { const x = m(rs, k); return Math.sqrt(mean(rs.map((r) => ((r[k] as number) - x) ** 2))); };
  const $ = (cents: number) => `$${Math.round(cents / 100).toLocaleString('en-US')}`;
  const t5 = (rs: readonly PromosRun[]) => rs.reduce((a, r) => a + r.tentpole5, 0) / Math.max(1, rs.reduce((a, r) => a + r.tentpoles, 0));
  const pct = (x: number) => `${(100 * x).toFixed(0)}%`;
  const out = [`# Promos harness (D211)`, '', `Engine ${ENGINE_VERSION}; ${seeds.length} seeds, a new game's year each (the feud rules on).`, '',
    '| Policy | Season money | Feud money | Speakers\' Star Power | Promos | Self pushes | Tentpoles with a 5★ match |', '|---|---|---|---|---|---|---|'];
  for (const p of PROMO_POLICIES) {
    const rs = of(p);
    if (!rs.length) continue;
    out.push(`| ${p} | ${$(m(rs, 'money'))} | ${$(m(rs, 'feudMoney'))} | ${m(rs, 'speakerStarPower').toFixed(1)} | ${m(rs, 'promos').toFixed(0)} | ${m(rs, 'selfPushes').toFixed(0)} | ${pct(t5(rs))} (${rs.reduce((a, r) => a + r.tentpole5, 0)}/${rs.reduce((a, r) => a + r.tentpoles, 0)}) |`);
  }
  out.push('');
  const b = of('booker'), o = of('off'), ma = of('match'), se = of('self'), dv = of('develop').filter((r) => r.developed);
  const verdict = (ok: boolean) => (ok ? 'holds' : 'misses');
  const sign = (x: number) => (x >= 0 ? '+' : '');
  // Run-to-run swing: the standard error of the paired difference in season money, × 2.
  const paired = (a: readonly PromosRun[], z: readonly PromosRun[], k: keyof PromosRun) => a.flatMap((r) => { const q = z.find((x) => x.seed === r.seed); return q ? [(r[k] as number) - (q[k] as number)] : []; });
  const swing = (d: readonly number[]) => { const x = mean(d); return 2 * Math.sqrt(mean(d.map((v) => (v - x) ** 2)) / Math.max(1, d.length)); };
  out.push('## Targets', '');
  if (b.length && ma.length && se.length) {
    const dm = paired(ma, b, 'money'), ds = paired(se, b, 'money');
    out.push(`- Neither one focus beats the booker's mix on season money: match ${$(mean(dm))} (±${$(swing(dm))}), self ${$(mean(ds))} (±${$(swing(ds))}) against booker, paired by seed. ${verdict(mean(dm) <= swing(dm) && mean(ds) <= swing(ds))}.`);
  }
  if (se.length && ma.length) {
    const dsp = paired(se, ma, 'speakerStarPower'), dfm = paired(se, ma, 'feudMoney');
    out.push(`- Self pushes win the speakers' Star Power and lose feud money, against always-match paired by seed: Star Power ${m(se, 'speakerStarPower').toFixed(1)} vs ${m(ma, 'speakerStarPower').toFixed(1)} (${sign(mean(dsp))}${mean(dsp).toFixed(1)} ±${swing(dsp).toFixed(1)}); feud money ${$(m(se, 'feudMoney'))} vs ${$(m(ma, 'feudMoney'))} (${$(mean(dfm))} ±${$(swing(dfm))}). ${verdict(mean(dsp) > swing(dsp) && mean(dfm) < -swing(dfm))}.`);
  }
  if (dv.length) {
    const warm = mean(dv.map((r) => r.developed!.newSide)), cold = mean(dv.map((r) => r.developed!.coldNewSide));
    const dd = dv.map((r) => r.developed!.newSide - r.developed!.coldNewSide);
    out.push(`- Developing before the turn clearly beats a cold turn on the new side's grade over the ${DEVELOP_WEEKS} weeks after it (the turn's draw follows that grade): ${warm.toFixed(1)} vs ${cold.toFixed(1)}, ${sign(mean(dd))}${mean(dd).toFixed(1)} ±${swing(dd).toFixed(1)} paired by seed (${dv.length} runs, ${mean(dv.map((r) => r.developed!.promos)).toFixed(1)} promos each). ${verdict(mean(dd) > swing(dd))}.`);
  }
  if (b.length && o.length) {
    const d = paired(b, o, 'money');
    out.push(`- The booker's promos under the rules stay close to today's on season money, within a tenth of one season's spread (the binding check is the 30-year calibration, below): ${$(mean(d))} (±${$(swing(d))}) against no rules, paired by seed; a tenth of a run's s.d. is ${$(sd(o, 'money') / 10)}. ${verdict(Math.abs(mean(d)) <= sd(o, 'money') / 10)}. Tentpole 5★: booker ${pct(t5(b))}, off ${pct(t5(o))} (a first year's tentpoles aren't elite: the 30-year calibration holds the 10–25% target).`);
  }
  return out.join('\n') + '\n';
}
