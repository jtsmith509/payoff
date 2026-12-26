import type { Constants } from '@payoff/constants';
import { cents, type Cents } from '../core/money';
import type { World } from '../model/world';
import { traitValue } from '../rel/relationships';
import { ageAt } from '../gen/character';
import { counterDraw, dealFor, marketOf, moodOf, nextSigning, offerablePoints, payrollOf } from './payroll';
import { circumstancesOf, giveOf, talksOf, under, type Bargainer, type Offer, type TalkAsk, type TalksTable } from './talks';

/**
 * Answering a man who asks for a raise (D257, I523), in a world with salary talks. His full worth is a raise
 * (`OwnerDecisions.raises`). Less than that is an offer: he takes it, or names the least he'd take. A no, an insult or a
 * last price left on the table all come to the same thing: he works on for what he has, and he remembers it.
 */
export type RaiseAnswer =
  | { readonly id: string; readonly say: 'no' }
  | { readonly id: string; readonly say: 'offer'; readonly guarantee: Cents; readonly points: number; /** Said to his last price, once he has named one. Unsaid is a no. */ readonly last?: 'pay' | 'leave';
    /** The page's own note of how it went, for its sums: the terms agreed, or an insult. The week works it out for itself. */
    readonly deal?: { readonly guarantee: Cents; readonly points: number }; readonly torn?: true };

/** What he wants, and the least he'd take with `room` points free. */
export interface RaiseTalk { readonly ask: TalkAsk; readonly now: { readonly guarantee: Cents; readonly points: number }; readonly last: (room: number) => Offer; readonly table: TalksTable }

/**
 * His side of it, read from the world as the week opened, so the page and the week agree on every figure. Null without
 * the talks, or for somebody with no deal here or already paid his worth.
 */
export function raiseTalk(world: World, c: Constants, id: string): RaiseTalk | null {
  const t = talksOf(world.economy), x = world.wrestlers[id], ch = world.characters[id], promo = world.promotion;
  if (!t || !x?.deal || !ch || !promo?.roster.includes(id)) return null;
  const pay = payrollOf(world.economy!, c), week = world.week + 1, deal = x.deal, now = Object.freeze({ guarantee: deal.guarantee, points: deal.points });
  const worth = dealFor(world.identity.seed, x, ch, marketOf(world, pay), week, week + pay.TERM, nextSigning(deal), pay);
  if (worth.guarantee <= deal.guarantee) return null;
  const mood = moodOf(x.promoterLoyalty), age = Math.floor(ageAt(ch, week));
  const { perPoint } = circumstancesOf({ id, age, starPower: x.starPower, deal, mood, week, history: world.history, economy: world.economy!, reigns: [], others: [] }, t);
  const gate = Math.max(t.RISK_MIN, t.RISK - t.RISK_K * Math.max(0, age - t.RISK_AGE)) * worth.points * perPoint;
  const ask: TalkAsk = Object.freeze({ guarantee: worth.guarantee, points: worth.points, reasons: [], sure: worth.guarantee / (worth.guarantee + gate), perPoint, ...(deal.cut !== undefined ? { cut: deal.cut } : {}) });
  const trait = (k: 'loyalty' | 'ego' | 'businessSense') => traitValue(ch, k);
  const him: Bargainer = { promoterLoyalty: x.promoterLoyalty, loyalty: trait('loyalty'), ego: trait('ego'), businessSense: trait('businessSense'), draw: counterDraw(world.identity.seed, `${deal.key}/raise`) };
  const least = now.guarantee + t.RAISE_HALF * (ask.guarantee - now.guarantee), give = giveOf(ask, him, t);
  // Both halves come down alike, as in a renewal, but never past half the raise he asked for.
  const last = (room: number): Offer => {
    const points = Math.min(Math.ceil(ask.points * Math.exp(-give) * 100 - 1e-6) / 100, Math.max(0.01, Math.floor(room * 100 + 1e-6) / 100));
    const guarantee = Math.max(least, ask.guarantee * Math.exp(((1 - ask.sure) * Math.log(ask.points / points) - give) / ask.sure));
    return Object.freeze({ guarantee: cents(Math.ceil(guarantee / 100 - 1e-6) * 100), points });
  };
  return Object.freeze({ ask, now, last, table: t });
}

export type RaiseReply = { readonly says: 'takes' } | { readonly says: 'names'; readonly last: Offer } | { readonly says: 'no' };

/** What he says to an offer under his worth. */
export function raiseReply(talk: RaiseTalk, offer: { readonly guarantee: number; readonly points: number }, room: number): RaiseReply {
  const last = talk.last(room), t = talk.table, terms = { guarantee: cents(offer.guarantee), points: offer.points };
  const his = under(talk.ask, last, t), yours = under(talk.ask, terms, t);
  return yours <= his + 1e-6 ? { says: 'takes' } : yours <= his + t.INSULT ? { says: 'names', last } : { says: 'no' };
}

/** Why an offer can't be made; null when it can. */
export function raiseProblem(talk: RaiseTalk, offer: { readonly guarantee: number; readonly points: number }): string | null {
  if (!Number.isSafeInteger(offer.guarantee) || offer.guarantee % 100 !== 0) return 'the guarantee must be a whole number of dollars';
  if (offer.guarantee <= talk.now.guarantee) return 'a raise must pay more than the deal he has';
  if (!Number.isFinite(offer.points) || offer.points <= 0) return 'the points must be a number above nothing';
  if (offerablePoints(offer.points) !== offer.points && offer.points !== talk.ask.points) return 'offer points to the nearest hundredth';
  if (offer.guarantee >= talk.ask.guarantee && offer.points >= talk.ask.points) return 'that\'s his worth or better: give him the raise instead';
  return null;
}

/** He was told no lately: he isn't asking, and it isn't souring him week by week. */
export const quietOver = (saidNo: number | undefined, week: number, t: TalksTable): boolean => saidNo === undefined || week - saidNo >= t.NO_WEEKS;
