/**
 * `sim air` (I439, docs/BROADCAST-REPORT.md): what the broadcast's offers are worth over a career. Each seed is one new
 * career on the page's own rules. It takes the station's first pilot and plays two years from its first broadcast under
 * each plan, on the same luck; only what goes on the air differs:
 *
 * - `none`: the station is told no, every time.
 * - `today`: the game before the offers, on the booker's old broadcast pick.
 * - `booker`: whatever the booker would pick.
 * - `audience`, `feud`, `star`, `show`, `town`: that reason whenever the week offers it, the audience when it doesn't.
 * - `never`: anything but the audience while there's anything else.
 * - `reader`: whatever is worth the most, counting what each broadcast does for the station's next verdict.
 *
 *   pnpm sim air --seeds 1-120 [--weeks 104] [--plans booker,audience] [--out out/air]
 *   pnpm sim air --study ledger --seeds 901-940     weekly money and matched star follow-ups
 *   pnpm sim air --study rest --plans none,booker,reader --seeds 1101-1220
 *   pnpm sim air --worth --seeds 1-60        what heat, Star Power and popularity bring in over 26 weeks
 *
 * The seeds are shared between up to four processes. Writes air-rows.json and air-report.md.
 */
import { fork } from 'node:child_process';
import { writeFileSync } from 'node:fs';
import { availableParallelism } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { loadPinnedConstants, type Constants } from '@payoff/constants';
import {
  AIR, DEFAULT_HOOKS, HARBOR_STYLE, JUDGED_EPISODES, RENEW_BAR, airWorth, careerOpening, createDraftWorld, draftContracts, generateDraftPool, heatMoved,
  officeDraft, onAir, readOption, renewalCount, sizesOf, tick, withTvMarket, worldHash,
  type AirChoice, type AirOffer, type AirOption, type AirRead, type AirReason, type AirResult, type MomentAnswer, type OfferContext, type SimHooks, type World,
} from '@payoff/engine';
import { ensureDir } from './outputs';
import { runIdentity } from './run';
import { tracePlan, weeklyLedger } from './air-ledger';
import { TRIALS, keepPower, longerWorth, studyMenu, studyProposal, studyStats, type Credit, type Trial } from './air-study';

export type AirPlan = 'none' | 'today' | 'booker' | AirReason | 'never' | 'reader';
const REASONS: readonly AirReason[] = ['audience', 'feud', 'star', 'show', 'town'];
export const AIR_PLANS: readonly AirPlan[] = ['none', 'today', 'booker', ...REASONS, 'never', 'reader'];
export const AIR_WEEKS = 104;

/**
 * What one more season on the air is worth to a player who reads the week, in dollars. Careers the station renewed came to
 * about $10,000 a year more than the ones it dropped; a reader who puts it at $3,000 gives up too many verdicts.
 */
const SEASON = 10_000;
/** An ordinary "Win the audience" week: what the reader expects of the weeks still to come. */
const TO_COME = { MEAN: 22.6, SD: 4.2 };

interface Odds { readonly flop: number; readonly fire: number }
export interface AirAired {
  readonly week: number; readonly reason: AirReason; readonly form: string; readonly result: AirResult;
  readonly offered: readonly AirReason[];
  /** The chances on the card, and the same chances once a live moment was answered. */
  readonly shown: Odds; readonly flop: number; readonly fire: number; readonly moment: MomentAnswer | null;
  /** This week's audience is one the station counts. */
  readonly counts: boolean;
  /** Which offer was worth the most this week to a player who reads it. */
  readonly best: AirReason;
  readonly audience: number;
  /** The 8-in-10 range held what happened, for its own measure and for the audience. */
  readonly held: boolean; readonly heldAudience: boolean;
  readonly stars: number | null; readonly missing: boolean; readonly tickets: number; readonly dollars: number;
}
export interface AirRow {
  readonly seed: number; readonly plan: AirPlan; readonly from: number; readonly hash: string;
  /** Cash as the first broadcast's week opens, then a year on, then two (or wherever a shorter run ended), in dollars. */
  readonly cash: readonly number[];
  readonly folded: boolean; readonly renewed: boolean;
  /** Verdicts after the first, a later deal's among them: renewed, of how many. */
  readonly seasons: readonly [number, number];
  readonly breakouts: number;
  readonly ratings: readonly [number, number];
  /** Every match on the road on a night the show went out: how many, their stars and their stars squared. */
  readonly road: readonly [number, number, number];
  readonly shows: readonly AirAired[];
}

