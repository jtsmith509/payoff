import { describe, expect, it } from 'vitest';
import { loadPinnedConstants } from '@payoff/constants';
import { DEFAULT_HOOKS, TASTE_OF, tick, type BookerView, type MatchBooking, type Taste, type TasteBout, type Town, type WeekCards, type World } from '@payoff/engine';
import { NEW_GAME, PROMOTION } from '../src/scenarios';
import { afterShow, appetite, appetiteLetter, appetiteNote, boutReaction, boutSuits, homeLine, kindCount, mayName, moodLine, moodOf, moodTurn, moreLine, moreSeats, suiting, tasteField, tasteKnown, tasteSentence, turnLine, underBout, underClock, upsetTown, winOverLine } from '../src/town-tastes';

const C = loadPinnedConstants();
const TASTES = Object.keys(TASTE_OF) as Taste[];
const bout = (id: string, a: string, b: string, plannedWinner = a): MatchBooking => ({ id, wrestlers: [a, b], plannedWinner, finish: 'clean', minutes: 12 }) as unknown as MatchBooking;
const card = [bout('m1', 'Ames', 'Dell'), bout('m2', 'Hale', 'Ott'), bout('m3', 'Boyle', 'Becker')];
type Lean = NonNullable<WeekCards['lean']>;
const lean = (x: Partial<Lean> = {}): Lean => ({ k: 2, did: ['style'], bouts: ['m3'], was: {}, ...x });
const line = (x: Partial<Parameters<typeof winOverLine>[0]> = {}) => winOverLine({
  level: 'easy', town: 'Millbrook', taste: { love: 'fight', hate: 'talk' }, lean: lean(), name: (id) => id, bouts: card, suits: () => true, upset: () => null, ...x,
});

describe('how a town feels about you', () => {
  it('splits into five words at 35, 45, 55 and 65', () => {
    expect([34.9, 35, 45, 55, 65].map(moodOf)).toEqual(['Cold', 'Cool', 'Fair', 'Warm', 'Hot']);
    expect([0, 44.9, 54.9, 64.9, 100].map(moodOf)).toEqual(['Cold', 'Cool', 'Fair', 'Warm', 'Hot']);
  });
  it('says which way it is going from two points over eight weeks', () => {
    expect(moodLine(58, [56, 57])).toBe('Warm to you, and warming.');
    expect(moodLine(58, [56.1, 60])).toBe('Warm to you.');
    expect(moodLine(40, [42, 41])).toBe('Cool to you, and cooling.');
    expect(moodLine(50, [])).toBe('Fair to you.');
  });
  it('counts the extra fans a night once it is won over, and never more than the hall holds', () => {
    const t = { popularity: 50, capacity: 2500, population: 100000 } as unknown as Town;
    expect(moreSeats(t, 1830, C)).toBe(220);
    expect(moreSeats(t, 2450, C)).toBe(50);
    expect(moreSeats(t, 2500, C)).toBe(0);
    expect(moreSeats({ ...t, popularity: 65 }, 1830, C)).toBe(0);
    expect(moreSeats({ ...t, popularity: 80 }, 1830, C)).toBe(0);
  });
});

