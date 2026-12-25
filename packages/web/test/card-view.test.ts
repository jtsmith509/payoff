/** The full card in pictures (I528), pure: a match in words, the strip of minutes, the minutes to give. */
import { describe, expect, it } from 'vitest';
import { lengthWords, matchForm, minutesToGive, nightStrip, undoWords, verdictWords } from '../src/card-view';
import type { OrderRow } from '../src/promos';

const name = (id: string) => ({ a: 'Brandenhoff', b: 'Barlow' }[id] ?? id);

describe('verdictWords', () => {
  it('says who wins and how', () => {
    expect(verdictWords({ plannedWinner: 'a', finish: 'dq', minutes: 20 }, name)).toBe('Brandenhoff wins by disqualification');
    expect(verdictWords({ plannedWinner: 'b', finish: 'dirty', minutes: 20 }, name)).toBe('Barlow wins by cheating');
    expect(verdictWords({ plannedWinner: 'a', finish: 'clean', minutes: 20 }, name)).toBe('Brandenhoff wins clean');
    expect(verdictWords({ plannedWinner: 'a', minutes: 20 }, name)).toBe('Brandenhoff wins');
  });
  it('names nobody for a draw, whoever was down to win before, and nothing before anybody is', () => {
    expect(verdictWords({ plannedWinner: 'a', finish: 'draw', minutes: 20 }, name)).toBe('Nobody wins');
    expect(verdictWords({ minutes: 20 }, name)).toBeNull();
  });
});

describe('matchForm', () => {
  it('gives the kind of match, the falls and the length', () => {
    expect(matchForm({ minutes: 17 })).toBe('One fall, 17 minutes');
    expect(matchForm({ stip: 'falls', falls: '2-1', minutes: 20 })).toBe('Two out of three falls, two falls to one, 20 minutes');
    expect(matchForm({ stip: 'falls', falls: '1-1', finish: 'draw', minutes: 30 })).toBe('Two out of three falls, a fall apiece, time-limit draw, 30 minutes');
    expect(matchForm({ minutes: 1 })).toBe('One fall, 1 minute');
  });
});

describe('nightStrip', () => {
  const rows: OrderRow[] = [{ kind: 'bout', slot: 0, id: 'm1' }, { kind: 'promo', id: 'p1' }, { kind: 'bout', slot: 1, id: 'm2' }];
  it('runs opener first and ends on the free time, and the shares fill the strip', () => {
    const s = nightStrip(rows, (id) => ({ m1: 10, m2: 27 }[id] ?? 0), 3, 100);
    expect(s.parts.map((p) => [p.kind, p.minutes])).toEqual([['bout', 10], ['promo', 3], ['bout', 27], ['free', 60]]);
    expect(s.used).toBe(40);
    expect(s.over).toBe(0);
    expect(s.parts.reduce((n, p) => n + p.share, 0)).toBeCloseTo(1, 10);
  });
  it('fills the strip and says by how much a card runs over', () => {
    const s = nightStrip(rows, () => 55, 3, 100);
    expect(s.parts.some((p) => p.kind === 'free')).toBe(false);
    expect(s.over).toBe(13);
    expect(s.parts.reduce((n, p) => n + p.share, 0)).toBeCloseTo(1, 10);
  });
  it('has nothing free on a card that fits exactly', () => {
    expect(nightStrip(rows, () => 48.5, 3, 100).parts).toHaveLength(3);
  });
});

describe('minutesToGive', () => {
  it('gives a rushed match what the booker would, when the night has it', () => {
    expect(minutesToGive({ length: 'short', recommended: 9 }, 6, 13)).toBe(3);
    expect(minutesToGive({ length: 'short', recommended: 9 }, 6, 2)).toBeNull();
    expect(minutesToGive({ length: 'long', recommended: 9 }, 15, 13)).toBeNull();
    expect(minutesToGive({ recommended: 9 }, 6, 13)).toBeNull();
    expect(minutesToGive(null, 6, 13)).toBeNull();
  });
});

describe('lengthWords', () => {
  it('says a rushed match is short, what the booker would give it and whether the night has it', () => {
    expect(lengthWords({ length: 'short', recommended: 9 }, 6, 13, 'Karl')).toBe('Six minutes is short for these two. Karl would book nine, and thirteen are free.');
    expect(lengthWords({ length: 'short', recommended: 9 }, 6, 2, 'Karl')).toBe('Six minutes is short for these two. Karl would book nine.');
    expect(lengthWords({ length: 'short', recommended: 9 }, 8, 1, 'Karl')).toBe('Eight minutes is short for these two. Karl would book nine, and one is free.');
  });
  it('says when it runs long, and nothing about a match that fits', () => {
    expect(lengthWords({ length: 'long', recommended: 15 }, 24, 13, 'Karl')).toBe('Twenty-four minutes is long for these two. Karl would book fifteen.');
    expect(lengthWords({ recommended: 15 }, 15, 13, 'Karl')).toBeNull();
    expect(lengthWords(null, 15, 13, 'Karl')).toBeNull();
  });
});

describe('undoWords', () => {
  const m = { id: 'x', plannedWinner: 'a', finish: 'dq', minutes: 20 } as const;
  it('says what comes back', () => {
    expect(undoWords([m], [{ ...m, minutes: 27 }], name)).toBe('back to 20 minutes');
    expect(undoWords([m], [{ ...m, plannedWinner: 'b' }], name)).toBe('Brandenhoff wins again');
    expect(undoWords([m], [{ ...m, finish: 'clean' }], name)).toBe('back to a disqualification');
    expect(undoWords([{ ...m, finish: 'draw' }], [m], name)).toBe('back to a draw');
    expect(undoWords([m], [{ ...m, minutes: 27, plannedWinner: 'b' }], name)).toBe('Brandenhoff wins again, back to 20 minutes');
  });
  it('has nothing to add when no match changed in place', () => {
    expect(undoWords([m], [m], name)).toBeNull();
    expect(undoWords([m], [{ ...m, id: 'y', minutes: 3 }], name)).toBeNull();
  });
});
