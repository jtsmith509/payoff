import { describe, expect, it } from 'vitest';
import { generateDraftPool, wrestlerProfile, type Character } from '@payoff/engine';
import { loadPinnedConstants } from '@payoff/constants';
import { dealFiles, fillLife, readChoices } from '../src/biography';
import { CARD_AT, CARDS, cardFits, dealCards, type CardFacts } from '../src/office-cards';
import { LIVES } from '../src/lives';
import { ROAD, runIdentity } from '../src/scenarios';

const C = loadPinnedConstants();
const person = ROAD.start(2, C).world.characters.C0008!;
const plain: CardFacts = { name: 'Val Vale', side: null, masked: false, age: 30, matches: 1000, weightLb: 220, heightIn: 72, talk: null, look: null };
const kinds = (facts: Partial<CardFacts>) => new Set(CARDS.filter(card => cardFits(card, { ...plain, ...facts })).map(card => 'called' in card ? card.called : card.fits));
const cardNumber = (row: readonly number[], slot = 2) => row[slot]! - CARD_AT;

/** The opening pool exactly as the draft file reads it. */
function opening(seed: number) {
  const pool = generateDraftPool(runIdentity(seed, C), C);
  return pool.characters.filter(ch => pool.wrestlers[ch.id]).map(character => {
    const w = pool.wrestlers[character.id]!;
    return { seed, character, billedName: w.ringName ?? w.name, alignment: w.alignment, careerMatches: w.careerMatches, week: 0,
      talk: w.grades.storytelling.value, look: w.grades.persona.value };
  });
}
const factsOf = (p: ReturnType<typeof opening>[number]): CardFacts => {
  const { masked, weightLb, heightIn } = wrestlerProfile(p);
  return { name: p.billedName, side: p.alignment, masked, age: -p.character.birthWeek / 52, matches: p.careerMatches, weightLb, heightIn, talk: p.talk, look: p.look };
};

describe('who a card is true of', () => {
  it('gives an ordinary wrestler with no side only the cards for anybody', () => {
    expect([...kinds({})]).toEqual(['anybody']);
  });
  it('reads the side, the mask and the billed name', () => {
    expect(kinds({ side: 'face' })).toEqual(new Set(['anybody', 'cheered']));
    expect(kinds({ side: 'heel' })).toEqual(new Set(['anybody', 'booed']));
    expect(kinds({ side: 'heel', masked: true, name: 'The Phantom Terror' })).toEqual(new Set(['anybody', 'booed', 'maskedBooed']));
    expect(kinds({ side: 'face', masked: true, name: 'The Scarlet Cobra' })).toEqual(new Set(['anybody', 'cheered', 'maskedCheered']));
    expect(kinds({ name: 'The Jackal' })).toEqual(new Set(['anybody', 'animal']));
    expect(kinds({ name: '"Smilin\'" Sam Wade' })).toEqual(new Set(['anybody', "Smilin'"]));
    expect(kinds({ name: '"Bulldog" Bob Tully' })).toEqual(new Set(['anybody', 'Bulldog']));
    expect(kinds({ name: 'Doc Reilly' })).toEqual(new Set(['anybody', 'Doc']));
    expect(kinds({ name: 'Ira Battlingham' })).toEqual(new Set(['anybody']));
  });
  it('reads age, experience, weight and height at their edges', () => {
    expect(kinds({ age: 26.9 }).has('young')).toBe(true);
    expect(kinds({ age: 27 }).has('young')).toBe(false);
    expect(kinds({ age: 38 }).has('older')).toBe(true);
    expect(kinds({ age: 37.9 }).has('older')).toBe(false);
    expect(kinds({ matches: 249 }).has('newcomer')).toBe(true);
    expect(kinds({ matches: 250 }).has('newcomer')).toBe(false);
    expect(kinds({ age: 34, matches: 1500 })).toEqual(new Set(['anybody', 'fifteenYears']));
    expect(kinds({ age: 37, matches: 1500 })).toEqual(new Set(['anybody', 'fifteenYears', 'twentyYears']));
    expect(kinds({ age: 37, matches: 1499 })).toEqual(new Set(['anybody']));
    expect(kinds({ weightLb: 261 }).has('heavy')).toBe(true);
    expect(kinds({ weightLb: 260 }).has('heavy')).toBe(false);
    expect(kinds({ weightLb: 189 }).has('light')).toBe(true);
    expect(kinds({ weightLb: 190 }).has('light')).toBe(false);
    expect(kinds({ heightIn: 77 }).has('tall')).toBe(true);
    expect(kinds({ heightIn: 76 }).has('tall')).toBe(false);
  });
  it('agrees with the letter on the page: D+ or worse can’t talk, B or better can, and an unseen grade says nothing', () => {
    expect(kinds({ talk: 39.9 }).has('quiet')).toBe(true);
    expect(kinds({ talk: 40 }).has('quiet')).toBe(false);
    expect(kinds({ talk: 66 }).has('talker')).toBe(false);
    expect(kinds({ talk: 67 }).has('talker')).toBe(true);
    expect(kinds({ look: 66 }).has('handsome')).toBe(false);
    expect(kinds({ look: 67 }).has('handsome')).toBe(true);
    expect(kinds({ talk: null, look: null })).toEqual(new Set(['anybody']));
  });
});

