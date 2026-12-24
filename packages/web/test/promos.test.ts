/**
 * The promo rows (D211), pure: where each promo sits in the running order, its place between two bouts, what it
 * still needs, the show's minutes, and its words on the card and in the results.
 */
import { describe, expect, it } from 'vitest';
import { loadPinnedConstants } from '@payoff/constants';
import type { PromoEffect, SegmentBooking } from '@payoff/engine';
import {
  closerNightLine, defaultPlace, dropBout, fitTargets, spotLine, flipPlace, insertPromo, newPromoId, orderRows, pairPromoOf, placeHolds, starPowerText, promoMinutes, promoReady, promoResultLine, promoRowWords,
  remapPromos, seedDrafts, segmentsOf, timeWithPromos, toDraft, toSegment, type PromoDraft,
} from '../src/promos';

const C = loadPinnedConstants();
const bouts = [{ id: 'm1', wrestlers: ['a', 'b'] }, { id: 'm2', wrestlers: ['c', 'd'] }, { id: 'm3', wrestlers: ['e', 'f'] }];
const names: Record<string, string> = { a: 'Graves', b: 'Radford', c: 'The Weasel', d: 'Sunny Sam Hale', e: 'Kane', f: 'Lusk', g: 'Moody' };
const nameOf = (id: string) => names[id] ?? id;
const boutName = (id: string) => { const b = bouts.find((x) => x.id === id)!; return `${nameOf(b.wrestlers[0]!)}–${nameOf(b.wrestlers[1]!)}`; };

describe('the running order with promos', () => {
  it('a promo sits above its before bout and below its after bout; several keep their order; unplaced go last', () => {
    const promos: PromoDraft[] = [
      { id: 'p1', at: { after: 'm1' } }, { id: 'p2', at: { before: 'm3' } }, { id: 'p3' }, { id: 'p4', at: { after: 'm1' } }, { id: 'p5', at: { before: 'gone' } },
    ];
    expect(orderRows(bouts, promos)).toEqual([
      { kind: 'bout', slot: 0, id: 'm1' }, { kind: 'promo', id: 'p1' }, { kind: 'promo', id: 'p4' }, { kind: 'bout', slot: 1, id: 'm2' },
      { kind: 'promo', id: 'p2' }, { kind: 'bout', slot: 2, id: 'm3' }, { kind: 'promo', id: 'p3' }, { kind: 'promo', id: 'p5' },
    ]);
  });
  it('a new promo between two bouts is after the one above; at the top, before the first', () => {
    const rows = orderRows(bouts, []);
    expect(insertPromo([], 1, rows, 'n')).toEqual([{ id: 'n', at: { after: 'm1' } }]);
    expect(insertPromo([], 0, rows, 'n')).toEqual([{ id: 'n', at: { before: 'm1' } }]);
    expect(insertPromo([], 3, rows, 'n')).toEqual([{ id: 'n', at: { after: 'm3' } }]);
  });
  it('a new promo lands in its place among the promos already there', () => {
    const promos: PromoDraft[] = [{ id: 'p1', at: { after: 'm1' } }, { id: 'p2', at: { after: 'm1' } }];
    const rows = orderRows(bouts, promos);
    const out = insertPromo(promos, 2, rows, 'n'); // between p1 and p2
    expect(orderRows(bouts, out).map((r) => (r.kind === 'promo' ? r.id : `#${r.slot}`))).toEqual(['#0', 'p1', 'n', 'p2', '#1', '#2']);
  });
  it('the switch flips between after the bout above and before the bout below', () => {
    const p: PromoDraft = { id: 'p', at: { after: 'm1' } };
    const rows = orderRows(bouts, [p]);
    const flipped = flipPlace(p, rows);
    expect(flipped.at).toEqual({ before: 'm2' });
    expect(flipPlace(flipped, orderRows(bouts, [flipped])).at).toEqual({ after: 'm1' });
    const last: PromoDraft = { id: 'q', at: { after: 'm3' } };
    expect(flipPlace(last, orderRows(bouts, [last])).at).toEqual({ after: 'm3' });
  });
  it('defaults to after when the speaker worked the bout above, else before when he qualifies for the bout below', () => {
    expect(defaultPlace({ id: 'p', wrestlerId: 'a', at: { before: 'm2' } }, bouts)).toEqual({ after: 'm1' });
    expect(defaultPlace({ id: 'p', wrestlerId: 'c', at: { after: 'm1' } }, bouts)).toEqual({ before: 'm2' });
    expect(defaultPlace({ id: 'p', wrestlerId: 'g', targetId: 'd', at: { after: 'm1' } }, bouts)).toEqual({ before: 'm2' });
    expect(defaultPlace({ id: 'p', wrestlerId: 'g', at: { after: 'm1' } }, bouts)).toBeUndefined();
  });
  it('speaker booked later becomes a worker', () => {
    const p: PromoDraft = { id: 'p', wrestlerId: 'g', at: { before: 'm3' } };
    expect(defaultPlace(p, bouts)).toBeUndefined();
    const later = bouts.map((b) => (b.id === 'm2' ? { ...b, wrestlers: ['c', 'g'] } : b));
    expect(defaultPlace(p, later)).toEqual({ after: 'm2' });
  });
  it('dropping the anchor bout leaves the promo unplaced', () => {
    const p: PromoDraft = { id: 'p', wrestlerId: 'c', focus: 'match', tone: 'heat', at: { before: 'm2' } };
    const [out] = dropBout([p], 'm2');
    expect(out!.at).toBeUndefined();
    expect(promoReady(out!, bouts.filter((b) => b.id !== 'm2'))).toBe('needs a place');
    expect(dropBout([p], 'm1')[0]).toBe(p);
  });
});

