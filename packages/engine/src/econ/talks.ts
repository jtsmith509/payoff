import { defineEntry } from '../registry/types';
import type { Constants } from '@payoff/constants';
import { cents, type Cents } from '../core/money';
import type { Deal, TitleReign, WeekRecord } from '../model/types';
import type { Economy } from '../model/world';
import { offerablePoints, type DealTerms, type RenewalSituation, type Worth } from './payroll';

/**
 * Salary talks (D253, I523; docs/SALARY-TALKS-PROPOSAL.md), in a world whose economy carries `talks`.
 *
 * He asks for a little more than his worth, with reasons he can say. Offer less and he takes it, names his last price or,
 * at an insult, walks out. The last price is the least he'd sign for: it's settled when his letter opens and it's the
 * same however you got there, so trying offers one after another tells a promoter nothing he isn't told the first time.
 * What he remembers is only what he signed for against what he asked, never how the talks went.
 */
export const TALKS = Object.freeze({
  1: Object.freeze({
    /** The weeks of books he looks back over for what his points have paid. */
    WEEKS: 8,
    /** A gate dollar against a sure one: RISK up to RISK_AGE, then RISK_K less a year, at least RISK_MIN. */
    RISK: 0.95, RISK_AGE: 27, RISK_K: 0.01, RISK_MIN: 0.8,
    /** He opens this much over his worth. Under it: his reasons bring the usual ask back to it, so paying the ask costs what it did before the talks. */
    MARKUP: -0.02,
    /** The reasons, as shares of his ask, and the most they come to either way. */
    MAIN: 0.04, SEMI: 0.02, OPENER: -0.03, BELT: 0.05, HAD_BELT: 0.03, PEER: 0.03, YEAR: -0.01, YEARS: 3, PAID: -0.03, CAP: 0.1,
    /** What haggling comes back as, on top of those: what he signed under his ask last time, what the others did over the past year, and the most it adds. */
    BEATEN_K: 0.6, WORD_K: 1.2, HAGGLE_MAX: 0.12, WORD_WEEKS: 52,
    /** Word needs a few stories: the talks count as if this many more had ended at the ask. */
    WORD_FEW: 2,
    /** Paid under his worth (D257): the weeks past the grace come back as this much of what he went without, over a year's worth; a no to a raise adds NO. Inside HAGGLE_MAX with the rest. */
    OWED_K: 0.5, NO: 0.04,
    /** What a no costs his Promoter Loyalty, once, and the weeks before he asks again. A raise pays at least RAISE_HALF of what he asked for. */
    NO_SORE: 3, NO_WEEKS: 13, RAISE_HALF: 0.5,
    /** Half his nights in a slot make it his; three quarters in the first two make him an opener. Fewer nights say nothing. */
    PLACE: 0.5, LOW_PLACE: 0.75, PLACE_NIGHTS: 8,
    /** Somebody who draws no more than this much above him, and is paid at least this much over his worth. */
    PEER_POWER: 1.1, PEER_PAY: 1.3,
    /** How far he'll come down (log): GIVE, more or less for his mood, his loyalty, his pride and the day, inside the two limits. */
    GIVE: 0.08, MOOD_K: 0.4, LOYAL_K: 0.25, EGO_K: 0.2, BIZ_K: 0.15, DAY_K: 0.5, GIVE_MIN: 0.015, GIVE_MAX: 0.17,
    /** Beaten down by this much last time, he gives nothing the next. */
    BEATEN_GIVE: 0.16,
    /** An offer this far under his last price (log 1/0.75) is an insult. */
    INSULT: Math.log(1 / 0.75),
    /** Half a year is worth this much less to him than a year (log), and who may be offered it. */
    SHORT: 0.05, SHORT_WEEKS: 26, SHORT_AGE: 37, SHORT_FALL: 0.9,
    /** What signing does to his Promoter Loyalty: up at his ask, down by this times the cut. */
    GLAD: 4, SORE_K: 50,
  }),
});
export type TalksTable = (typeof TALKS)[1];
export const talksOf = (economy: Economy | undefined): TalksTable | null => (economy?.talks ? TALKS[economy.talks] : null);

