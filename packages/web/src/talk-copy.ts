/**
 * Salary talks in words (D253, I523): why he asks what he asks and the least he'd sign for, as he'd say it; what an
 * offer comes to at the gates he's worked and what it risks; the booker's advice; and the stamp an answer leaves. Every
 * line is written here and rests on a fact the talks counted. Pure, so the wording is tested.
 */
import { TALKS, offerablePoints, under, type AskReason, type DealTerms, type Mood, type Offer, type ReasonKind, type RenewalAnswer, type TalkAsk, type TalkFacts } from '@payoff/engine';
import { pickIndex } from '@payoff/media';
import type { HelpSection } from './help-copy';
import { numberWords } from './paper-tell';

interface Pronouns { readonly he: string; readonly him: string; readonly his: string; readonly He: string }
type Money = (cents: number) => string;
type Points = (points: number) => string;

/** The better paid man a reason names. */
export interface AskFacts { readonly peer?: { readonly name: string; readonly pay: string; readonly he: string } }

const SAYS: Record<ReasonKind, ReadonlyArray<(f: AskFacts, years: string) => string>> = {
  belt: [() => "I'm carrying your belt.", () => "That's your champion asking.", () => "The belt's around my waist, and it isn't getting any lighter.",
    () => 'If I go, the belt goes back in its box.', () => 'Every man you book me with wants what I walk in wearing.', () => "I'm the one they call champion on the way to the ring."],
  had_belt: [() => 'I was your champion inside the past year.', () => 'I carried that belt for you, and not so long ago.', () => "My name's on that belt, and the paint's hardly dry.",
    () => "I've had your belt around my waist inside the year. You thought enough of me then.", () => 'People still call me champ at the hotel desk, and I had the belt to go with it this past year.', () => "I gave up the belt this past year. I didn't give up drawing."],
  main: [() => "I've been closing the show for you.", () => "I'm the match they stay for.", () => 'Night after night, I go on last.',
    () => "You don't put a man on last to save money.", () => "By the time I'm in the ring, everybody else is in street clothes.", () => 'More nights than not, mine is the last bell they hear.'],
  semi: [() => "I'm at the top of your card, night after night.", () => "You've got me down at the good end of the show.", () => 'I work the end of your card, not the front of it.',
    () => "By the time I'm on, nobody's looking for his seat.", () => "The big type on the bill is where you'll find me, more nights than not.", () => "I'm not the man you send out while they're still selling tickets."],
  peer: [(f) => `You pay ${f.peer?.name} ${f.peer?.pay} a week, and I draw as well as ${f.peer?.he} does.`, (f) => `I know what ${f.peer?.name} gets. ${f.peer?.pay} a week, for no bigger a house than mine.`, (f) => `${f.peer?.pay} a week for ${f.peer?.name}? Then I'm worth what I'm asking.`,
    (f) => `${f.peer?.name} makes ${f.peer?.pay} a week. Tell me what ${f.peer?.he} does that I don't.`, (f) => `I've counted the house for ${f.peer?.name} and I've counted it for me. You're paying ${f.peer?.name} ${f.peer?.pay} a week.`, (f) => `Say ${f.peer?.name}'s number out loud. ${f.peer?.pay} a week. Now look at mine again.`],
  beaten: [() => "You talked me down last time. I haven't forgotten, so I'm starting higher.", () => "Last time you got me for less than I asked, and I've put some of it back on.", () => "I came down for you last time. This time I've left myself room to.",
    () => 'I signed low last time. I had the whole deal to think about it.', () => 'Last time I blinked. That one was a bargain, and you only get the one.', () => "You shaved my price last time. I've let it grow back."],
  word: [() => "They tell me you like to talk a price down, so I've left you some room.", () => "I hear what the others signed for. I've marked mine up to suit.", () => 'Word is you never pay the first number, so I made the first number bigger.',
    () => 'The boys talk in the car. They say to start high with you, so this is high.', () => "I asked around before I wrote this down. You haggle, so I've padded it.", () => "Nobody gets what he asks here, I'm told. So I asked for what I want and then some."],
  owed: [() => "I went short a good while on the old deal. Some of that's in here.", () => "You had me under my worth for weeks, and I counted them.", () => "I waited on a raise that never came. I've put part of it in this one.",
    () => "I've been working cheap for you. I'm not starting this one cheap.", () => 'The old deal fell behind and you let it. I made some of it up here.', () => "I did without for a while there. I'd like some of it back."],
  no: [() => 'You told me no when I asked for a raise. I waited.', () => "I asked you once already and got nothing. So here we are.", () => "Last time I wrote about money, you turned me down. I've been thinking about it since.",
    () => "I came to you for a raise and went home without one. That's in the price.", () => 'You said no and I kept working. Now the deal is up.', () => "I don't ask twice at the same price."],
  opener: [() => "I know where I am on the card, so I'm not asking for the moon.", () => "I go on early. I've asked for what that's worth.", () => "I'm still working the front of the card, and I priced it that way.",
    () => "Half the house is still finding its seats when I'm on. I took that into account.", () => "I'm showered and in my seat before the main event starts. It's a fair price for a short night.", () => "You've got me on near the first bell. I haven't asked for last-bell money."],
  tenure: [(_, y) => `I've been with you ${y}, and I'd as soon stay, so I've taken a little off.`, (_, y) => `That's ${y} I've worked for you. I took something off for that.`, (_, y) => `I've got ${y} in this territory. You're getting the home price.`,
    (_, y) => `I've had ${y} of your roads, and I'd take another. There's a little off for that.`, (_, y) => `After ${y} I don't need a map to any hall you've got. That's worth something to me, so it's off the price.`, (_, y) => `I've put in ${y} here and I know where the good diners are. I knocked a bit off to stay near them.`],
  paid: [() => 'You gave me what I asked last time, so I took a little off this one.', () => "You didn't haggle with me last time. I knocked something off for it.", () => "Last time you paid the number and shook my hand, so I haven't padded this one.",
    () => "I asked, you signed. That's how it went last time, so I came in a little under.", () => "You never made a face at my price last time. I've been easy on you with this one.", () => 'There was no argument last time, so I left out the part I add for arguments.'],
};
const PLAIN = ["That's what I'm worth. I'm not going to dress it up.", "That's the number. I don't have a speech to go with it.", "It's a fair price for what I do.",
  "I wrote it down so we wouldn't have to argue about it.", 'I worked it out on the drive over. That was all the arithmetic it needed.', "It's what I'd pay me."];