describe('local appetite, the same feeling as a letter (I471)', () => {
  const MOOD = { A: 'Hot', B: 'Warm', C: 'Fair', D: 'Cool', F: 'Cold' } as const;
  it('never disagrees with the word on the sheet', () => {
    for (let p = 0; p <= 100; p += 0.05) expect(MOOD[appetiteLetter(p)[0] as keyof typeof MOOD]).toBe(moodOf(p));
  });
  it('splits each word in three, an example town in each', () => {
    const at: Array<[number, string]> = [[20, 'F-'], [25, 'F'], [31.8, 'F+'], [35, 'D-'], [38.4, 'D'], [44.92, 'D+'], [45, 'C-'], [50, 'C'], [51.95, 'C+'], [55.03, 'B-'], [58.5, 'B'], [61.7, 'B+'], [65, 'A-'], [70.09, 'A'], [75, 'A+'], [100, 'A+']];
    expect(at.map(([p]) => appetiteLetter(p))).toEqual(at.map(([, l]) => l));
  });
  const say = { after: (w: number) => `Saturday ${w}`, before: (w: number) => `Monday ${w}` };
  const read = (x: Partial<Parameters<typeof appetite>[0]> = {}) => appetite({ level: 'standard', shows: 9, popularity: 63, week: 12, recent: [57, 58, 60], opening: { week: 1, popularity: 50 }, ...x });
  const note = (x: Partial<Parameters<typeof appetite>[0]> = {}) => appetiteNote(read(x), say);
  it('says when it was judged and what it was up to eight weeks before', () => {
    expect([read().letter, note()]).toEqual(['B+', 'Judged Saturday 12: up from B− on Monday 10.']);
    expect(note({ popularity: 52, recent: [57, 58, 60] })).toBe('Judged Saturday 12: down from B− on Monday 10.');
    expect(note({ popularity: 64.5, recent: [61.8] })).toBe('Judged Saturday 12: rising since Monday 12.');
    expect(note({ popularity: 61.8, recent: [64.5] })).toBe('Judged Saturday 12: slipping since Monday 12.');
    expect(note({ popularity: 62, recent: [63] })).toBe('Judged Saturday 12: no change since Monday 12.');
  });
  it('goes by the opening where the weeks between aren\'t kept, and by the opening alone before the first show', () => {
    expect(note({ recent: [] })).toBe('Judged Saturday 12: up from C on Monday 1.');
    expect(note({ level: 'easy', week: 0, shows: 0, popularity: 50, recent: [] })).toBe('Judged Monday 1.');
    expect(note({ recent: [], opening: undefined })).toBe('Judged Saturday 12.');
  });
  it('gives the plain letter on Champion, which tells no more than the word', () => {
    expect((['easy', 'standard', 'hard'] as const).map((level) => read({ level }).letter)).toEqual(['B+', 'B+', 'B']);
    expect(note({ level: 'hard' })).toBe('Judged Saturday 12: rising since Monday 10.');
    expect(note({ level: 'hard', popularity: 52 })).toBe('Judged Saturday 12: down from B on Monday 10.');
  });
  it('holds the opening letter until four shows have been run there, except on Jobber', () => {
    for (const level of ['standard', 'hard'] as const) {
      expect([0, 1, 2, 3].map((shows) => read({ level, shows }).letter)).toEqual(['C', 'C', 'C', 'C']);
      expect(note({ level, shows: 0 })).toBe('Judged Monday 1. The office looks again after four shows there.');
      expect(note({ level, shows: 2 })).toBe('Judged Monday 1. The office looks again after four shows there (two so far).');
      expect(read({ level, shows: 4 }).letter).toBe(level === 'hard' ? 'B' : 'B+');
    }
    expect(read({ level: 'easy', shows: 0 }).letter).toBe('B+');
    // A save from before the opening was kept has nothing to hold it to.
    expect(note({ shows: 2, opening: undefined })).toBe('Not judged yet. The office looks again after four shows there (two so far).');
  });
});

describe('two worlds that differ only in what the towns love and hate (I471)', () => {
  it('show the same letters until four shows have been run there', () => {
    const flip: Readonly<Record<Taste, Taste>> = { wrestling: 'fight', fight: 'wrestling', faces: 'heels', heels: 'faces', stars: 'blood', blood: 'stars', feud: 'fresh', fresh: 'feud', talk: 'action', action: 'talk' };
    const start = PROMOTION.start(3, C, undefined, { ...NEW_GAME, economy: { version: 2 } }).world;
    const other: World = { ...start, towns: start.towns.map((t) => ({ ...t, taste: { love: flip[t.taste!.love], hate: flip[t.taste!.hate] } })) };
    const play = (w: World) => {
      const opening = w.towns.map((t) => t.popularity), shows = w.towns.map(() => 0), out: Array<{ shows: number; p: number; easy: string | null; standard: string | null; hard: string | null }[]> = [];
      for (let k = 1; k <= 8; k++) {
        const r = tick(w, { constants: C, hooks: DEFAULT_HOOKS });
        w = r.world;
        for (const n of r.summary.nights) if (n.townId && n.attendance > 0) shows[w.towns.findIndex((t) => t.id === n.townId)]!++;
        const at = (level: 'easy' | 'standard' | 'hard', i: number) => appetite({ level, shows: shows[i]!, popularity: w.towns[i]!.popularity, week: k, recent: [], opening: { week: 1, popularity: opening[i]! } }).letter;
        out.push(w.towns.map((t, i) => ({ shows: shows[i]!, p: t.popularity, easy: at('easy', i), standard: at('standard', i), hard: at('hard', i) })));
      }
      return out;
    };
    const a = play(start).flat(), b = play(other).flat();
    const early = a.flatMap((x, i) => (x.shows < 4 ? [[x, b[i]!] as const] : []));
    // The towns themselves have moved apart, so a letter read straight from them would give the taste away.
    expect(early.some(([x, y]) => Math.abs(x.p - y.p) > 0.5)).toBe(true);
    expect(early.length).toBeGreaterThan(10);
    for (const [x, y] of early) expect([x.standard, x.hard]).toEqual([y.standard, y.hard]);
  });
});