/** A new career as the page starts one. */
export function airOpening(seed: number, c: Constants, tvRules = true): World {
  const pool = generateDraftPool(runIdentity(seed, c), c), economy = { version: 2 } as const, career = careerOpening([], 'trade-v1', 'living-v1');
  return withTvMarket(createDraftWorld(pool, officeDraft(pool, 'booker', draftContracts(pool, c, economy, career.openingPay)), c, {
    career, economy, style: HARBOR_STYLE, premises: true, presence: true, townMemory: true, styleFit: true, settledMemory: true, halls: true, admission: true, finishes: true,
    feuds: true, promos: true, promoEnds: true, starPowerRules: 'walk-v1', repeatRules: 'rotate-v1', nightRules: 'night-v1', townRules: 'tastes-v1', ...(tvRules ? { tvRules: 'offers-v1' as const } : {}),
  }));
}

const asked = (w: World): boolean => w.tv?.status === 'offered' && w.tv.offered === w.week + 1;

/** A career played by its office and booker to the week the station first writes. */
export function toFirstOffer(seed: number, c: Constants, tvRules = true): World {
  let w = airOpening(seed, c, tvRules);
  while (!asked(w) && w.week < 104 && w.status === 'running') w = tick(w, { constants: c, hooks: DEFAULT_HOOKS }).world;
  return w;
}

/** The chance the station renews, with this week's audience in and ordinary weeks after it. */
function renewal(ctx: OfferContext, audience: number): number {
  const r = renewalCount(ctx.tv, ctx.calendar.week)!, left = r.toCome - 1;
  const need = JUDGED_EPISODES * RENEW_BAR - r.counted.reduce((a, e) => a + e.audience, 0) - audience;
  if (left <= 0) return need <= 0 ? 1 : 0;
  const z = (need - left * TO_COME.MEAN) / (TO_COME.SD * Math.sqrt(left));
  return 1 / (1 + Math.exp(1.7 * z));
}

const countsNow = (ctx: OfferContext): boolean => { const r = renewalCount(ctx.tv, ctx.calendar.week); return !!r && ctx.calendar.week >= r.first && ctx.calendar.week <= r.by; };

/** What a broadcast is worth to a player who reads the week: what it does for the office, and for the station's verdict when this week counts. */
export function readerWorth(ctx: OfferContext, offer: AirOffer, option: AirOption, read: AirRead = option.read, trial?: Trial): number {
  // The booker's own sums, without his rule about the station's number.
  const { rolling: _rolling, ...tv } = ctx.tv, own = airWorth({ ...ctx, tv: { ...tv, status: 'renewed' } }, offer, { ...option, read })
    + (trial === 'lasting' && offer.reason === 'star' ? longerWorth(read, ctx.constants) : 0);
  if (!countsNow(ctx)) return own;
  const finish = option.matchId === null ? null : ctx.card.matches.find((m) => m.id === option.matchId)?.finish ?? null;
  let sum = 0, all = 0;
  for (let z = -3; z <= 3; z += 0.25) {
    const weight = Math.exp(-z * z / 2);
    sum += weight * renewal(ctx, sizesOf(offer.reason, option.form, read.mean + z * read.spread, finish).audience!); all += weight;
  }
  return own + (SEASON * sum) / all;
}

/** A plan's own pick; null leaves it to the booker. */
export function pickOf(plan: AirPlan, ctx: OfferContext, offers: readonly AirOffer[], trial?: Trial): AirChoice | null {
  if (plan === 'none' || plan === 'today' || plan === 'booker') return null;
  if (plan === 'reader' || plan === 'never') {
    const from = plan === 'never' && offers.length > 1 ? offers.filter((o) => o.reason !== 'audience') : offers;
    const all = from.flatMap((offer) => offer.options.map((option) => ({ offer, option, worth: readerWorth(ctx, offer, option, option.read, trial) })));
    const top = all.reduce((a, b) => (b.worth > a.worth ? b : a));
    return { reason: top.offer.reason, option: top.option.id };
  }
  const offer = offers.find((o) => o.reason === plan) ?? offers.find((o) => o.reason === 'audience')!;
  return { reason: offer.reason, option: offer.options[0]!.id };
}

