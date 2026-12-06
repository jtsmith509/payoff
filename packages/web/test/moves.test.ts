/**
 * Signature moves on the page (D196 step 3): the move as the office reads it before the week seeds it, its grades by
 * level, its record, the road's lines and the feature bout's call.
 */
import { describe, expect, it } from 'vitest';
import { loadPinnedConstants } from '@payoff/constants';
import { MOVE_KNOWN, boutsToMatches, pronouns, type SignatureMove } from '@payoff/engine';
import { SANDBOX } from '../src/scenarios';
import { bookerCall, callWords, fallLine, finishIn, masterLine, masterPitch, moveChangeLine, moveGrade, moveKindWords, moveName, moveOf, moveRecord, moveTitle, moveTownLine, moveTownsLine, otherChoice, programMoveLine, townRead } from '../src/moves';
import { billOf, validShowBill } from '../src/bill';
import { masterCard, openingSeries, validCard, type CardSubject } from '../src/cards';

const C = loadPinnedConstants();
const HE = pronouns('men');
const mv = (x: Partial<SignatureMove> = {}): SignatureMove => ({ id: 'airplane_spin', choices: ['airplane_spin', 'dropkick'], reliability: 0.8, towns: {}, tries: 0, hits: 0, wins: 0, since: 3, ...x });

