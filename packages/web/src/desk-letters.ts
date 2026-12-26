/**
 * The desk's letters (audit pass 2): when someone puts a question to the promoter, it arrives in the Inbox as paper, and
 * the reply goes on that paper. Made here from the owed call, like the station bids. Pure.
 */
import type { Paper } from '@payoff/media';
import type { DealTerms, RefusalResponse, RenewalAnswer, StoryWindow } from '@payoff/engine';
import { raiseStamp, type RaiseSaid } from './raise-desk';
import { fewWords } from './saturday-lead';

export type LetterKind = 'renewal' | 'refusal' | 'underpaid' | 'prices' | 'belt' | 'proposal' | 'station';

export interface DeskLetter {
  key: string;
  kind: LetterKind;
  paper: Paper;
  /** Lies on the desk until it's answered. */
  waiting: boolean;
  /** The week cannot run until it is answered. */
  owed: boolean;
  /** The answered stamp, or null while open (or when there is nothing to answer). */
  stamp: string | null;
  /** An invitation (the belt letter, the filed proposal): it's never counted among what needs an answer, and never holds the week. */
  invite?: boolean;
  /** The belt letter's own words and buttons (Promotion Mode). */
  heading?: string;
  body?: string;
  actions?: ReadonlyArray<{ id: string; label: string }>;
}

export interface DeskInput {
  date: string;                 // the week's Monday, civil ("March 3, 1952")
  stampDate: string;            // the same day, short, for stamps ("Mar. 3")
  booker: string;               // "Stan Colter"
  promoter: string;             // the TO: line ("The promoter")
  office: string;               // the memo's office line: the promotion's name
  /** Keys are the engine's decision keys (`renewal:…`, `refusal:…`), so a letter's key is its decision's. */
  renewals: ReadonlyArray<{ key: string; name: string; answer: RenewalAnswer | null; pending: boolean;
    /** The deal that ends and what's asked for the next, as printed; and the title that goes with the wrestler (I502). */
    now?: { pay: string; points: string }; ask?: { pay: string; points: string }; title?: string;
    /** Salary talks (D253): the last price named on this letter, and the stamp that says how they ended. */
    last?: { pay: string; points: string }; stamp?: string }>;
  refusals: ReadonlyArray<{ key: string; name: string; answer: RefusalResponse | null; pending: boolean }>;
  /** `sent`: the letter went back signed this week, whoever was left out of it. */
  underpaid: ReadonlyArray<{ key: string; sent?: boolean; names: ReadonlyArray<{ id: string; name: string; raisable: boolean; raised: boolean; said?: RaiseFacts;
    /** Salary talks (D257): how his own answer stands, with the deal when he signed for less than he asked. */ answer?: RaiseSaid; signed?: DealTerms }> }>;
  prices: { key: 'prices'; was: string; now: string; kept: boolean; changed: boolean } | null;
}

const REFUSAL_STAMP: Record<RefusalResponse, string> = {
  pay: 'PAID', change_finish: 'FINISH CHANGED', threaten: 'LEANED ON', call_bluff: 'BLUFF CALLED',
};

/** The stamp a reply leaves on its letter. */
export function replyStamp(kind: LetterKind, answer: RenewalAnswer | RefusalResponse | 'raised' | 'kept' | 'changed', money?: (cents: number) => string): string {
  if (kind === 'underpaid') return 'RAISED';
  if (kind === 'prices') return answer === 'kept' ? 'KEPT' : 'PRICE CHANGED';
  if (kind === 'refusal') return REFUSAL_STAMP[answer as RefusalResponse];
  const a = answer as RenewalAnswer;
  if (a.kind === 'accept') return 'RENEWED';
  if (a.kind === 'let_go') return 'LET GO';
  const cents: number = a.guarantee;
  const pay = money ? money(cents) : `$${Math.round(cents / 100)}`;
  return `OFFERED ${pay} · ${a.points} points`;
}

