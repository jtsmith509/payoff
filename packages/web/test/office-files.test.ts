/** The sentences on the Office's files (I519): each one is a fact about the man in it, and nothing is said that isn't known. */
import { describe, expect, it } from 'vitest';
import { deskFiles, dealLine, dropLine, poolFile, rateText, releaseFile, signFile, termsFile, type FileContext, type FileMan } from '../src/office-files';

const he = { he: 'he', him: 'him', his: 'his', himself: 'himself', He: 'He', His: 'His' }, she = { he: 'she', him: 'her', his: 'her', himself: 'herself', He: 'She', His: 'Her' };
const bruno: FileMan = { id: 'b', name: '"Gentleman" Don Bruno', x: he, side: 'heel', style: 'brawler', giant: false, age: 26, power: 77.2, above: 12, others: 12,
  figures: { cost: 33583, brings: 20770 }, deal: { guarantee: 4800, points: 3.03, endsWeek: 52 }, opening: { power: 70, month: 'January' } };
const decker: FileMan = { id: 'd', name: 'Vic Decker', x: he, side: 'face', style: 'power', giant: true, age: 27, power: 443, above: 2, others: 9,
  figures: { cost: 59400, brings: 135600 }, ask: { guarantee: 18400, points: 3.89 }, unseen: true, listing: 'Between territories', leaves: 'Leaving soon' };
const week13: FileContext = { booker: 'Karl', week: 13, weekNo: String, everybody: 1.57, working: 11, wants: 12, matches: 5, people: 'men', looking: 14 };
const week16: FileContext = { ...week13, week: 16, working: 9, matches: 4 };

describe('a man the booker would let go', () => {
  it('says what he brings in for a dollar beside everybody else, and one thing for keeping him', () => {
    expect(releaseFile(bruno, week13)).toEqual({
      tab: 'Karl would let him go', who: 'Heel brawler · 26 · draws 77, the least you have',
      why: 'His name brings in **62¢ for every dollar** he’s paid. Everybody together brings in $1.57.',
      but: '**For keeping him:** he’s 26, and he draws a little more than he did in January, 77 against 70.',
      act: 'Let him go', no: 'Keep him', done: 'Released', after: 'That’s $48 a week back, and 3¢ of every gate dollar.' });
  });
  it('puts a belt, a feud and a match lost ahead of a better house', () => {
    const but = (m: Partial<FileMan>, c: Partial<FileContext> = {}) => releaseFile({ ...bruno, ...m }, { ...week13, ...c }).but;
    expect(but({ belt: 'Heavyweight Championship', feud: 'Sam Wade' })).toBe('**For keeping him:** he holds the Heavyweight Championship.');
    expect(but({ december: true, feud: 'Sam Wade' })).toBe('**For keeping him:** he’s in the match you’re building for December.');
    expect(but({ feud: 'Sam Wade' })).toBe('**For keeping him:** he’s in the middle of a feud with Sam Wade.');
    // Ten men make five matches; nine make four.
    expect(but({}, { working: 10 })).toBe('**For keeping him:** without him you have nine men who can work, and that’s four matches instead of five.');
  });
  it('says nothing for keeping him when there is nothing to say', () => {
    expect(releaseFile({ ...bruno, opening: { power: 90, month: 'January' } }, week13).but).toBeNull();
    const { opening: _, ...unknown } = bruno;
    expect(releaseFile(unknown, week13).but).toBeNull();
  });
  it('gives no figures where the level gives none', () => {
    const { figures: _, ...blind } = bruno;
    expect(releaseFile(blind, { ...week13, everybody: null }).why).toBe('By the office’s books, nobody brings in less for what he’s paid.');
  });
  it('uses her words for her', () => {
    const file = releaseFile({ ...bruno, x: she }, week13);
    expect([file.tab, file.act, file.no]).toEqual(['Karl would let her go', 'Let her go', 'Keep her']);
    expect(file.why).toBe('Her name brings in **62¢ for every dollar** she’s paid. Everybody together brings in $1.57.');
  });
});

describe('a man the booker would sign', () => {
  it('says what one more makes possible, his price, and what is against it', () => {
    expect(signFile(decker, week16)).toEqual({
      tab: 'Karl would sign him', who: 'Face powerhouse · a giant · 27 · draws 443, which only two of yours beat',
      why: '**Nine men make four matches. A tenth makes five.** He asks $184 a week and 3.9¢ of each gate dollar.',
      but: '**Against:** nobody here has seen him work. Between territories. Leaving soon.',
      act: 'Sign him', no: 'Not this week', done: 'Signed', after: 'That makes ten who can work.' });
  });
  it('leaves out the side of a man nobody has booked yet', () => {
    expect(signFile({ ...decker, side: null, giant: false }, week16).who).toBe('Powerhouse · 27 · draws 443, which only two of yours beat');
  });
  it('counts to the booker\'s number when one more makes no extra match', () => {
    expect(signFile(decker, { ...week16, working: 10, matches: 5 }).why).toBe('**You have ten men who can work, and Karl wants twelve.** He asks $184 a week and 3.9¢ of each gate dollar.');
    expect(signFile({ ...decker, charge: 250000 }, { ...week16, working: 10, matches: 5 }).why).toContain('Signing him takes $2,500 of the opening allowance.');
  });
  it('keeps the best of the rest beside a different question', () => {
    const file = poolFile({ ...decker, name: 'Lefty Maddox', side: 'heel', style: 'technical', giant: false, age: 32, power: 233, above: 8, others: 13, figures: { cost: 47230, brings: 59640 }, ask: { guarantee: 11700, points: 3.74 }, unseen: false, leaves: null }, week13);
    expect(file.tab).toBe('Karl’s pick of the 14 looking for work');
    expect(file.who).toBe('Heel technician · 32 · draws 233');
    expect(file.why).toBe('He asks **$117 a week** and 3.7¢ of each gate dollar. He’d bring in about $1.26 for every dollar.');
    expect(file.but).toBe('Karl isn’t asking for anybody this week.');
    expect(file.no).toBeNull();
  });
  it('says so when he is the only one', () => {
    expect(poolFile(decker, { ...week13, looking: 1 }).tab).toBe('The only one looking for work');
  });
});

