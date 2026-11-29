/**
 * Cross-seed aggregation for the calibration report (Formula Spec §11.2, brief
 * §7a). Every metric carries its target, the measured value, its counts and
 * denominators, and a status: meets, misses, reported (no numeric target) or
 * unavailable (with the reason). Pure.
 *
 * Definitions: pass bands [override O79], career cohorts [override O80], heat
 * readings [override O81], elite and concentrated shows [override O82].
 */
import { AGING_SCHEDULE, type AgingResult } from './aging';
import { calendarWeek, eventWeeks } from '@payoff/engine';
import { loadPinnedConstants } from '@payoff/constants';

/** The calendar's build window only depends on TENTPOLE_BUILD_MONTHS; the shipped value fixes the commitment week. */
const PINNED_FOR_CALENDAR = loadPinnedConstants();
import { DB_BANDS, type Career, type SeedObservations } from './collect';

export type Status = 'meets' | 'misses' | 'reported' | 'unavailable';

export interface Metric {
  readonly id: string;
  readonly title: string;
  readonly target: string;
  readonly measured: string;
  /** Counts and denominators, in words. */
  readonly basis: string;
  readonly status: Status;
  /** Why it's unavailable, or how it was measured. */
  readonly note?: string;
  /** Numbers for the diagnosis and for machine reading. */
  readonly values: Readonly<Record<string, number | null>>;
  /** For a banded target: which value is compared with which bounds, so the diagnosis can say which side a miss is on. */
  readonly bounds?: { readonly key: string; readonly lo: number; readonly hi: number | null }; // hi null: no upper limit (JSON can't hold Infinity)
}

const sum = (xs: readonly number[]) => xs.reduce((a, b) => a + b, 0);
const quantile = (xs: readonly number[], p: number) => { const s = [...xs].sort((a, b) => a - b); return s.length ? s[Math.min(s.length - 1, Math.floor(p * (s.length - 1)))]! : NaN; };
const pc = (x: number, d = 1) => `${(x * 100).toFixed(d)}%`;
const f = (x: number | null, d = 2) => (x === null || Number.isNaN(x) ? 'n/a' : x.toFixed(d));
const within = (x: number, lo: number, hi: number): Status => (x >= lo && x <= hi ? 'meets' : 'misses');

/** How many seeds a year count as elite: the top tenth, at least one. */
export function eliteCount(seeds: number): number {
  return Math.max(1, Math.round(seeds / 10));
}

/** Kaplan–Meier survival from (time, event) pairs; event false = censored. Returns the time S first falls to ≤ q (or null). */
export function kaplanMeierQuantile(obs: ReadonlyArray<{ t: number; event: boolean }>, q: number): number | null {
  const s = [...obs].sort((a, b) => a.t - b.t || Number(b.event) - Number(a.event));
  let atRisk = s.length, surv = 1, i = 0;
  while (i < s.length) {
    const t = s[i]!.t;
    let d = 0, n = 0;
    while (i < s.length && s[i]!.t === t) { if (s[i]!.event) d++; n++; i++; }
    if (d > 0) { surv *= 1 - d / atRisk; if (surv <= q + 1e-12) return t; }
    atRisk -= n;
  }
  return null;
}

/**
 * Cumulative incidence of one kind of exit by time `horizon`, with every other exit a competing outcome
 * (Aalen–Johansen): Σ over exit times t ≤ horizon of S(t−) × (exits of this kind at t) / (at risk at t).
 * `obs[k].event` marks any exit; `kind[k]` marks an exit of the kind being counted.
 */
export function cumulativeIncidence(obs: ReadonlyArray<{ t: number; event: boolean }>, kind: readonly boolean[], horizon: number): number {
  const s = obs.map((o, k) => ({ ...o, kind: kind[k]! })).sort((a, b) => a.t - b.t || Number(b.event) - Number(a.event));
  let atRisk = s.length, surv = 1, cif = 0, i = 0;
  while (i < s.length && s[i]!.t <= horizon) {
    const t = s[i]!.t;
    let d = 0, dk = 0, n = 0;
    while (i < s.length && s[i]!.t === t) { if (s[i]!.event) { d++; if (s[i]!.kind) dk++; } n++; i++; }
    if (atRisk > 0) { cif += surv * dk / atRisk; surv *= 1 - d / atRisk; }
    atRisk -= n;
  }
  return cif;
}

export interface Aggregate {
  readonly seeds: number;
  readonly territoryYears: number;
  readonly metrics: Metric[];
  /** Supporting series for the diagnosis. */
  readonly evidence: Readonly<Record<string, unknown>>;
}