const worked = (wk: WeekRecord, id: string) => wk.shows.filter((s) => s.lineup.some((m) => m.wrestlers.includes(id)));

/**
 * What one point has paid him in a week, in cents, over the last WEEKS weeks of books he worked. Under gate points it's
 * one percent of the gates he worked; under the older pool it's what his pay above the guarantee came to. A man who
 * hasn't worked counts what the average man on the cards had.
 */
export function gateValue(history: readonly WeekRecord[], id: string, economy: Pick<Economy, 'version'>, deal: Pick<Deal, 'guarantee' | 'points' | 'signedWeek'> | undefined, week: number, t: TalksTable = TALKS[1]): number {
  const books = history.filter((wk) => wk.week > week - 1 - t.WEEKS || history.length <= t.WEEKS).slice(-t.WEEKS);
  const mean = (xs: readonly number[]) => (xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : null);
  const share = (who: string) => mean(books.map((wk) => worked(wk, who).reduce((a, s) => a + s.gate, 0) / 100).filter((x) => x > 0));
  if (economy.version === 1) {
    const paid = deal ? mean(books.filter((wk) => wk.week >= deal.signedWeek && worked(wk, id).length > 0).map((wk) => Math.max(0, (wk.pay[id] ?? 0) - deal.guarantee) / deal.points)) : null;
    if (paid) return Math.round(paid);
    return 5_000;
  }
  const mine = share(id);
  if (mine !== null) return Math.round(mine);
  const all = new Set(books.flatMap((wk) => wk.shows.flatMap((s) => s.lineup.flatMap((m) => [...m.wrestlers]))));
  return Math.round(mean([...all].sort().map((who) => share(who) ?? 0)) ?? 11_000);
}

/** What he knows about his own place when his letter opens. */
export interface Circumstances {
  readonly age: number;
  /** What a point has paid him in a week, in cents (`gateValue`). */
  readonly perPoint: number;
  /** His nights on the cards over the same weeks, and how many were main events, next to last, or in the first two matches. */
  readonly nights: number; readonly mains: number; readonly semis: number; readonly openers: number;
  /** The championship: his now, or his within the past year. */
  readonly belt: 'now' | 'past' | null;
  /** The best paid man who draws no more than he does. */
  readonly peer: { readonly id: string; readonly guarantee: Cents } | null;
  /** Weeks since he joined. */
  readonly weeksWith: number;
  readonly sour: boolean;
  /** How far under his ask he signed last time, as a share; 0: he got it. Absent: his first deal. */
  readonly cut?: number;
  /** The dollars he went without under this deal, past the grace period (`WrestlerState.owed`), in cents. */
  readonly owed?: number;
  /** He was told no when he asked for a raise under this deal. */
  readonly no?: boolean;
  /** What he's heard: how far under their asks the others have signed over the past year (`wordOf`). */
  readonly word?: number;
}

/** Word gets round: the mean cut in the past year's talks, or none yet. A raise nobody had to ask for counts as an ask met. */
export function wordOf(deals: ReadonlyArray<{ readonly cut?: number; readonly signedWeek: number }>, week: number, t: TalksTable): number {
  const heard = deals.filter((d) => d.cut !== undefined && week - d.signedWeek < t.WORD_WEEKS);
  return heard.length ? heard.reduce((a, d) => a + d.cut!, 0) / (heard.length + t.WORD_FEW) : 0;
}

/** A new man's first spot (D253): the booker owes it to him within FIRST_SPOT_WEEKS of signing. The opening roster is nobody's new man. */
export const FIRST_SPOT_WEEKS = 4;
export const firstSpotOwed = (history: readonly WeekRecord[], id: string, deal: Deal | undefined, week: number): boolean =>
  deal?.since !== undefined && deal.since > 0 && week - deal.since < FIRST_SPOT_WEEKS && !history.some((wk) => wk.week >= deal.since! && worked(wk, id).length > 0);

/** The weeks of books he looks back over. */
const lastWeeks = (history: readonly WeekRecord[], t: TalksTable) => history.slice(-t.WEEKS);

