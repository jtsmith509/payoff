/**
 * `sim tv` (D166, docs/TV-PLAN.md step 2): Wrestling on Channel 6 on the same seeds under different uses of the slot.
 * Each seed starts the scenario as the page does (economy 1, a fresh territory, the deal on the scenario's dates) and
 * plays to its end on the real AI; only the broadcast pick differs:
 *
 * - `none`: the deal taken away: what the promotion does on its live gates alone.
 * - `booker`: the booker's pick every week (the semi-main, the best talker in the hottest pairing).
 * - `builds`: TV builds to the paid show: the loop card's hottest pairing (the feud headed for the paid dates) is kept
 *   off the air; the bout featured is one of them against someone else where there is one, preferring a finish that
 *   leaves something unsettled; the interview is the better talker of the pair.
 * - `gives`: TV gives away the marquee: the loop card's main event, finished clean on the air (the booked finish
 *   changed to clean in broadcast weeks), and its winner on the microphone.
 * - `tease`: the marquee on the air, but left unsettled: the loop card's main event with its finish changed to a
 *   disqualification in broadcast weeks, and the better talker of the pair on the microphone.
 *
 * With `--offers on` (I439) the week goes out on the broadcast's offers instead, and the plans are `sim air`'s: `booker`, a
 * reason every week it's there (`audience`, `feud`, `star`, `show`, `town`), `never` the audience, and a `reader` of the week.
 *
 *   pnpm sim tv --seeds 1-40 [--offers on] [--out out/tv]
 *
 * Writes tv.csv (a row per run) and tv-report.md: renewal, the station's audience, net cash and what TV cost, gates by
 * town paired against `none` on the same seed, the paid dates a settled pairing ran into, and local recognition.
 */
import { writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { constantsHash, type Constants } from '@payoff/constants';
import {
  CHANNEL_SIX, DEFAULT_HOOKS, barsOf, ENGINE_VERSION, RULESET_VERSION, STANDARD_SCENARIO, onAir, pairKey, startChannelSix, talkOf, tick,
  type BroadcastPick, type Card, type FrozenWeek, type SimEvent, type SimHooks, type World,
} from '@payoff/engine';
import { AIR_PLANS, pickOf, type AirPlan } from './air-harness';
import { harnessOffers, pageRules, pageWorld } from './rules';
import { CsvWriter, ensureDir } from './outputs';

export type TvPolicy = 'builds' | 'tease' | 'gives' | Exclude<AirPlan, 'today'>;
export const TV_POLICIES: readonly TvPolicy[] = ['none', 'booker', 'builds', 'tease', 'gives'];
/** The plans when the week goes out on the broadcast's offers. */
export const OFFER_POLICIES = AIR_PLANS.filter((p): p is Exclude<AirPlan, 'today'> => p !== 'today');
const plansOf = (offers: boolean): readonly TvPolicy[] => (offers ? OFFER_POLICIES : TV_POLICIES);

export interface TvRun {
  seed: number; policy: TvPolicy; folded: boolean;
  startCash: number; cash: number;
  /** What the deal paid and cost: the station's fees less production, in cents. */
  tvNet: number;
  renewed: boolean; reviewOk: boolean; pilotScore: number; meanAudience: number;
  /** Gates by town over the pilot and renewal (weeks 14–38), in cents. */
  gates: Record<string, number>;
  /** The big shows from the pilot on (weeks 17 … 38): their gates and the last one's house share. */
  bigGates: number; finalShare: number;
  /** The final big show's gate (cents), its demand over capacity, and its ticket price (cents). */
  finalGate: number; finalDemand: number; finalPrice: number;
  /** Paid nights in covered towns within two weeks of a pairing's episode: after a clean, a dirty, and an unsettled result. */
  afterClean: number; afterDirty: number; afterOpen: number;
  /** Local recognition at the end, by town: the best wrestler's and the mean of the top three. */
  recogTop: Record<string, number>; recogTop3: Record<string, number>;
  /** Paid nights in each town that sold out, weeks 14–38. */
  sellouts: Record<string, number>; nights: Record<string, number>;
}

const heatOf = (frozen: FrozenWeek, a: string, b: string) => frozen.relationships.get(pairKey(a, b))?.heat ?? 0;
/** The loop card's hottest pairing (its match), the feud headed for the paid dates. */
function hottest(card: Card, frozen: FrozenWeek) {
  return [...card.matches].sort((x, y) => heatOf(frozen, ...y.wrestlers) - heatOf(frozen, ...x.wrestlers) || card.matches.indexOf(y) - card.matches.indexOf(x))[0];
}

export function pickFor(policy: TvPolicy, card: Card, frozen: FrozenWeek): BroadcastPick | null {
  if (policy === 'booker' || policy === 'none' || !card.matches.length) return null;
  const hot = hottest(card, frozen)!;
  if (policy === 'gives') { const top = card.matches.at(-1)!; return { matchId: top.id, interview: top.plannedWinner }; }
  if (policy === 'tease') { const top = card.matches.at(-1)!; return { matchId: top.id, interview: [...top.wrestlers].sort((a, b) => talkOf(frozen, b) - talkOf(frozen, a))[0]! }; }
  const n = card.matches.length;
  const others = card.matches.filter((m) => m !== hot);
  const score = (m: Card['matches'][number]) => (m.wrestlers.some((id) => hot.wrestlers.includes(id)) ? 3 : 0) + (m.finish !== 'clean' ? 1 : 0) + card.matches.indexOf(m) / n;
  const bout = [...others].sort((x, y) => score(y) - score(x))[0] ?? null;
  const voice = [...hot.wrestlers].sort((a, b) => talkOf(frozen, b) - talkOf(frozen, a))[0]!;
  return { matchId: bout?.id ?? null, interview: voice };
}

export function runTv(seed: number, c: Constants, policy: TvPolicy, offers = false): TvRun {
  const identity = { seed, scenarioId: STANDARD_SCENARIO, engineVersion: ENGINE_VERSION, rulesetVersion: RULESET_VERSION, constantsHash: constantsHash(c) };
  const { world: start, scenario } = startChannelSix(identity, c, { economy: { version: 1 }, ...pageRules(), ...(Object.keys(pageRules()).length ? { presence: true } : {}), ...(offers ? { tvRules: 'offers-v1' as const } : {}) });
  let w: World = policy === 'none' ? (({ tv: _tv, ...rest }) => Object.freeze(rest) as World)(start) : start;
  const onAirNow = () => !!w.tv && onAir(w.tv, w.week + 1);
  const hooks: SimHooks = {
    ...DEFAULT_HOOKS,
    ...(offers ? { chooseAir: ({ context, offers: there }: Parameters<NonNullable<SimHooks['chooseAir']>>[0]) => pickOf(policy as AirPlan, context, there) } : { chooseBroadcast: ({ card, frozen }: Parameters<NonNullable<SimHooks['chooseBroadcast']>>[0]) => pickFor(policy, card, frozen) }),
    // The marquee on the air: the loop card's main event, finished clean (gives) or by disqualification (tease).
    ...(policy === 'gives' || policy === 'tease' ? { bookCards: (input: Parameters<SimHooks['bookCards']>[0]) => {
      const cards = DEFAULT_HOOKS.bookCards(input);
      if (!onAirNow() || !cards.loop.matches.length) return cards;
      const ms = [...cards.loop.matches], top = ms.at(-1)!;
      // A fall apiece is a draw (D207): settled on the air, the winner takes two falls.
      ms[ms.length - 1] = { ...top, finish: policy === 'gives' ? 'clean' : 'dq', ...(top.falls === '1-1' ? { falls: '2-1' as const } : {}) };
      return { ...cards, loop: { ...cards.loop, matches: ms } };
    } } : {}),
  };
  const towns = w.towns.map((t) => t.id);
  const zero = () => Object.fromEntries(towns.map((t) => [t, 0])) as Record<string, number>;
  const gates = zero(), sellouts = zero(), nights = zero();
  let tvNet = 0, bigGates = 0, finalShare = 0, finalGate = 0, finalDemand = 0, finalPrice = 0;
  const weekEvents: Array<{ week: number; events: readonly SimEvent[] }> = [];
  while (w.week < CHANNEL_SIX.endWeek && w.status === 'running') {
    const r = tick(w, { constants: c, hooks });
    w = r.world;
    weekEvents.push({ week: w.week, events: r.events });
    for (const l of r.ledger) {
      if (l.account === 'tv_production' || l.account === 'tv_rights') tvNet += l.amount;
      if (l.account === 'gate' && l.townId && w.week >= CHANNEL_SIX.pilotWeek) gates[l.townId] = (gates[l.townId] ?? 0) + l.amount;
    }
    if (w.week < CHANNEL_SIX.pilotWeek) continue;
    for (const e of r.events) {
      if (e.type !== 'show' || !e.townId) continue;
      nights[e.townId]!++;
      if ((e.payload.attendance as number) >= (e.payload.capacity as number)) sellouts[e.townId]!++;
      if (e.payload.kind !== 'loop') {
        const settled = r.events.find((x) => x.type === 'night_settled' && x.day === e.day);
        bigGates += (settled?.payload.gate as number) ?? 0;
        if (w.week === CHANNEL_SIX.endWeek) {
          finalShare = (e.payload.attendance as number) / (e.payload.capacity as number);
          finalGate = (settled?.payload.gate as number) ?? 0;
          finalDemand = ((e.payload.demand as number | null) ?? 0) / (e.payload.capacity as number);
          finalPrice = e.payload.price as number;
        }
      }
    }
  }
  const tv = w.tv;
  const reach = tv?.station.reach ?? {};
  // Paid nights a pairing worked in a covered town within two weeks of its episode, by how the episode ended.
  let afterClean = 0, afterDirty = 0, afterOpen = 0;
  for (const ep of tv?.episodes ?? []) {
    if (!ep.bout) continue;
    const key = pairKey(...ep.bout.wrestlers);
    for (const { week, events } of weekEvents) {
      if (week <= ep.week || week > ep.week + 2) continue;
      const n = events.filter((e) => e.type === 'match_result' && e.townId && (reach[e.townId] ?? 0) > 0 && pairKey(...(e.participants as [string, string])) === key).length;
      if (ep.bout.finish === 'clean') afterClean += n; else if (ep.bout.finish === 'dirty') afterDirty += n; else afterOpen += n;
    }
  }
  const recogTop = zero(), recogTop3 = zero();
  for (const t of towns) {
    const vs = Object.values(tv?.recognition ?? {}).map((byTown) => byTown[t] ?? 0).sort((a, b) => b - a);
    recogTop[t] = vs[0] ?? 0;
    recogTop3[t] = vs.slice(0, 3).reduce((a, b) => a + b, 0) / 3;
  }
  const renewal = tv?.reviews.find((r) => r.kind === 'renewal');
  const pilot = (tv?.episodes ?? []).filter((e) => e.week <= CHANNEL_SIX.decideWeek);
  return {
    seed, policy, folded: w.status === 'folded' || !w.promotion, startCash: scenario.startCash, cash: w.promotion?.cash ?? 0, tvNet,
    renewed: tv?.status === 'renewed', reviewOk: tv?.reviews.find((r) => r.kind === 'review')?.ok ?? false, pilotScore: renewal?.score ?? 0,
    meanAudience: pilot.length ? pilot.reduce((a, e) => a + e.audience, 0) / pilot.length : 0,
    gates, bigGates, finalShare, finalGate, finalDemand, finalPrice, afterClean, afterDirty, afterOpen, recogTop, recogTop3, sellouts, nights,
  };
}

const pct = (n: number, d: number) => (d ? `${Math.round((100 * n) / d)}%` : '—');
const dollars = (cents: number) => `${cents < 0 ? '−' : ''}$${Math.round(Math.abs(cents) / 100).toLocaleString('en-US')}`;
function quantile(xs: readonly number[], q: number): number {
  if (!xs.length) return NaN;
  const s = [...xs].sort((a, b) => a - b), i = (s.length - 1) * q, lo = Math.floor(i), hi = Math.ceil(i);
  return s[lo]! + (s[hi]! - s[lo]!) * (i - lo);
}
const median = (xs: readonly number[]) => quantile(xs, 0.5);
const mean = (xs: readonly number[]) => (xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : NaN);

export function renderTvReport(runs: readonly TvRun[], seeds: readonly number[], c: Constants): string {
  const towns = Object.keys(runs[0]?.gates ?? {}), policies = [...new Set(runs.map((r) => r.policy))];
  const base = new Map(runs.filter((r) => r.policy === 'none').map((r) => [r.seed, r]));
  const out: string[] = [];
  out.push('# Wrestling on Channel 6 — policy harness', '');
  out.push(`Engine ${ENGINE_VERSION}, ruleset ${RULESET_VERSION}, constants \`${constantsHash(c)}\`. ${seeds.length} territories (seeds ${seeds[0]}–${seeds.at(-1)}), economy 1, a fresh territory from week 1; the pilot broadcasts weeks ${CHANNEL_SIX.pilotWeek}–${CHANNEL_SIX.decideWeek}, renewed to week ${CHANNEL_SIX.endWeek}. Production ${dollars(CHANNEL_SIX.production)} a week against a pilot fee of ${dollars(CHANNEL_SIX.pilotFee)} and ${dollars(CHANNEL_SIX.fee)} renewed. Deltas are paired against \`none\` on the same seed.`, '');
  out.push('## By policy', '', '| Policy | Folded | Renewed | Halfway letter on course | Station score p25 / median / p75 | TV money, median | Cash at the end, median | Δ cash vs none, p25 / median / p75 | Δ big-show gates vs none, median | Final big show house, median |', '|---|---|---|---|---|---|---|---|---|---|');
  for (const p of policies) {
    const rs = runs.filter((r) => r.policy === p);
    const d = (f: (r: TvRun) => number) => rs.filter((r) => base.has(r.seed)).map((r) => f(r) - f(base.get(r.seed)!));
    const dc = d((r) => r.cash);
    out.push(`| ${p} | ${pct(rs.filter((r) => r.folded).length, rs.length)} | ${p === 'none' ? '—' : pct(rs.filter((r) => r.renewed).length, rs.length)} | ${p === 'none' ? '—' : pct(rs.filter((r) => r.reviewOk).length, rs.length)} | ${p === 'none' ? '—' : [0.25, 0.5, 0.75].map((q) => quantile(rs.map((r) => r.pilotScore), q).toFixed(1)).join(' / ')} | ${dollars(median(rs.map((r) => r.tvNet)))} | ${dollars(median(rs.map((r) => r.cash)))} | ${p === 'none' ? '—' : [0.25, 0.5, 0.75].map((q) => dollars(quantile(dc, q))).join(' / ')} | ${p === 'none' ? '—' : dollars(median(d((r) => r.bigGates)))} | ${Math.round(100 * median(rs.map((r) => r.finalShare)))}% |`);
  }
  out.push('', '## The September big show', '', 'Its gate, its demand over the building\'s capacity (above 1: people turned away) and its price, p25 / median / p75.', '');
  out.push('| Policy | Gate | Demand ÷ capacity | Price |', '|---|---|---|---|');
  for (const p of policies) {
    const rs = runs.filter((r) => r.policy === p);
    const q3 = (f: (r: TvRun) => number, fmt: (x: number) => string) => [0.25, 0.5, 0.75].map((q) => fmt(quantile(rs.map(f), q))).join(' / ');
    out.push(`| ${p} | ${q3((r) => r.finalGate, dollars)} | ${q3((r) => r.finalDemand, (x) => x.toFixed(2))} | ${q3((r) => r.finalPrice, (x) => `${(x / 100).toFixed(2)}`)} |`);
  }
  out.push('', '## The verdict\'s candidate goals', '', 'Share of runs meeting each: renewed; more cash than at the start; the September big show grossing at least each amount.', '');
  const bar = barsOf(CHANNEL_SIX, pageWorld()).houseGate;
  const GATE_GRID = [...new Set([600_000, 700_000, 800_000, 900_000, bar])].sort((a, b) => a - b);
  out.push(`| Policy | Renewed | Cash up | ${GATE_GRID.map((g) => `Gate ≥ ${dollars(g)}`).join(' | ')} | All three at ${dollars(bar)} |`, `|---|---|---|${GATE_GRID.map(() => '---').join('|')}|---|`);
  for (const p of policies) {
    const rs = runs.filter((r) => r.policy === p);
    out.push(`| ${p} | ${p === 'none' ? '—' : pct(rs.filter((r) => r.renewed).length, rs.length)} | ${pct(rs.filter((r) => !r.folded && r.cash > r.startCash).length, rs.length)} | ${GATE_GRID.map((g) => pct(rs.filter((r) => r.finalGate >= g).length, rs.length)).join(' | ')} | ${p === 'none' ? '—' : pct(rs.filter((r) => r.renewed && !r.folded && r.cash > r.startCash && r.finalGate >= bar).length, rs.length)} |`);
  }
  out.push('', '## Gates by town, weeks 14–38', '', 'Median gate over the pilot and renewal, and the median paired change against `none`; the signal reaches A fully, B at 0.55, C at 0.3, and not D or E.', '');
  out.push(`| Policy | ${towns.map((t) => `${t} gate · Δ`).join(' | ')} |`, `|---|${towns.map(() => '---').join('|')}|`);
  for (const p of policies) {
    const rs = runs.filter((r) => r.policy === p);
    out.push(`| ${p} | ${towns.map((t) => `${dollars(median(rs.map((r) => r.gates[t]!)))} · ${p === 'none' ? '—' : dollars(median(rs.filter((r) => base.has(r.seed)).map((r) => r.gates[t]! - base.get(r.seed)!.gates[t]!)))}`).join(' | ')} |`);
  }
  out.push('', '## Sold out', '', 'Share of paid nights that sold out, weeks 14–38: where the building is already full, TV can\'t show up in attendance.', '');
  out.push(`| Policy | ${towns.join(' | ')} |`, `|---|${towns.map(() => '---').join('|')}|`);
  for (const p of policies) {
    const rs = runs.filter((r) => r.policy === p);
    out.push(`| ${p} | ${towns.map((t) => pct(rs.reduce((a, r) => a + r.sellouts[t]!, 0), rs.reduce((a, r) => a + r.nights[t]!, 0))).join(' | ')} |`);
  }
  out.push('', '## On the air', '', 'Mean per run: paid nights in covered towns, within two weeks of the pairing\'s episode, after a clean, a dirty and an unsettled result on the air; the pilot\'s mean audience; local recognition at the end (the best wrestler\'s, and the top three\'s mean) by covered town.', '');
  out.push('| Policy | After clean | After dirty | After unsettled | Mean audience | Recognition A (top · top 3) | B | C |', '|---|---|---|---|---|---|---|---|');
  for (const p of policies.filter((x) => x !== 'none')) {
    const rs = runs.filter((r) => r.policy === p);
    const rec = (t: string) => `${mean(rs.map((r) => r.recogTop[t] ?? 0)).toFixed(2)} · ${mean(rs.map((r) => r.recogTop3[t] ?? 0)).toFixed(2)}`;
    out.push(`| ${p} | ${mean(rs.map((r) => r.afterClean)).toFixed(1)} | ${mean(rs.map((r) => r.afterDirty)).toFixed(1)} | ${mean(rs.map((r) => r.afterOpen)).toFixed(1)} | ${mean(rs.map((r) => r.meanAudience)).toFixed(1)} | ${rec(towns[0]!)} | ${rec(towns[1]!)} | ${rec(towns[2]!)} |`);
  }
  return out.join('\n') + '\n';
}

export function runTvHarness(seeds: readonly number[], c: Constants, outDir: string): { runs: TvRun[]; report: string } {
  ensureDir(outDir);
  const runs: TvRun[] = [];
  const csv = new CsvWriter(outDir, 'tv.csv', ['seed', 'policy', 'folded', 'startCash', 'cash', 'tvNet', 'renewed', 'reviewOk', 'pilotScore', 'meanAudience', 'bigGates', 'finalShare', 'finalGate', 'finalDemand', 'finalPrice', 'afterClean', 'afterDirty', 'afterOpen', 'gates', 'recogTop'], `tv harness: one row per run; engine ${ENGINE_VERSION}`);
  for (const seed of seeds) for (const p of plansOf(harnessOffers())) {
    const r = runTv(seed, c, p, harnessOffers());
    runs.push(r);
    csv.row({ ...r, pilotScore: r.pilotScore.toFixed(2), meanAudience: r.meanAudience.toFixed(2), finalShare: r.finalShare.toFixed(4), finalDemand: r.finalDemand.toFixed(3), gates: JSON.stringify(r.gates).replaceAll(',', ';'), recogTop: JSON.stringify(r.recogTop).replaceAll(',', ';') });
  }
  csv.close();
  const report = renderTvReport(runs, seeds, c);
  writeFileSync(join(outDir, 'tv-report.md'), report);
  return { runs, report };
}