describe('what winning a town over is worth', () => {
  const t = { popularity: 50, capacity: 2500, population: 100000 } as unknown as Town;
  it('gives the extra fans a night, a nearly won town a word instead of a handful, and a won or full one nothing', () => {
    expect(moreLine(t, 1830, C)).toBe('Win them over and about 220 more would come out each night.');
    expect(moreLine({ ...t, popularity: 64 }, 260, C)).toBe('You\'ve nearly won them over.');
    expect(moreLine({ ...t, popularity: 40 }, 2494, C)).toBe('Win them over and about 6 more would come out each night.');
    expect(moreLine(t, 2500, C)).toBeNull();
    expect(moreLine({ ...t, popularity: 65 }, 1830, C)).toBeNull();
  });
  it('says the home town pays on Saturdays only while its Mondays are nearly full', () => {
    expect(homeLine(t, 2250, C)).toBe('Mondays here are nearly full already. Win them over and it pays on Saturdays: a steadier house, and a higher price.');
    expect(homeLine(t, 2249, C)).toBe(moreLine(t, 2249, C));
    // Before the first show there's nothing to say about its Mondays, and Saturdays are still where it pays.
    expect(homeLine(t, null, C)).toBe('Win them over and it pays on Saturdays: a steadier house, and a higher price.');
    expect(homeLine(t, 2249, C)).toMatch(/^Win them over and about \d+ more would come out each night\.$/);
  });
});

describe('what the player is told about a taste', () => {
  it('knows it from the start on Jobber, after four shows on Veteran and never on Champion', () => {
    expect([0, 3, 4].map((n) => tasteKnown('easy', n))).toEqual([true, true, true]);
    expect([0, 3, 4].map((n) => tasteKnown('standard', n))).toEqual([false, false, true]);
    expect([0, 3, 4, 99].map((n) => tasteKnown('hard', n))).toEqual([false, false, false, false]);
  });
  it('lets the player name a town from the start on Jobber and after four shows otherwise', () => {
    expect([0, 3, 4].map((n) => mayName('easy', n))).toEqual([true, true, true]);
    expect([3, 4].map((n) => mayName('standard', n))).toEqual([false, true]);
    expect([3, 4].map((n) => mayName('hard', n))).toEqual([false, true]);
  });
  it('puts all ten tastes in a sentence, none of them the same', () => {
    expect(tasteSentence({ love: 'fight', hate: 'talk' })).toBe('Loves a fight. Hates a lot of talk.');
    const loves = TASTES.map((love) => tasteSentence({ love, hate: 'fight' }).split('. ')[0]), hates = TASTES.map((hate) => tasteSentence({ love: 'fight', hate }).split('. ')[1]);
    expect(new Set(loves).size).toBe(10);
    expect(new Set(hates).size).toBe(10);
  });
});

describe('a town on the circuit\'s card', () => {
  it('has its taste once it is known, how many shows are left on Veteran and nothing on Champion', () => {
    const t = { love: 'fight', hate: 'talk' } as const;
    expect(tasteField(t, 'easy', 0)).toBe('Loves a fight. Hates a lot of talk.');
    expect(tasteField(t, 'standard', 2)).toBe('Not read yet (2 of 4 nights)');
    expect(tasteField(t, 'standard', 4)).toBe('Loves a fight. Hates a lot of talk.');
    expect(tasteField(t, 'hard', 9)).toBeNull();
  });
});