/** What he knows about himself, read from the world's own books as his letter opens. */
export function circumstancesOf(i: {
  readonly id: string; readonly age: number; readonly starPower: number; readonly deal: Deal; readonly owed?: number; readonly no?: boolean; readonly mood: RenewalSituation['mood']; readonly week: number;
  readonly history: readonly WeekRecord[]; readonly economy: Pick<Economy, 'version'>; readonly reigns: readonly TitleReign[];
  /** The rest of the roster on deals. */
  readonly others: ReadonlyArray<{ readonly id: string; readonly starPower: number; readonly guarantee: Cents; readonly signedWeek: number; readonly cut?: number }>;
}, t: TalksTable): Circumstances {
  const slots = lastWeeks(i.history, t).flatMap((wk) => worked(wk, i.id).map((s) => s.lineup.find((m) => m.wrestlers.includes(i.id))!.label));
  const n = (...ls: string[]) => slots.filter((l) => ls.includes(l)).length;
  const his = i.reigns.filter((r) => r.holder === i.id);
  const peer = i.others.filter((o) => o.starPower <= t.PEER_POWER * i.starPower).sort((a, b) => b.guarantee - a.guarantee || (a.id < b.id ? -1 : 1))[0];
  return {
    age: i.age, perPoint: gateValue(i.history, i.id, i.economy, i.deal, i.week, t),
    nights: slots.length, mains: n('main'), semis: n('semi'), openers: n('opener', 'third'),
    belt: his.some((r) => r.ended === undefined) ? 'now' : his.some((r) => i.week - r.ended! < 52) ? 'past' : null,
    peer: peer ? { id: peer.id, guarantee: peer.guarantee } : null,
    weeksWith: i.week - (i.deal.since ?? i.deal.signedWeek), sour: i.mood === 'sour', ...(i.deal.cut !== undefined ? { cut: i.deal.cut } : {}), ...(i.owed ? { owed: i.owed } : {}), ...(i.no ? { no: true } : {}), word: wordOf(i.others, i.week, t),
  };
}

export type ReasonKind = 'main' | 'semi' | 'opener' | 'belt' | 'had_belt' | 'peer' | 'tenure' | 'paid' | 'beaten' | 'word' | 'owed' | 'no';
export interface AskReason { readonly kind: ReasonKind; /** Its share of the ask, up or down. */ readonly share: number; /** Who, for a peer. */ readonly id?: string; /** Whole years, for his time here. */ readonly years?: number }

/** Why his ask isn't simply his worth, largest first. */
export function reasonsFor(worth: Worth, x: Circumstances, t: TalksTable): readonly AskReason[] {
  const out: AskReason[] = [], part = (n: number) => (x.nights >= t.PLACE_NIGHTS ? n / x.nights : 0);
  if (x.belt) out.push({ kind: x.belt === 'now' ? 'belt' : 'had_belt', share: x.belt === 'now' ? t.BELT : t.HAD_BELT });
  if (part(x.mains) >= t.PLACE) out.push({ kind: 'main', share: t.MAIN });
  else if (part(x.mains + x.semis) >= t.PLACE) out.push({ kind: 'semi', share: t.SEMI });
  else if (part(x.openers) >= t.LOW_PLACE) out.push({ kind: 'opener', share: t.OPENER });
  if (x.peer && x.peer.guarantee >= t.PEER_PAY * worth.guarantee) out.push({ kind: 'peer', share: t.PEER, id: x.peer.id });
  const years = Math.min(t.YEARS, Math.floor(x.weeksWith / 52));
  if (years > 0 && !x.sour) out.push({ kind: 'tenure', share: t.YEAR * years, years: Math.floor(x.weeksWith / 52) });
  if (x.cut === 0) out.push({ kind: 'paid', share: t.PAID });
  else if (x.cut) out.push({ kind: 'beaten', share: Math.min(t.HAGGLE_MAX, t.BEATEN_K * x.cut) });
  if (x.owed) out.push({ kind: 'owed', share: Math.min(t.HAGGLE_MAX, (t.OWED_K * x.owed) / (52 * worth.guarantee)) });
  if (x.no) out.push({ kind: 'no', share: t.NO });
  if (x.word) out.push({ kind: 'word', share: Math.min(t.HAGGLE_MAX, t.WORD_K * x.word) });
  return Object.freeze(out.filter((r) => Math.abs(r.share) >= 0.005).sort((a, b) => Math.abs(b.share) - Math.abs(a.share)));
}