const active = (w: World): string[] => w.promotion?.roster.filter((id) => w.wrestlers[id]!.status === 'active') ?? [];
const ranked = (w: World, ids: readonly string[]): string[] => [...ids].sort((a, b) => w.wrestlers[b]!.starPower - w.wrestlers[a]!.starPower || (a < b ? -1 : 1));

/** One career from the station's first letter, `weeks` weeks past its first broadcast, on one plan. */
export function playAir(start: World, plan: AirPlan, c: Constants, weeks = AIR_WEEKS, trial?: Trial): AirRow {
  const credits: Credit[] = [];
  let w = start, seen: { context: OfferContext; offers: readonly AirOffer[]; option: AirOption; offer: AirOffer; best: AirReason } | null = null, answered: AirRead | null, answer: MomentAnswer | null = null;
  const hooks: SimHooks = {
    ...DEFAULT_HOOKS,
    ownerDecisions: (input) => { const d = DEFAULT_HOOKS.ownerDecisions(input); return plan !== 'none' && asked(w) ? { ...d, television: 'accept' } : d; },
    chooseAir: ({ context, offers: menu, proposal: normal }) => {
      const offers = trial ? studyMenu(trial, context, menu) : menu;
      const proposal = trial ? studyProposal(trial, context, offers) : normal;
      const own = pickOf(plan, context, offers, trial), choice = own ?? proposal, offer = offers.find((o) => o.reason === choice.reason)!, option = offer.options.find((o) => o.id === choice.option)!;
      const best = offers.map((o) => ({ reason: o.reason, worth: Math.max(...o.options.map((x) => readerWorth(context, o, x, x.read, trial))) })).reduce((a, b) => (b.worth > a.worth ? b : a)).reason;
      seen = { context, offers, offer, option, best }; answered = null; answer = null;
      return own ?? (choice.reason === normal.reason && choice.option === normal.option ? null : choice);
    },
    answerMoment: ({ offer, option, proposal }) => {
      const read = (a: MomentAnswer) => readOption(seen!.context, offer, option, a);
      answer = plan === 'reader' && readerWorth(seen!.context, offer, option, read('bold'), trial) > readerWorth(seen!.context, offer, option, read('safe'), trial) ? 'bold' : plan === 'reader' ? 'safe' : proposal;
      answered = read(answer);
      return answer;
    },
  };
  const from = start.tv!.from, cash: number[] = [], shows: AirAired[] = [];
  let stars = 0, matches = 0, road = [0, 0, 0] as [number, number, number], breakouts = 0, lowly = new Set<string>();
  // Kept as they come: a new deal a year later starts its own list of reviews.
  const verdicts = new Map<number, boolean>();
  while (w.week < from + weeks - 1 && w.status === 'running') {
    const now = w.week + 1, year = (now - from) / 52;
    if (Number.isInteger(year) && year >= 0) {
      cash.push(w.promotion!.cash / 100);
      const order = ranked(w, active(w));
      lowly = new Set(order.slice(Math.ceil(order.length / 2)));
    }
    seen = null; answered = null; answer = null;
    const r = tick(w, { constants: c, hooks });
    w = r.world;
    if (trial === 'lasting') {
      const e = w.tv?.episodes.at(-1);
      if (e?.week === now && e.offer?.reason === 'star' && (e.offer.did.power ?? 0) > 0) {
        credits.push({ id: e.offer.names[0]!, week: now, gain: e.offer.did.power! });
      }
      w = keepPower(w, credits, c);
    }
    for (const v of w.tv?.reviews ?? []) if (v.kind === 'renewal') verdicts.set(v.week, v.ok);
    if (now < from) continue;
    const results = r.events.filter((e) => e.type === 'match_result' && typeof e.payload.starsRaw === 'number');
    for (const e of results) { stars += e.payload.starsRaw as number; matches++; }
    for (const id of ranked(w, active(w)).slice(0, 3)) if (lowly.delete(id)) breakouts++;
    const e = w.tv?.episodes.at(-1), at = seen as { context: OfferContext; offers: readonly AirOffer[]; option: AirOption; offer: AirOffer; best: AirReason } | null;
    if (!e?.offer || e.week !== now || !at) continue;
    for (const m of results) if (m.day === e.day) { const s = m.payload.starsRaw as number; road = [road[0] + 1, road[1] + s, road[2] + s * s]; }
    const { offer: o } = e, card = at.option.read, live = answered as AirRead | null ?? card, own = { audience: o.did.audience, feud: o.did.heat, star: o.did.power, show: o.did.want, town: o.did.popularity }[o.reason];
    const inside = (x: number | undefined, [low, high]: readonly [number, number]) => x !== undefined && x >= low - 1e-9 && x <= high + 1e-9;
    shows.push({
      week: now, reason: o.reason, form: o.form, result: o.result, offered: at.offers.map((x) => x.reason),
      shown: { flop: card.chances.flop, fire: card.chances.fire }, flop: live.chances.flop, fire: live.chances.fire, moment: answer,
      counts: countsNow(at.context), best: at.best, audience: e.audience, held: inside(own, card.range), heldAudience: inside(o.did.audience, live.audience),
      stars: e.bout?.starsRaw ?? null, missing: o.missing !== undefined, tickets: o.tickets?.count ?? 0, dollars: (o.tickets?.cents ?? 0) / 100,
    });
  }
  while (cash.length < Math.max(2, Math.ceil(weeks / 52) + 1)) cash.push((w.promotion?.cash ?? 0) / 100);
  const [first = false, ...later] = verdicts.values();
  return {
    seed: start.identity.seed, plan, from, hash: worldHash(w), cash, folded: w.status !== 'running', renewed: first,
    seasons: [later.filter(Boolean).length, later.length], breakouts, ratings: [stars, matches], road, shows,
  };
}