describe('what a promo still needs', () => {
  it('names the first missing step', () => {
    expect(promoReady({ id: 'p' }, bouts)).toBe('needs a speaker');
    expect(promoReady({ id: 'p', wrestlerId: 'c' }, bouts)).toBe('needs a focus');
    expect(promoReady({ id: 'p', wrestlerId: 'c', focus: 'self' }, bouts)).toBe('needs a tone');
    expect(promoReady({ id: 'p', wrestlerId: 'c', focus: 'self', tone: 'over' }, bouts)).toBe('needs a place');
    expect(promoReady({ id: 'p', wrestlerId: 'c', focus: 'self', tone: 'over', at: { before: 'nope' } }, bouts)).toBe('needs a place');
    expect(promoReady({ id: 'p', wrestlerId: 'c', focus: 'self', tone: 'over', at: { before: 'm2' } }, bouts)).toBeNull();
  });
});

describe('the show\'s minutes', () => {
  it('each promo takes PROMO_MINUTES', () => {
    expect(promoMinutes(2, C)).toBe(2 * C.PROMO_MINUTES);
  });
  it('over time', () => {
    const t = timeWithPromos([16, 16, 16, 16, 16, 16], 2, 'loop', C);
    expect(t).toEqual({ used: 96 + 2 * C.PROMO_MINUTES, limit: C.SHOW_MINUTES_LOOP, over: true, costsMatch: true });
  });
  it('costsMatch when one more promo would go over', () => {
    expect(timeWithPromos([86], 4, 'loop', C)).toMatchObject({ over: false, costsMatch: true });
    expect(timeWithPromos([80], 4, 'loop', C)).toMatchObject({ over: false, costsMatch: false });
    expect(timeWithPromos([86], 4, 'big', C)).toMatchObject({ limit: C.SHOW_MINUTES_BIG, costsMatch: false });
  });
});