/** What he asks for, why, and how he weighs the two halves of an answer. */
export interface TalkAsk extends DealTerms {
  readonly reasons: readonly AskReason[];
  /** The guarantee's share of what the ask is worth to him; the gate's is the rest. */
  readonly sure: number;
  readonly perPoint: number;
  readonly cut?: number;
}

export function askFor(worth: Worth, x: Circumstances, t: TalksTable, exact: (points: number) => number = offerablePoints): TalkAsk {
  const reasons = reasonsFor(worth, x, t), haggled = (r: AskReason) => r.kind === 'beaten' || r.kind === 'word' || r.kind === 'owed' || r.kind === 'no';
  const sum = (rs: readonly AskReason[]) => rs.reduce((a, r) => a + r.share, 0);
  const shift = Math.max(-t.CAP, Math.min(t.CAP, sum(reasons.filter((r) => !haggled(r))))) + Math.min(t.HAGGLE_MAX, sum(reasons.filter(haggled)));
  const k = (1 + t.MARKUP) * (1 + shift);
  const guarantee = cents(Math.max(1, Math.round((worth.guarantee / 100) * k)) * 100), points = exact(worth.points * k);
  const risk = Math.max(t.RISK_MIN, t.RISK - t.RISK_K * Math.max(0, x.age - t.RISK_AGE)), gate = risk * points * x.perPoint;
  return Object.freeze({ guarantee, points, reasons, sure: guarantee / (guarantee + gate), perPoint: x.perPoint, ...(x.cut !== undefined ? { cut: x.cut } : {}) });
}

/** What the office is shown of his ask: his reasons, what a point has paid him, and what may be offered him. */
export interface TalkFacts {
  readonly reasons: readonly AskReason[];
  readonly sure: number;
  readonly perPoint: number;
  /** Half a year may be offered: he's past 36 and draws less than when he signed. */
  readonly short: boolean;
}

/** An answer on the table: terms, for a year unless it says half of one. */
export interface Offer extends DealTerms { readonly weeks?: 26 }

/** The deal he signs at `terms`, remembering what he settled for. Dollars he gave up for points aren't held against his pay. */
export function talkDeal(ask: TalkAsk, terms: Offer, at: { readonly key: string; readonly week: number; readonly term: number; readonly power: number; readonly since: number }, t: TalksTable): Deal {
  const traded = Math.round((ask.guarantee * (terms.points - ask.points) * (1 - ask.sure)) / (ask.points * ask.sure) / 100) * 100;
  return Object.freeze({
    key: at.key, guarantee: cents(terms.guarantee), points: terms.points, signedWeek: at.week, endsWeek: at.week + (terms.weeks ?? at.term),
    ...(traded > 0 && terms.guarantee < ask.guarantee ? { traded: cents(Math.min(traded, ask.guarantee - terms.guarantee)) } : {}),
    cut: cutOf(under(ask, terms, t)), power: at.power, since: at.since,
  });
}
/** What signing does to his Promoter Loyalty. */
export const gladOf = (cut: number, t: TalksTable): number => (cut > 0 ? -t.SORE_K * cut : t.GLAD);

/** How far under his ask an offer is to him (log): each half by the money it brings him, a short deal a little further. */
export function under(ask: TalkAsk, offer: Offer, t: TalksTable = TALKS[1]): number {
  return ask.sure * Math.log(ask.guarantee / offer.guarantee) + (1 - ask.sure) * Math.log(ask.points / offer.points) + (offer.weeks ? t.SHORT : 0);
}
/** The same as a share of his ask: what he remembers next time. */
export const cutOf = (u: number): number => (u <= 1e-9 ? 0 : Math.round((1 - Math.exp(-u)) * 1000) / 1000);