const sum = (xs: readonly number[]): number => xs.reduce((a, b) => a + b, 0);
const mean = (xs: readonly number[]): number => (xs.length ? sum(xs) / xs.length : NaN);
/** The mean's own standard error. */
const give = (xs: readonly number[]): number => { const m = mean(xs); return Math.sqrt(sum(xs.map((x) => (x - m) ** 2)) / Math.max(1, xs.length - 1) / xs.length); };
const median = (xs: readonly number[]): number => { const s = [...xs].sort((a, b) => a - b), k = (s.length - 1) / 2; return s.length ? (s[Math.floor(k)]! + s[Math.ceil(k)]!) / 2 : NaN; };
const pct = (x: number, digits = 0): string => (Number.isFinite(x) ? `${(100 * x).toFixed(digits)}%` : 'n/a');
const money = (x: number): string => `${x < 0 ? '−' : ''}$${Math.round(Math.abs(x)).toLocaleString('en-US')}`;

/** Every limit, whether it held, and the tables behind it. */
export function airReport(rows: readonly AirRow[], c: Constants): { text: string; passed: boolean } {
  const of = (plan: AirPlan) => rows.filter((r) => r.plan === plan).sort((a, b) => a.seed - b.seed), none = new Map(of('none').map((r) => [r.seed, r]));
  /** What a plan came to over no television, by seed: `k` is years on. */
  const over = (plan: AirPlan, k: number) => of(plan).map((r) => (r.cash[k]! - r.cash[0]!) - (none.get(r.seed)!.cash[k]! - none.get(r.seed)!.cash[0]!));
  const last = Math.max(1, (rows[0]?.cash.length ?? 2) - 1), years = last, booker = of('booker'), shows = booker.flatMap((r) => r.shows), all = rows.flatMap((r) => r.shows), happened = all.filter((s) => !s.missing);
  const seeds = [...new Set(rows.map((r) => r.seed))].sort((a, b) => a - b), singles = REASONS.filter((p) => of(p).length);
  const at = new Map(singles.map((p) => [p, over(p, last)]));
  const wins = new Map(singles.map((p) => [p, seeds.filter((_, i) => singles.every((q) => q === p || at.get(p)![i]! > at.get(q)![i]!)).length]));
  const most = [...wins].sort((a, b) => b[1] - a[1])[0]!;
  const yearOf = (plan: AirPlan) => over(plan, last).map((x) => x / years), renewed = (plan: AirPlan) => mean(of(plan).map((r) => Number(r.renewed)));
  const share = (xs: readonly AirAired[], f: (s: AirAired) => boolean) => xs.filter(f).length / Math.max(1, xs.length);
  const rating = (rs: readonly AirRow[]) => sum(rs.map((r) => r.ratings[0])) / Math.max(1, sum(rs.map((r) => r.ratings[1])));
  const extra = (mean(booker.map((r) => r.breakouts)) - mean([...none.values()].map((r) => r.breakouts))) / years, ratio = rating(booker) / rating([...none.values()]) - 1;
  const calm = happened.filter((s) => s.moment === null), off = mean(happened.map((s) => s.flop)) - share(happened, (s) => s.result === 'flop');
  const bestMix = mean(yearOf('reader')) - Math.max(...singles.map((p) => mean(yearOf(p))));
  const limits: readonly (readonly [string, string, string, boolean])[] = [
    ['No single offer is best in more than 4 worlds in 10', '≤ 40%', `${most[0]} in ${pct(most[1] / Math.max(1, seeds.length))}`, most[1] <= 0.4 * seeds.length],
    ['A mix that reads the week beats every single offer', 'above $0 a year', `${money(bestMix)} a year over the best of them`, bestMix > 0],
    ['Renewed on the booker’s picks', '60% to 75%', pct(renewed('booker')), renewed('booker') >= 0.6 && renewed('booker') <= 0.75],
    ['Renewed always going for the audience', '≥ 90%', pct(renewed('audience')), renewed('audience') >= 0.9],
    ['Renewed never going for it', '≤ 35%', pct(renewed('never')), renewed('never') <= 0.35],
    ['A year’s cash on the booker’s picks, over no television', '$3,000 to $8,000', `${money(mean(yearOf('booker')))} ± ${money(give(yearOf('booker')))}`, mean(yearOf('booker')) >= 3000 && mean(yearOf('booker')) <= 8000],
    ['A year’s cash for a good reader, over no television', 'up to about $15,000', `${money(mean(yearOf('reader')))} ± ${money(give(yearOf('reader')))}`, mean(yearOf('reader')) > mean(yearOf('booker')) && mean(yearOf('reader')) <= 16000],
    ['Flops, on the booker’s picks', '10% to 25%', pct(share(shows, (s) => s.result === 'flop'), 1), share(shows, (s) => s.result === 'flop') >= 0.1 && share(shows, (s) => s.result === 'flop') <= 0.25],
    ['Catches fire, on the booker’s picks', '5% to 12%', pct(share(shows, (s) => s.result === 'fire'), 1), share(shows, (s) => s.result === 'fire') >= 0.05 && share(shows, (s) => s.result === 'fire') <= 0.12],
    ['Extra breakout stars a year', '≤ 0.5', extra.toFixed(2), extra <= 0.5],
    ['Match ratings against no television', 'within 2%', `${ratio >= 0 ? '+' : '−'}${pct(Math.abs(ratio), 2)}`, Math.abs(ratio) <= 0.02],
    ['The range holds the result', '80%, give or take 3', pct(share(happened, (s) => s.heldAudience), 1), Math.abs(share(happened, (s) => s.heldAudience) - 0.8) <= 0.03],
    ['The chance of a flop is right', 'within 3 points', `${(100 * Math.abs(off)).toFixed(1)} points`, Math.abs(off) <= 0.03],
  ];
  const out = ['# What the broadcasts come to', '', `${seeds.length} new careers (seeds ${seeds[0]} to ${seeds.at(-1)}), ${rows.length ? Math.round(years * 52) : 0} weeks from the first broadcast, ${all.length.toLocaleString('en-US')} broadcasts.`, '',
    '## The limits', '', '| Limit | Target | Came to | |', '|---|---|---|---|', ...limits.map(([a, b, x, ok]) => `| ${a} | ${b} | ${x} | ${ok ? 'pass' : '**miss**'} |`), ''];
  out.push('## By plan', '', 'Cash is over the same career without television, a year on average.', '', '| Plan | First year | A year, both years | Middle career | Best single offer in | Renewed first | Later seasons | Audience | Flops | Fire | Breakouts a year | Folded |', '|---|---|---|---|---|---|---|---|---|---|---|---|');
  for (const plan of AIR_PLANS) {
    const rs = of(plan), xs = rs.flatMap((r) => r.shows);
    if (!rs.length) continue;
    const later = [sum(rs.map((r) => r.seasons[0])), sum(rs.map((r) => r.seasons[1]))] as const, tv = plan !== 'none';
    out.push(`| ${plan} | ${tv ? money(mean(over(plan, 1))) : '—'} | ${tv ? `${money(mean(yearOf(plan)))} ± ${money(give(yearOf(plan)))}` : '—'} | ${tv ? money(median(yearOf(plan))) : '—'} | ${wins.has(plan as AirReason) ? pct(wins.get(plan as AirReason)! / seeds.length) : '—'} | ${tv ? pct(renewed(plan)) : '—'} | ${later[1] ? pct(later[0] / later[1]) : '—'} | ${xs.length ? mean(xs.map((s) => s.audience)).toFixed(1) : '—'} | ${xs.length ? pct(share(xs, (s) => s.result === 'flop')) : '—'} | ${xs.length ? pct(share(xs, (s) => s.result === 'fire')) : '—'} | ${(mean(rs.map((r) => r.breakouts)) / years).toFixed(2)} | ${pct(mean(rs.map((r) => Number(r.folded))))} |`);
  }
  out.push('', '## Which offer is worth the most', '', 'On the booker’s and the reader’s careers: how often each reason was there, was worth the most to a player who reads the week, and was picked.', '');
  for (const [title, counts] of [['Weeks the station counts', true], ['Weeks it doesn’t', false]] as const) {
    const xs = [...booker, ...of('reader')].flatMap((r) => r.shows.filter((s) => s.counts === counts)), by = (plan: AirPlan) => of(plan).flatMap((r) => r.shows.filter((s) => s.counts === counts));
    out.push(`**${title}** (${xs.length})`, '', '| Offer | There | Worth the most | The booker’s pick | The reader’s |', '|---|---|---|---|---|');
    for (const p of REASONS) out.push(`| ${p} | ${pct(share(xs, (s) => s.offered.includes(p)))} | ${pct(share(xs, (s) => s.best === p))} | ${pct(share(by('booker'), (s) => s.reason === p))} | ${pct(share(by('reader'), (s) => s.reason === p))} |`);
    out.push('');
  }
  out.push('## Are the odds right?', '', `${happened.length.toLocaleString('en-US')} broadcasts that went out as planned (${pct(all.length ? 1 - happened.length / all.length : 0, 1)} lost somebody on the night). The chances are the ones on the card, or those after a live moment’s answer.`, '');
  for (const [title, xs] of [['No live moment', calm], ['With a live moment', happened.filter((s) => s.moment !== null)]] as const) for (const [name, key] of [['flop', 'flop'], ['catch fire', 'fire']] as const) {
    out.push(`**${title}, the chance to ${name}**`, '', '| Said | Broadcasts | Said, on average | Happened |', '|---|---|---|---|');
    const sorted = [...xs].sort((a, b) => a[key] - b[key]);
    for (let k = 0; k < 10; k++) {
      const bin = sorted.slice(Math.floor((k * sorted.length) / 10), Math.floor(((k + 1) * sorted.length) / 10));
      if (bin.length) out.push(`| ${pct(bin[0]![key])} to ${pct(bin.at(-1)![key])} | ${bin.length} | ${pct(mean(bin.map((s) => s[key])), 1)} | ${pct(share(bin, (s) => s.result === key), 1)} |`);
    }
    out.push('');
  }
  out.push('## Offer by offer', '', 'Every plan’s broadcasts that went out.', '', '| Offer | Form | Broadcasts | Said to flop | Flopped | Said to catch fire | Did | Audience range held | Own range held | Tickets | Dollars |', '|---|---|---|---|---|---|---|---|---|---|---|');
  for (const p of REASONS) for (const form of [...new Set(happened.filter((s) => s.reason === p).map((s) => s.form))].sort()) {
    const xs = happened.filter((s) => s.reason === p && s.form === form), quiet = xs.filter((s) => s.moment === null);
    out.push(`| ${p} | ${form} | ${xs.length} | ${pct(mean(xs.map((s) => s.flop)))} | ${pct(share(xs, (s) => s.result === 'flop'))} | ${pct(mean(xs.map((s) => s.fire)))} | ${pct(share(xs, (s) => s.result === 'fire'))} | ${pct(share(xs, (s) => s.heldAudience))} | ${pct(share(quiet, (s) => s.held))} | ${mean(xs.map((s) => s.tickets)).toFixed(0)} | ${money(mean(xs.map((s) => s.dollars)))} |`);
  }
  const road = rows.filter((r) => r.plan !== 'none').map((r) => r.road), n = sum(road.map((r) => r[0])), mid = sum(road.map((r) => r[1])) / n, sd = Math.sqrt(sum(road.map((r) => r[2])) / n - mid * mid);
  const shown = happened.filter((s) => s.stars !== null).map((s) => s.stars!), shownMid = mean(shown), shownSd = Math.sqrt(mean(shown.map((x) => (x - shownMid) ** 2)));
  out.push('', '## Stars on the road', '', `On broadcast nights an ordinary road match came to ${mid.toFixed(2)} stars, give or take ${sd.toFixed(2)}, over ${n.toLocaleString('en-US')} matches. The ${shown.length.toLocaleString('en-US')} that went on the air came to ${shownMid.toFixed(2)}, give or take ${shownSd.toFixed(2)}. The rules judge a match against ${AIR.MATCH.MID}, give or take ${AIR.MATCH.SD}.`, '');
  void c;
  return { text: `${out.join('\n')}\n`, passed: limits.every((l) => l[3]) };
}