describe('signature moves on the page', () => {
  it('names the move and its kind', () => {
    expect(moveName('airplane_spin')).toBe('airplane spin');
    expect(moveKindWords('airplane_spin')).toBe('a throw');
    expect(moveKindWords('dropkick')).toBe('a high-flying move');
    expect(otherChoice(mv())).toBe('dropkick');
  });
  it('starts a new sandbox run under the move rules, and reads each man\'s move before the first week seeds it', () => {
    const { world } = SANDBOX.start(4, C, undefined, { economy: { version: 1 }, moves: true });
    expect(world.moves).toEqual({ version: 1 });
    const id = world.promotion!.roster[0]!;
    const m = moveOf(world, id)!;
    expect(m.choices).toContain(m.id);
    expect(m.id).toBe(m.choices[0]);
    // Without the rules there is no move to read.
    const plain = SANDBOX.start(4, C, undefined, { economy: { version: 1 } }).world;
    expect(plain.moves).toBeUndefined();
    expect(moveOf(plain, id)).toBeNull();
  });
  it('grades a judgment, as a range on Hard', () => {
    expect(moveGrade(0.8, 'standard')).toMatch(/^[A-F][+-]?$/);
    expect(moveGrade(0.8, 'hard')).toMatch(/^[A-F][+-]? to [A-F][+-]?$/);
    expect(moveGrade(0.8, 'easy')).toBe(moveGrade(0.8, 'standard'));
  });
  it('reads each town and where it\'s a finish', () => {
    const m = mv({ towns: { a: 0.6, b: 0.3, c: 0.1 } });
    expect([townRead(m, 'a'), townRead(m, 'b'), townRead(m, 'c'), townRead(m, 'd')]).toEqual(['knows it', 'catching on', 'has seen it', 'hasn\'t seen it']);
    expect(finishIn(m, 'a')).toBe(true);
    expect(finishIn(mv({ reliability: 0.5, towns: { a: 0.9 } }), 'a')).toBe(false);
    const towns = [{ id: 'a', name: 'Harbor City' }, { id: 'b', name: 'Millbrook' }, { id: 'd', name: 'Easton' }];
    expect(moveTownsLine(m, towns, HE)).toBe('A finish in Harbor City. Catching on in Millbrook.');
    expect(moveTownsLine(mv(), towns, HE)).toMatch(/^No town knows it yet/);
  });
  it('gives his record as numbers', () => {
    expect(moveRecord(mv(), 'week 3')).toBe('Not tried yet (he took it up week 3).');
    expect(moveRecord(mv({ tries: 14, hits: 10, wins: 3 }), 'week 3')).toBe('Tried in 14 bouts since week 3: hit it 10 times, won with it 3 times.');
    expect(moveRecord(mv({ tries: 1, hits: 1, wins: 0 }), 'week 3')).toBe('Tried in 1 bout since week 3: hit it once, won with it never.');
  });
  it('gives the road\'s word and the office\'s switch', () => {
    const name = () => 'Calder';
    expect(moveTownLine({ wrestlerId: 'x', move: 'airplane_spin', level: 'catching' }, name, 'Millbrook', HE)).toBe('Millbrook started hollering when Calder went for the airplane spin. Try it again there.');
    expect(moveTownLine({ wrestlerId: 'x', move: 'airplane_spin', level: 'known' }, name, 'Millbrook', HE)).toMatch(/^Millbrook knows Calder's airplane spin now/);
    expect(moveChangeLine({ wrestlerId: 'x', from: 'airplane_spin', to: 'dropkick' }, name, HE)).toBe('Calder will work on the dropkick instead of the airplane spin; he starts it over.');
  });
  it('says what the feature bout\'s call does, and the booker\'s routine', () => {
    const known = mv({ towns: { a: MOVE_KNOWN + 0.1 } });
    expect(bookerCall(known, 'a', false)).toBe('save');
    expect(bookerCall(known, 'a', true)).toBe('try');
    expect(bookerCall(mv(), 'a', false)).toBe('try');
    expect(callWords('try', known, 'a', true, HE)).toBe('If he hits the airplane spin, he wins with it.');
    expect(callWords('try', known, 'a', false, HE)).toMatch(/the town sees its finish fail/);
    expect(callWords('save', known, 'a', false, HE)).toBe('He keeps the airplane spin for a night that matters.');
  });
  it('carries the owner\'s calls into the booking, for the two men in the bout only', () => {
    const [m] = boutsToMatches('W1-loop', [{ wrestlers: ['p', 'q'], plannedWinner: 'p', finish: 'clean', minutes: 12, moves: { p: 'try', z: 'save' } }]);
    expect(m!.moves).toEqual({ p: 'try' });
    const [n] = boutsToMatches('W1-loop', [{ wrestlers: ['p', 'q'], plannedWinner: 'p', finish: 'clean', minutes: 12 }]);
    expect(n!.moves).toBeUndefined();
  });
  it('prints the paper\'s words: how he won, the program\'s mention, the card\'s billing', () => {
    expect(fallLine('Calder', 'airplane_spin', 14.2, HE)).toBe('Calder took the deciding fall with his airplane spin in 14 minutes.');
    expect(programMoveLine('boston_crab', HE)).toBe('Famed here for his Boston crab.');
    expect(moveTitle('airplane_spin')).toBe('Airplane Spin');
    expect(masterLine('sleeper')).toBe('Master of the Sleeper Hold');
    expect(masterPitch('airplane_spin', 'Otto Rourke')).toBe('Took the deciding fall from Otto Rourke with the airplane spin to end their feud.');
  });
  it('bills the move the town knows on the program\'s bout, and keeps it through a save', () => {
    const src = { week: 47, kind: 'big' as const, townId: 'T-A', town: 'Harbor City', capacity: 4000, price: 150, promotion: 'Harbor City Wrestling', short: 'HCW',
      name: (id: string) => id, title: () => undefined, attraction: () => false, move: (id: string) => (id === 'a' ? 'airplane_spin' : undefined) };
    const b = billOf([{ id: 'm1', wrestlers: ['a', 'b'] }], src);
    expect(b.bouts[0]!.moves).toEqual({ a: 'airplane_spin' });
    expect(validShowBill(JSON.parse(JSON.stringify(b)))).toBe(true);
    expect(billOf([{ id: 'm1', wrestlers: ['c', 'b'] }], src).bouts[0]!.moves).toBeUndefined();
    expect(validShowBill({ ...b, bouts: [{ ...b.bouts[0]!, moves: { a: 3 } }] })).toBe(false);
  });
  it('prints a master\'s card once a move, billed with it, the earlier printing kept', () => {
    const s: CardSubject = { id: 'a', name: 'Sam Calder', line: 'Young Contender', from: 'Erie', height: '6 ft', weight: '220 lb', pitch: ['One.', 'Two.'], portrait: { alignment: 'face', masked: false } };
    const night = (week: number) => ({ week, series: 1, date: '1952-05-03', venue: 'Armory', town: 'Harbor City' });
    const first = openingSeries([], night(17), [s], []);
    const mc = masterCard(first, night(30), s, 'airplane_spin', masterLine('airplane_spin'), masterPitch('airplane_spin', 'Otto Rourke'))!;
    expect(mc).toMatchObject({ no: 2, line: 'Master of the Airplane Spin', move: 'airplane_spin', pitch: ['Took the deciding fall from Otto Rourke with the airplane spin to end their feud.', 'One.'] });
    expect(validCard(mc)).toBe(true);
    expect(first[0]!.line).toBe('Young Contender');
    expect(masterCard([...first, mc], night(34), s, 'airplane_spin', 'x', 'y')).toBeNull();
    expect(masterCard(first, night(17), s, 'airplane_spin', 'x', 'y')).toBeNull();
    expect(validCard({ ...mc, move: 7 })).toBe(false);
  });
});
