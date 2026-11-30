/**
 * Diagnosis of missed targets (brief §7a): candidate drivers with evidence.
 *
 * Every claim here is derived from the measured values, the constants the report was run with, or the
 * controlled reruns, so the text regenerates with the data and can't go stale (Codex review #3). Each
 * section is written only when one of its own measures misses, and says which side of the target the miss
 * is on. A driver is called causal only when a controlled rerun that changes that one constant on the same seeds is
 * cited; everything else is a hypothesis with its evidence. Qualitative statements cite a spec section or
 * override, never a number that isn't computed here.
 */
import type { Aggregate, Metric } from './aggregate';

export interface DiagnosisSection { readonly title: string; readonly lines: readonly string[] }
export type Rerun = { key: string; value: number; from: number; set?: Readonly<Record<string, number>>; fromSet?: Readonly<Record<string, number>>; baseline: Aggregate; variant: Aggregate };
type Series = ReadonlyArray<{ year: number; median: number }>;
type Constants = Readonly<Record<string, unknown>>;

const fmt = (x: number | null | undefined, d = 2) => (x === null || x === undefined || !Number.isFinite(x) ? 'n/a' : x.toFixed(d));
const pc = (x: number | null | undefined, d = 0) => (x === null || x === undefined || !Number.isFinite(x) ? 'n/a' : `${(x * 100).toFixed(d)}%`);
const money = (x: number) => `$${Math.round(x).toLocaleString('en-US')}`;
const asSeries = (s: unknown): Series => ((s as Series | undefined) ?? []).filter((x) => Number.isFinite(x.median));
const series = (s: unknown, d = 2, unit = '') => asSeries(s).map((x) => `y${x.year} ${unit === '$' ? money(x.median) : `${fmt(x.median, d)}${unit}`}`).join(', ') || 'n/a';
const at = (s: unknown, year: number) => asSeries(s).find((x) => x.year === year)?.median ?? null;
/** The median of a series over years ≥ 5 (the mature territory). */
const late = (s: unknown) => {
  const xs = asSeries(s).filter((x) => x.year >= 5).map((x) => x.median).sort((a, b) => a - b);
  return xs.length ? xs[Math.floor(xs.length / 2)]! : null;
};
const num = (c: Constants | undefined, k: string) => (typeof c?.[k] === 'number' ? (c[k] as number) : null);