describe('the words', () => {
  it('a promo row reads speaker, target, focus, tone, minutes and place', () => {
    const p: PromoDraft = { id: 'p', wrestlerId: 'c', targetId: 'd', focus: 'match', tone: 'heat', at: { after: 'm1' } };
    expect(promoRowWords(p, nameOf, boutName, C)).toBe('Promo · The Weasel on Sunny Sam Hale · sells the match · heat · 3 min · after Graves–Radford');
    expect(promoRowWords({ id: 'q', wrestlerId: 'g', focus: 'self', tone: 'over', at: { before: 'm3' } }, nameOf, boutName, C)).toBe('Promo · Moody · a self-promo · gets over · 3 min · before Kane–Lusk');
    expect(promoRowWords({ id: 'r' }, nameOf, boutName, C)).toBe('Promo · no speaker yet · 3 min');
  });
  const effect = (x: Partial<PromoEffect>): PromoEffect => ({
    segmentId: 's', cardId: 'c', wrestlerId: 'c', targetId: 'd', focus: 'self', tone: 'heat', at: 'after', anchorId: 'm1', placed: true, ran: true, nights: 4,
    starPower: 2.2, targetStarPower: -1.1, feud: 'cooled', face: 0, heel: 0.3, ...x,
  });
  it('a result line says what it did to the speaker, the feud and the target', () => {
    expect(promoResultLine(effect({}), nameOf, 'standard')).toBe('The Weasel\'s promo: Drawing Power +2; the feud cooled; Sunny Sam Hale −1 Drawing Power');
    expect(promoResultLine(effect({ focus: 'match', starPower: 0.4, targetStarPower: 0, feud: 'built' }), nameOf, 'easy')).toBe('The Weasel\'s promo: Drawing Power +0.4; the feud built');
    expect(promoResultLine(effect({ targetId: null, targetStarPower: 0, feud: 'none' }), nameOf, 'standard')).toBe('The Weasel\'s promo: Drawing Power +2');
  });
  it('on Hard the numbers become words', () => {
    expect(promoResultLine(effect({}), nameOf, 'hard')).toBe('The Weasel\'s promo: Drawing Power up a little; the feud cooled; Sunny Sam Hale down a little');
    expect(promoResultLine(effect({ starPower: 6, targetStarPower: 0, feud: 'none' }), nameOf, 'hard')).toBe('The Weasel\'s promo: Drawing Power up a lot');
    expect(promoResultLine(effect({ starPower: 0.01, targetStarPower: 0, feud: 'none' }), nameOf, 'hard')).toBe('The Weasel\'s promo: Drawing Power unchanged');
    expect(starPowerText(0.26)).toBe('+0.3');
    expect(starPowerText(-1.6)).toBe('−2');
    expect(starPowerText(0.02)).toBe('+0');
  });
  it('a promo that didn\'t go on says so', () => {
    expect(promoResultLine(effect({ ran: false, nights: 0, starPower: 0, targetStarPower: 0, feud: 'none' }), nameOf, 'standard')).toBe('The Weasel\'s promo didn\'t go on: The Weasel wasn\'t there');
  });
});

