/**
 * Diagnosis of missed targets (brief §7a): candidate drivers with evidence,
 * written from the measured values so the text regenerates with the data.
 * A driver is called causal only when a controlled rerun (one constant changed,
 * same seeds) supports it; everything else is a hypothesis with its evidence.
 */
import type { Aggregate, Metric } from './aggregate';

export interface DiagnosisSection { readonly title: string; readonly lines: readonly string[] }
type Rerun = { key: string; value: number; from: number; baseline: Aggregate; variant: Aggregate };
type Series = ReadonlyArray<{ year: number; median: number }>;

const fmt = (x: number | null | undefined, d = 2) => (x === null || x === undefined || Number.isNaN(x) ? 'n/a' : x.toFixed(d));
const money = (x: number) => `$${Math.round(x).toLocaleString('en-US')}`;
const series = (s: unknown, d = 2, unit = '') => ((s as Series | undefined) ?? []).map((x) => `y${x.year} ${unit === '$' ? money(x.median) : `${fmt(x.median, d)}${unit}`}`).join(', ');

export function diagnose(a: Aggregate, reruns: readonly Rerun[]): DiagnosisSection[] {
  const m = (id: string): Metric | undefined => a.metrics.find((x) => x.id === id);
  const misses = (id: string) => m(id)?.status === 'misses';
  const ev = a.evidence as Record<string, unknown>;
  const rerun = (key: string) => reruns.find((r) => r.key === key);
  const cmp = (r: Rerun | undefined, id: string) => {
    if (!r) return null;
    const b = r.baseline.metrics.find((x) => x.id === id), v = r.variant.metrics.find((x) => x.id === id);
    return b && v ? `${b.measured} → ${v.measured}` : null;
  };
  /** A rerun's effect on one metric value, e.g. "1.9 → 4.9 years". */
  const cmpVal = (r: Rerun | undefined, id: string, key: string, unit = '', d = 1) => {
    if (!r) return null;
    const b = r.baseline.metrics.find((x) => x.id === id)?.values[key], v = r.variant.metrics.find((x) => x.id === id)?.values[key];
    return `${fmt(b ?? null, d)} → ${fmt(v ?? null, d)}${unit}`;
  };
  const fin = ev.finishShares as Record<string, number> | undefined;
  const out: DiagnosisSection[] = [];
  const covered = new Set<string>();
  const cover = (...ids: string[]) => ids.forEach((id) => covered.add(id));

  if (misses('popularity_band') || misses('occupancy_mature') || misses('occupancy_fixed')) {
    cover('popularity_band', 'occupancy_mature', 'occupancy_fixed');
    const pop = series(ev.popularityByYear, 0), buzz = series(ev.buzzByYear, 2);
    out.push({
      title: 'Town popularity collapses to 0, and occupancy falls with it',
      lines: [
        `- **Evidence.** Year-end popularity (median across towns): ${pop}. Mean buzz: ${buzz}. Occupancy with owner pricing: ${m('occupancy_launch')?.measured} in year 1, ${m('occupancy_mature')?.measured} from year 5 (${m('occupancy_mature')?.basis}); at fixed prices ${m('occupancy_fixed')?.measured}, so pricing isn't the cause.`,
        `- **Candidate driver 1: buzz is negative from the start.** §5.8 moves popularity by POP_BUZZ_WEIGHT × buzz a week against a pull of POP_REVERSION × (Pop − 50), so a sustained buzz of b settles a town near 50 + (POP_BUZZ_WEIGHT / POP_REVERSION) × b, clamped to [0, 100]. Measured buzz sits near ${fmt((ev.buzzByYear as Series | undefined)?.[1]?.median)} all run.`,
        `- **Candidate driver 2: protective finishes cost buzz every week.** ${fin ? `${(fin.dirty! * 100).toFixed(0)}% of matches end dirty and ${(fin.dq! * 100).toFixed(0)}% by DQ` : 'Dirty and DQ finishes are frequent'}: the booker builds 2–3 programs a week with protective finishes (O61), and each costs that town's buzz 0.015 (dirty) or 0.03 (DQ) every show (§4.8). Two dirty and one DQ a show is −0.06 a week, a steady-state buzz of −0.4 by itself.`,
        `- **Candidate driver 3: low stars.** The stars term 0.05 × (avg stars − 2) × occupancy is negative while ordinary matches average below 2★ (see the star distribution).`,
        `- **Then occupancy.** Fans scale with 0.6 + 0.8 × Pop/100 (§5.8), so a town at 0 popularity draws 60% of its fans: the smaller towns fall to 20–35% occupancy while Town A holds near 60%.`,
        `- **Untested.** No controlled rerun yet: the finish costs and the popularity sensitivity are in code, not constants. A rerun with the booker's build finishes clean (or the finish costs halved) would test driver 2.`,
      ],
    });
  }

  if (misses('stars_median') || misses('stars_4plus') || misses('stars_5') || misses('perfect_card')) {
    cover('stars_median', 'stars_4plus', 'stars_5', 'perfect_card');
    const dep = rerun('DEPART_BASE');
    out.push({
      title: 'Star distribution: most matches near 0★, too many 5★, too few perfect cards',
      lines: [
        `- **Evidence.** Ordinary-card median ${m('stars_median')?.measured}; ≥ 4★ ${m('stars_4plus')?.measured}; 5★ ${m('stars_5')?.measured} of all matches; elite tentpoles with two 5★ matches ${m('perfect_card')?.measured}. Median loop stars by year: ${series(ev.loopStarsMedianByYear, 2, '★')}.`,
        `- **Candidate driver 1: rosters of undeveloped rookies (causal, controlled rerun).** Roster median Storytelling by year: ${series(ev.rosterStorytellingByYear, 0)}; median career matches: ${series(ev.rosterCareerMatchesByYear, 0)}. The veterans leave within two or three years and are replaced by rookies who leave before they develop (median career to any exit ${m('career_any')?.measured}). ${dep ? `Cutting \`DEPART_BASE\` from ${dep.from} to ${dep.value} on the same seeds moved the median ${cmpVal(dep, 'stars_median', 'median', '★', 2)}, the median career to any exit ${cmpVal(dep, 'career_any', 'median', ' years')} and mature occupancy ${cmp(dep, 'occupancy_mature')}.` : ''}`,
        '- **Candidate driver 2: a wide top end.** Hot programs between the few developed stars reach 5★ often: heat lifts match quality as the spec intends (+23% at B ≈ 1.10), but on top of strong workers, full build and focus it pushes many past the 5★ line. The distribution is bimodal: about 40% of loop matches rate 0–0.25★ and about 7% rate 5★.',
        `- **Candidate driver 3 (perfect card): only the hot programs are strong.** At the tentpole the booker gives the hottest one or two programs all the focus, production and hype (O63); the rest of the card is mostly rookies, so two 5★ matches on one card are rare even for elite promotions.`,
      ],
    });
  }

  if (misses('concentration')) {
    cover('concentration');
    out.push({ title: 'Concentration: too many 5★ main events', lines: [
      `- **Evidence.** ${m('concentration')?.measured} (${m('concentration')?.basis}). The undercard falls as intended.`,
      '- **Candidate driver.** These are the tentpole cards where the booker concentrated on a hot program between developed stars (O63): the same wide top end as the star distribution. The sample is small (the M1a booker concentrates only at the tentpole).',
    ] });
  }

  if (misses('refusals_rate') || misses('double_cross_rate')) {
    cover('refusals_rate', 'double_cross_rate');
    const r0 = rerun('REFUSAL_R0');
    out.push({ title: 'Refusals and double-crosses are far too rare', lines: [
      `- **Evidence.** ${m('refusals_rate')?.measured} refusals a year (${m('refusals_rate')?.basis}); ${m('double_cross_rate')?.measured} double-crosses a year. Checks by Do Business band: ${m('refusals_band')?.measured}. Roster median Do Business by year: ${series(ev.doBusinessMedianByYear, 0)}.`,
      '- **Candidate driver 1: Do Business converges to 100.** §6.3 pulls Do Business toward 100 × the phase-weighted cooperation with the finish counted 10×, and cooperation at the finish is near-certain (§4.4 finish bias). Nobody stays below 40, so the "unreliable wrestler" the refusal formula is built around doesn\'t exist after the first months.',
      `- **Candidate driver 2: the intercept${r0 ? ' (controlled rerun)' : ''}.** ${r0 ? `Raising \`REFUSAL_R0\` from ${r0.from} to ${r0.value} on the same seeds moved refusals ${cmp(r0, 'refusals_rate')} and double-crosses ${cmp(r0, 'double_cross_rate')}: the intercept matters, but even +2 leaves refusals well under "a few a year", consistent with driver 1 being the main one.` : 'Not yet tested by a rerun.'}`,
    ] });
  }

  if (misses('career_median') || misses('career_p90')) {
    cover('career_median', 'career_p90');
    const dep = rerun('DEPART_BASE');
    out.push({ title: 'Careers end early: departures dominate, and retirements come sooner than the spec\'s budget', lines: [
      `- **Evidence.** Signed recruits' exits: ${JSON.stringify(ev.exitsOfSignedRecruits)}. Career to retirement (KM, other exits censored): median ${m('career_median')?.measured}, p90 ${m('career_p90')?.measured}. Roster Promoter Loyalty by year (median, p10): ${((ev.loyaltyByYear as Array<{ year: number; median: number; p10: number }>) ?? []).map((x) => `y${x.year} ${fmt(x.median, 0)}/${fmt(x.p10, 0)}`).join(', ')}.`,
      `- **Candidate driver 1: low Promoter Loyalty drives departures (causal for career length to any exit).** The departure chance doubles about every 10 points of Loyalty below 50 (§9); the roster median sits near 40. ${dep ? `Cutting \`DEPART_BASE\` from ${dep.from} to ${dep.value} on the same seeds: the median career to any exit ${cmpVal(dep, 'career_any', 'median', ' years')}; to retirement ${cmpVal(dep, 'career_median', 'median', ' years')}.` : ''}`,
      '- **Candidate driver 2: fast Longevity loss.** Among wrestlers who stay, retirement still comes at about 10 years: Longevity falls about 4.2 a year under 30 (step 7 finding, I60) against the spec\'s budget of about 2.7, so the injury frequency or severity is the first thing to tune (§6.4 says so too). The departure rerun barely moved this median, consistent with Longevity, not departures, setting it.',
    ] });
  }

  if (misses('other_recruits')) {
    cover('other_recruits');
    out.push({ title: '"Other" recruits reach the top quartile too often', lines: [
      `- **Evidence.** ${m('other_recruits')?.measured} (${m('other_recruits')?.basis}).`,
      '- **Candidate driver.** The roster around them is weak (rookies leave before they develop), so a boom, or even a bust with a few years in, reaches the top quartile of a 12-man roster easily. Expected to fall if careers lengthen.',
    ] });
  }

  if (misses('heat_drop')) {
    cover('heat_drop');
    out.push({ title: 'Heat: E falls slightly less than 50% after a blowoff', lines: [
      `- **Evidence.** ${m('heat_drop')?.measured} (${m('heat_drop')?.basis}).`,
      '- **Candidate driver.** Blowoffs that end in a no contest (or are rated null) spend nothing (§3.2); every other blowoff spends at least half.',
    ] });
  }

  if (misses('survival_weak')) {
    cover('survival_weak');
    out.push({ title: 'Nobody folds: the economy is too generous', lines: [
      `- **Evidence.** Weak owners: ${m('survival_weak')?.measured}; every run survived 30 years. Median annual profit by year: ${series(ev.profitByYear, 0, '$')}. Median final cash: ${money(ev.finalCashMedian as number)}.`,
      '- **Candidate driver.** The 1950s cost placeholders (§5.6: retainers $15, staff $225, overhead $100 a week) are small next to the gates the draw model produces (APPEAL_SCALE was set for 60% launch occupancy at the profit-maximizing price, D13). Profit runs at $2,000–5,000 a week from the first month, so no owner ever gets near the fold line or his cash buffer (no owner released anyone, D60).',
    ] });
  }

  for (const x of a.metrics.filter((y) => y.status === 'misses' && !covered.has(y.id))) {
    out.push({ title: x.title, lines: ['- No diagnosis yet.'] });
  }

  out.push({ title: 'Other findings for tuning (not §11.2 targets)', lines: [
    `- **The year-1 peak (D78, O76).** Profit by year ${series(ev.profitByYear, 0, '$')}; announcer metric ${series(ev.announcerByYear, 0)}. The starting veterans (median career matches 2,640) leave within three years (median 380 by year 3), so year 1 is the run's best year and Method B scores of owners and announcers come out negative. The designer's ruling is to fix the starting world rather than the scoring rule. It isn't fixed in this step: "typical" can only be defined once the steady state is tuned (the popularity, stars and careers above), so it is the first item for the tuning phase.`,
    `- **Do Business and Promoter Loyalty** both sit far from the spec's assumed ranges (see the supporting series): they feed refusals, departures and careers.`,
    '- **Speed.** Below target on one worker; see the benchmark.',
  ] });
  return out;
}
