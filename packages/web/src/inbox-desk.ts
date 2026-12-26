/**
 * The promoter's desk (I521): where each piece of mail lies, what it looks like before it's opened, and what it's called.
 * What needs an answer lies on the blotter with this week's mail; what was answered or filed goes on the spike until the
 * week runs; older mail is in a drawer for its month. Pure: the page draws it.
 */
import type { Paper } from '@payoff/media';
import { ABOUT_PAY, type DeskLetter } from './desk-letters';
import { fewWords } from './saturday-lead';

/** A paper on the desk: a letter this week's calls put there, or a piece of mail with the week whose post it came in. */
export interface DeskMail { key: string; paper: Paper; week: number }
export interface Placed<T extends DeskMail = DeskMail> { key: string; paper: Paper; letter?: DeskLetter; mail?: T; filed?: true; /** Raise letters tied together (I544): the letters themselves. */ tied?: readonly Placed<T>[] }
export interface Drawer<T extends DeskMail = DeskMail> { id: string; label: string; items: Placed<T>[] }
export type Look = 'tied' | 'hand' | 'post' | 'memo' | 'contract' | 'slip' | 'wire' | 'clipping';

const capital = (t: string) => t.charAt(0).toUpperCase() + t.slice(1);
const DATE = /^(\w+) (\d+), (\d{4})$/;
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

/** `week` is the last week that ran: its mail is this Monday's post. `filed` names what the player put away this week. */
export function sortDesk<T extends DeskMail>({ letters, mail, week, filed }: { letters: readonly DeskLetter[]; mail: readonly T[]; week: number; filed: readonly string[] }): { desk: Placed<T>[]; spike: Placed<T>[]; drawers: Drawer<T>[] } {
  const away = new Set(filed), desk: Placed<T>[] = [], spike: Placed<T>[] = [], old: Placed<T>[] = [];
  const rank = (l: DeskLetter) => (l.owed ? 0 : l.invite ? 2 : l.waiting ? 1 : 1.5);
  for (const l of [...letters].sort((a, b) => rank(a) - rank(b))) {
    const x: Placed<T> = { key: l.key, paper: l.paper, letter: l };
    if (l.waiting) desk.push(x);
    else if (l.invite) old.push(x);
    else if (l.stamp) spike.push(x);
    else if (away.has(l.key)) spike.push({ ...x, filed: true });
    else desk.push(x);
  }
  for (const m of mail) {
    const x: Placed<T> = { key: m.key, paper: m.paper, mail: m };
    if (m.week < week) old.push(x);
    else if (away.has(m.key)) spike.push({ ...x, filed: true });
    else desk.push(x);
  }
  const drawers = new Map<string, Drawer<T>>();
  const at = (x: Placed<T>) => Date.parse(x.paper.date) || 0;
  for (const x of old.sort((a, b) => at(b) - at(a))) {
    const [, month = '', , year = ''] = DATE.exec(x.paper.date) ?? [], label = month ? `${month} ${year}` : 'Undated', id = month ? `${year}-${MONTHS.indexOf(month) + 1}` : 'undated';
    if (!drawers.has(id)) drawers.set(id, { id, label, items: [] });
    drawers.get(id)!.items.push(x);
  }
  return { desk, spike, drawers: [...drawers.values()] };
}

/** The key of the raise letters' bundle, and how many of them a week may lie loose. */
export const TIED = 'underpaid';
const LOOSE = 3;
const asksForPay = (l: DeskLetter | undefined): boolean => l?.kind === 'underpaid';
/**
 * The pieces as they lie: with more than three raise letters in the week, those still on the desk are one bundle, where the
 * first of them would lie. It stays a bundle while they're answered, and the last one left lies on its own.
 */
export function tieLetters<T extends DeskMail>(desk: readonly Placed<T>[], letters: readonly DeskLetter[]): Placed<T>[] {
  const tied = desk.filter((x) => asksForPay(x.letter));
  if (letters.filter(asksForPay).length <= LOOSE || tied.length < 2) return [...desk];
  const top = tied.find((x) => x.letter!.waiting) ?? tied[0]!;
  return desk.flatMap((x) => (x === tied[0] ? [{ key: TIED, paper: top.paper, letter: top.letter!, tied }] : asksForPay(x.letter) ? [] : [x]));
}
/** The piece on the desk a paper is part of: its own, or the bundle it's tied in. */
export const pieceOf = (key: string, pieces: readonly Placed[]): string => pieces.find((x) => x.tied?.some((t) => t.key === key))?.key ?? key;
/** The raise letter to open after this one: the next still waiting, round to the first; null when there's no other. */
export function nextAsking(key: string, letters: readonly DeskLetter[]): string | null {
  const all = letters.filter(asksForPay), at = all.findIndex((l) => l.key === key);
  return [...all.slice(at + 1), ...all.slice(0, Math.max(0, at))].find((l) => l.waiting)?.key ?? null;
}