/** A renewal carries the day it was signed. */
const dated = (stamp: string, x: DeskInput): string => stamp === 'RENEWED' ? `${stamp} · ${x.stampDate}` : stamp;

export const initialOf = (booker: string) => booker.trim().charAt(0).toUpperCase() + '.';

function memo(x: DeskInput, re: string, paragraphs: string[]): Paper {
  return { kind: 'memo', date: x.date, subject: re, from: x.booker, office: x.office, to: x.promoter, fromName: x.booker, re, paragraphs, initial: initialOf(x.booker) };
}

/** Every letter the week's open questions put on the desk, in the order the questions come up. */
export function deskLetters(x: DeskInput, money?: (cents: number) => string): DeskLetter[] {
  const out: DeskLetter[] = [];
  for (const r of x.renewals) {
    // The terms are on the slip below too; the memo stands on its own once the slip is gone (the owner's testing: it was blank).
    const paper = r.last ? memo(x, `${r.name} · Last price`, [
      `${r.name} turned down your offer and named a last price: ${r.last.pay} a week and ${r.last.points} points.${r.ask ? ` The ask was ${r.ask.pay} and ${r.ask.points} points.` : ''}`,
      `Pay it, or this is the last week that name is on the bill${r.title ? `, and the ${r.title} is vacant` : ''}.`,
    ]) : memo(x, `${r.name} · Contract up this week`, [
      `${r.name}'s deal runs out this week.${r.now && r.ask ? ` It pays ${r.now.pay} a week and ${r.now.points} points. The ask is ${r.ask.pay} and ${r.ask.points} points, for another year.` : ''}`,
      `Without a new deal, this is the last week that name is on the bill${r.title ? `, and the ${r.title} is vacant` : ''}.`,
    ]);
    const stamp = r.answer ? dated(r.stamp ?? replyStamp('renewal', r.answer, money), x) : null;
    out.push({ key: r.key, kind: 'renewal', paper, waiting: r.pending && !r.answer, owed: r.pending && !r.answer, stamp });
  }
  for (const r of x.refusals) {
    const paper: Paper = {
      kind: 'slip', date: x.date, subject: "Won't do the job", from: r.name,
      for: x.promoter, time: '', caller: r.name, of: 'the dressing room', phone: '',
      boxes: ['telephoned'], message: "Won't do the job. Wants to talk.", takenBy: initialOf(x.booker),
    };
    const stamp = r.answer ? replyStamp('refusal', r.answer) : null;
    out.push({ key: r.key, kind: 'refusal', paper, waiting: r.pending && !r.answer, owed: r.pending && !r.answer, stamp });
  }
  for (const u of x.underpaid) {
    const paper = complaintPaper(x.date, u.names.map((n) => n.name), u.names[0]?.said);
    const own = u.names.filter((n) => n.raisable && n.answer !== undefined);
    if (own.length) {
      // Each man has an answer of his own: nothing goes on the spike while one of them is still waiting to hear.
      const said = own.filter((n) => n.answer).length, open = own.some((n) => n.answer === 'named' || (n.answer === null && !(u.sent && said))), usd = money ?? ((c: number) => `$${Math.round(c / 100)}`);
      out.push({ key: u.key, kind: 'underpaid', paper, waiting: open, owed: false, stamp: open ? null : raiseStamp(own.map((n) => n.answer ?? null), usd, own.length === 1 ? own[0]!.signed : undefined) });
      continue;
    }
    const raised = u.names.filter((n) => n.raised).length;
    const waiting = u.names.some((n) => n.raisable && !n.raised) && !(u.sent && raised > 0);
    const stamp = waiting || !raised ? null : raised === u.names.length ? replyStamp('underpaid', 'raised') : `${raised} RAISED`;
    out.push({ key: u.key, kind: 'underpaid', paper, waiting, owed: false, stamp });
  }
  if (x.prices) {
    const p = x.prices;
    const paper = memo(x, 'Ticket prices', [`I've put tickets at ${p.now}; last week was ${p.was}.`]);
    const stamp = p.changed ? replyStamp('prices', 'changed') : p.kept ? replyStamp('prices', 'kept') : null;
    out.push({ key: p.key, kind: 'prices', paper, waiting: stamp === null, owed: false, stamp });
  }
  return out;
}