export function aggregate(all: readonly SeedObservations[], fixedPrice: readonly SeedObservations[] = [], aging?: AgingResult): Aggregate {
  const runs = all;
  const ty = sum(runs.map((r) => r.weeksRun)) / 52;
  const m: Metric[] = [];

  // ---- star distribution (ordinary loop cards) ----
  const hist = new Array<number>(21).fill(0);
  for (const r of runs) r.loopStarsHist.forEach((v, i) => (hist[i] = hist[i]! + v));
  const nLoop = sum(hist);
  let acc = 0, med = NaN;
  for (let i = 0; i < 21; i++) { acc += hist[i]!; if (acc >= nLoop / 2) { med = i / 4; break; } }
  const ge4 = sum(hist.slice(16));
  m.push({ id: 'stars_median', title: 'Star distribution: median (ordinary cards)', target: '1.5–2.5★', measured: `${f(med)}★`, basis: `${nLoop} completed loop matches`, status: nLoop ? within(med, 1.5, 2.5) : 'unavailable', bounds: { key: 'median', lo: 1.5, hi: 2.5 }, values: { median: med, n: nLoop } });
  m.push({ id: 'stars_4plus', title: 'Star distribution: ≥ 4★ share (ordinary cards)', target: '2–5%', measured: pc(ge4 / nLoop, 2), basis: `${ge4} / ${nLoop}`, status: within(ge4 / nLoop, 0.02, 0.05), bounds: { key: 'share', lo: 0.02, hi: 0.05 }, values: { share: ge4 / nLoop, n: ge4 } });
  const completed = sum(runs.map((r) => r.completedMatches)), five = sum(runs.map((r) => r.fiveStarMatches));
  m.push({ id: 'stars_5', title: '5★ rate, territory-wide (all shows)', target: '≤ 0.5%', measured: pc(five / completed, 3), basis: `${five} / ${completed} completed matches`, status: five / completed <= 0.005 ? 'meets' : 'misses', bounds: { key: 'share', lo: 0, hi: 0.005 }, values: { share: five / completed, n: five } });

  // ---- perfect card: top decile of Prestige among seeds that year, year ≥ 5 ----
  const byYear = new Map<number, Array<{ seed: number; prestige: number; fiveStars: number; mainFive: boolean }>>();
  for (const r of runs) for (const t of r.tentpoles) if (t.year >= 5) (byYear.get(t.year) ?? byYear.set(t.year, []).get(t.year)!).push({ seed: r.identity.seed, prestige: t.prestigeBefore, fiveStars: t.fiveStars, mainFive: t.mainFive ?? false });
  // Elite = exactly the top tenth of seeds by pre-show Prestige that year (at least one), ties broken by lower seed
  // [override O82] (Codex review #4: a percentile threshold could admit more than a tenth).
  const elite = new Set<string>();
  for (const [year, list] of byYear) {
    const ranked = [...list].sort((a, b) => b.prestige - a.prestige || a.seed - b.seed);
    for (const x of ranked.slice(0, eliteCount(ranked.length))) elite.add(`${x.seed}:${year}`);
  }
  let elig = 0, eligHit = 0, ord = 0, ordHit = 0, eligOne = 0, ordOne = 0, eligMain = 0, ordMain = 0;
  for (const [year, list] of byYear) {
    for (const x of list) {
      if (elite.has(`${x.seed}:${year}`)) { elig++; if (x.fiveStars >= 2) eligHit++; if (x.fiveStars >= 1) eligOne++; if (x.mainFive) eligMain++; }
      else { ord++; if (x.fiveStars >= 2) ordHit++; if (x.fiveStars >= 1) ordOne++; if (x.mainFive) ordMain++; }
    }
  }
  const eliteBasis = 'top decile of Prestige among seeds that year, year ≥ 5';
  // The peak target [override O98]: a 5★ match on an elite promotion's tentpole card, which the booker builds toward from October
  // and the big night lifts. Two on one card (the perfect card) is a rare legend: reported, not targeted.
  m.push({ id: 'tentpole_five', title: 'Tentpole peak: a 5★ match at an elite tentpole', target: '10–25% of eligible tentpoles (D111)', measured: elig ? pc(eligOne / elig) : 'n/a', basis: `${eligOne} / ${elig} eligible tentpoles (${eliteBasis})`, status: elig ? within(eligOne / elig, 0.1, 0.25) : 'unavailable', note: elig ? undefined : 'no run reached year 5', bounds: { key: 'rate', lo: 0.1, hi: 0.25 }, values: { rate: elig ? eligOne / elig : null, eligible: elig } });
  m.push({ id: 'tentpole_five_ordinary', title: 'Tentpole peak: ordinary promotions', target: '< 5%', measured: ord ? pc(ordOne / ord) : 'n/a', basis: `${ordOne} / ${ord} other tentpoles, year ≥ 5`, status: ord ? (ordOne / ord < 0.05 ? 'meets' : 'misses') : 'unavailable', bounds: { key: 'rate', lo: 0, hi: 0.05 }, values: { rate: ord ? ordOne / ord : null, n: ord } });
  // Beside the target (any match, D95): the main event alone, which says whether the best match is going on last (Codex 0.7.0 review).
  m.push({ id: 'tentpole_five_main', title: 'Tentpole peak: a 5★ main event (elite · ordinary)', target: 'reported', measured: elig && ord ? `${pc(eligMain / elig)} · ${pc(ordMain / ord)}` : 'n/a', basis: `${eligMain} / ${elig} elite and ${ordMain} / ${ord} ordinary tentpoles, year ≥ 5`, status: elig ? 'reported' : 'unavailable', values: { elite: elig ? eligMain / elig : null, ordinary: ord ? ordMain / ord : null } });
  m.push({ id: 'perfect_card', title: 'Perfect card: ≥ 2 five-star matches at an elite tentpole', target: 'a rare legend (reported)', measured: elig ? pc(eligHit / elig) : 'n/a', basis: `${eligHit} / ${elig} eligible tentpoles (${eliteBasis})`, status: elig ? 'reported' : 'unavailable', note: elig ? undefined : 'no run reached year 5', values: { rate: elig ? eligHit / elig : null, eligible: elig } });
  m.push({ id: 'perfect_card_ordinary', title: 'Perfect card: ordinary promotions', target: '< 2%', measured: ord ? pc(ordHit / ord) : 'n/a', basis: `${ordHit} / ${ord} other tentpoles, year ≥ 5`, status: ord ? (ordHit / ord < 0.02 ? 'meets' : 'misses') : 'unavailable', bounds: { key: 'rate', lo: 0, hi: 0.02 }, values: { rate: ord ? ordHit / ord : null, n: ord } });

  // ---- concentration: big shows with ≥ 80% focus on the main event, non-elite ----
  const conc: Array<{ main: number | null; under: number | null; seed: number }> = [], unconc = new Map<number, number[]>();
  for (const r of runs) {
    for (const b of r.bigShows) {
      if (elite.has(`${r.identity.seed}:${b.year}`)) continue; // the same elite cut as the perfect card
      if (b.mainFocus >= 0.8) conc.push({ main: b.mainStars, under: b.undercardMean, seed: r.identity.seed });
      else if (b.undercardMean !== null) (unconc.get(r.identity.seed) ?? unconc.set(r.identity.seed, []).get(r.identity.seed)!).push(b.undercardMean);
    }
  }
  const concHits = conc.filter((x) => x.main === 5).length;
  const drops = conc.filter((x) => x.under !== null && unconc.get(x.seed)?.length).map((x) => x.under! - sum(unconc.get(x.seed)!) / unconc.get(x.seed)!.length);
  // Both conditions must hold (Codex review #4): the 5★ main-event rate in band and an undercard at least 0.5★ lower
  // than the same promotion's unconcentrated big shows. Without a comparison the drop, and so the verdict, is unavailable.
  const concRate = conc.length ? concHits / conc.length : null;
  const meanDrop = drops.length ? sum(drops) / drops.length : null;
  // Unavailable by design until a paired same-card experiment measures it (Codex 0.7.0 review): under O98 the tentpole splits
  // 50/50, so the few ≥ 80%-focus shows are exceptions (a headliner dropping out), compared against ordinary big shows.
  const concStatus: Status = 'unavailable';
  const concNote = `not comparable in live runs: under O98 the booker splits the tentpole 50/50, so the ${conc.length} big shows with ≥ 80% focus on the main event are exceptions (a headliner drops out), set against ordinary big shows; it needs a paired same-card experiment`;
  m.push({
    id: 'concentration', title: 'Concentration: 5★ main event when ≥ 80% of focus is on it (non-elite)', target: '5–15% of such big shows; undercard ≥ 0.5★ lower',
    measured: conc.length ? `${pc(concRate!)}; undercard ${meanDrop === null ? 'n/a (no comparison)' : `${f(meanDrop)}★`} vs unconcentrated` : 'n/a',
    basis: `${concHits} / ${conc.length} concentrated big shows; undercard compared on ${drops.length}`, status: concStatus, ...(concNote ? { note: concNote } : {}),
    bounds: { key: 'rate', lo: 0.05, hi: 0.15 }, values: { rate: concRate, n: conc.length, undercardDrop: meanDrop, compared: drops.length },
  });

  // ---- refusals ----
  const checks = Object.fromEntries(DB_BANDS.map((b) => [b, sum(runs.map((r) => r.refusalChecks[b]))]));
  const refs = Object.fromEntries(DB_BANDS.map((b) => [b, sum(runs.map((r) => r.refusals[b]))]));
  const wweeks = Object.fromEntries(DB_BANDS.map((b) => [b, sum(runs.map((r) => r.wrestlerWeeks[b]))]));
  const totalRefs = sum(Object.values(refs));
  m.push({ id: 'refusals_rate', title: 'Backstage refusals per territory-year', target: 'a few per year', measured: f(totalRefs / ty), basis: `${totalRefs} refusals in ${ty.toFixed(0)} territory-years`, status: totalRefs / ty >= 1 && totalRefs / ty <= 6 ? 'meets' : 'misses', bounds: { key: 'perYear', lo: 1, hi: 6 }, values: { perYear: totalRefs / ty, n: totalRefs } });
  m.push({ id: 'refusals_band', title: 'Refusals by Do Business band (concentrated below 40)', target: 'concentrated in DB < 40', measured: DB_BANDS.map((b) => `${b}: ${checks[b] ? pc(refs[b]! / checks[b]!, 2) : 'n/a'} (${refs[b]}/${checks[b]})`).join(' · '), basis: 'refusals / eligible refusal checks by the loser\'s Do Business at the start of the week', status: checks['<40']! < 20 ? 'unavailable' : (refs['<40']! / checks['<40']! > refs['70+']! / Math.max(1, checks['70+']!) ? 'meets' : 'misses'), note: checks['<40']! < 20 ? `only ${checks['<40']} checks involved a wrestler with DB < 40` : undefined, values: { checksLow: checks['<40']!, refsLow: refs['<40']!, checksHigh: checks['70+']!, refsHigh: refs['70+']! } });
  const trustworthyPerDecade = wweeks['70+'] ? refs['70+']! / (wweeks['70+']! / 520) : null;
  m.push({ id: 'refusals_trustworthy', title: 'Trustworthy wrestlers (DB ≥ 70): refusals per wrestler-decade', target: '< 1', measured: f(trustworthyPerDecade, 3), basis: `${refs['70+']} refusals in ${(wweeks['70+']! / 52).toFixed(0)} wrestler-years at DB ≥ 70`, status: trustworthyPerDecade === null ? 'unavailable' : trustworthyPerDecade < 1 ? 'meets' : 'misses', values: { perDecade: trustworthyPerDecade } });

  // ---- double-crosses ----
  const bluffs = sum(runs.map((r) => r.calledBluffs)), dcs = sum(runs.map((r) => r.doubleCrosses)), unann = sum(runs.map((r) => r.unannouncedBlownFinishes));
  m.push({ id: 'double_cross_rate', title: 'In-ring double-crosses per territory-year', target: 'once every 5–10 years (0.10–0.20 a year)', measured: f(dcs / ty, 3), basis: `${dcs} double-crosses in ${ty.toFixed(0)} territory-years`, status: within(dcs / ty, 0.1, 0.2), bounds: { key: 'perYear', lo: 0.1, hi: 0.2 }, values: { perYear: dcs / ty, n: dcs } });
  m.push({ id: 'double_cross_bluffs', title: 'Double-crosses per called bluff', target: 'reported (almost all double-crosses follow a called bluff)', measured: bluffs ? pc(dcs / bluffs) : 'n/a', basis: `${dcs} / ${bluffs} called bluffs`, status: bluffs ? 'reported' : 'unavailable', note: bluffs ? undefined : 'no bluff was called', values: { rate: bluffs ? dcs / bluffs : null, bluffs } });
  m.push({ id: 'double_cross_unannounced', title: 'Unannounced double-crosses', target: 'essentially never', measured: pc(unann / completed, 4), basis: `${unann} / ${completed} completed matches`, status: unann / completed < 1e-4 ? 'meets' : 'misses', values: { rate: unann / completed, n: unann } });
  const ncs = sum(runs.map((r) => r.noContests));
  m.push({ id: 'blown_finishes', title: 'Blown finishes (no contests)', target: 'reported', measured: pc(ncs / (completed + ncs), 4), basis: `${ncs} / ${completed + ncs} matches`, status: 'reported', values: { rate: ncs / (completed + ncs) } });

  // ---- careers ----
  const careers = runs.flatMap((r) => r.careers);
  const signedSchool = careers.filter((c) => c.source === 'school' && c.startWeek > 0);
  const kmObs = (cs: readonly Career[], event: (c: Career) => boolean) => cs.map((c) => ({ t: (c.endWeek - c.startWeek) / 52, event: event(c) }));
  const exits = (cs: readonly Career[]) => ['retirement', 'release', 'departure', 'fold', 'censored'].map((e) => `${e} ${cs.filter((c) => c.exit === e).length}`).join(' · ');
  // The aging targets are judged on the controlled aging test (D112): live careers end in departures, releases and folds
  // that move with the economy. Live runs report every exit separately, with retirement as one of competing outcomes.
  const ag = aging ?? null;
  const agBasis = ag ? `controlled aging test: ${ag.careers} school recruits, ${AGING_SCHEDULE.nightsPerWeek} nights a week of ${AGING_SCHEDULE.minutes}-minute matches, no departures, releases or folds` : 'the controlled aging test was not run';
  m.push({ id: 'career_median', title: 'Career length to retirement, school recruits (controlled aging test, median)', target: '14–22 years', measured: ag ? `${f(ag.median, 1)} years` : 'n/a', basis: agBasis, status: ag ? within(ag.median, 14, 22) : 'unavailable', bounds: { key: 'median', lo: 14, hi: 22 }, values: { median: ag?.median ?? null } });
  m.push({ id: 'career_p90', title: 'Career length to retirement, school recruits (controlled aging test, 90th percentile)', target: '≥ 25 years', measured: ag ? `${f(ag.p90, 1)} years` : 'n/a', basis: agBasis, status: ag ? (ag.p90 >= 25 ? 'meets' : 'misses') : 'unavailable', bounds: { key: 'p90', lo: 25, hi: null }, values: { p90: ag?.p90 ?? null } });
  const anyExit = kaplanMeierQuantile(kmObs(signedSchool, (c) => c.exit !== 'censored'), 0.5);
  const wy = sum(signedSchool.map((c) => (c.endWeek - c.startWeek) / 52));
  const ret25 = cumulativeIncidence(kmObs(signedSchool, (c) => c.exit !== 'censored'), signedSchool.map((c) => c.exit === 'retirement'), 25);
  m.push({ id: 'career_any', title: 'Live careers, school recruits: exits by kind, tenure to any exit (KM median), retired by 25 years (competing outcomes); appearances per wrestler-year', target: 'reported (D112)', measured: `${anyExit === null ? 'not reached' : `${f(anyExit, 1)} years`} to any exit; ${pc(ret25)} retired by 25 years; ${f(sum(signedSchool.map((c) => c.appearances)) / Math.max(1, wy), 0)} appearances a year`, basis: `${signedSchool.length} signed school recruits; exits: ${exits(signedSchool)}; folds count as exits, careers still running at the horizon are censored`, status: 'reported', values: { median: anyExit, retiredBy25: ret25 } });
  const signedOther = careers.filter((c) => c.source === 'other' && c.startWeek > 0);
  const booms = signedOther.filter((c) => c.topQuartile).length;
  const unsigned = sum(runs.map((r) => r.unsignedExpiries)), arrivals = sum(runs.map((r) => sum(Object.values(r.arrivals))));
  m.push({ id: 'other_recruits', title: '"Other" recruits reaching top-quartile Star Power (of signed)', target: '≈ 15%', measured: signedOther.length ? pc(booms / signedOther.length) : 'n/a', basis: `${booms} / ${signedOther.length} signed "other" recruits; unsigned expiries ${unsigned} of ${arrivals} arrivals`, status: signedOther.length < 20 ? 'unavailable' : within(booms / signedOther.length, 0.1, 0.2), bounds: { key: 'rate', lo: 0.1, hi: 0.2 }, values: { rate: signedOther.length ? booms / signedOther.length : null, n: signedOther.length } });

  // ---- occupancy ----
  const occ = (rs: readonly SeedObservations[], k: 'y1' | 'mature' | 'all') => {
    let a = 0, c = 0;
    for (const r of rs) for (const t of Object.values(r.occupancy)) { a += k === 'y1' ? t.y1Att : k === 'mature' ? t.matureAtt : t.allAtt; c += k === 'y1' ? t.y1Cap : k === 'mature' ? t.matureCap : t.allCap; }
    return c ? a / c : NaN;
  };
  const towns = [...new Set(runs.flatMap((r) => Object.keys(r.occupancy)))].sort();
  const byTown = towns.map((t) => { let a = 0, c = 0; for (const r of runs) { const x = r.occupancy[t]; if (x) { a += x.allAtt; c += x.allCap; } } return `${t} ${pc(a / c, 0)}`; }).join(' · ');
  m.push({ id: 'occupancy_launch', title: 'Occupancy at launch (year 1), circuit-wide, owner pricing', target: '40–80%', measured: pc(occ(runs, 'y1')), basis: `attendance / capacity over every show in year 1, ${runs.length} runs`, status: within(occ(runs, 'y1'), 0.4, 0.8), bounds: { key: 'rate', lo: 0.4, hi: 0.8 }, values: { rate: occ(runs, 'y1') } });
  m.push({ id: 'occupancy_mature', title: 'Occupancy after Prestige matures (year ≥ 5), owner pricing', target: '40–80%', measured: pc(occ(runs, 'mature')), basis: `by town over the whole run: ${byTown}`, status: within(occ(runs, 'mature'), 0.4, 0.8), bounds: { key: 'rate', lo: 0.4, hi: 0.8 }, values: { rate: occ(runs, 'mature') } });
  m.push({ id: 'occupancy_fixed', title: 'Occupancy at fixed prices ($1.50), years 1 and ≥ 5', target: 'reported (the target is owner-priced occupancy, D101)', measured: fixedPrice.length ? `${pc(occ(fixedPrice, 'y1'))} → ${pc(occ(fixedPrice, 'mature'))}` : 'n/a', basis: `${fixedPrice.length} fixed-price runs (same seeds, owner never reprices)`, status: fixedPrice.length ? 'reported' : 'unavailable', note: fixedPrice.length ? undefined : 'no fixed-price runs in this harness', values: { y1: fixedPrice.length ? occ(fixedPrice, 'y1') : null, mature: fixedPrice.length ? occ(fixedPrice, 'mature') : null } });

  // ---- heat ----
  const bl = runs.flatMap((r) => r.blowoffs);
  const near = bl.filter((b) => b.base >= 1.08 && b.base <= 1.12);
  const ql = (xs: typeof bl) => (xs.length ? sum(xs.map((x) => x.qualityLift)) / xs.length : NaN), dl = (xs: typeof bl) => (xs.length ? sum(xs.map((x) => x.drawLift)) / xs.length : NaN);
  m.push({ id: 'heat_lift', title: 'Heat: pre-blowoff lift at B ≈ 1.10 (quality / draw)', target: '≈ +25% quality / +45% draw', measured: near.length ? `+${pc(ql(near), 0)} / +${pc(dl(near), 0)} (all blowoffs: +${pc(ql(bl), 0)} / +${pc(dl(bl), 0)})` : 'n/a', basis: `${near.length} blowoffs with B in [1.08, 1.12] of ${bl.length}`, status: near.length < 10 ? 'unavailable' : Math.abs(ql(near) - 0.25) <= 0.1 && Math.abs(dl(near) - 0.45) <= 0.15 ? 'meets' : 'misses', values: { quality: ql(near), draw: dl(near), n: near.length } });
  const ex = runs.flatMap((r) => r.blowoffExponents);
  const spentHalf = ex.length ? ex.filter((x) => x.spent >= 0.5 - 1e-9).length / ex.length : NaN;
  const ratio = ex.filter((x) => x.before > 0).map((x) => x.after / x.before);
  m.push({ id: 'heat_drop', title: 'Heat: E falls ≥ 50% after a blowoff', target: 'E drops ≥ 50%', measured: ex.length ? `${pc(spentHalf)} of blowoffs spend ≥ 50% of E (median ${pc(quantile(ex.map((x) => x.spent), 0.5), 0)})` : 'n/a', basis: `${ex.length} blowoffs; measured against the E built up that week (buildup comes first, brief §3a); against the week's opening E the median after/before is ${f(quantile(ratio, 0.5))}`, status: ex.length ? (spentHalf >= 0.95 ? 'meets' : 'misses') : 'unavailable', values: { share: spentHalf, n: ex.length } });

  // ---- feuds ----
  const ends = runs.flatMap((r) => r.programEnds);
  const bo = ends.filter((e) => e.reason === 'blowoff').map((e) => e.weeks);
  m.push({ id: 'feud_length', title: 'Feuds: weeks from program start to blowoff (median)', target: '4–10 weeks', measured: bo.length ? `${f(quantile(bo, 0.5), 0)} weeks (p10 ${quantile(bo, 0.1)}, p90 ${quantile(bo, 0.9)})` : 'n/a', basis: `${bo.length} blowoffs; programs ending by staleness ${pc(ends.filter((e) => e.reason === 'stale').length / Math.max(1, ends.length))} of ${ends.length} (apart before MAX_RUN ${ends.filter((e) => e.reason === 'apart').length})`, status: bo.length ? within(quantile(bo, 0.5), 4, 10) : 'unavailable', bounds: { key: 'median', lo: 4, hi: 10 }, values: { median: bo.length ? quantile(bo, 0.5) : null, n: bo.length } });

  // ---- top Star Power ----
  const tsp = runs.flatMap((r) => r.topStarPower).filter((x) => x.ratio !== null).map((x) => x.ratio!);
  const tspAll = runs.flatMap((r) => r.topStarPower).length;
  const mes = runs.flatMap((r) => r.mainEventShare.filter((x) => x.year >= 3).map((x) => x.topShare));
  m.push({ id: 'top_star_power', title: 'Top Star Power: top-1 / median of top-10 (year ≥ 3, ≥ 10 eligible)', target: '≥ 2×', measured: tsp.length ? `${f(quantile(tsp, 0.5))}× median (p10 ${f(quantile(tsp, 0.1))}×); top main-eventer's share ${pc(quantile(mes, 0.5), 0)}` : 'n/a', basis: `${tsp.length} of ${tspAll} territory-years had ≥ 10 active wrestlers`, status: tsp.length < 10 ? 'unavailable' : quantile(tsp, 0.5) >= 2 ? 'meets' : 'misses', bounds: { key: 'median', lo: 2, hi: null }, values: { median: tsp.length ? quantile(tsp, 0.5) : null, n: tsp.length } });

  // ---- town popularity ----
  const pops = runs.flatMap((r) => r.popularityYearEnd.map((p) => p.popularity));
  const inBand = pops.filter((p) => p >= 35 && p <= 75).length;
  const inc = runs.flatMap((r) => r.popularityAfterIncident).filter((x) => x.after52 !== null);
  m.push({ id: 'popularity_band', title: 'Town popularity stays within 35–75 (year-end, every town)', target: 'within 35–75 for a competent promotion', measured: `${pc(inBand / pops.length)} within; median ${f(quantile(pops, 0.5), 0)} (p10 ${f(quantile(pops, 0.1), 0)}, p90 ${f(quantile(pops, 0.9), 0)})`, basis: `${pops.length} town-years`, status: inBand / pops.length >= 0.8 ? 'meets' : 'misses', values: { share: inBand / pops.length, median: quantile(pops, 0.5) } });
  // Promotion reputation and the December event budgets [override O103].
  const reps = runs.flatMap((r) => r.reputationYearEnd.map((p) => p.reputation));
  const repTownA = runs.flatMap((r) => r.reputationYearEnd.filter((p) => p.townId === 'T-A').map((p) => p.reputation));
  const dollars = (x: number) => `$${Math.round(x).toLocaleString('en-US')}`;
  m.push({
    id: 'reputation', title: 'Promotion reputation at year end (every town · the tentpole town)', target: 'reported (O103)',
    measured: reps.length ? `median ${f(quantile(reps, 0.5), 0)} (p10 ${f(quantile(reps, 0.1), 0)}, p90 ${f(quantile(reps, 0.9), 0)}) · T-A median ${f(quantile(repTownA, 0.5), 0)} (p10 ${f(quantile(repTownA, 0.1), 0)})` : 'n/a',
    basis: `${reps.length} town-years`, status: 'reported', values: { median: reps.length ? quantile(reps, 0.5) : null },
  });
  const budgets = runs.flatMap((r) => r.eventBudgets.map((b) => ({ ...b, archetype: r.archetype })));
  // Adoption counts years that reached the commitment week (week 40); prepaid shows that ran are reported beside it.
  const commitWeek = eventWeeks(PINNED_FOR_CALENDAR).commit;
  const fullYears = runs.reduce((a, r) => a + r.years.filter((y) => y.weeks >= commitWeek).length, 0);
  const prepaidRan = runs.reduce((a, r) => a + r.eventBudgets.filter((b) => r.tentpoles.some((t) => t.year === b.year)).length, 0);
  const totals = budgets.map((b) => b.production + b.promotion);
  const byArch = (['old_schooler', 'money_man', 'showman', 'expansionist'] as const).map((a) => {
    const xs = budgets.filter((b) => b.archetype === a).map((b) => b.production + b.promotion);
    return `${a} ${xs.length ? dollars(quantile(xs, 0.5)) : '–'}`;
  }).join(' · ');
  m.push({
    id: 'event_budget', title: 'December event budgets committed (median overall and by archetype)', target: 'reported (O103)',
    measured: budgets.length ? `${pc(budgets.length / Math.max(1, fullYears))} of years; median ${dollars(quantile(totals, 0.5))} (p90 ${dollars(quantile(totals, 0.9))}); ${byArch}` : 'none',
    basis: `${budgets.length} budgets in ${fullYears} years that reached the commitment week; ${prepaidRan} of those tentpoles ran`, status: 'reported', values: { median: totals.length ? quantile(totals, 0.5) : null },
  });
  const gaps: Record<string, { n: number; sum: number; misses: number; cancelled: number }> = {};
  for (const r of runs) for (const [key, g] of Object.entries(r.promiseGaps)) { const t = (gaps[key] ??= { n: 0, sum: 0, misses: 0, cancelled: 0 }); t.n += g.n; t.sum += g.sum; t.misses += g.misses; t.cancelled += g.cancelled; }
  const gapRows = Object.entries(gaps).sort(([a], [b]) => (a < b ? -1 : 1)).map(([key, g]) => `${key}: ${f(g.sum / g.n, 2)}★ (${pc(g.misses / g.n)} short${g.cancelled ? `, ${g.cancelled} cancelled` : ''}; ${g.n})`);
  m.push({ id: 'promise_gap', title: 'Promise gap: delivered − promised stars, by show kind and promotion spend (mean; share short; shows)', target: 'reported (O104)', measured: gapRows.join(' · ') || 'n/a', basis: 'every show with a rated advertised match or a cancellation', status: 'reported', values: { groups: Object.keys(gaps).length } });
  m.push({ id: 'popularity_incident', title: 'Town popularity after a double-cross (52 weeks later vs before)', target: 'a mishandled one visibly dents a town for a year or more', measured: inc.length ? `median change ${f(quantile(inc.map((x) => x.after52! - x.before), 0.5), 1)}` : 'n/a', basis: `${inc.length} incidents with 52 weeks of follow-up`, status: inc.length < 5 ? 'unavailable' : 'reported', note: inc.length < 5 ? `only ${inc.length} double-crosses or blown finishes had a year of follow-up` : undefined, values: { n: inc.length } });

  // ---- survival ----
  const comp = runs.filter((r) => r.competentOwner), weak = runs.filter((r) => !r.competentOwner);
  const survived = (rs: readonly SeedObservations[]) => rs.filter((r) => r.status === 'running').length;
  const arch = ['old_schooler', 'money_man', 'showman', 'expansionist'].map((a) => { const rs = runs.filter((r) => r.archetype === a); return `${a} ${survived(rs)}/${rs.length}`; }).join(' · ');
  m.push({ id: 'survival_competent', title: 'Survival to the horizon: competent owners (Business Sense ≥ 50)', target: 'most seeds survive 30 years', measured: comp.length ? pc(survived(comp) / comp.length) : 'n/a', basis: `${survived(comp)} / ${comp.length} runs; by archetype: ${arch}`, status: comp.length ? (survived(comp) / comp.length > 0.5 ? 'meets' : 'misses') : 'unavailable', values: { rate: comp.length ? survived(comp) / comp.length : null, n: comp.length } });
  // Weak owners' folds by calendar year (D112): few at launch, a real share in years 3–15.
  const foldYear = (r: SeedObservations) => calendarWeek(r.foldWeek!).year;
  const weakFolds = weak.filter((r) => r.foldWeek !== null);
  const fy = weakFolds.map(foldYear);
  const nLaunch = fy.filter((y) => y <= 2).length, nEarly = fy.filter((y) => y >= 3 && y <= 4).length, nMid = fy.filter((y) => y >= 5 && y <= 15).length, nLate = fy.filter((y) => y >= 16).length;
  const launchShare = weak.length ? nLaunch / weak.length : 0, midShare = weak.length ? (nEarly + nMid) / weak.length : 0;
  m.push({ id: 'survival_weak', title: 'Weak owners (Business Sense < 50): folds at launch (years 1–2) and in years 3–15', target: '≤ 10% fold in years 1–2; 20–50% fold in years 3–15 (D112)', measured: weak.length ? `${weakFolds.length} of ${weak.length} folded: years 1–2 ${nLaunch} (${pc(launchShare)}) · 3–4 ${nEarly} · 5–15 ${nMid} · 16+ ${nLate}; years 3–15 ${pc(midShare)}` : 'n/a', basis: `weak owners' fold weeks: ${weakFolds.map((r) => r.foldWeek).join(', ') || 'none'}`, status: weak.length < 10 ? 'unavailable' : launchShare <= 0.1 && midShare >= 0.2 && midShare <= 0.5 ? 'meets' : 'misses', note: weak.length < 10 ? 'fewer than ten weak owners' : undefined, values: { launch: launchShare, middle: midShare } });
  const shortages = sum(runs.map((r) => r.rosterShortages)), cancelled = sum(runs.map((r) => r.cancelledShows));
  m.push({ id: 'roster_shortage', title: 'Roster shortages and emergency cards (reported apart from survival)', target: 'reported', measured: `${shortages} shortage cards, ${cancelled} cancelled shows`, basis: `${ty.toFixed(0)} territory-years`, status: 'reported', values: { shortages, cancelled } });

  // ---- evidence for the diagnosis ----
  const yearly = (pick: (y: SeedObservations['years'][number]) => number) => [1, 2, 3, 5, 10, 20, 30].map((y) => ({ year: y, median: quantile(runs.flatMap((r) => r.years.filter((x) => x.year === y && x.weeks === 52).map(pick)), 0.5) }));
  const dbAt = [1, 5, 10, 20, 30].map((y) => ({ year: y, median: quantile(runs.flatMap((r) => r.doBusinessYearEnd.filter((x) => x.year === y).map((x) => x.median)), 0.5) }));
  const plAt = [1, 5, 10, 20, 30].map((y) => ({ year: y, median: quantile(runs.flatMap((r) => r.loyaltyYearEnd.filter((x) => x.year === y).map((x) => x.median)), 0.5), p10: quantile(runs.flatMap((r) => r.loyaltyYearEnd.filter((x) => x.year === y).map((x) => x.p10)), 0.5) }));
  const exitsAll = careers.filter((c) => c.startWeek > 0);
  const byYr = <T extends { year: number }>(pick: (r: SeedObservations) => readonly T[], val: (x: T) => number) => [1, 2, 3, 5, 10, 20, 30].map((y) => ({ year: y, median: quantile(runs.flatMap((r) => pick(r).filter((x) => x.year === y).map(val)), 0.5) }));
  const fin: Record<string, number> = {};
  for (const r of runs) for (const [k, v] of Object.entries(r.finishes)) fin[k] = (fin[k] ?? 0) + v;
  const finTotal = sum(Object.values(fin));
  // Every unavailable measure says why (brief §10): the specific reason where one is known, else too few observations.
  const metrics = m.map((x) => (x.status === 'unavailable' && !x.note ? { ...x, note: `too few eligible observations in these runs (${x.basis})` } : x));
  return {
    seeds: runs.length, territoryYears: ty, metrics,
    evidence: {
      profitByYear: yearly((y) => y.profit / 100), announcerByYear: yearly((y) => y.announcer), prestigeByYear: yearly((y) => y.prestige),
      doBusinessMedianByYear: dbAt, loyaltyByYear: plAt,
      finalCashMedian: quantile(runs.map((r) => r.finalCashCents / 100), 0.5),
      exitsOfSignedRecruits: Object.fromEntries(['retirement', 'release', 'departure', 'fold', 'censored'].map((e) => [e, exitsAll.filter((c) => c.exit === e).length])),
      loopStarsMedianByYear: byYr((r) => r.loopStarsMedianByYear, (x) => x.median),
      rosterStorytellingByYear: byYr((r) => r.rosterYearEnd, (x) => x.storytelling),
      rosterPersonaByYear: byYr((r) => r.rosterYearEnd, (x) => x.persona),
      rosterCareerMatchesByYear: byYr((r) => r.rosterYearEnd, (x) => x.careerMatches),
      buzzByYear: byYr((r) => r.buzzYearEnd, (x) => x.mean),
      popularityByYear: byYr((r) => r.popularityYearEnd, (x) => x.popularity),
      finishShares: Object.fromEntries(Object.entries(fin).map(([k, v]) => [k, v / Math.max(1, finTotal)])),
      fiveStarsByKind: Object.fromEntries((['loop', 'big', 'tentpole'] as const).map((k) => [k, sum(runs.map((r) => r.fiveStarsByKind?.[k] ?? 0))])),
      fiveStarsTopSeeds: [...runs].map((r) => ({ seed: r.identity.seed, outsideTentpoles: (r.fiveStarsByKind?.loop ?? 0) + (r.fiveStarsByKind?.big ?? 0), tentpole: r.fiveStarsByKind?.tentpole ?? 0 }))
        .sort((a, b) => b.outsideTentpoles - a.outsideTentpoles || a.seed - b.seed).slice(0, 5),
      byMonthPerTerritoryYear: Array.from({ length: 12 }, (_, k) => {
        const t = (f: (x: SeedObservations['byMonth'][number]) => number) => sum(runs.map((r) => (r.byMonth?.[k] ? f(r.byMonth[k]!) : 0)));
        const weeks = t((x) => x.programWeeks);
        return { month: k + 1, blowoffs: t((x) => x.blowoffs) / Math.max(1, ty), promos: t((x) => x.promos) / Math.max(1, ty), cleanProgram: t((x) => x.cleanProgram) / Math.max(1, ty), meanProgramE: weeks ? t((x) => x.programE) / weeks : null };
      }),
      refusalChecksByBand: checks, refusalsByBand: refs, wrestlerYearsByBand: Object.fromEntries(DB_BANDS.map((b) => [b, wweeks[b]! / 52])),
    },
  };
}
