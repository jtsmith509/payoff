/**
 * The desk's letters (audit pass 2): when someone puts a question to the promoter, it arrives in the Inbox as paper, and
 * the reply goes on that paper. Made here from the owed call, like the station bids; nothing is saved. Pure.
 */
import type { Paper } from '@payoff/media';
import type { RefusalResponse, RenewalAnswer, StoryWindow } from '@payoff/engine';

export type LetterKind = 'renewal' | 'refusal' | 'underpaid' | 'prices' | 'belt' | 'proposal';

export interface DeskLetter {
  key: string;
  kind: LetterKind;
  paper: Paper;
  /** Sits under "Needs your answer". */
  waiting: boolean;
  /** The week cannot run until it is answered. */
  owed: boolean;
  /** The answered stamp, or null while open (or when there is nothing to answer). */
  stamp: string | null;
  /** An invitation (the belt letter, the filed proposal): it sits under Invitations, never under Needs your answer, and never holds the week. */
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
  renewals: ReadonlyArray<{ key: string; name: string; answer: RenewalAnswer | null; pending: boolean }>;
  refusals: ReadonlyArray<{ key: string; name: string; answer: RefusalResponse | null; pending: boolean }>;
  underpaid: ReadonlyArray<{ key: string; names: ReadonlyArray<{ id: string; name: string; raisable: boolean; raised: boolean }> }>;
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

function memo(x: DeskInput, re: string, paragraphs: string[]): Paper {
  return { kind: 'memo', date: x.date, subject: re, from: x.booker, office: x.office, to: x.promoter, fromName: x.booker, re, paragraphs, initial: 'S.' };
}

/** Every letter the week's open questions put on the desk, in the order the questions come up. */
export function deskLetters(x: DeskInput, money?: (cents: number) => string): DeskLetter[] {
  const out: DeskLetter[] = [];
  for (const r of x.renewals) {
    const re = `${r.name}'s contract is up`;
    const paper = memo(x, re, [
      `${r.name}'s contract is up this week. The ask and my advice are on the slip below.`,
    ]);
    const stamp = r.answer ? dated(replyStamp('renewal', r.answer, money), x) : null;
    out.push({ key: r.key, kind: 'renewal', paper, waiting: r.pending && !r.answer, owed: r.pending && !r.answer, stamp });
  }
  for (const r of x.refusals) {
    const paper: Paper = {
      kind: 'slip', date: x.date, subject: "Won't do the job", from: r.name,
      for: x.promoter, time: '', caller: r.name, of: 'the dressing room', phone: '',
      boxes: ['telephoned'], message: "Won't do the job. Wants to talk.", takenBy: 'S.',
    };
    const stamp = r.answer ? replyStamp('refusal', r.answer) : null;
    out.push({ key: r.key, kind: 'refusal', paper, waiting: r.pending && !r.answer, owed: r.pending && !r.answer, stamp });
  }
  for (const u of x.underpaid) {
    const many = u.names.length > 1;
    const from = many ? 'The dressing room' : u.names[0]?.name ?? 'The dressing room';
    const subject = many ? 'About our pay' : 'About my pay';
    const who = u.names.map((n) => n.name);
    const body = many
      ? [`${listOf(who)} are working for less than the going rate, and the room knows it. A raise would settle it.`]
      : ['I am working for less than the going rate for what I draw. A raise would settle it.'];
    const paper: Paper = {
      kind: 'letter', date: x.date, subject, from,
      letterhead: { name: from, sub: '', address: '' }, inside: [x.promoter, x.office], salutation: 'Dear Sir or Madam:',
      paragraphs: body, close: 'Yours truly,', signature: from, signer: from, title: '', initials: '',
    };
    const open = u.names.filter((n) => n.raisable && !n.raised);
    const raisedAny = u.names.some((n) => n.raised);
    const anyRaisable = u.names.some((n) => n.raisable);
    const stamp = anyRaisable && open.length === 0 && raisedAny ? replyStamp('underpaid', 'raised') : null;
    out.push({ key: u.key, kind: 'underpaid', paper, waiting: open.length > 0, owed: false, stamp });
  }
  if (x.prices) {
    const p = x.prices;
    const paper = memo(x, 'Ticket prices', [`I've put tickets at ${p.now}; last week was ${p.was}.`]);
    const stamp = p.changed ? replyStamp('prices', 'changed') : p.kept ? replyStamp('prices', 'kept') : null;
    out.push({ key: p.key, kind: 'prices', paper, waiting: stamp === null, owed: false, stamp });
  }
  return out;
}

function listOf(names: readonly string[]): string {
  if (names.length <= 2) return names.join(' and ');
  return `${names.slice(0, -1).join(', ')} and ${names[names.length - 1]}`;
}

/** The Inbox's three groups (Ringside A04): what needs an answer, the invitations (waiting or not), then everything else (the letters first, then the mail as given, newest first). */
export function inboxGroups<T extends { key: string }>(mail: readonly T[], letters: readonly DeskLetter[]): { waiting: DeskLetter[]; invites: DeskLetter[]; earlier: Array<T | DeskLetter> } {
  return { waiting: letters.filter((l) => l.waiting && !l.invite), invites: letters.filter((l) => l.invite), earlier: [...letters.filter((l) => !l.waiting && !l.invite), ...mail] };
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
  const body = o.earned ? 'Earned for your next promotion'
    : 'Stan has sketched a championship. Win The First Champion to bring titles into your next promotion. This promotion stays exactly as it is.';
  const actions = o.earned ? [{ id: 'again', label: 'Play it again' }, { id: 'new-promotion', label: 'Start a new promotion' }]
    : [{ id: 'play', label: 'Play The First Champion · 12 weeks' }, { id: 'carry', label: 'Carry on' }];
  const booker = o.booker ?? 'Stan Colter';
  const paper: Paper = { kind: 'memo', date: o.date ?? '', subject: heading, from: booker, office: o.office ?? '', to: o.promoter ?? 'The Boss', fromName: booker, re: heading, paragraphs: [body], initial: 'S.' };
  const open = !o.earned && !o.filed;
  return { key: 'belt', kind: 'belt', paper, waiting: open, owed: false, invite: true, stamp: o.filed && !o.earned ? 'FILED' : null, heading, body, actions };
}