/** What somebody asking for more can point to (I516): the belt, their last four weeks here, and the month the pay fell behind ('' when it's recent). */
export interface RaiseFacts { champ: boolean; mains: number; nights: number; since: string }
const RAISE = { MAINS: 4, NIGHTS: 8 };
function raiseReason(x: RaiseFacts | undefined): string {
  if (!x) return 'I want a raise.';
  const why = x.champ ? "I carry the belt, and I'm paid like I carry the bags."
    : x.mains >= RAISE.MAINS ? `I've been in your main event ${fewWords(x.mains)} nights in the last four weeks. I want to be paid for it.`
    : x.nights >= RAISE.NIGHTS ? `I worked ${fewWords(x.nights)} nights for you in the last four weeks. I want a raise.` : 'I want a raise.';
  return x.since ? `${why} I've been waiting on one since ${x.since}.` : why;
}

/** The words on the dated paper do not change when the reply goes in. */
export function complaintPaper(date: string, names: readonly string[], said?: RaiseFacts): Paper {
  const many = names.length > 1;
  const from = many ? 'The dressing room' : names[0]!;
  const body = many ? `${listOf(names)} are working below the going rate.`
    : from === 'The Weasel' ? 'You know what I draw. I want a raise.' : raiseReason(said);
  return {
    kind: 'letter', date, subject: many ? 'About our pay' : 'About my pay', from,
    letterhead: { name: '', sub: '', address: '' }, inside: [], salutation: many ? '' : 'Boss,',
    paragraphs: [body], close: '', signature: from, signer: '', title: '', initials: '',
  };
}

function listOf(names: readonly string[]): string {
  if (names.length <= 2) return names.join(' and ');
  return `${names.slice(0, -1).join(', ')} and ${names[names.length - 1]}`;
}

/** The belt letter's record once the promoter has seen it (Ringside A04): a filed letter stays filed. */
export function letterSeen(prev: 'new' | 'seen' | 'filed' | undefined): 'seen' | 'filed' {
  return prev === 'filed' ? 'filed' : 'seen';
}

/** The empty desk's line. */
export function emptyDeskLine(lastSaturday: string | null): string {
  return lastSaturday ? `No new mail. You're caught up through ${lastSaturday}.` : 'No mail yet.';
}

/** Stan's belt letter (Promotion Mode §5.3): null before the story's introduction week. `town` is the promotion's home town. */
export function beltLetter(o: { week: number; window: StoryWindow; earned: boolean; filed: boolean; town: string; date?: string; booker?: string; promoter?: string; office?: string }): DeskLetter | null {
  if (o.week < o.window.introduction) return null;
  const heading = `A belt for ${o.town}?`;
  const booker = o.booker ?? 'Stan Colter';
  const body = o.earned ? 'Earned for your next promotion'
    : "I've sketched a championship. Win The First Champion to bring titles into your next promotion. This promotion stays exactly as it is.";
  const actions = o.earned ? [{ id: 'again', label: 'Play it again' }, { id: 'new-promotion', label: 'Start a new promotion' }]
    : [{ id: 'play', label: 'Play The First Champion · 12 weeks' }, { id: 'carry', label: 'Carry on' }];
  const paper: Paper = { kind: 'memo', date: o.date ?? '', subject: heading, from: booker, office: o.office ?? '', to: o.promoter ?? 'The Boss', fromName: booker, re: heading, paragraphs: [body], initial: initialOf(booker) };
  const open = !o.earned && !o.filed;
  return { key: 'belt', kind: 'belt', paper, waiting: open, owed: false, invite: true, stamp: o.filed && !o.earned ? 'FILED' : null, heading, body, actions };
}
