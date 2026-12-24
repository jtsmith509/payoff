import { describe, expect, it } from 'vitest';
import type { ShowBill } from '../src/bill';
import type { WeekReport } from '../src/report';
import { cardFrontSvg, cardsWith, championCard, classicCard, classicPitch, guestCard, newPortraits, nextCard, nextNumber, openingSeries, OPENING_SERIES, rivalsCard, sponsorLine, validCard, type CardNight, type CardSubject } from '../src/cards';

const subject = (id: string, name = `Name ${id}`): CardSubject => ({
  id, name, line: 'Technician', from: 'Pittsburgh, Pennsylvania', height: '6 ft 1 in', weight: '228 lb',
  pitch: ['A first sentence.', 'A second sentence.', 'A third that never prints.'], portrait: { alignment: 'face', masked: false, age: 29 },
});
const night = (week: number): CardNight => ({ week, series: 1, date: '1952-04-26', venue: 'Port Quinlan Armory', town: 'Port Quinlan' });

describe('picture cards (D194)', () => {
  it('opens with six, the bill first in billing order, topped up from the others, no one twice', () => {
    const billed = ['a', 'b', 'c', 'a'].map((x) => subject(x));
    const others = ['b', 'd', 'e', 'f', 'g'].map((x) => subject(x));
    const cards = openingSeries([], night(17), billed, others);
    expect(cards.map((c) => c.id)).toEqual(['a', 'b', 'c', 'd', 'e', 'f']);
    expect(cards.map((c) => c.no)).toEqual([1, 2, 3, 4, 5, 6]);
    expect(cards).toHaveLength(OPENING_SERIES);
    expect(cards.every((c) => c.kind === 'portrait' && c.pitch.length === 2 && validCard(c))).toBe(true);
    expect(openingSeries(cards, night(21), billed, others)).toEqual([]);
  });

  it('issues a champion\'s card once a reign, numbered on, and keeps the earlier printing as issued', () => {
    const first = openingSeries([], night(17), [subject('a', 'Sam Calder')], []);
    const renamed = { ...subject('a', '"Steady" Sam Calder'), portrait: { alignment: 'heel' as const, masked: false, age: 30 } };
    const champ = championCard(first, night(21), renamed, 21, 'Port Quinlan Heavyweight Championship')!;
    expect(champ).toMatchObject({ no: nextNumber(first), kind: 'champion', reign: 21, name: '"Steady" Sam Calder', line: 'Port Quinlan Heavyweight Championship' });
    const all = [...first, champ];
    expect(championCard(all, night(25), renamed, 21, 'Port Quinlan Heavyweight Championship')).toBeNull();
    expect(championCard(all, night(30), renamed, 29, 'Port Quinlan Heavyweight Championship')?.no).toBe(3);
    // the opening card wasn't reprinted: its name and portrait are the week-17 ones
    expect(first[0]).toMatchObject({ name: 'Sam Calder', week: 17, portrait: { alignment: 'face', age: 29 } });
  });

  it('a save\'s damaged card is left out', () => {
    const [c] = openingSeries([], night(17), [subject('a')], []);
    expect(validCard(JSON.parse(JSON.stringify(c)))).toBe(true);
    expect(validCard({ ...c, kind: 'rookie' })).toBe(false);
    expect(validCard({ ...c, portrait: { alignment: 'tweener', masked: false } })).toBe(false);
    expect(validCard({ ...c, no: 0 })).toBe(false);
  });

  it('draws a front with the name, the number and the champion\'s line, escaped', () => {
    const [c] = openingSeries([], night(17), [subject('a', 'Joe "The <Hammer>"')], []);
    const svg = cardFrontSvg(c!, '<g/>', 'Card No. 1');
    expect(svg).toContain('viewBox="0 0 128 176"');
    expect(svg).toContain('JOE &quot;THE &lt;HAMMER&gt;&quot;');
    expect(svg).toContain('>1</text>');
    const ch = championCard([c!], night(21), subject('a'), 21, 'Port Quinlan Heavyweight Championship')!;
    expect(cardFrontSvg(ch, '<g/>', 'x')).toContain('>CHAMPION<');
    expect(sponsorLine(7, 'Port Quinlan')).toMatch(/^Compliments of .+, Port Quinlan$/);
  });

  it('gives a visiting star one guest card, and the local who faced him his next card with the summer in its pitch', () => {
    const first = openingSeries([], night(24), [subject('a', 'Sam Calder')], []);
    const g = guestCard(first, night(25), subject('v', 'Jack Vane'))!;
    expect(g).toMatchObject({ no: 2, kind: 'guest', name: 'Jack Vane', line: 'Guest Star', week: 25 });
    expect(guestCard([...first, g], night(26), subject('v', 'Jack Vane'))).toBeNull();
    expect(validCard(JSON.parse(JSON.stringify(g)))).toBe(true);
    expect(cardFrontSvg(g, '<g/>', 'x')).toContain('>GUEST<');
    const n = nextCard([...first, g], night(28), subject('a', 'Sam Calder'), 'Stood in with Jack Vane twice this summer.')!;
    expect(n).toMatchObject({ no: 3, kind: 'portrait', week: 28 });
    expect(n.pitch[0]).toBe('Stood in with Jack Vane twice this summer.');
    expect(n.pitch).toHaveLength(2);
    expect(nextCard([...first, g, n], night(28), subject('a'), 'x')).toBeNull();
    // the opening card stays as printed
    expect(first[0]!.pitch).not.toContain('Stood in with Jack Vane twice this summer.');
  });

  it('prints the two rivals of the Classic together, once a Classic, as they were billed that night (I472)', () => {
    const first = openingSeries([], night(17), [subject('a', 'Sam Calder'), subject('b', 'Duke Mallory')], []);
    const [a, b] = [subject('a', 'Sam Calder'), { ...subject('b', 'Duke Mallory'), portrait: { alignment: 'heel' as const, masked: true } }];
    const c = rivalsCard(first, night(51), a, b, 'Lamplight Classic', ['Sam Calder won clean.', 'For the Port Quinlan Heavyweight Championship.'])!;
    expect(c).toMatchObject({ no: 3, kind: 'rivals', id: 'a', name: 'Sam Calder', line: 'Lamplight Classic', week: 51, other: { id: 'b', name: 'Duke Mallory', portrait: { alignment: 'heel', masked: true } } });
    expect(c.pitch).toEqual(['Sam Calder won clean.', 'For the Port Quinlan Heavyweight Championship.']);
    expect(rivalsCard([...first, c], night(51), a, b, 'Lamplight Classic', [])).toBeNull();
    expect(rivalsCard([...first, c], night(103), a, b, 'Lamplight Classic', [])?.no).toBe(4);
    expect(validCard(JSON.parse(JSON.stringify(c)))).toBe(true);
    // Half a card is a damaged one, and only the rivals share one.
    expect(validCard({ ...c, other: undefined })).toBe(false);
    expect(validCard({ ...c, other: { ...c.other, name: 7 } })).toBe(false);
    expect(validCard({ ...first[0], other: c.other })).toBe(false);
    // It's in both men's printings.
    expect(cardsWith([...first, c], 'b').map((x) => x.no)).toEqual([2, 3]);
    expect(cardsWith([...first, c], 'a').map((x) => x.no)).toEqual([1, 3]);
  });

  it('says how the match came out, or that the bill changed after the card was printed', () => {
    const m = { a: 'Sam Calder', b: 'Duke Mallory', winner: 'Sam Calder', finish: 'clean', minutes: 22 };
    expect(classicPitch(m, 'Championship match')).toEqual(['Sam Calder won clean.', 'Championship match.']);
    expect(classicPitch({ ...m, finish: 'dirty', stip: 'cage' }, undefined)).toEqual(['Sam Calder won dirty in the steel cage.']);
    expect(classicPitch({ ...m, winner: null, finish: 'draw', minutes: 30 }, undefined)).toEqual(['The two went the 30-minute limit.']);
    expect(classicPitch({ ...m, winner: null, finish: 'no_contest' }, undefined)).toEqual(['The match ended in a no contest.']);
    expect(classicPitch(null, 'Championship match')).toEqual(['Printed before the change of bill. The Courier has who worked.']);
  });

  it('prints a new portrait at the first Saturday after a turn or a new name, and leaves the old one alone (I472)', () => {
    const heel = (s: CardSubject): CardSubject => ({ ...s, pitch: ['Style.', 'Plays to the boos.'], portrait: { ...s.portrait, alignment: 'heel' } });
    const first = openingSeries([], night(17), ['a', 'b', 'c'].map((x) => subject(x)), []);
    const before = JSON.stringify(first);
    expect(newPortraits(first, night(21), ['a', 'b', 'c', 'd'].map((x) => subject(x)))).toEqual([]);
    const [turned, ...rest] = newPortraits(first, night(21), [heel(subject('b')), subject('c'), heel(subject('d'))]);
    expect(rest).toEqual([]); // 'd' was never on a card
    expect(turned).toMatchObject({ no: 4, kind: 'portrait', id: 'b', change: 'heel', portrait: { alignment: 'heel' }, pitch: ['Cheered here when card No. 2 was printed.', 'Plays to the boos.'] });
    expect(validCard(JSON.parse(JSON.stringify(turned)))).toBe(true);
    const all = [...first, turned!];
    expect(newPortraits(all, night(25), [heel(subject('b'))])).toEqual([]);
    // Back again, it's a third card, and it counts from the last one.
    expect(newPortraits(all, night(30), [subject('b')])[0]).toMatchObject({ no: 5, change: 'face', pitch: ['Booed here when card No. 4 was printed.', 'A second sentence.'] });
    expect(newPortraits(first, night(21), [{ ...subject('a'), name: 'The Comet' }])[0]).toMatchObject({ change: 'name', name: 'The Comet', pitch: ['Billed as Name a on card No. 1.', 'A second sentence.'] });
    expect(JSON.stringify(first)).toBe(before);
  });

  it('counts a champion\'s card as the last printing, never the Classic\'s, and prints one new card a night', () => {
    const first = openingSeries([], night(17), [subject('a'), subject('b')], []);
    const h = { ...subject('a'), portrait: { alignment: 'heel' as const, masked: false } };
    const champ = championCard(first, night(21), h, 21, 'Title')!;
    // The champion's card shows him as he is now.
    expect(newPortraits([...first, champ], night(21), [h])).toEqual([]);
    expect(newPortraits([...first, champ], night(25), [h])).toEqual([]);
    // The Classic's card of two is a picture of a night, not his own card.
    const pair = rivalsCard(first, night(51), h, subject('b'), 'Lamplight Classic', [])!;
    expect(newPortraits([...first, pair], night(51), [h]).map((c) => c.id)).toEqual(['a']);
    // The visiting star's card stays a guest's.
    const g = guestCard(first, night(25), subject('v'))!;
    expect(newPortraits([...first, g], night(30), [{ ...subject('v'), portrait: { alignment: 'heel', masked: false } }])).toEqual([]);
  });

  it('draws the two rivals on one front, each in half the frame, with both names', () => {
    // The back names the hall, so the front leaves the town off the event's name and the line fits the frame.
    const c = rivalsCard([], night(51), subject('a', 'Sam Calder'), subject('b', 'Joe "The <Hammer>"'), 'Port Quinlan Lamplight Classic', [])!;
    expect(cardFrontSvg(c, '', 'l', undefined, '')).not.toContain('PORT QUINLAN');
    const svg = cardFrontSvg(c, '<g id="one"/>', 'x', undefined, '<g id="two"/>');
    expect(svg).toContain('SAM CALDER');
    expect(svg).toContain('JOE &quot;THE &lt;HAMMER&gt;&quot;');
    expect(svg).toContain('id="one"');
    expect(svg).toContain('id="two"');
    expect(svg).toContain('LAMPLIGHT CLASSIC');
    expect(svg).toContain('viewBox="0 0 128 176"');
  });

  it('prints the Classic as it was advertised, whoever worked the match', () => {
    const of = (id: string) => subject(id, id === 'A' ? 'Sam Calder' : 'Otto Rourke');
    const bill = { kind: 'tentpole', week: 51, advertised: true, event: 'Lamplight Classic', bouts: [{ id: 'M9', a: 'Sailor Sam Calder', b: 'Otto Rourke', ids: ['A', 'B'], title: 'Championship match' }] } as unknown as ShowBill;
    const rep = (ids: [string, string], names: [string, string], id = 'M9') => ({ week: 51, nights: [{ kind: 'tentpole', matches: [{ id: 'M1', ids: ['X', 'Y'], a: 'X', b: 'Y', winner: 'X', finish: 'clean', minutes: 9 }, { id, ids, a: names[0], b: names[1], winner: names[0], finish: 'clean', minutes: 22 }] }] }) as unknown as WeekReport;
    const ran = classicCard([], night(51), bill, rep(['A', 'B'], ['Sam Calder', 'Otto Rourke']), of)!;
    expect([ran.name, ran.other!.name, ran.line, ran.pitch]).toEqual(['Sailor Sam Calder', 'Otto Rourke', 'Lamplight Classic', ['Sam Calder won clean.', 'Championship match.']]);
    // A substitute worked: the card keeps the two who were advertised and sends the reader to the paper.
    const changed = classicCard([], night(51), bill, rep(['A', 'C'], ['Sam Calder', 'Doc Reilly']), of)!;
    expect([changed.id, changed.other!.id, changed.pitch]).toEqual(['A', 'B', ['Printed before the change of bill. The Courier has who worked.']]);
    // The match never ran.
    expect(classicCard([], night(51), bill, rep(['X', 'Z'], ['X', 'Z'], 'M2'), of)!.pitch).toEqual(changed.pitch);
    // Only the Classic, and only from a bill that was really put out.
    expect(classicCard([], night(51), { ...bill, kind: 'big' }, rep(['A', 'B'], ['Sam Calder', 'Otto Rourke']), of)).toBeNull();
    expect(classicCard([], night(51), { ...bill, advertised: false }, rep(['A', 'B'], ['Sam Calder', 'Otto Rourke']), of)).toBeNull();
  });
});