describe('the promo ends on the page (D218)', () => {
  const effect = (x: Partial<PromoEffect>): PromoEffect => ({
    segmentId: 's', cardId: 'c', wrestlerId: 'c', targetId: 'd', focus: 'match', tone: 'heat', at: 'after', anchorId: 'm3', placed: true, ran: true, nights: 3,
    starPower: 0.4, targetStarPower: 0, feud: 'built', face: 0, heel: 0.3, ...x,
  });
  const towns: Record<string, string> = { t1: 'Millbrook', t2: 'Eastport', t3: 'Port Quinlan' };
  const townOf = (id: string) => towns[id] ?? id;
  it('the editor\'s line: Normal the numbers, Easy the range, Hard the words', () => {
    const o = { opener: { low: 0.031, mid: 0.062, high: 0.094 }, closer: 0.02, towns: ['Millbrook'] };
    expect(spotLine('opens', 'standard', o)).toBe('Opens the show: first bout +0.06★');
    expect(spotLine('opens', 'easy', o)).toBe('Opens the show: first bout +0.03★ to +0.09★');
    expect(spotLine('opens', 'hard', o)).toBe('Opens the show: warms the house for the first bout');
    expect(spotLine('closes', 'standard', o)).toBe('Closes the show: next crowd in Millbrook +2%');
    expect(spotLine('closes', 'easy', o)).toBe('Closes the show: next crowd in Millbrook +0% to +2%');
    expect(spotLine('closes', 'hard', o)).toBe('Closes the show: sends the crowd home wanting the next show');
    // The loop's closer lifts every town the card plays.
    expect(spotLine('closes', 'standard', { ...o, towns: ['Millbrook', 'Eastport', 'Port Quinlan'] })).toBe('Closes the show: next crowd in Millbrook, Eastport and Port Quinlan +2%');
    // No forecast for the first bout: the words.
    expect(spotLine('opens', 'standard', { ...o, opener: null })).toBe('Opens the show: warms the house for the first bout');
    // At an end but not counting there (D211's rule: the speaker, or before a bout his target, is in it): what it needs.
    expect(spotLine('opens', 'standard', { ...o, counts: false })).toBe('At the top of the show: opens it only with the speaker or his target in the first bout');
    expect(spotLine('closes', 'hard', { ...o, counts: false })).toBe('At the end of the show: closes it only with the speaker in the main event');
  });
  it('an opener that counts never reads +0.00★ or +0.01★: a weak first bout gains under +0.02★, and says so', () => {
    const o = { opener: { low: 0.004, mid: 0.012, high: 0.06 }, closer: 0.02, towns: ['Millbrook'] };
    expect(spotLine('opens', 'standard', o)).toBe('Opens the show: first bout under +0.02★ (a weak bout gains little)');
    expect(spotLine('opens', 'easy', o)).toBe('Opens the show: first bout up to +0.06★');
    expect(spotLine('opens', 'easy', { ...o, opener: { low: -0.003, mid: 0.002, high: 0.011 } })).toBe('Opens the show: first bout under +0.02★ (a weak bout gains little)');
    expect(spotLine('opens', 'standard', { ...o, opener: { low: 0, mid: -0.004, high: 0 } })).toBe('Opens the show: first bout under +0.02★ (a weak bout gains little)');
    // From +0.015★ it rounds to +0.02★ and shows the number.
    expect(spotLine('opens', 'standard', { ...o, opener: { low: 0.03, mid: 0.015, high: 0.09 } })).toBe('Opens the show: first bout +0.02★');
    expect(spotLine('opens', 'easy', { ...o, opener: { low: 0.03, mid: 0.06, high: 0.09 } })).toBe('Opens the show: first bout +0.03★ to +0.09★');
    // The results the same way.
    for (const v of [0, 0.004, 0.0149]) expect(promoResultLine(effect({ at: 'before', anchorId: 'm1', opened: v }), nameOf, 'standard', townOf)).toMatch(/opened the show, first bout under \+0\.02★$/);
    expect(promoResultLine(effect({ at: 'before', anchorId: 'm1', opened: 0.061 }), nameOf, 'standard', townOf)).toMatch(/opened the show, first bout \+0\.06★$/);
  });
  it('the result line names the lift where it landed', () => {
    expect(promoResultLine(effect({ at: 'before', anchorId: 'm1', opened: 0.0214 }), nameOf, 'standard', townOf))
      .toBe('The Weasel\'s promo: Drawing Power +0.4; the feud built; opened the show, first bout +0.02★');
    expect(promoResultLine(effect({ closed: { lift: 0.02, towns: ['t1', 't2'] } }), nameOf, 'easy', townOf))
      .toBe('The Weasel\'s promo: Drawing Power +0.4; the feud built; closed the show, next crowd +2% in Millbrook and Eastport');
    expect(promoResultLine(effect({ at: 'before', anchorId: 'm1', opened: 0.0214 }), nameOf, 'hard', townOf))
      .toBe('The Weasel\'s promo: Drawing Power up a little; the feud built; opened the show, warmed the house for the first bout');
    expect(promoResultLine(effect({ closed: { lift: 0.02, towns: ['t3'] } }), nameOf, 'hard', townOf))
      .toBe('The Weasel\'s promo: Drawing Power up a little; the feud built; closed the show, sent the crowd home wanting the next show');
    // Without a town namer the IDs stand; a promo that didn't go on lifted nothing.
    expect(promoResultLine(effect({ closed: { lift: 0.02, towns: ['t3'] } }), nameOf, 'standard')).toMatch(/next crowd \+2% in t3$/);
    expect(promoResultLine(effect({ ran: false, nights: 0, starPower: 0, feud: 'none', opened: 0 }), nameOf, 'standard')).toBe('The Weasel\'s promo didn\'t go on: The Weasel wasn\'t there');
  });
  it('the night that spent a closer says so', () => {
    expect(closerNightLine(0.02, 'standard')).toBe('Crowd +2% from the last closing promo here');
    expect(closerNightLine(0.02, 'easy')).toBe('Crowd +2% from the last closing promo here');
    expect(closerNightLine(0.02, 'hard')).toBe('The last closing promo here brought them back');
    // A house with room: the lift came in whole.
    expect(closerNightLine(0.02, 'standard', 1450, 1800)).toBe('Crowd +2% from the last closing promo here');
    expect(closerNightLine(0.02, 'hard', 1450, 1800)).toBe('The last closing promo here brought them back');
  });
  it('a full house: the closer lifted demand, but the hall held no more, so the line claims no extra crowd', () => {
    expect(closerNightLine(0.02, 'standard', 1800, 1800)).toBe('A full house, 1,800 of 1,800: the last closing promo here lifted demand +2%, but the hall held no more');
    expect(closerNightLine(0.02, 'easy', 1800, 1800)).toBe('A full house, 1,800 of 1,800: the last closing promo here lifted demand +2%, but the hall held no more');
    expect(closerNightLine(0.02, 'hard', 1800, 1800)).toBe('A full house: the last closing promo here had no room to bring more');
    for (const lv of ['easy', 'standard', 'hard'] as const) expect(closerNightLine(0.02, lv, 1800, 1800)).not.toMatch(/^Crowd|brought them back/);
  });
});