/** What settles how far he'll come down. `draw` is his own, keyed by the deal, in [0, 1). */
export interface Bargainer { readonly promoterLoyalty: number; readonly loyalty: number; readonly ego: number; readonly businessSense: number; readonly draw: number }

/** How far under his ask he'd still sign (log). */
export function giveOf(ask: Pick<TalkAsk, 'cut'>, m: Bargainer, t: TalksTable): number {
  const lean = (v: number) => (v - 50) / 50;
  const k = 1 + t.MOOD_K * lean(m.promoterLoyalty) + t.LOYAL_K * lean(m.loyalty) - t.EGO_K * lean(m.ego) - t.BIZ_K * lean(m.businessSense) + t.DAY_K * (2 * m.draw - 1);
  const patience = Math.max(0, 1 - (ask.cut ?? 0) / t.BEATEN_GIVE);
  return Math.max(t.GIVE_MIN, Math.min(t.GIVE_MAX, t.GIVE * k * patience));
}

/**
 * The least he'd sign for, as he names it: his ask with both halves down alike. With no room for the points he takes the
 * difference in dollars. `weeks` prices a deal for half a year.
 */
export function lastPrice(ask: TalkAsk, m: Bargainer, t: TalksTable, room: number, weeks?: 26): Offer {
  const give = giveOf(ask, m, t) - (weeks ? t.SHORT : 0);
  const points = Math.min(Math.ceil(ask.points * Math.exp(-give) * 100 - 1e-6) / 100, Math.max(0.01, Math.floor(room * 100 + 1e-6) / 100));
  const guarantee = ask.guarantee * Math.exp(((1 - ask.sure) * Math.log(ask.points / points) - give) / ask.sure);
  return Object.freeze({ guarantee: cents(Math.max(1, Math.ceil(guarantee / 100 - 1e-6)) * 100), points, ...(weeks ? { weeks } : {}) });
}

/** What he says to an offer: he takes it, names his last price, or walks out over an insult. */
export function readOffer(ask: TalkAsk, offer: Offer, m: Bargainer, t: TalksTable): { readonly says: 'takes' | 'names' | 'walks'; readonly under: number } {
  const u = under(ask, offer, t), give = giveOf(ask, m, t);
  return { says: u <= give + 1e-6 ? 'takes' : u <= give + t.INSULT ? 'names' : 'walks', under: u };
}

/** The furthest under his ask an offer can be, as a share of both halves, and never be an insult, whoever he is. */
export const safeOpening = (t: TalksTable): number => 1 - Math.exp(-(t.INSULT + t.GIVE_MIN));

/** Whole dollars and hundredths of a point above nothing, not already his ask, and half a year only where it's open. */
export function offerProblem(ask: DealTerms, offer: { readonly guarantee: number; readonly points: number; readonly weeks?: number }, short: boolean): string | null {
  if (!Number.isSafeInteger(offer.guarantee) || offer.guarantee <= 0 || offer.guarantee % 100 !== 0) return 'the guarantee must be a whole number of dollars above nothing';
  if (!Number.isFinite(offer.points) || offer.points <= 0) return 'the points must be a number above nothing';
  if (offerablePoints(offer.points) !== offer.points && offer.points !== ask.points) return 'offer points to the nearest hundredth';
  if (offer.weeks !== undefined && (offer.weeks !== 26 || !short)) return 'half a year is only for a man past 36 who draws less than when he signed';
  if (offer.weeks === undefined && offer.guarantee >= ask.guarantee && offerablePoints(offer.points) >= offerablePoints(ask.points)) return 'that\'s his ask or better: sign him at his ask instead';
  return null;
}

/** Half a year is open to him: 37 or older, and drawing at least a tenth less than when he last signed. */
export const shortOpen = (age: number, power: number, signedPower: number | undefined, t: TalksTable): boolean =>
  age >= t.SHORT_AGE && signedPower !== undefined && power <= t.SHORT_FALL * signedPower;