/** What a paper looks like before it's opened. */
export function lookOf({ paper, letter, tied }: Pick<Placed, 'paper' | 'letter' | 'tied'>): Look {
  if (tied) return 'tied';
  if (letter?.kind === 'renewal') return 'contract';
  return paper.kind === 'letter' ? (paper.letterhead.name ? 'post' : 'hand') : paper.kind;
}
const LOOK_NAME: Readonly<Record<Look, string>> = { tied: 'Letters tied together', hand: 'Letter, delivered by hand', post: 'Letter by post', memo: 'Memo', contract: 'Contract', slip: 'Telephone message', wire: 'Telegram', clipping: 'Newspaper clipping' };

/** What a piece is about, in its caption: a contract says whose it is. */
export function pieceTitle({ paper, letter, tied }: Pick<Placed, 'paper' | 'letter' | 'tied'>): string {
  if (tied) return `${capital(fewWords(tied.length))} letters about pay`;
  const who = letter?.kind === 'renewal' ? paper.subject.split(' · ')[0]! : null;
  return who ? `${who}’s contract` : paper.subject.replace(/(\w)'/g, '$1’');
}
/** Who it's from: a bundle names two and counts the rest. */
function fromWords({ paper, tied }: Pick<Placed, 'paper' | 'tied'>): string {
  const names = tied?.map((x) => x.paper.from) ?? [paper.from || 'The office'];
  return names.length > 3 ? `${names[0]}, ${names[1]} and ${fewWords(names.length - 2)} more` : names.length > 2 ? `${names[0]}, ${names[1]} and ${names[2]}` : names.join(' and ');
}
/** The two lines under a piece: what it is, then who sent it. The letters about pay all have one subject, so there the name comes first. */
export const captionOf = (x: Pick<Placed, 'paper' | 'letter' | 'tied'>): readonly [string, string] =>
  (!x.tied && x.paper.subject === ABOUT_PAY ? [x.paper.from, x.paper.subject] : [pieceTitle(x), fromWords(x)]);
/** By when an answer is wanted, or '' when nobody asks for one. */
export const dueWords = (l: DeskLetter | undefined): string => (!l?.waiting ? '' : l.invite ? 'An invitation' : l.owed ? 'This week' : 'When you’re ready');
/** A paper's date as the desk shows it: "March 14". */
export const shortDate = (d: string): string => d.replace(/, \d{4}$/, '');
/** A piece's whole name, for whoever can't see it. */
export function pieceName(x: Pick<Placed, 'paper' | 'letter' | 'tied'>): string {
  const due = dueWords(x.letter), p = x.paper;
  return `${LOOK_NAME[lookOf(x)]}: ${pieceTitle(x)}, from ${x.tied ? fromWords(x) : p.from || 'the office'}, ${shortDate(p.date)}.${due ? (x.letter!.invite ? ` ${due}.` : ` Needs your answer: ${due.toLowerCase()}.`) : ''}`;
}
/** The blotter's heading: how many need an answer, of how many pieces lying there. */
export function deskTitle(waiting: number, lying: number): string {
  if (!waiting) return lying ? 'Nothing needs an answer' : 'The desk is clear';
  return `${capital(fewWords(waiting))} ${waiting === 1 ? 'needs' : 'need'} your answer`;
}
/** The post office's mark on an envelope: the town on the letterhead and the letter's own date. */
export function postmarkOf(p: Paper): { town: string; day: string; year: string } | null {
  if (p.kind !== 'letter') return null;
  const town = p.letterhead.address.split(' · ')[1], d = DATE.exec(p.date);
  return town && d ? { town, day: `${d[1]!.slice(0, 3).toUpperCase()} ${d[2]}`, year: d[3]! } : null;
}
/** The stamp on a spiked paper, in sentence case (the letter itself keeps its capitals). */
export function spikeWord(stamp: string | null, filed: boolean): string {
  if (!stamp) return filed ? 'Filed' : 'Answered';
  const at = stamp.search(/ [·$]/), head = at < 0 ? stamp : stamp.slice(0, at);
  return head.charAt(0) + head.slice(1).toLowerCase() + (at < 0 ? '' : stamp.slice(at));
}
