import { describe, expect, it } from 'vitest';
import { alternativePair, matchupList, matchupWarning } from '../src/matchup-warnings';

describe('warnings before a pairing is booked', () => {
  it('flags the Calder–Maddox settlement in either order and leaves the figure off Hard', () => {
    for (const sides of [['face', 'heel'], ['heel', 'face']] as const) {
      const pair = { sides, settledCost: 0.48, missesGoal: false };
      expect(matchupWarning(pair, false)).toBe('Settled · 48% less');
      expect(matchupWarning(pair, true)).toBe('Settled');
      expect(matchupWarning({ ...pair, settledCost: 0 }, false)).toBeNull();
      expect(matchupWarning({ sides, missesGoal: false }, false)).toBeNull();
    }
  });

  it('names two faces, two heels and a missed Classic goal even if reasons overlap', () => {
    for (const side of ['face', 'heel'] as const) {
      const pair = { sides: [side, side] as const, missesGoal: false };
      const same = side === 'face' ? 'Two faces' : 'Two heels';
      expect(matchupWarning(pair, false)).toBe(same);
      expect(matchupWarning({ ...pair, missesGoal: true, settledCost: 0.48 }, true)).toBe(same + ' · Settled · No blowoff');
    }
    expect(matchupWarning({ sides: ['heel', 'face'], missesGoal: true }, false)).toBe('No blowoff');
  });
});

describe('a filtered shortlist', () => {
  const rows = Array.from({ length: 30 }, (_, i) => ({
    id: i + 1, warning: i === 0 || i === 28 ? 'Two faces' : null, prog: i >= 28 ? {} : null,
  }));

  it('promotes number 26 before adding eligible feuds, counting each hidden pair once', () => {
    const list = matchupList(rows, true, false, 25);
    expect(list.hidden).toBe(2);
    expect(list.eligible[0]?.id).toBe(2);
    expect(list.shown.map(x => x.id)).toEqual([...rows.slice(1, 26).map(x => x.id), 30]);
    expect(matchupList(rows, false, false, 25).shown).toEqual([...rows.slice(0, 25), ...rows.slice(28)]);
  });

  it('keeps the supplied name order and every available pair on Hard', () => {
    expect(matchupList(rows, true, true, 25).shown).toEqual(rows.filter(x => !x.warning));
    expect(matchupList(rows, false, true, 25).shown).toEqual(rows);
    expect(matchupList(rows.slice(0, 1), true, false, 25)).toEqual({ hidden: 1, eligible: [], shown: [] });
  });
});

describe('booker suggestions with warnings hidden', () => {
  const pairs = [['tour', 'local'], ['local', 'rival'], ['local', 'other']] as const;
  const held = new Set(['tour']);
  it('saves a touring date while an unflagged local pairing is available', () => {
    expect(alternativePair(pairs, (_, b) => b === 'rival', held, new Set())).toEqual(['local', 'other']);
    expect(alternativePair(pairs.slice(0, 1), () => false, held, new Set())).toEqual(['tour', 'local']);
    expect(alternativePair(pairs, () => true, held, new Set())).toBeNull();
  });
  it('never proposes a Saturday-only visitor on the road', () => {
    expect(alternativePair(pairs, () => false, new Set(), new Set(['tour']))).toEqual(['local', 'rival']);
    expect(alternativePair(pairs, () => false, new Set(), new Set(['local']))).toBeNull();
  });
});