/** What a gain is worth: the next 26 weeks' cash with it and without it, on the same luck, in dollars for each unit of it. */
export interface WorthRow { readonly seed: number; readonly week: number; readonly heat: number; readonly power: number; readonly popularity: number }
const DOSE = { heat: 0.1, power: 10, popularity: 1 } as const, AFTER = [10, 25, 40, 55, 70, 85] as const, LASTS = 26;

export function measureWorth(seed: number, c: Constants, times = 1): WorthRow[] {
  let w = toFirstOffer(seed, c);
  const from = w.tv?.from ?? 14, run = (x: World, weeks: number, plan: AirPlan = 'booker'): World => {
    let y = x;
    const hooks: SimHooks = { ...DEFAULT_HOOKS, ownerDecisions: (input) => { const d = DEFAULT_HOOKS.ownerDecisions(input); return plan !== 'none' && asked(y) ? { ...d, television: 'accept' } : d; } };
    for (let k = 0; k < weeks && y.status === 'running'; k++) y = tick(y, { constants: c, hooks }).world;
    return y;
  };
  const rows: WorthRow[] = [];
  for (const after of AFTER) {
    w = run(w, from + after - 1 - w.week);
    if (w.status !== 'running' || !w.tv || !onAir(w.tv, w.week)) break;
    const base = run(w, LASTS).promotion?.cash ?? 0, gain = (x: World, k: number) => ((run(x, LASTS).promotion?.cash ?? 0) - base) / 100 / k;
    const names = ranked(w, active(w)), feud = w.relationships.filter((r) => r.program && r.heat).sort((a, b) => b.heat!.exponent * Math.log(b.heat!.base) - a.heat!.exponent * Math.log(a.heat!.base))[0];
    const star = names[Math.min(5, names.length - 1)]!, town = [...w.towns].sort((a, b) => (w.tv!.station.reach[b.id] ?? 0) - (w.tv!.station.reach[a.id] ?? 0))[1]!.id;
    rows.push({
      seed, week: w.week,
      heat: feud ? gain({ ...w, relationships: w.relationships.map((r) => (r === feud ? { ...r, heat: { ...r.heat!, exponent: heatMoved(r.heat!, times * DOSE.heat, c) } } : r)) }, times * DOSE.heat) : NaN,
      power: gain({ ...w, wrestlers: { ...w.wrestlers, [star]: { ...w.wrestlers[star]!, starPower: w.wrestlers[star]!.starPower + times * DOSE.power } } }, times * DOSE.power),
      popularity: gain({ ...w, towns: w.towns.map((t) => (t.id === town ? { ...t, popularity: t.popularity + times * DOSE.popularity } : t)) }, times * DOSE.popularity),
    });
  }
  return rows;
}