export const talksEntry = defineEntry<{ worth: number; points: number; perPoint: number; age: number; cut?: number; offer: number; offerPoints: number; promoterLoyalty: number; loyalty: number }, { ask: number; askPoints: number; last: number; lastPoints: number; says: string }>({
  id: 'econ.payroll.talks',
  specSection: '5.6',
  description: 'Salary talks (D253): what a wrestler asks for at renewal, what he says to a lower offer, and the last price he names.',
  formulaText: [
    'ask = worth × (1 + MARKUP) × (1 + reasons), the reasons at most CAP either way: his place on the card, a championship, a dearer equal, his years here, an ask met last time',
    'on top, at most HAGGLE_MAX: BEATEN_K × what he signed under his last ask + WORD_K × what the others signed under theirs in the past year + OWED_K × the dollars he went without past the grace / a year at his worth + [told no to a raise] × NO',
    'sure = ask guarantee / (ask guarantee + RISK(age) × ask points × what a point has paid him a week)',
    'under = sure × ln(ask guarantee / offer guarantee) + (1 − sure) × ln(ask points / offer points) + [half a year] × SHORT',
    'give = clamp(GIVE × (1 + mood + loyalty − pride − business sense + his draw) × (1 − last cut / BEATEN_GIVE), GIVE_MIN, GIVE_MAX); the draw is keyed by the expiring deal',
    'under ≤ give: he takes it;  ≤ give + INSULT: he names his last price, both halves at exp(−give) of his ask;  further: he walks out',
    'signed: Promoter Loyalty + GLAD at his ask, − SORE_K × cut under it, and the deal remembers the cut',
  ].join('\n'),
  constants: [],
  compute: (i, _c: Constants) => {
    const t = TALKS[1], x: Circumstances = { age: i.age, perPoint: i.perPoint, nights: 0, mains: 0, semis: 0, openers: 0, belt: null, peer: null, weeksWith: 0, sour: false, ...(i.cut !== undefined ? { cut: i.cut } : {}) };
    const ask = askFor({ guarantee: cents(i.worth), points: i.points }, x, t), m: Bargainer = { promoterLoyalty: i.promoterLoyalty, loyalty: i.loyalty, ego: 50, businessSense: 50, draw: 0.5 };
    const last = lastPrice(ask, m, t, Infinity);
    return { ask: ask.guarantee, askPoints: ask.points, last: last.guarantee, lastPoints: last.points, says: readOffer(ask, { guarantee: cents(i.offer), points: i.offerPoints }, m, t).says };
  },
  boundaryCases: [
    { input: { worth: 20_000, points: 3, perPoint: 9_000, age: 30, promoterLoyalty: 50, loyalty: 50, offer: 19_500, offerPoints: 2.9 }, expected: { ask: 19600, askPoints: 2.94, last: 18100, lastPoints: 2.72, says: 'takes' }, note: 'an average man, a dollar under his ask' },
    { input: { worth: 20_000, points: 3, perPoint: 9_000, age: 30, promoterLoyalty: 50, loyalty: 50, offer: 18_000, offerPoints: 2.6 }, expected: { ask: 19600, askPoints: 2.94, last: 18100, lastPoints: 2.72, says: 'names' }, note: 'about a tenth under: he names his last price' },
    { input: { worth: 20_000, points: 3, perPoint: 9_000, age: 30, promoterLoyalty: 50, loyalty: 50, offer: 12_000, offerPoints: 1.8 }, expected: { ask: 19600, askPoints: 2.94, last: 18100, lastPoints: 2.72, says: 'walks' }, note: 'more than a quarter under that: an insult' },
    { input: { worth: 20_000, points: 3, perPoint: 9_000, age: 30, promoterLoyalty: 90, loyalty: 90, offer: 18_000, offerPoints: 2.7 }, expected: { ask: 19600, askPoints: 2.94, last: 17400, lastPoints: 2.61, says: 'takes' }, note: 'a contented, loyal man comes down further' },
    { input: { worth: 20_000, points: 3, perPoint: 9_000, age: 30, promoterLoyalty: 50, loyalty: 50, offer: 19_500, offerPoints: 2.9, cut: 0.16 }, expected: { ask: 21500, askPoints: 3.22, last: 21200, lastPoints: 3.18, says: 'names' }, note: 'beaten down last time, he asks more and gives nothing' },
  ],
});