export function diagnose(a: Aggregate, reruns: readonly Rerun[], constants?: Constants): DiagnosisSection[] {
  const m = (id: string): Metric | undefined => a.metrics.find((x) => x.id === id);
  const misses = (id: string) => m(id)?.status === 'misses';
  /** Which side of its target band a missing measure is on. */
  const side = (id: string): 'above' | 'below' | null => {
    const x = m(id);
    const v = x?.bounds ? x.values[x.bounds.key] : null;
    if (!x?.bounds || v === null || v === undefined) return null;
    return x.bounds.hi !== null && v > x.bounds.hi ? 'above' : v < x.bounds.lo ? 'below' : null;
  };
  const sideWord = (id: string, above: string, below: string, neither = 'outside its target') => {
    const s = side(id);
    return s === 'above' ? above : s === 'below' ? below : neither;
  };
  const ev = a.evidence as Record<string, unknown>;
  const measure = (id: string) => { const x = m(id); return x ? `${x.measured} (${x.basis}; target ${x.target})` : 'n/a'; };
  /** Every controlled rerun's effect on these measures: the only causal evidence the report can cite. */
  const rerunLines = (ids: readonly string[]) => reruns.flatMap((r) => {
    const change = r.set && r.fromSet ? Object.keys(r.set).map((k) => `\`${k}\` ${r.fromSet![k]} → ${r.set![k]}`).join(', ') : `\`${r.key}\` ${r.from} → ${r.value}`;
    const effects = ids.flatMap((id) => {
      const b = r.baseline.metrics.find((x) => x.id === id), v = r.variant.metrics.find((x) => x.id === id);
      // A rerun says nothing about a measure it couldn't compute (e.g. fixed-price occupancy: reruns use owner pricing).
      if (!b || !v || b.status === 'unavailable' || v.status === 'unavailable' || b.measured === 'n/a' || v.measured === 'n/a') return [];
      return [`${b.title} ${b.measured} → ${v.measured}`];
    });
    // Several constants changed together test a candidate setting; they say nothing about any one of them (Codex, I141).
    const several = r.set !== undefined && Object.keys(r.set).length > 1;
    const head = several ? `**Candidate setting (${Object.keys(r.set!).length} constants changed together; not attributable to any one).**` : '**Controlled rerun (causal for what it moves).**';
    return effects.length ? [`- ${head} ${change} on the same seeds: ${effects.join('; ')}.`] : [];
  });
  const noRerun = (ids: readonly string[]) => (rerunLines(ids).length ? rerunLines(ids) : ['- **Untested.** No controlled rerun in this report bears on these measures; the drivers above are hypotheses.']);
  const out: DiagnosisSection[] = [];
  const covered = new Set<string>();
  const missing = (ids: readonly string[]) => ids.filter(misses);

  // ---- town popularity ----
  if (misses('popularity_band')) {
    covered.add('popularity_band');
    const med = m('popularity_band')!.values.median ?? null;
    const w = num(constants, 'POP_BUZZ_WEIGHT'), rev = num(constants, 'POP_REVERSION');
    const buzz = late(ev.buzzByYear);
    const fin = ev.finishShares as Record<string, number> | undefined;
    const dirty = num(constants, 'FINISH_COST_DIRTY'), dq = num(constants, 'FINISH_COST_DQ');
    const finishCost = fin && dirty !== null && dq !== null ? (fin.dirty ?? 0) * dirty + (fin.dq ?? 0) * dq : null;
    out.push({
      title: `Town popularity ${med === null ? 'leaves' : med < 35 ? 'falls below' : med > 75 ? 'rises above' : 'leaves'} the 35–75 band`,
      lines: [
        `- **Evidence.** ${measure('popularity_band')}. Year-end popularity (median across towns): ${series(ev.popularityByYear, 0)}. Mean buzz: ${series(ev.buzzByYear, 3)}.`,
        `- **Candidate driver: sustained buzz.** §5.8 moves popularity by POP_BUZZ_WEIGHT × buzz a week against a pull of POP_REVERSION × (Pop − 50), so a sustained buzz b settles near 50 + (POP_BUZZ_WEIGHT / POP_REVERSION) × b.${w !== null && rev !== null && buzz !== null ? ` With ${w} / ${rev} and the mature median buzz ${fmt(buzz, 3)}, that predicts ${fmt(Math.min(100, Math.max(0, 50 + (w / rev) * buzz)), 0)}; measured median ${fmt(med, 0)}.` : ''}`,
        ...(finishCost !== null ? [`- **Candidate driver: protective finishes.** ${pc(fin!.dirty)} of matches end dirty and ${pc(fin!.dq)} by DQ or count-out; at FINISH_COST_DIRTY ${dirty} and FINISH_COST_DQ ${dq} (§4.8) that is ${fmt(finishCost, 4)} of buzz per match on average.`] : []),
        ...noRerun(['popularity_band']),
      ],
    });
  }

  // ---- occupancy ----
  const occ = missing(['occupancy_launch', 'occupancy_mature', 'occupancy_fixed']);
  if (occ.length) {
    occ.forEach((id) => covered.add(id));
    const ownerOk = !misses('occupancy_launch') && !misses('occupancy_mature');
    const fixed = m('occupancy_fixed')?.values.mature ?? null, owned = m('occupancy_mature')?.values.rate ?? null;
    out.push({
      title: `Occupancy ${occ.map((id) => `${id === 'occupancy_launch' ? 'at launch' : id === 'occupancy_mature' ? 'when mature' : 'at a fixed price'} is ${sideWord(id, 'too high', 'too low')}`).join('; ')}`,
      lines: [
        ...occ.map((id) => `- **Evidence.** ${m(id)!.title}: ${measure(id)}.`),
        ...(occ.includes('occupancy_fixed') && ownerOk && fixed !== null && owned !== null
          ? [`- **Reading.** With owner pricing occupancy is within the band (${pc(m('occupancy_launch')?.values.rate)} at launch, ${pc(owned)} mature), so the miss is specific to the fixed price: ${pc(fixed)} at $1.50 against ${pc(owned)} at the owners' prices means the owners charge ${fixed > owned ? 'more' : 'less'} than $1.50 on average and the draw model's demand ${fixed > owned ? 'exceeds' : 'falls short of'} the band at $1.50.`]
          : []),
        ...noRerun(occ),
      ],
    });
  }

  // ---- star distribution ----
  const stars = missing(['stars_median', 'stars_4plus', 'stars_5']);
  if (stars.length) {
    stars.forEach((id) => covered.add(id));
    const words: Record<string, [string, string]> = { stars_median: ['the median is too high', 'the median is too low'], stars_4plus: ['too many ≥ 4★', 'too few ≥ 4★'], stars_5: ['too many 5★', 'too few 5★'] };
    out.push({
      title: `Star distribution: ${stars.map((id) => sideWord(id, words[id]![0], words[id]![1])).join('; ')}`,
      lines: [
        ...stars.map((id) => `- **Evidence.** ${m(id)!.title}: ${measure(id)}.`),
        `- **Supporting series.** Median loop stars by year: ${series(ev.loopStarsMedianByYear, 2, '★')}. Roster median Storytelling: ${series(ev.rosterStorytellingByYear, 0)}; median career matches: ${series(ev.rosterCareerMatchesByYear, 0)}.`,
        '- **Candidate drivers.** Match quality rises with the workers\' grades (§4.3) and with heat, build and focus (§4.6–4.7, O63); a roster that turns over before it develops lowers the middle of the distribution, and hot programs between developed stars widen the top.',
        ...noRerun(stars),
      ],
    });
  }

  // ---- the tentpole peak [override O98] ----
  const peak = missing(['tentpole_five', 'tentpole_five_ordinary', 'perfect_card_ordinary']);
  if (peak.length) {
    peak.forEach((id) => covered.add(id));
    const words: Record<string, string> = { tentpole_five: 'elite tentpoles', tentpole_five_ordinary: 'ordinary tentpoles', perfect_card_ordinary: 'ordinary tentpoles (two 5★)' };
    out.push({
      title: `Tentpole peak: ${peak.map((id) => `${words[id]} ${sideWord(id, 'too often', 'too rarely')} have a 5★ match`).join('; ')}`,
      lines: [
        ...peak.map((id) => `- **Evidence.** ${m(id)!.title}: ${measure(id)}. Perfect cards: ${measure('perfect_card')}. 5★ territory-wide: ${measure('stars_5')}.`),
        `- **Levers.** The booker saves programs for December (no blowoffs on the big shows of the last TENTPOLE_BUILD_MONTHS months) and splits the tentpole 50/50 between the main event and the semi; the night lifts its matches ×TENTPOLE_OCCASION_MULT${num(constants, 'TENTPOLE_OCCASION_MULT') !== null ? ` (${num(constants, 'TENTPOLE_OCCASION_MULT')})` : ''} (O98). A 5★ match still needs a strong pair: the elite rosters' best pairs work like 60-grade workers.`,
        ...noRerun(peak),
      ],
    });
  }

  // ---- concentration ----
  if (misses('concentration')) {
    covered.add('concentration');
    const v = m('concentration')!.values;
    const rateOk = side('concentration') === null;
    const dropOk = v.undercardDrop !== null && v.undercardDrop !== undefined && v.undercardDrop <= -0.5;
    out.push({ title: `Concentration: ${[!rateOk ? `5★ main events ${sideWord('concentration', 'too common', 'too rare')}` : null, !dropOk ? 'the undercard doesn\'t fall by 0.5★' : null].filter(Boolean).join('; ')}`, lines: [
      `- **Evidence.** ${measure('concentration')}.`,
      `- **Reading.** Both conditions must hold: the 5★ main-event rate is ${rateOk ? 'within' : 'outside'} 5–15% and the undercard is ${fmt(v.undercardDrop)}★ against the same promotions' unconcentrated big shows (target ≤ −0.50★).`,
      ...noRerun(['concentration']),
    ] });
  }

  // ---- refusals and double-crosses ----
  const refusals = missing(['refusals_rate', 'double_cross_rate']);
  if (refusals.length) {
    refusals.forEach((id) => covered.add(id));
    out.push({ title: refusals.map((id) => (id === 'refusals_rate' ? `Refusals are ${sideWord(id, 'too frequent', 'too rare')}` : `double-crosses are ${sideWord(id, 'too frequent', 'too rare')}`)).join('; '), lines: [
      ...refusals.map((id) => `- **Evidence.** ${m(id)!.title}: ${measure(id)}.`),
      `- **Supporting series.** Refusal rate by Do Business band: ${m('refusals_band')?.measured ?? 'n/a'}. Roster median Do Business by year: ${series(ev.doBusinessMedianByYear, 0)}.`,
      '- **Candidate drivers.** The refusal chance falls steeply with Do Business (§4.12), so the roster\'s Do Business distribution (§6.3) sets the rate as much as the intercept does.',
      ...noRerun(refusals),
    ] });
  }

  // ---- careers ----
  const careers = missing(['career_median', 'career_p90']);
  if (careers.length) {
    careers.forEach((id) => covered.add(id));
    out.push({ title: `Careers to retirement: ${careers.map((id) => (id === 'career_median' ? `the median is ${sideWord(id, 'too long', 'too short')}` : `the 90th percentile is ${sideWord(id, 'too long', 'too short')}`)).join('; ')}`, lines: [
      ...careers.map((id) => `- **Evidence.** ${m(id)!.title}: ${measure(id)}.`),
      `- **Supporting series.** Signed recruits' exits: ${Object.entries((ev.exitsOfSignedRecruits as Record<string, number>) ?? {}).map(([k, n]) => `${k} ${n}`).join(' · ')}. Career to any exit: ${m('career_any')?.measured ?? 'n/a'}. Roster Promoter Loyalty (median / p10): ${((ev.loyaltyByYear as Array<{ year: number; median: number; p10: number }>) ?? []).map((x) => `y${x.year} ${fmt(x.median, 0)}/${fmt(x.p10, 0)}`).join(', ')}.`,
      '- **Candidate drivers.** Retirement comes when Longevity runs out (§6.4: age, wear and injuries). The targets are judged on the controlled aging test (D112), so only `AGE_BASE`, `AGE_ACCEL`, `AGE_ACCEL_FROM`, `WEAR_PER_NIGHT`, `INJ_P` and `SIGMA_L` move them; live departures, releases and folds do not.',
      ...noRerun([...careers, 'career_any']),
    ] });
  }

  // ---- "other" recruits ----
  if (misses('other_recruits')) {
    covered.add('other_recruits');
    out.push({ title: `"Other" recruits reach the top quartile ${sideWord('other_recruits', 'too often', 'too rarely')}`, lines: [
      `- **Evidence.** ${measure('other_recruits')}.`,
      '- **Candidate driver.** The top quartile is relative to the roster around them: the weaker and shorter-lived the school recruits, the easier it is for an "other" recruit to reach it.',
      ...noRerun(['other_recruits']),
    ] });
  }

  // ---- folds ----
  if (misses('survival_weak')) {
    covered.add('survival_weak');
    const folds = m('survival_weak')!.values.folds ?? 0;
    out.push({ title: folds === 0 ? 'No weak owner folds' : 'Weak owners fold outside 5–15 years', lines: [
      `- **Evidence.** ${measure('survival_weak')}. Competent owners: ${m('survival_competent')?.measured ?? 'n/a'}. Median annual profit by year: ${series(ev.profitByYear, 0, '$')}. Median final cash: ${typeof ev.finalCashMedian === 'number' ? money(ev.finalCashMedian) : 'n/a'}.`,
      ...(folds === 0 && (asSeries(ev.profitByYear).every((x) => x.median > 0)) ? ['- **Reading.** Median profit is positive in every sampled year, so the median run never approaches the fold line (§5.7); a weak owner folds only if Business Sense moves the books far more than it does.'] : []),
      ...noRerun(['survival_weak']),
    ] });
  }

  // ---- anything else that misses ----
  for (const x of a.metrics.filter((y) => y.status === 'misses' && !covered.has(y.id))) {
    out.push({ title: x.title, lines: [`- **Evidence.** ${measure(x.id)}.`, '- No diagnosis written for this measure yet.', ...rerunLines([x.id])] });
  }

  // ---- the year-1 peak, only when the data show one ----
  const p1 = at(ev.profitByYear, 1), pLate = late(ev.profitByYear), a1 = at(ev.announcerByYear, 1), aLate = late(ev.announcerByYear);
  const peaks = [p1 !== null && pLate !== null && p1 > pLate ? `profit ${money(p1)} in year 1 against a mature median of ${money(pLate)}` : null, a1 !== null && aLate !== null && a1 > aLate ? `the announcer metric ${fmt(a1, 0)} against ${fmt(aLate, 0)}` : null].filter(Boolean);
  if (peaks.length) {
    out.push({ title: 'Other findings for tuning (not §11.2 targets)', lines: [
      `- **The year-1 peak (D78, O76).** Year 1 beats the mature territory: ${peaks.join('; ')}. Roster median career matches: ${series(ev.rosterCareerMatchesByYear, 0)}. Method B scores years against earlier ones, so a year-1 peak pushes owners' and announcers' scores down; the designer's ruling is to fix the starting world rather than the scoring rule.`,
    ] });
  }
  return out;
}
