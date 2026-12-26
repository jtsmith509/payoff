/**
 * Answering a man who wants a raise (D257, I523): pay him what he asks, offer less, say no, or leave the letter lying. How
 * each letter stands on the Office's list, the stamp it goes back with, what every answer costs, and what he says back.
 * Pure, so the rules and the words are tested.
 */
import { raiseProblem, under, type Cents, type DealTerms, type RaiseAnswer, type RaiseTalk } from '@payoff/engine';
import { pickIndex } from '@payoff/media';
import type { HelpSection } from './help-copy';

interface Moves { readonly raises?: readonly string[]; readonly raiseTalks?: readonly RaiseAnswer[] }
interface Pronouns { readonly he: string; readonly him: string; readonly his: string; readonly He: string; readonly His: string }
type Money = (cents: number) => string;

/** Where one man's answer stands. `named` is still open: he has said his last price and is waiting. */
export type RaiseSaid = 'paid' | 'signed' | 'named' | 'no' | 'torn' | null;
export function raiseSaid(o: Moves | null | undefined, id: string): RaiseSaid {
  if (o?.raises?.includes(id)) return 'paid';
  const a = o?.raiseTalks?.find((x) => x.id === id);
  if (!a) return null;
  if (a.say === 'no' || a.last === 'leave') return 'no';
  return a.deal ? 'signed' : a.torn ? 'torn' : 'named';
}

/** The new deals agreed under what was asked, by wrestler: the roster's sums count these terms. */
export const signedRaises = (o: Moves | null | undefined): Record<string, DealTerms> =>
  Object.fromEntries((o?.raiseTalks ?? []).flatMap((a) => (a.say === 'offer' && a.deal ? [[a.id, a.deal]] : [])));

/** A mark on the letter that hasn't gone back yet. An offer isn't one: he answers it on the spot. */
export type RaiseMark = 'pay' | 'no';
/** The Office's list once a letter goes back. A signed offer, an insult and other men's letters stay as they are. */
export function answerRaises(o: Moves, ids: readonly string[], marks: ReadonlyMap<string, RaiseMark>): { raises: string[]; raiseTalks: RaiseAnswer[] } {
  const fixed = (id: string) => ['signed', 'torn', 'named'].includes(raiseSaid(o, id) ?? ''), free = ids.filter((id) => !fixed(id));
  const raises = [...(o.raises ?? []).filter((id) => !free.includes(id)), ...free.filter((id) => marks.get(id) === 'pay')].sort();
  const raiseTalks = [...(o.raiseTalks ?? []).filter((a) => !free.includes(a.id)), ...free.filter((id) => marks.get(id) === 'no').map((id): RaiseAnswer => ({ id, say: 'no' }))]
    .sort((a, b) => (a.id < b.id ? -1 : 1));
  return { raises, raiseTalks };
}
/** Answers taken back before the week runs. A last price can be thought over; an offer he took, or took badly, is settled. */
export const settled = (a: RaiseAnswer | undefined): boolean => a?.say === 'offer' && !a.last && !!(a.deal || a.torn);
export function takenBack(o: Moves, ids: readonly string[]): { raises: string[]; raiseTalks: RaiseAnswer[] } {
  return { raises: (o.raises ?? []).filter((id) => !ids.includes(id)), raiseTalks: (o.raiseTalks ?? []).flatMap((a): RaiseAnswer[] => {
    if (!ids.includes(a.id) || settled(a)) return [a];
    if (a.say === 'no') return [];
    const { last: _last, deal: _deal, ...offer } = a;
    return [offer];
  }) };
}
export const withoutRelease = (talks: readonly RaiseAnswer[] | undefined, released: readonly string[]): RaiseAnswer[] => (talks ?? []).filter((a) => !released.includes(a.id));

/** The stamp once every answer that's in is in. Null while nothing has been said. */
export function raiseStamp(said: readonly RaiseSaid[], dollars: Money, deal?: DealTerms): string | null {
  if (said.length === 1) {
    const [s] = said;
    return s === 'paid' ? 'RAISED' : s === 'signed' ? `SIGNED${deal ? ` · ${dollars(deal.guarantee)}` : ''}` : s === 'no' ? 'NO RAISE' : s === 'torn' ? 'TURNED DOWN' : null;
  }
  const up = said.filter((s) => s === 'paid' || s === 'signed').length, no = said.filter((s) => s === 'no' || s === 'torn').length;
  return up || no ? [up ? `${up} RAISED` : '', no ? `${no} NO` : ''].filter(Boolean).join(' · ') : null;
}

