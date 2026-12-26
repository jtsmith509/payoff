import { describe, expect, it } from 'vitest';
import type { Paper } from '@payoff/media';
import type { DeskLetter } from '../src/desk-letters';
import { TIED, captionOf, deskTitle, dueWords, lookOf, nextAsking, pieceName, pieceOf, pieceTitle, postmarkOf, sortDesk, spikeWord, tieLetters, type DeskMail } from '../src/inbox-desk';

const letter = (x: Partial<Extract<Paper, { kind: 'letter' }>> = {}): Paper => ({ kind: 'letter', date: 'October 27, 1952', subject: 'About our pay', from: 'The dressing room',
  letterhead: { name: '', sub: '', address: '' }, inside: [], salutation: '', paragraphs: ['Short.'], close: '', signature: '', signer: '', title: '', initials: '', ...x });
const memo = (date: string, re: string): Paper => ({ kind: 'memo', date, subject: re, from: 'Stan Colter', office: '', to: 'The Boss', fromName: 'Stan Colter', re, paragraphs: [], initial: 'S.' });
const clip = (date: string): Paper => ({ kind: 'clipping', date, subject: 'Kowalski has the last word', from: 'The Courier', paper: 'The Courier', headline: 'Kowalski has the last word', story: [] });
const asked = (key: string, x: Partial<DeskLetter> = {}): DeskLetter => ({ key, kind: 'underpaid', paper: letter(), waiting: true, owed: false, stamp: null, ...x });
const mail = (key: string, paper: Paper, week: number, x: Partial<DeskMail> = {}): DeskMail => ({ key, paper, week, ...x });

describe('where each paper lies', () => {
  it('keeps what needs an answer first, then this week\'s mail, and puts what was answered on the spike', () => {
    const d = sortDesk({ week: 43, filed: [], mail: [mail('n1', clip('October 26, 1952'), 43)],
      letters: [asked('underpaid'), asked('prices', { kind: 'prices', paper: memo('October 27, 1952', 'Ticket prices'), waiting: false, stamp: 'KEPT' })] });
    expect(d.desk.map((x) => x.key)).toEqual(['underpaid', 'n1']);
    expect(d.spike.map((x) => x.key)).toEqual(['prices']);
    expect(d.drawers).toEqual([]);
  });
  it('puts what holds the week before what can wait, whatever order the letters came in', () => {
    const d = sortDesk({ week: 43, filed: [], mail: [], letters: [asked('underpaid'), asked('renewal:x', { kind: 'renewal', owed: true })] });
    expect(d.desk.map((x) => x.key)).toEqual(['renewal:x', 'underpaid']);
  });
  it('files this week\'s mail on the spike, and nothing that still needs an answer', () => {
    const d = sortDesk({ week: 43, filed: ['n1', 'underpaid'], mail: [mail('n1', clip('October 26, 1952'), 43)], letters: [asked('underpaid')] });
    expect(d.desk.map((x) => x.key)).toEqual(['underpaid']);
    expect(d.spike.map((x) => [x.key, x.filed])).toEqual([['n1', true]]);
  });
  it('keeps older mail in a drawer for its month, the newest month and the newest letter first', () => {
    const d = sortDesk({ week: 45, filed: ['old'], letters: [], mail: [mail('b', memo('October 6, 1952', 'A deal'), 41), mail('a', memo('October 27, 1952', 'A deal'), 44), mail('c', memo('November 3, 1952', 'A deal'), 44), mail('old', clip('September 28, 1952'), 40)] });
    expect(d.drawers.map((x) => [x.label, x.id, x.items.map((i) => i.key)])).toEqual([['November 1952', '1952-11', ['c']], ['October 1952', '1952-10', ['a', 'b']], ['September 1952', '1952-9', ['old']]]);
    expect(d.desk).toEqual([]);
  });
  it('puts an open invitation on the desk after the letters, and a filed one in its month', () => {
    const belt = (waiting: boolean, stamp: string | null) => asked('belt', { kind: 'belt', invite: true, waiting, stamp, paper: memo('March 10, 1952', 'A belt for Port Quinlan?') });
    expect(sortDesk({ week: 13, filed: [], mail: [], letters: [belt(true, null), asked('underpaid')] }).desk.map((x) => x.key)).toEqual(['underpaid', 'belt']);
    const d = sortDesk({ week: 13, filed: [], mail: [], letters: [belt(false, 'FILED')] });
    expect([d.desk.length, d.spike.length, d.drawers[0]!.label]).toEqual([0, 0, 'March 1952']);
  });
  it('leaves a letter that asks for nothing this week on the desk, where it can be filed', () => {
    const quiet = asked('underpaid', { waiting: false });
    expect(sortDesk({ week: 43, filed: [], mail: [], letters: [quiet] }).desk.map((x) => x.key)).toEqual(['underpaid']);
    expect(sortDesk({ week: 43, filed: ['underpaid'], mail: [], letters: [quiet] }).spike.map((x) => x.key)).toEqual(['underpaid']);
  });
});