describe('deals', () => {
  const wilder: FileMan = { ...bruno, name: 'Professor Wilder', style: 'technical', age: 32, power: 555, above: 2, others: 12, figures: { cost: 82700, brings: 178600 },
    deal: { guarantee: 33000, points: 4.29, endsWeek: 17 }, opening: { power: 626, month: 'January' } };
  it('has a file for the next to talk terms', () => {
    expect(termsFile(wilder, week16)).toEqual({ tab: 'Next to talk terms', who: 'Heel technician · 32 · draws 555, third on your roster',
      why: '**His deal runs out after week 17.** He’s on $330 a week and 4.3¢ of each gate dollar.', but: 'He drew 626 in January. He’ll name a new price then.', act: null, no: null, done: '', after: '' });
  });
  it('has a line for a deal ending within four weeks, and counts the rest', () => {
    const wade = { ...wilder, name: 'Sam Wade', power: 413, deal: { guarantee: 13100, points: 2.74, endsWeek: 14 } };
    expect(dealLine(wade, 13, 0)).toBe('**Sam Wade’s deal ends next week.** He draws 413, and he’s on $131 a week and 2.7¢ of each gate dollar.');
    expect(dealLine({ ...wade, name: 'Mr. Holmes', deal: { ...wade.deal, endsWeek: 16 } }, 13, 1)).toBe('**Mr. Holmes’s deal ends in three weeks.** He draws 413, and he’s on $131 a week and 2.7¢ of each gate dollar. One more ends within the month.');
  });
  it('says what a no does', () => {
    expect(dropLine(bruno, 'release', 'Karl')).toBe('**You kept him.** Karl won’t bring up “Gentleman” Don Bruno again for a month, unless something changes.');
    expect(dropLine(decker, 'hire', 'Karl')).toBe('**You passed.** Karl won’t bring up Vic Decker again for a month, unless something changes.');
  });
  it('writes a rate the way people say money', () => {
    expect([0.62, 0.996, 1, 1.57, 12.3].map(rateText)).toEqual(['62¢', '$1.00', '$1.00', '$1.57', '$12.30']);
  });
});

describe('which files lie on the desk', () => {
  const nobody = { release: null, sign: null, liked: null, terms: [] as string[], letter: false, looked: null, said: () => null };
  const laid = (x: Partial<Parameters<typeof deskFiles>[0]>) => { const d = deskFiles({ ...nobody, ...x }); return [...d.files.map((f) => `${f.role} ${f.id}${f.small ? ' small' : ''}${f.kept ? ' kept' : ''}`), ...(d.waiting ? [`waiting ${d.waiting.id}`] : [])]; };
  it('puts the one he would let go first, and his pick of those looking for work beside him', () => {
    expect(laid({ release: 'bruno', liked: 'maddox', terms: ['wade'] })).toEqual(['release bruno', 'pool maddox small']);
    expect(laid({ release: 'bruno', terms: ['bruno', 'wade'] })).toEqual(['release bruno', 'terms wade small']);
  });
  it('puts the next to talk terms beside a signing', () => {
    expect(laid({ sign: 'decker', liked: 'decker', terms: ['wilder'] })).toEqual(['sign decker', 'terms wilder small']);
  });
  it('still has two files out when he asks for nothing', () => {
    expect(laid({ liked: 'decker', terms: ['wilder', 'wade'] })).toEqual(['terms wilder', 'pool decker small']);
    expect(laid({ liked: 'decker' })).toEqual(['pool decker']);
    expect(laid({})).toEqual([]);
  });
  it('leaves a line where a file was in the week of the no, and nothing after it', () => {
    expect(laid({ release: 'bruno', liked: 'maddox', said: (id) => (id === 'bruno' ? 'now' : null) })).toEqual(['release bruno kept', 'pool maddox small']);
    expect(laid({ release: 'bruno', liked: 'maddox', terms: ['wade'], said: (id) => (id === 'bruno' ? 'before' : null) })).toEqual(['terms wade', 'pool maddox small']);
  });
  it('doesn’t hand back the one the player passed on as his pick', () => {
    expect(laid({ sign: 'decker', liked: 'decker', terms: ['wilder'], said: (id) => (id === 'decker' ? 'before' : null) })).toEqual(['terms wilder']);
  });
  it('lets a letter go first: the move waits on one line until the player looks', () => {
    expect(laid({ release: 'bruno', liked: 'maddox', letter: true })).toEqual(['waiting bruno']);
    expect(laid({ release: 'bruno', liked: 'maddox', letter: true, looked: 'bruno' })).toEqual(['release bruno']);
    expect(laid({ release: 'bruno', letter: true, said: () => 'now' })).toEqual(['release bruno kept']);
    expect(laid({ liked: 'maddox', terms: ['wade'], letter: true })).toEqual([]);
  });
});