const yearsOf = (n: number) => (n <= 1 ? 'a year' : `${numberWords(n)} years`);

/** Why his ask is what it is: the three things that moved it most, what raised it first. */
export function askWords(reasons: readonly AskReason[], f: AskFacts, key: string): string {
  const top = reasons.slice(0, 3), order = [...top.filter((r) => r.share > 0), ...top.filter((r) => r.share <= 0)];
  if (!order.length) return PLAIN[pickIndex(key, PLAIN.length)]!;
  return order.map((r) => { const lines = SAYS[r.kind]; return lines[pickIndex(`${key}/${r.kind}`, lines.length)]!(f, yearsOf(r.years ?? 1)); }).join(' ');
}

const LAST: Record<Mood, ReadonlyArray<(price: string) => string>> = {
  content: [(p) => `I'd like to stay, so here's my bottom number. ${p}.`, (p) => `I'm not trying to hold you up. ${p}, and I sign.`, (p) => `We're not far off. ${p}, and I'll stop talking.`, (p) => `I like it here. ${p} keeps me.`, (p) => `I'll save us both an afternoon. ${p}.`],
  steady: [(p) => `${p}. That's as low as I go.`, (p) => `I can come down to ${p}. There isn't any more room in it.`, (p) => `Here's the floor. ${p}.`, (p) => `${p}. Say yes and I'll go find a pen.`, (p) => `I did the sums twice. ${p}, and not a dollar under.`],
  sour: [(p) => `${p}, or this is my last week.`, (p) => `You heard what I asked. ${p} is the last number you'll get out of me.`, (p) => `${p}. I've got a suitcase and I know how to pack it.`, (p) => `I'm not coming down any more to do you a favor. ${p}.`, (p) => `Don't send me another offer. ${p}.`],
};
/** The least he'd sign for, as he names it. */
export function lastWords(price: Offer, mood: Mood, key: string, dollars: Money, points: Points): string {
  const lines = LAST[mood];
  return lines[pickIndex(key, lines.length)]!(`${dollars(price.guarantee)} a week and ${points(price.points)} points${price.weeks ? ' for the half year' : ''}`);
}

const TOOK = ['All right. Where do I sign?', "Done. But I'll remember the number.", "Fine. Don't tell the others.", 'Give me the pen before I change my mind.', "I can live with that. Don't make a habit of it."];
const WALKED = ["That's not an offer. Get somebody else.", "I'll finish the week. Don't send me another one of these.", "You can keep the contract. I'll work the week and go.",
  "I've been insulted by better promoters. I'm gone when the week is.", "I read it twice to see if there was a page missing. I'm through here."];
/** What he says to an offer, taking it or walking out over it. */
export const answerWords = (left: boolean, key: string): string => { const lines = left ? WALKED : TOOK; return lines[pickIndex(key, lines.length)]!; };

/** What terms come to in a week at the gates he's worked, in cents. */
export const comesTo = (o: { readonly guarantee: number; readonly points: number }, perPoint: number): number => Math.round(o.guarantee + o.points * perPoint);