describe('to and from the card', () => {
  it('round trip toSegment(toDraft(s)) equals s', () => {
    const s: SegmentBooking = { id: 'C1-L-S0', wrestlerId: 'c', targetId: 'd', focus: 'match', tone: 'heat', at: { after: 'm1' } };
    expect(toSegment(toDraft(s))).toEqual(s);
    const bare: SegmentBooking = { id: 'C1-L-S1', wrestlerId: 'c', focus: 'self', tone: 'over', at: { before: 'm2' } };
    expect(toSegment(toDraft(bare))).toEqual(bare);
  });
  it('a draft that isn\'t ready makes no segment', () => {
    expect(toSegment({ id: 'p', wrestlerId: 'c' })).toBeNull();
  });
});

describe('the drafts and the card (Task 7)', () => {
  it('seeds a placed promo as it is; an unplaced one after its speaker\'s bout, else before its target\'s, else after the last', () => {
    const segs: SegmentBooking[] = [
      { id: 's1', wrestlerId: 'c', targetId: 'd', focus: 'match', tone: 'heat', at: { after: 'm2' } },
      { id: 's2', wrestlerId: 'a', targetId: 'e' },
      { id: 's3', wrestlerId: 'g', targetId: 'f' },
      { id: 's4', wrestlerId: 'g' },
    ];
    expect(seedDrafts(segs, bouts).map((p) => p.at)).toEqual([{ after: 'm2' }, { after: 'm1' }, { before: 'm3' }, { after: 'm3' }]);
  });
  it('a place holds when the speaker is in its bout, or before it when the target is', () => {
    expect(placeHolds({ id: 'p', wrestlerId: 'a', at: { after: 'm1' } }, bouts)).toBe(true);
    expect(placeHolds({ id: 'p', wrestlerId: 'g', targetId: 'c', at: { before: 'm2' } }, bouts)).toBe(true);
    expect(placeHolds({ id: 'p', wrestlerId: 'g', targetId: 'c', at: { after: 'm2' } }, bouts)).toBe(false);
    expect(placeHolds({ id: 'p', wrestlerId: 'g', at: { before: 'gone' } }, bouts)).toBe(false);
  });
  it('the card carries the ready drafts, each place only where it holds', () => {
    const drafts: PromoDraft[] = [
      { id: 'p1', wrestlerId: 'a', focus: 'self', tone: 'over', at: { after: 'm1' } },
      { id: 'p2', wrestlerId: 'g', focus: 'self', tone: 'heat', at: { before: 'm2' } },
      { id: 'p3', wrestlerId: 'c', focus: 'match' },
    ];
    expect(segmentsOf(drafts, bouts)).toEqual([
      { id: 'p1', wrestlerId: 'a', focus: 'self', tone: 'over', at: { after: 'm1' } },
      { id: 'p2', wrestlerId: 'g', focus: 'self', tone: 'heat' },
    ]);
  });
  it('a rebuilt card carries each promo to its pairing\'s new bout; a pairing gone leaves it unplaced, marked as its bout having left', () => {
    const to = [{ id: 'n1', wrestlers: ['c', 'd'] }, { id: 'm1', wrestlers: ['a', 'g'] }];
    const out = remapPromos([{ id: 'p1', wrestlerId: 'c', at: { before: 'm2' } }, { id: 'p2', wrestlerId: 'a', at: { after: 'm1' } }], bouts, to);
    expect(out).toEqual([{ id: 'p1', wrestlerId: 'c', at: { before: 'n1' } }, { id: 'p2', wrestlerId: 'a', left: true }]);
    expect(remapPromos([{ id: 'p3', wrestlerId: 'c', left: true, at: { after: 'm2' } }], bouts, to)).toEqual([{ id: 'p3', wrestlerId: 'c', at: { after: 'n1' } }]);
  });
  it('a promo between two who still meet follows them when the bout it stood by has gone', () => {
    const to = [{ id: 'n1', wrestlers: ['c', 'd'] }, { id: 'n2', wrestlers: ['b', 'a'] }];
    expect(remapPromos([{ id: 'p1', wrestlerId: 'a', targetId: 'b', at: { after: 'm3' } }], bouts, to)).toEqual([{ id: 'p1', wrestlerId: 'a', targetId: 'b', at: { after: 'n2' } }]);
    expect(remapPromos([{ id: 'p1', wrestlerId: 'a', targetId: 'c', at: { after: 'm3' } }], bouts, to)).toEqual([{ id: 'p1', wrestlerId: 'a', targetId: 'c', left: true }]);
  });
  it('a target who left the card is dropped, and named', () => {
    const r = fitTargets([{ id: 'p1', wrestlerId: 'a', targetId: 'g' }, { id: 'p2', wrestlerId: 'g', targetId: 'c' }, { id: 'p3', wrestlerId: 'e', targetId: 'g' }], new Set(['a', 'b', 'c', 'd']));
    expect(r.drafts).toEqual([{ id: 'p1', wrestlerId: 'a', targetId: 'g' }, { id: 'p2', wrestlerId: 'g', targetId: 'c' }, { id: 'p3', wrestlerId: 'e', targetId: 'g' }]);
    const r2 = fitTargets([{ id: 'p1', wrestlerId: 'a', targetId: 'f' }], new Set(['a', 'b']));
    expect(r2).toEqual({ drafts: [{ id: 'p1', wrestlerId: 'a' }], dropped: ['p1'] });
  });
  it('a new promo\'s id is unique on the card', () => {
    expect(newPromoId('L1', [{ id: 'L1-P1' }, { id: 'L1-P3' }])).toBe('L1-P4');
    expect(newPromoId('L1', [])).toBe('L1-P1');
  });
});

describe('pairPromoOf: the promo one of a pair cuts on the other, with its card (final review)', () => {
  const loop = { matches: [{ id: 'm1', wrestlers: ['a', 'b'] as const, plannedWinner: 'a' }], segments: [{ id: 's1', wrestlerId: 'c', targetId: 'd', focus: 'self' as const }] };
  const big = { matches: [], segments: [{ id: 's2', wrestlerId: 'b', targetId: 'a' }] };
  it('finds it on either card, either way round', () => {
    expect(pairPromoOf([loop, big], 'a', 'b')).toEqual({ seg: big.segments[0], card: big });
    expect(pairPromoOf([loop, big], 'd', 'c')).toEqual({ seg: loop.segments[0], card: loop });
  });
  it('null when neither speaks on the other', () => {
    expect(pairPromoOf([loop, big], 'a', 'c')).toBeNull();
    expect(pairPromoOf([loop, undefined], 'x', 'y')).toBeNull();
  });
});