describe('what each paper looks like and is called', () => {
  it('is an envelope by hand without a letterhead, one by post with it, and otherwise itself', () => {
    expect(lookOf({ paper: letter() })).toBe('hand');
    expect(lookOf({ paper: letter({ letterhead: { name: 'Channel 6', sub: 'WHCV-TV', address: '1529 Broad Street · Port Quinlan · FRanklin 6-8024' } }) })).toBe('post');
    expect(lookOf({ paper: memo('October 27, 1952', 'Ticket prices') })).toBe('memo');
    expect(lookOf({ paper: memo('October 27, 1952', 'A deal'), letter: asked('renewal:x', { kind: 'renewal' }) })).toBe('contract');
    expect(lookOf({ paper: clip('October 26, 1952') })).toBe('clipping');
  });
  it('says by when an answer is wanted, or that none is', () => {
    expect(dueWords(asked('a', { owed: true }))).toBe('This week');
    expect(dueWords(asked('a'))).toBe('When you’re ready');
    expect(dueWords(asked('a', { waiting: false }))).toBe('');
    expect(dueWords(asked('a', { invite: true }))).toBe('An invitation');
    expect(dueWords(undefined)).toBe('');
  });
  it('is named in full for a screen reader, with its date, so two of a kind can be told apart', () => {
    expect(pieceName({ paper: letter(), letter: asked('a') })).toBe('Letter, delivered by hand: About our pay, from The dressing room, October 27. Needs your answer: when you’re ready.');
    expect(pieceName({ paper: letter({ date: 'October 20, 1952' }) })).toBe('Letter, delivered by hand: About our pay, from The dressing room, October 20.');
    expect(pieceName({ paper: clip('October 26, 1952') })).toBe('Newspaper clipping: Kowalski has the last word, from The Courier, October 26.');
  });
  it('writes every title with a curly apostrophe, so a contract and the memo about it read alike', () => {
    expect(pieceTitle({ paper: memo('October 6, 1952', "The Weasel's contract") })).toBe('The Weasel’s contract');
  });
  it('says whose contract it is', () => {
    expect(pieceTitle({ paper: memo('November 3, 1952', 'The Weasel · Contract up this week'), letter: asked('renewal:x', { kind: 'renewal' }) })).toBe('The Weasel’s contract');
    expect(pieceTitle({ paper: memo('November 3, 1952', 'Lefty Maddox · Contract up this week') })).toBe('Lefty Maddox · Contract up this week');
  });
  it('counts what needs an answer in the heading', () => {
    expect([deskTitle(0, 0), deskTitle(0, 2), deskTitle(1, 1), deskTitle(2, 3), deskTitle(12, 12)]).toEqual(['The desk is clear', 'Nothing needs an answer', 'One needs your answer', 'Two need your answer', '12 need your answer']);
  });
  it('postmarks a letter with the town on its letterhead and its own date, and only when both can be read', () => {
    expect(postmarkOf(letter({ date: 'March 10, 1952', letterhead: { name: 'Channel 6', sub: '', address: '1529 Broad Street · Port Quinlan · FRanklin 6-8024' } }))).toEqual({ town: 'Port Quinlan', day: 'MAR 10', year: '1952' });
    expect(postmarkOf(letter({ letterhead: { name: 'Channel 6', sub: '', address: '' } }))).toBeNull();
    expect(postmarkOf(letter({ date: 'one day', letterhead: { name: 'Channel 6', sub: '', address: 'A · B · C' } }))).toBeNull();
  });
  it('says on the spike what was answered, in the player\'s words', () => {
    expect([spikeWord('KEPT', false), spikeWord('OFFERED $182 · 1.91 points', false), spikeWord(null, true), spikeWord('RENEWED · Nov. 3', false)]).toEqual(['Kept', 'Offered $182 · 1.91 points', 'Filed', 'Renewed · Nov. 3']);
  });
});