export function worthReport(rows: readonly WorthRow[], times: number): string {
  const line = (name: string, key: 'heat' | 'power' | 'popularity') => { const xs = rows.map((r) => r[key]).filter(Number.isFinite); return `| ${name} | ${money(median(xs))} | ${money(mean(xs))} ± ${money(give(xs))} | ${xs.length} |`; };
  return ['# What a gain is worth', '', `The next ${LASTS} weeks’ cash with it against without it, for each unit, from doses of ${times * DOSE.heat} heat, ${times * DOSE.power} Star Power and ${times * DOSE.popularity} popularity.`, '',
    '| Gain | Middle | Average | Careers’ weeks |', '|---|---|---|---|', line('1.00 of a feud’s heat', 'heat'), line('A point of Star Power', 'power'), line('A point of a town’s popularity', 'popularity'), ''].join('\n');
}

/** One career under each plan, all from the same start; `today`'s is the same career without the offers. */
export function playPlans(seed: number, plans: readonly AirPlan[], c: Constants, weeks = AIR_WEEKS, trial?: Trial): AirRow[] {
  const start = toFirstOffer(seed, c);
  return start.tv ? plans.map((plan) => playAir(plan === 'today' ? toFirstOffer(seed, c, false) : start, plan, c, weeks, trial)) : [];
}

