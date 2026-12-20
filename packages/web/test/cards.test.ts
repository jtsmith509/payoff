import { describe, expect, it } from 'vitest';
import { cardFrontSvg, championCard, guestCard, nextCard, nextNumber, openingSeries, OPENING_SERIES, sponsorLine, validCard, type CardNight, type CardSubject } from '../src/cards';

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
});