describe('a week with many raise letters (I544)', () => {
  const pay = (id: string, from: string, more: Partial<DeskLetter> = {}): DeskLetter => ({ key: `underpaid:${id}`, kind: 'underpaid', paper: { ...letter(), from, subject: 'About my pay' } as DeskLetter['paper'], waiting: true, owed: false, stamp: null, ...more });
  const men = ['Norm Brandt', 'Rex Flynn', 'Sam Wade', 'Vic Decker', 'Al Vance'], lying = (letters: DeskLetter[], filed: string[] = []) => tieLetters(sortDesk({ letters, mail: [], week: 9, filed }).desk, letters);
  it('puts the name on a letter of his own first, and still reads it out by its subject', () => {
    const x = lying([pay('0', 'Norm Brandt')])[0]!;
    expect(captionOf(x)).toEqual(['Norm Brandt', 'About my pay']);
    expect(pieceName(x)).toMatch(/^Letter, delivered by hand: About my pay, from Norm Brandt, /);
    // One the dressing room sent together, and any other paper, keep their subject first.
    expect(captionOf({ paper: letter() })).toEqual(['About our pay', 'The dressing room']);
  });
  it('leaves up to three lying loose', () => {
    expect(lying(men.slice(0, 3).map((x, k) => pay(`${k}`, x))).map((x) => x.key)).toEqual(['underpaid:0', 'underpaid:1', 'underpaid:2']);
  });
  it('ties more than three together, where the first of them would lie', () => {
    const memoLetter = asked('prices', { kind: 'prices' }), out = lying([...men.map((x, k) => pay(`${k}`, x)), memoLetter]);
    expect(out.map((x) => x.key)).toEqual([TIED, 'prices']);
    expect(out[0]!.tied!.map((x) => x.key)).toEqual(['underpaid:0', 'underpaid:1', 'underpaid:2', 'underpaid:3', 'underpaid:4']);
    expect(lookOf(out[0]!)).toBe('tied');
    expect(captionOf(out[0]!)).toEqual(['Five letters about pay', 'Norm Brandt, Rex Flynn and three more']);
    expect(pieceName(out[0]!)).toMatch(/^Letters tied together: Five letters about pay, from Norm Brandt, Rex Flynn and three more, .*\. Needs your answer: when you’re ready\.$/);
  });
  it('stays tied while its letters are answered, and the last one lies loose', () => {
    const stamped = { waiting: false, stamp: 'RAISED' }, some = men.map((x, k) => pay(`${k}`, x, k < 3 ? stamped : {}));
    expect(lying(some).map((x) => [x.key, x.tied?.length])).toEqual([[TIED, 2]]);
    expect(lying(men.map((x, k) => pay(`${k}`, x, k < 4 ? stamped : {}))).map((x) => x.key)).toEqual(['underpaid:4']);
  });
  it('finds the piece a letter lies in, and the letter to open next', () => {
    const all = men.map((x, k) => pay(`${k}`, x)), desk = lying(all);
    expect(pieceOf('underpaid:3', desk)).toBe(TIED);
    expect(pieceOf('prices', desk)).toBe('prices');
    const said = all.map((l, k) => (k === 1 || k === 3 ? { ...l, waiting: false, stamp: 'RAISED' } : l));
    expect(nextAsking('underpaid:1', said)).toBe('underpaid:2');
    expect(nextAsking('underpaid:4', said)).toBe('underpaid:0');
    expect(nextAsking('underpaid:0', [said[0]!, said[1]!])).toBeNull();
  });
});