type Job = { readonly kind: 'ledger' } | { readonly kind: 'air'; readonly trial?: Trial; readonly plans: readonly AirPlan[]; readonly weeks: number } | { readonly kind: 'worth'; readonly times: number };
function work(job: Job, seeds: readonly number[], c: Constants): unknown[] {
  return seeds.flatMap((seed): unknown[] => {
    if (job.kind === 'ledger') {
      const start = toFirstOffer(seed, c);
      if (!start.tv) throw new Error('No first letter on territory ' + seed);
      return [tracePlan(start, 'show', c), tracePlan(start, 'star', c)];
    }
    if (job.kind === 'worth') return measureWorth(seed, c, job.times);
    return playPlans(seed, job.plans, c, job.weeks, job.trial);
  });
}

/** Shares the seeds between processes; each hands back its rows. */
async function shared<T>(job: Job, seeds: readonly number[]): Promise<T[]> {
  const n = Math.min(job.kind === 'ledger' || (job.kind === 'air' && job.trial) ? 2 : 4, availableParallelism(), seeds.length);
  return (await Promise.all(Array.from({ length: n }, (_, i) => new Promise<T[]>((resolve, reject) => {
    const child = fork(fileURLToPath(import.meta.url), [JSON.stringify({ job, seeds: seeds.filter((_s, k) => k % n === i) })]);
    let rows: T[] | undefined;
    child.on('message', (x) => { rows = x as T[]; });
    child.on('error', reject);
    child.on('exit', (code) => (code === 0 && rows ? resolve(rows) : reject(new Error(`The broadcast harness's worker stopped with ${String(code)}`))));
  })))).flat();
}