describe('the hundred cards', () => {
  it('are all different, and read with any billed name and either set of pronouns', () => {
    expect(CARDS).toHaveLength(100);
    expect(new Set(CARDS.map(card => card.text)).size).toBe(100);
    for (const { text } of CARDS) {
      expect(text).toContain('{Name}');
      expect(text).not.toMatch(/[—–]/);
      for (const division of ['women', 'men'] as const) for (const billed of ['The Iron Cobra', 'Val', 'Val Vale']) {
        expect(fillLife(text, billed, { division })).not.toMatch(/[{}]|undefined/);
      }
    }
  });
  it('gives everybody in an opening pool a card of their own that is true of them', () => {
    const met = new Set<number>();
    // Territory 2 is the written cast. They keep their own biographies.
    for (let seed = 3; seed <= 26; seed++) {
      const people = opening(seed), { files, choices } = dealFiles(people), used = new Set<number>();
      expect(people.length).toBe(28);
      for (const p of people) {
        const row = choices[p.character.id]!, n = cardNumber(row), card = CARDS[n]!;
        expect(row).toHaveLength(3);
        expect(cardFits(card, factsOf(p))).toBe(true);
        expect(used.has(n)).toBe(false);
        used.add(n); met.add(n);
        expect(files.get(p.character.id)!.background.story).toBe(fillLife(card.text, p.billedName, p.character));
      }
    }
    expect(met.size).toBeGreaterThan(80);
  });
  it('moves an earlier card along when only that one fits the next person', () => {
    const only = CARDS.findIndex(card => 'fits' in card && card.fits === 'tall');
    const free = new Set([only, CARDS.findIndex(card => 'fits' in card && card.fits === 'anybody')]);
    const tall = { ...plain, heightIn: 80 };
    for (const pack of [[...free], [...free].reverse()]) {
      const dealt = dealCards([tall, plain], pack);
      expect(dealt[0]).toBe(only);
      expect(dealt[1]).not.toBe(only);
      expect(new Set(dealt)).toEqual(free);
    }
  });
});