/** What an offer is against his ask, and what it risks: a rule of the talks, never a guess at how far he'd go. */
export function offerRead(ask: DealTerms, talk: TalkFacts, offer: Offer, x: Pronouns, dollars: Money): { line: string; risk: string | null } {
  const t = TALKS[1], u = under({ ...ask, ...talk } as TalkAsk, offer, t), short = comesTo(ask, talk.perPoint) - comesTo(offer, talk.perPoint);
  if (!offer.weeks && offer.guarantee === ask.guarantee && offerablePoints(offer.points) === offerablePoints(ask.points)) return { line: `That's ${x.his} ask, and ${x.he} signs.`, risk: null };
  if (u <= 1e-9) return { line: `That's as good as ${x.his} ask to ${x.him}. ${x.He} signs.`, risk: null };
  if (u <= t.GIVE_MIN) return { line: `Near enough to ${x.his} ask. ${x.He} signs.`, risk: null };
  const under$ = short >= 100 ? `${dollars(short)} a week under ${x.his} ask.` : offer.weeks ? `Half a year is worth less to ${x.him} than a year.` : `A little under ${x.his} ask, to ${x.him}.`;
  if (u > t.INSULT + t.GIVE_MAX) return { line: under$, risk: `That's an insult. ${x.He}'ll walk out.` };
  if (u > t.INSULT + t.GIVE_MIN + 1e-9) return { line: under$, risk: `That's low enough to insult ${x.him}. ${x.He} may walk out without naming a price.` };
  return { line: `${under$} ${x.He} takes it, or ${x.he} names the least ${x.he}'ll sign for.`, risk: null };
}

/** The booker's advice, for the reason the office's own talks policy has (engine `ai/owner.ts`). `last`: a last price is on the table. */
export function talkAdvice(p: RenewalAnswer | { kind: 'counter'; guarantee: number; points: number; weeks?: 26 }, last: boolean, x: Pronouns, dollars: Money, points: Points, full?: 'cap' | 'limit'): string {
  if (p.kind === 'let_go' && full) return full === 'cap' ? `There's no room for ${x.him} under your cap. Raise it, or let ${x.him} go.` : `There are no points left to give ${x.him}. Let ${x.him} go.`;
  if (p.kind === 'accept') return last ? `Pay it. ${x.He}'s worth that to us.` : `Sign ${x.him}. We can carry it.`;
  if (p.kind === 'let_go') return last ? `Let ${x.him} go. At that price the money does more somewhere else.` : `Let ${x.him} go. We're short, and what ${x.he} asks would buy somebody better.`;
  const terms = `${dollars(p.guarantee)} a week and ${points(p.points)} points`;
  return p.weeks ? `${x.He}'s slowing down. Offer half a year, at ${terms}.` : `Offer ${x.him} ${terms}. ${x.He}'ll name ${x.his} price if it isn't enough.`;
}

/** The stamp his answer leaves: `left` when he's going, `deal` the terms he signed. */
export function talkStamp(a: RenewalAnswer, now: { readonly left: boolean; readonly deal?: { readonly guarantee: number; readonly points: number } | undefined }, dollars: Money, points: Points): string {
  if (a.kind === 'let_go' || (a.kind === 'counter' && a.last === 'let_go')) return 'LET GO';
  if (a.kind === 'accept') return 'RENEWED';
  const signed = now.deal ?? a;
  return now.left ? 'WALKED OUT' : `SIGNED AT ${dollars(signed.guarantee)} · ${points(signed.points)} points`;
}

/** How the talks work, for the help card. */
export function talkHelp(o: { term: number; short: boolean }): HelpSection[] {
  return [
    { title: 'Points', text: 'A point pays one percent of the gate on every night worked, on top of the weekly guarantee. “Comes to” is a week of both, at the gates this wrestler has worked over the last eight weeks.' },
    { title: 'Offering less', text: "Write in less than the ask and the wrestler takes it, or names a last price. A dollar short never costs you anybody. More of one and less of the other is weighed by what each would bring in, a sure dollar counting a little more than one from the gate." },
    { title: 'The last price', text: "It's settled when the letter opens, and it's the same however you get there. Pay it, or let the wrestler go." },
    { title: 'An insult', text: 'More than about a quarter under the ask can be an insult. A wrestler insulted walks out and names nothing.' },
    { title: 'What a wrestler remembers', text: "Pay the ask and the wrestler is glad to work for you. Talk a wrestler down and the next ask is higher, with less room under it, and the others hear about it." },
    { title: 'Letting a wrestler go', text: 'A wrestler who leaves works this week as advertised, on the old deal, and is gone at the end of it. A champion who leaves vacates the belt.' },
    { title: 'The term', text: `A new deal runs ${o.term} weeks.${o.short ? " Past 36 and drawing less than at the last signing, a wrestler can be offered half a year. It's worth a little less to them than a full one." : ''}` },
  ];
}