export async function runAirHarness(seeds: readonly number[], out: string, c: Constants, plans: readonly AirPlan[] = AIR_PLANS, weeks = AIR_WEEKS): Promise<{ report: string; passed: boolean }> {
  ensureDir(out);
  const rows = await shared<AirRow>({ kind: 'air', plans, weeks }, seeds);
  writeFileSync(join(out, 'air-rows.json'), JSON.stringify(rows));
  const { text, passed } = airReport(rows, c);
  writeFileSync(join(out, 'air-report.md'), text);
  return { report: text, passed };
}

export async function runAirStudy(seeds: readonly number[], out: string, name: string, plans: readonly AirPlan[]): Promise<string> {
  ensureDir(out);
  if (name === 'ledger') {
    const rows = await shared<ReturnType<typeof tracePlan>>({ kind: 'ledger' }, seeds);
    writeFileSync(join(out, 'ledger.json'), JSON.stringify(rows));
    writeFileSync(join(out, 'weekly.csv'), weeklyLedger(rows));
    return JSON.stringify({ careers: rows.length, weeks: rows.flatMap((r) => r.weeks).length, fires: rows.flatMap((r) => r.fires).length });
  }
  const trial = TRIALS.find((t) => t === name);
  if (!trial) throw new Error('sim air --study expects ledger or ' + TRIALS.join(', '));
  const rows = await shared<AirRow>({ kind: 'air', trial, plans, weeks: AIR_WEEKS }, seeds);
  writeFileSync(join(out, trial + '-rows.json'), JSON.stringify(rows));
  return JSON.stringify({ trial, careers: rows.length, best: studyStats(rows) });
}

export async function runWorth(seeds: readonly number[], out: string, times = 1): Promise<string> {
  ensureDir(out);
  const rows = await shared<WorthRow>({ kind: 'worth', times }, seeds), text = worthReport(rows, times);
  writeFileSync(join(out, `worth-${times}.md`), text);
  return text;
}

if (process.send && process.argv[1] === fileURLToPath(import.meta.url)) {
  const { job, seeds } = JSON.parse(process.argv[2]!) as { job: Job; seeds: number[] };
  process.send(work(job, seeds, loadPinnedConstants()));
}