export interface RaiseFigures { /** His pay now, printed. */ readonly now: string; /** When his deal ends, printed. */ readonly until: string; /** When he'd ask again after a no; null when his deal is up first. */ readonly again: string | null; /** What he has gone without while the money was there, in cents. */ readonly owed: number; /** The last month's houses wouldn't carry the raise, so he doesn't count this week. */ readonly tight?: boolean }
/** What an answer costs, said before it goes. */
export function raiseCosts(say: 'pay' | 'offer' | 'no' | 'leave', x: Pronouns, f: RaiseFigures, dollars: Money = (c) => `$${Math.round(c / 100)}`): string {
  if (say === 'pay') return `${x.He}’s glad of it, and asks a little less next time.`;
  if (say === 'offer') return `${x.He} takes it, or names the least ${x.he}’d take. Leave that on the table and ${x.he} counts it as a no.`;
  if (say === 'no') return `${x.He} works on for ${f.now} until ${f.until}${f.again ? `, and won’t ask again before ${f.again}` : ''}. ${x.He} thinks less of you, and wants more when it’s up.`;
  const already = f.owed > 0 ? ` ${x.He} has gone ${dollars(f.owed)} short so far, and some of that goes on ${x.his} next price.` : '';
  if (f.tight) return `Leave it and ${x.he} keeps asking. The gate can’t carry it this month, so none of it goes on ${x.his} next price.${already.replace(' so far', ' before now')}`;
  return `Leave it and ${x.he} keeps asking.${already || ` After two months of it ${x.he} sours, and what ${x.he} goes without starts to go on ${x.his} next price.`}`;
}

/** What an offer is against his ask, and what it risks: a rule of the talks, never a guess at how far he'd come down. */
export function raiseRead(talk: RaiseTalk, offer: { readonly guarantee: number; readonly points: number }, room: number, x: Pronouns, dollars: Money): { problem: string | null; line: string | null; risk: string | null } {
  const t = talk.table, wrong = raiseProblem(talk, offer)?.replaceAll('his', x.his).replaceAll('him', x.him).replace('than the deal he has', `than ${x.his} deal does`);
  if (wrong) return { problem: wrong, line: null, risk: null };
  if (offer.points > room) return { problem: room > 0 ? `only ${room.toFixed(2)} points are free` : 'there are no points left', line: null, risk: null };
  const u = under(talk.ask, { guarantee: offer.guarantee as Cents, points: offer.points }, t), short = Math.round(talk.ask.guarantee + talk.ask.points * talk.ask.perPoint - offer.guarantee - offer.points * talk.ask.perPoint);
  if (u <= t.GIVE_MIN) return { problem: null, line: `That’s near enough to what ${x.he} asked. ${x.He} signs.`, risk: null };
  const line = short >= 100 ? `${dollars(short)} a week under what ${x.he} asked.` : `A little under what ${x.he} asked.`;
  if (u > t.INSULT + t.GIVE_MAX) return { problem: null, line, risk: `That’s an insult, and as good as a no.` };
  if (u > t.INSULT + t.GIVE_MIN + 1e-9) return { problem: null, line, risk: `That’s low enough to insult ${x.him}. ${x.He} may not name a price at all.` };
  return { problem: null, line: `${line} ${x.He} takes it, or names the least ${x.he}’d take.`, risk: null };
}

const SAYS: Record<'took' | 'torn' | 'named', ReadonlyArray<(price: string) => string>> = {
  took: [() => "That'll do. I'll quit writing letters.", () => "Done. I'd about given up on you.", () => "Good enough. I'm signing before you read it again.", () => "It isn't what I asked, but it's more than I had."],
  torn: [() => "You could've just said no.", () => "I read that twice to see if you'd left off a number.", () => "That's not a raise. That's change for the phone.", () => "I'd sooner work for what I've got than say yes to that."],
  named: [(p) => `${p}. That's as far down as I come.`, (p) => `${p}, and you won't hear from me for a year.`, (p) => `You're not there yet. ${p} is there.`, (p) => `I'd feel foolish taking less than ${p}.`, (p) => `Make it ${p} and I'll tell the boys you were decent about it.`],
};
/** What he says to an offer under his ask. */
export function raiseWords(say: 'took' | 'torn' | 'named', key: string, price: DealTerms, dollars: Money, points: (p: number) => string): string {
  const lines = SAYS[say];
  return lines[pickIndex(`${key}/${say}`, lines.length)]!(`${dollars(price.guarantee)} a week and ${points(price.points)} points`);
}

/** The card behind the letter's question mark. */
export const raiseTalkHelp = (weeks: number): HelpSection[] => [
  { title: 'A raise', text: 'What a wrestler asks for is what somebody who draws that well is paid now. A raise signs a new deal at that figure, for a year.' },
  { title: 'Offering less', text: 'An offer near enough is taken. Short of that you hear one last price, the same whatever you offered first, and never less than half the raise. An offer a long way under is as good as a no.' },
  { title: 'Saying no', text: `Nobody walks out over a raise. After a no the old deal runs on, the letters stop for ${weeks} weeks, and the next contract costs more.` },
];