describe('a card on file', () => {
  const crew = (seed: number, from: number, count: number, extra = {}) => Array.from({ length: count }, (_, i) => ({
    seed, character: { ...person, id: `T${from + i}` } as Character, billedName: 'Val Vale', alignment: 'face' as 'face' | 'heel' | null, careerMatches: 900, week: 0, ...extra }));
  const reload = (choices: ReturnType<typeof dealFiles>['choices']) => readChoices(JSON.parse(JSON.stringify(choices)));

  it('stays with its owner through a reload, years on the road and the owner leaving, and is never dealt again', () => {
    const first = dealFiles(crew(11, 0, 12));
    const later = dealFiles([...crew(11, 5, 7, { careerMatches: 3000, week: 400 }), ...crew(11, 40, 10)], reload(first.choices));
    for (const p of crew(11, 5, 7)) expect(later.files.get(p.character.id)!.background).toEqual(first.files.get(p.character.id)!.background);
    const all = Object.values(later.choices).map(row => row[2]!);
    expect(all).toHaveLength(22);
    expect(new Set(all).size).toBe(22);
  });
  it('is put away on a turn and comes back with the old side', () => {
    const people = crew(5, 0, 20), first = dealFiles(people);
    const sided = people.filter(p => { const card = CARDS[cardNumber(first.choices[p.character.id]!)]!; return 'fits' in card && card.fits === 'cheered'; });
    expect(sided.length).toBeGreaterThan(2);
    const turned = dealFiles(people.map(p => ({ ...p, alignment: 'heel' as const })), reload(first.choices));
    for (const p of people) {
      const id = p.character.id, row = turned.choices[id]!, moved = sided.includes(p);
      expect(row).toHaveLength(moved ? 4 : 3);
      expect(row[2]).toBe(first.choices[id]![2]);
      const now = CARDS[cardNumber(row, moved ? 3 : 2)]!;
      expect('fits' in now && now.fits === 'cheered').toBe(false);
      expect(turned.files.get(id)!.background.story).toBe(fillLife(now.text, p.billedName, p.character));
    }
    const everyCard = Object.values(turned.choices).flatMap(row => row.slice(2));
    expect(new Set(everyCard).size).toBe(everyCard.length);
    const back = dealFiles(people, reload(turned.choices));
    for (const p of people) expect(back.files.get(p.character.id)!.background).toEqual(first.files.get(p.character.id)!.background);
    expect(back.choices).toEqual(turned.choices);
    const gone = dealFiles(people.map(p => ({ ...p, alignment: null })), reload(first.choices));
    for (const p of people) expect(gone.files.get(p.character.id)!.background).toEqual(first.files.get(p.character.id)!.background);
  });
  it('leaves the written cast’s biographies as they are', () => {
    const cast = opening(2), { files, choices } = dealFiles(cast);
    const written = cast.filter(p => choices[p.character.id]!.length === 2);
    expect(written.length).toBeGreaterThan(10);
    for (const p of written) expect(files.get(p.character.id)!.background.story.split(' ').length).toBeGreaterThan(70);
    for (const p of cast) if (!written.includes(p)) expect(cardNumber(choices[p.character.id]!)).toBeGreaterThanOrEqual(0);
  });
  it('leaves a life from an older career alone', () => {
    const people = crew(9, 0, 3), style = wrestlerProfile(people[0]!).style, life = LIVES.findIndex(x => x.style === style);
    const old = { T0: [0, 1, life] }, { files, choices } = dealFiles(people, old);
    expect(choices.T0).toEqual([0, 1, life]);
    expect(files.get('T0')!.background.story).toBe(fillLife(LIVES[life]!.story, 'Val Vale', people[0]!.character));
    expect(choices.T1![2]).toBeGreaterThanOrEqual(CARD_AT);
  });
  it('goes back in the pack when a stranger leaves without working here, and is dealt again only when no unread card fits', () => {
    const first = dealFiles(crew(3, 0, 70)), all = crew(3, 0, 70);
    const cardOf = (choices: typeof first.choices, id: string) => { const row = choices[id]!; return row.length === 3 && row[2]! >= CARD_AT ? row[2]! : undefined; };
    const carded = all.filter(p => cardOf(first.choices, p.character.id) !== undefined), stay = carded.slice(-5), gone = carded.slice(0, -5);
    // Everybody but five moves on, and ten strangers arrive to an empty pack.
    const next = dealFiles([...stay, ...crew(3, 100, 10)], reload(first.choices));
    const oldest = gone.slice(0, 10).map(p => cardOf(first.choices, p.character.id));
    expect(crew(3, 100, 10).map(p => cardOf(next.choices, p.character.id)).sort()).toEqual(oldest.sort());
    for (const p of stay) expect(next.choices[p.character.id]).toEqual(first.choices[p.character.id]);
    for (const p of gone.slice(0, 10)) expect(next.choices[p.character.id]).toEqual(first.choices[p.character.id]!.slice(0, 2));
    for (const p of gone.slice(10)) expect(next.choices[p.character.id]).toEqual(first.choices[p.character.id]);
    // One of them comes back, and takes another card. Nobody in the office shares one.
    const back = gone[0]!, here = [...stay, ...crew(3, 100, 10), back], again = dealFiles(here, reload(next.choices));
    const held = here.map(p => cardOf(again.choices, p.character.id));
    expect(held.every(n => n !== undefined)).toBe(true);
    expect(new Set(held).size).toBe(held.length);
    expect(again.choices[back.character.id]!.slice(0, 2)).toEqual(first.choices[back.character.id]!.slice(0, 2));
  });
  it('gives way to a whole life when no card is left', () => {
    const { choices } = dealFiles(crew(3, 0, 70));
    const rows = Object.values(choices), cards = rows.filter(row => row.length === 3 && row[2]! >= CARD_AT), lives = rows.filter(row => row.length === 3 && row[2]! < CARD_AT);
    expect(cards.length).toBeGreaterThan(25);
    expect(lives.length).toBeGreaterThan(0);
    expect(new Set(rows.filter(row => row.length === 3).map(row => row[2])).size).toBe(cards.length + lives.length);
  });
});