describe('what the booker says about the town he is winning over', () => {
  it('names the match, why the town wants it and who will not like it', () => {
    expect(line({ upset: () => 'Fairview' })).toBe('Boyle and Becker go on last. That\'s a fight, and Millbrook wants one. Fairview won\'t thank us.');
    expect(line()).toBe('Boyle and Becker go on last. That\'s a fight, and Millbrook wants one.');
  });
  it('says the match is on when it is not the main event, and only names one that gives the town its taste', () => {
    expect(line({ lean: lean({ bouts: ['m2'] }) })).toMatch(/^I've put Hale and Ott on\. /);
    expect(line({ lean: lean({ bouts: ['m2', 'm3'] }), suits: (m) => m.id === 'm2' })).toMatch(/^I've put Hale and Ott on\. /);
    expect(line({ suits: () => false })).toBe('I\'ve moved the card around for Millbrook.');
  });
  it('says who goes over for a town that watches who wins, and what he did with the talk', () => {
    expect(line({ taste: { love: 'heels', hate: 'fight' }, lean: lean({ did: ['side'] }) })).toBe('Boyle goes over Becker. Millbrook likes to see a heel win.');
    expect(line({ taste: { love: 'talk', hate: 'fight' }, lean: lean({ did: ['talk'], bouts: [] }) })).toBe('I\'ve put more talk on the card. Millbrook likes a lot of talk.');
    expect(line({ taste: { love: 'fight', hate: 'talk' }, lean: lean({ did: ['talk'], bouts: [] }) })).toBe('I\'ve cut the talk. Millbrook hates a lot of it.');
  });
  it('names the main event first when he changed it, and the talk after', () => {
    const talk = { love: 'talk', hate: 'blood' } as const, both = (bouts: string[]) => lean({ did: ['talk', 'names'], bouts });
    expect(line({ taste: talk, lean: both(['m3']) })).toBe('Boyle and Becker go on last. Millbrook has no time for new blood. I\'ve put more talk on the card, too.');
    expect(line({ taste: talk, lean: both(['m2']) })).toBe('I\'ve put more talk on the card. Millbrook likes a lot of talk.');
    expect(line({ lean: lean({ did: ['style', 'talk'] }), upset: () => 'Fairview' })).toBe('Boyle and Becker go on last. That\'s a fight, and Millbrook wants one. I\'ve cut the talk, too. Fairview won\'t thank us.');
    expect(line({ level: 'hard', taste: talk, lean: both(['m3']) })).toBe('Boyle and Becker go on last. I\'ve put more talk on the card, too.');
  });
  it('gives the love first when he moved on both', () => {
    expect(line({ taste: { love: 'fight', hate: 'faces' }, lean: lean({ did: ['side', 'style'] }) })).toMatch(/^Boyle and Becker go on last\. That's a fight/);
  });
  it('has a reason of its own for every love and every hate', () => {
    const pairOf = (t: Taste) => TASTE_OF[t].pair, other = (t: Taste): Taste => (pairOf(t) === 'style' ? 'talk' : 'fight');
    const loves = TASTES.map((love) => line({ taste: { love, hate: other(love) }, lean: lean({ did: [pairOf(love)] }) }));
    const hates = TASTES.map((hate) => line({ taste: { love: other(hate), hate }, lean: lean({ did: [pairOf(hate)] }) }));
    expect(new Set([...loves, ...hates]).size).toBe(20);
    for (const x of [...loves, ...hates]) { expect(x).toContain('Millbrook'); expect(x).not.toMatch(/undefined|—/); }
  });
  it('says what is missing when the roster can\'t do it', () => {
    const none = lean({ k: 0, did: [], bouts: [], short: 'style' });
    expect(line({ lean: none, have: 2 })).toBe('Millbrook wants a fight, and we\'ve got two brawlers. Sign me another.');
    expect(line({ lean: none, have: 1 })).toBe('Millbrook wants a fight, and we\'ve got one brawler. Sign me another.');
    // He doesn't say "big names" twice.
    const names = (have?: number) => line({ taste: { love: 'stars', hate: 'talk' }, lean: lean({ k: 0, did: [], bouts: [], short: 'names' }), have });
    expect([names(3), names(1), names(0), names()]).toEqual(['Millbrook wants big names, and we\'ve got three. Sign me another.', 'Millbrook wants big names, and we\'ve got one. Sign me another.',
      'Millbrook wants big names, and we haven\'t got one. Sign me one.', 'Millbrook wants big names, and we\'re short of them.']);
    expect(line({ lean: none, have: 0 })).toBe('Millbrook wants a fight, and we haven\'t got a brawler. Sign me one.');
    // He moved on something else, and still can't give it what it loves.
    expect(line({ lean: lean({ did: ['talk'], bouts: [], short: 'style' }), have: 2 })).toBe('I\'ve cut the talk. Millbrook hates a lot of it. It wants a fight, and we\'ve got two brawlers. Sign me another.');
    // Short of it, and he gave it one all the same.
    expect(line({ lean: lean({ short: 'style' }), have: 2 })).toBe('Boyle and Becker go on last. That\'s a fight, and Millbrook wants one.');
    // Short of what would keep a town's hate off the card.
    expect(line({ taste: { love: 'talk', hate: 'heels' }, lean: lean({ k: 0, did: [], bouts: [], short: 'side' }), have: 2 })).toBe('Millbrook hates to see a heel win, and we\'ve got two faces. Sign me another.');
  });
  it('says the card stays as it was only when it does', () => {
    const none = lean({ k: 0, did: [], bouts: [] }), some = lean({ k: 0.4, did: [], bouts: ['m2'] });
    expect(line({ lean: none })).toBe('I\'m working on Millbrook. This week\'s card stays as it was.');
    expect(line({ lean: undefined })).toBe('I\'m working on Millbrook. This week\'s card stays as it was.');
    expect(line({ lean: some })).toBe('I\'ve moved the card around for Millbrook.');
    expect(line({ lean: { ...some, short: 'style' }, have: 0 })).toBe('I\'ve moved the card around for Millbrook. It wants a fight, and we haven\'t got a brawler. Sign me one.');
    expect([1, 2, 3].map((weeks) => line({ lean: some, weeks }))).toEqual(['I\'ve moved the card around for Millbrook.', 'There\'s a small change or two for Millbrook this week.', 'I\'ve shifted the card a little for Millbrook.']);
    expect([1, 2, 3].map((weeks) => line({ lean: none, weeks }))).toEqual(['Nothing new for Millbrook this week.', 'I didn\'t change anything for Millbrook this week.', 'No changes for Millbrook this week.']);
  });
  it('says so when the card already suits the town, and never plays down one with something in it for them', () => {
    const none = lean({ k: 0, did: [], bouts: [], short: 'style' });
    expect([0, 1, 2, 3].map((weeks) => line({ lean: none, have: 2, fits: 'all', weeks }))).toEqual(['This card already suits Millbrook.', 'This card already suits Millbrook.', 'Millbrook will like this card as it stands.', 'This card is right for Millbrook already.']);
    expect([1, 2, 3].map((weeks) => line({ lean: none, have: 2, fits: 'some', weeks }))).toEqual(['We\'re still short of brawlers for Millbrook.', 'There\'s a little here for Millbrook. More brawlers would help.', 'Millbrook gets some of what it wants. We need more brawlers.']);
  });
  it('on Champion says what he changed and never why, who minds or what is missing', () => {
    expect(line({ level: 'hard', upset: () => 'Fairview' })).toBe('Boyle and Becker go on last.');
    expect(line({ level: 'hard', lean: lean({ k: 0, did: [], bouts: [], short: 'style' }), have: 2 })).toBe('I\'m working on Millbrook. This week\'s card stays as it was.');
    const words = /fight|wrestl|heel|face|big name|new blood|feud|fresh|loves|hates|wants|likes|Fairview|Sign me/i;
    for (const love of TASTES) {
      const hate: Taste = TASTE_OF[love].pair === 'style' ? 'talk' : 'fight';
      for (const t of [{ love, hate }, { love: hate, hate: love }]) for (const suits of [() => true, () => false]) {
        expect(line({ level: 'hard', taste: t, lean: lean({ did: [TASTE_OF[love].pair], short: 'side' }), suits, upset: () => 'Fairview', have: 1 })).not.toMatch(words);
      }
    }
  });
});

describe('what he goes by', () => {
  const who = (id: string, ringStyle: string, alignment: string, starPower: number) => ({ id, ringStyle, alignment, starPower });
  const roster = [who('a', 'brawler', 'heel', 80), who('b', 'power', 'face', 60), who('c', 'technical', 'face', 40), who('d', 'aerial', 'heel', 20), who('e', 'brawler', 'heel', 10)];
  const view = { roster, pairs: new Map([['a|b', { a: 'a', b: 'b', program: {} }]]), calendar: { week: 10 } } as unknown as BookerView;
  it('counts the kind of wrestler a town asks for, by the word he uses for it', () => {
    expect(kindCount(view, { love: 'fight', hate: 'faces' }, 'style')).toBe(2);
    expect(kindCount(view, { love: 'fight', hate: 'faces' }, 'side')).toBe(3); // it hates a face winning, so he wants heels
    expect(kindCount(view, { love: 'faces', hate: 'fight' }, 'style')).toBe(1);
    expect(kindCount(view, { love: 'stars', hate: 'fight' }, 'names')).toBe(2);
    expect(kindCount(view, { love: 'blood', hate: 'fight' }, 'names')).toBe(2);
  });
  it('knows a match that gives the town what it wants', () => {
    const suits = boutSuits(view, { love: 'fight', hate: 'fresh' });
    expect(suits(bout('x', 'a', 'b'), 'style')).toBe(true);
    expect(suits(bout('x', 'c', 'd'), 'style')).toBe(false);
    expect(suits(bout('x', 'a', 'b'), 'story')).toBe(true); // a feud is never a fresh match
    expect(suits(bout('x', 'c', 'd'), 'story')).toBe(false);
    expect(suits(bout('x', 'a', 'b'), 'talk')).toBe(false);
  });
  it('never offers a town a match it hates for what else is in it', () => {
    // Two brawlers, and the heel goes over: a fight, for a town that can't stand to see a heel win.
    const mixed = { ...view, roster: roster.map((r) => (r.id === 'b' ? { ...r, ringStyle: 'allRounder' } : r)) } as unknown as BookerView;
    const suits = boutSuits(mixed, { love: 'fight', hate: 'heels' });
    expect(suits(bout('x', 'a', 'b', 'b'), 'style')).toBe(true);
    expect(suits(bout('x', 'a', 'b', 'a'), 'style')).toBe(false);
  });
  const usual = { style: 0.155, side: 0.029, names: 0.189, story: 0.387, talk: 2.33 };
  const known = (name: string, love: Taste, hate: Taste) => ({ name, taste: { love, hate } });
  const fight: TasteBout = { styles: ['brawler', 'power'], alignments: ['face', 'heel'], winner: 0, rank: [0, 0], feud: false, metRecently: true };
  it('finds the town whose night he made worse, the worst of them first', () => {
    const now = { ...usual, style: -0.245 }, was = { ...usual, style: 0.3 };
    const fairview = known('Fairview', 'heels', 'fight'), pine = known('Lone Pine', 'wrestling', 'heels');
    expect(upsetTown([pine, fairview], usual, now, 'loop')).toBe('Fairview');
    expect(upsetTown([pine, fairview], was, now, 'loop')).toBe('Fairview');
    expect(upsetTown([pine], was, now, 'loop')).toBe('Lone Pine');
    // Lone Pine loves wrestling, and his usual card had none in it to lose.
    expect(upsetTown([pine], usual, now, 'loop')).toBeNull();
    expect(upsetTown([known('Cedar Falls', 'fight', 'talk')], usual, now, 'loop')).toBeNull();
    // A shade worse isn't worth a word.
    expect(upsetTown([fairview], usual, { ...usual, style: 0.1 }, 'loop')).toBeNull();
  });
  it('never names a town that will love the match he named, or its night', () => {
    const now = { ...usual, style: -0.245, side: 1.029 }, was = { ...usual, side: 0.029 };
    const picky = known('Fairview', 'fight', 'faces');
    expect(upsetTown([known('Fairview', 'talk', 'faces')], was, now, 'loop', fight)).toBe('Fairview');
    expect(upsetTown([picky], { ...was, style: -0.245 }, { ...now, style: -0.1 }, 'loop')).toBe('Fairview');
    expect(upsetTown([known('Fairview', 'fight', 'talk')], { ...usual, style: -0.245 }, { ...usual, style: -0.05 }, 'loop')).toBe('Fairview');
    expect(upsetTown([known('Fairview', 'fight', 'talk')], { ...usual, style: -0.245 }, { ...usual, style: -0.05 }, 'loop', fight)).toBeNull();
    // It gets nine tenths of a full night of what it loves, and says so after the show.
    expect(upsetTown([known('Fairview', 'fight', 'talk')], { ...usual, style: -0.5, talk: 2.33 }, { ...usual, style: -0.205, talk: 3.2 }, 'loop')).toBeNull();
  });
  it('knows how a card suits a town', () => {
    const t = { love: 'fight', hate: 'talk' } as const, dull: TasteBout = { ...fight, styles: ['allRounder', 'allRounder'] };
    expect(suiting(t, [dull, dull], { ...usual, style: -0.2 }, 'loop')).toBe('all');
    expect(suiting(t, [dull, fight], usual, 'loop')).toBe('some');
    expect(suiting(t, [dull, dull], usual, 'loop')).toBeNull();
    // All it loves, and all it hates with it.
    expect(suiting(t, [dull, fight], { ...usual, style: -0.2, talk: 4.6 }, 'loop')).toBe('some');
  });
});

describe('who will love a match', () => {
  const b = (x: Partial<TasteBout> = {}): TasteBout => ({ styles: ['allRounder', 'allRounder'], alignments: ['face', 'heel'], winner: 0, rank: [0, 0], feud: false, metRecently: true, ...x });
  const react = (love: Taste, hate: Taste, x: Partial<TasteBout> = {}) => boutReaction({ love, hate }, b(x));

  it('needs the whole of a taste, and both wrestlers near the top or the bottom for names', () => {
    expect(react('fight', 'talk', { styles: ['brawler', 'power'] })).toBe('love');
    expect(react('fight', 'talk', { styles: ['brawler', 'allRounder'] })).toBeNull();
    expect(react('talk', 'wrestling', { styles: ['technical', 'aerial'] })).toBe('hate');
    expect(react('faces', 'talk')).toBe('love');
    expect(react('faces', 'talk', { winner: null })).toBeNull();
    expect(react('faces', 'talk', { alignments: ['face', 'face'] })).toBeNull();
    expect(react('stars', 'talk', { rank: [1, 0.5] })).toBe('love');
    expect(react('stars', 'talk', { rank: [1, 0.4] })).toBeNull();
    expect(react('blood', 'talk', { rank: [-1, -0.5] })).toBe('love');
    expect(react('feud', 'talk', { feud: true })).toBe('love');
    expect(react('fresh', 'talk', { metRecently: false })).toBe('love');
    expect(react('fresh', 'talk')).toBeNull();
  });
  it('leaves the talk to the running time, and a match with both alone', () => {
    expect(react('talk', 'action')).toBeNull();
    expect(react('faces', 'fresh', { metRecently: false })).toBeNull();
  });

  const town = (name: string, love: Taste, hate: Taste) => ({ name, taste: { love, hate } });
  it('names the towns that care, the ones that will love it first', () => {
    const towns = [town('Fairview', 'talk', 'faces'), town('Millbrook', 'faces', 'talk'), town('Lone Pine', 'talk', 'fight')];
    expect(underBout(towns, b())).toBe('Millbrook will love it. Fairview won\'t.');
    expect(underBout([...towns, town('Cedar Falls', 'faces', 'fight')], b())).toBe('Millbrook and Cedar Falls will love it. Fairview won\'t.');
    expect(underBout(towns.slice(0, 1), b())).toBe('Fairview won\'t like it.');
    expect(underBout(towns.slice(1, 2), b())).toBe('Millbrook will love it.');
  });
  it('says nothing when no town cares', () => {
    expect(underBout([town('Lone Pine', 'talk', 'fight')], b())).toBeNull();
    expect(underBout([], b())).toBeNull();
  });
  it('says beside the running time who will like the talk', () => {
    const towns = [town('Millbrook', 'talk', 'faces'), town('Fairview', 'faces', 'talk'), town('Lone Pine', 'action', 'fight'), town('Cedar Falls', 'fight', 'action')];
    expect(underClock(towns, 5, 'loop')).toBe('Millbrook will love the talk. Fairview won\'t.');
    expect(underClock(towns, 0, 'loop')).toBe('Lone Pine will love how little talk there is. Cedar Falls won\'t.');
    expect(underClock(towns, 2, 'loop')).toBeNull();
    expect(underClock(towns.slice(1, 2), 5, 'loop')).toBe('Too much talk for Fairview.');
    expect(underClock(towns.slice(3), 0, 'loop')).toBe('Too little talk for Cedar Falls.');
  });
});

describe('the booker, week after week on the same town', () => {
  const side = { taste: { love: 'heels', hate: 'talk' } as const, lean: lean({ did: ['side', 'talk'] }), upset: () => 'Fairview' };
  it('says it all in the first week and every fourth, and is brief in between', () => {
    const said = [0, 1, 2, 3, 4].map((weeks) => line({ ...side, weeks }));
    expect(said[0]).toBe('Boyle goes over Becker. Millbrook likes to see a heel win. I\'ve cut the talk, too. Fairview won\'t thank us.');
    expect(said.slice(1, 4)).toEqual(['Boyle goes over Becker for Millbrook.', 'Boyle over Becker is for Millbrook.', 'Millbrook gets Boyle over Becker.']);
    expect(said[4]).toBe(said[0]);
  });
  it('is brief about a main event, another match, the talk and a roster that can\'t do it', () => {
    const at = (x: Parameters<typeof line>[0]) => [1, 2, 3].map((weeks) => line({ ...x, weeks }));
    expect(at({})).toEqual(['Boyle and Becker go on last for Millbrook.', 'The main event\'s for Millbrook: Boyle and Becker.', 'Millbrook gets Boyle and Becker on last.']);
    expect(at({ lean: lean({ bouts: ['m2'] }) })).toEqual(['I\'ve put Hale and Ott on for Millbrook.', 'Hale and Ott are on for Millbrook.', 'Millbrook gets Hale and Ott.']);
    expect(at({ lean: lean({ did: ['talk'], bouts: [] }) })).toEqual(['I\'ve cut the talk for Millbrook.', 'There\'s less talk this week, for Millbrook.', 'Millbrook gets less talk.']);
    expect(at({ taste: { love: 'talk', hate: 'fight' }, lean: lean({ did: ['talk'], bouts: [] }) })).toEqual(['I\'ve put in more talk for Millbrook.', 'The extra talk\'s for Millbrook.', 'Millbrook gets its talk.']);
    expect(at({ lean: lean({ k: 0, did: [], bouts: [], short: 'style' }), have: 2 })).toEqual(['We\'re still short of brawlers for Millbrook.', 'This card won\'t do much for Millbrook. We need brawlers.', 'Millbrook will have to wait. We\'re short of brawlers.']);
    expect(new Set(at({ level: 'hard', lean: lean({ k: 0, did: [], bouts: [], short: 'style' }) })).size).toBe(3);
    for (const said of at({ level: 'hard', lean: lean({ k: 0, did: [], bouts: [], short: 'style' }) })) expect(said).not.toMatch(/brawler|short/);
  });
});

describe('a week with a road card and a Saturday', () => {
  const side = { taste: { love: 'heels', hate: 'talk' } as const, lean: lean({ did: ['side'] }) }, none = lean({ k: 0, did: [], bouts: [], short: 'style' });
  const at = (x: Parameters<typeof line>[0]) => [0, 1, 2, 3].map((weeks) => line({ ...x, weeks }));
  it('says which card the match is on, so it isn\'t read as advice on the other', () => {
    expect(at({ ...side, on: 'loop' })).toEqual(['On the road, Boyle goes over Becker. Millbrook likes to see a heel win.', 'On the road, Boyle goes over Becker for Millbrook.', 'On the road, Boyle over Becker is for Millbrook.', 'On the road, Millbrook gets Boyle over Becker.']);
    expect(at({ on: 'loop' })[2]).toBe('On the road, the main event\'s for Millbrook: Boyle and Becker.');
    expect(at({ ...side, on: 'big' })[3]).toBe('On Saturday, Millbrook gets Boyle over Becker.');
    expect(line({ level: 'hard', on: 'loop' })).toBe('On the road, Boyle and Becker go on last.');
  });
  it('says it of the whole card too', () => {
    expect(at({ lean: none, have: 2, fits: 'all', on: 'loop' })).toEqual(['The road card already suits Millbrook.', 'The road card already suits Millbrook.', 'Millbrook will like the road card as it stands.', 'The road card is right for Millbrook already.']);
    expect(at({ lean: none, have: 2, fits: 'all', on: 'big' })).toEqual(['Saturday\'s card already suits Millbrook.', 'Saturday\'s card already suits Millbrook.', 'Millbrook will like Saturday\'s card as it stands.', 'Saturday\'s card is right for Millbrook already.']);
    expect(at({ lean: none, have: 2, on: 'loop' })[2]).toBe('The road card won\'t do much for Millbrook. We need brawlers.');
  });
  it('leaves an ordinary week as it was', () => expect(at(side)[3]).toBe('Millbrook gets Boyle over Becker.'));
});

describe('who loved the show', () => {
  const on = (t: Taste): Taste => TASTES.find((x) => TASTE_OF[x].pair !== TASTE_OF[t].pair)!;
  it('says nothing under three quarters of a taste', () => {
    expect(afterShow({ love: 'fight', hate: 'talk' }, 0.74, 0.74)).toBeNull();
    expect(afterShow({ love: 'fight', hate: 'talk' }, 0.75, 0)).toBe('On its feet for the fight.');
  });
  it('has its own lines for each taste, three of them, loved and hated', () => {
    const love = TASTES.flatMap((t) => [0, 1, 2].map((k) => afterShow({ love: t, hate: on(t) }, 1, 0, k)!));
    const hate = TASTES.flatMap((t) => [0, 1, 2].map((k) => afterShow({ love: on(t), hate: t }, 0, 1, k)!));
    expect(new Set([...love, ...hate]).size).toBe(60);
    for (const line of [...love, ...hate]) expect(line).toMatch(/^[A-Z][^.]{8,48}\.$/);
    expect(afterShow({ love: 'fight', hate: 'talk' }, 1, 0, 3)).toBe(afterShow({ love: 'fight', hate: 'talk' }, 1, 0, 0));
  });
  it('doesn\'t say the same thing night after night: again only after three quiet ones', () => {
    const t = { love: 'fight', hate: 'talk' } as const, full = { love: 1, hate: 0 }, plain = { love: 0, hate: 0 };
    const says = [0, 1, 2, 3, 4, 5, 8].map((n) => afterShow(t, 1, 0, 0, Array.from({ length: n }, () => full)) !== null);
    expect(says).toEqual([true, false, false, false, true, false, true]);
    // An ordinary night in between makes it news again, and its hate is its own story.
    expect(afterShow(t, 1, 0, 0, [plain, full])).toBe('On its feet for the fight.');
    expect(afterShow(t, 1, 1, 0, [full])).toBe('Sat through too much talk.');
  });
  it('says both when a night gave it both', () => {
    expect(afterShow({ love: 'fight', hate: 'talk' }, 1, 0.8)).toBe('On its feet for the fight. Sat through too much talk.');
  });
});

describe('a town turning', () => {
  it('turns hot at 65 and cold below 35, once across the line', () => {
    expect([moodTurn(64.9, 65), moodTurn(35, 34.9), moodTurn(66, 67), moodTurn(34, 33), moodTurn(66, 64), moodTurn(30, 40)]).toEqual(['hot', 'cold', null, null, null, null]);
  });
  it('is said in a line by the town\'s house', () => {
    expect([turnLine('hot'), turnLine('cold')]).toEqual(['Hot on you now.', 'Gone cold on you.']);
  });
});
