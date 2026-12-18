import { describe, expect, it } from 'vitest';
import { handoffLabel, lengthLine, lockTarget } from '../src/builder-copy';

describe('lockTarget', () => {
  it('sends each lock reason to the control that clears it', () => {
    expect(lockTarget('winner')).toBe('step-winner');
    expect(lockTarget('finish')).toBe('step-finish');
    expect(lockTarget('feud-call')).toBe('feud-call');
    for (const k of ['length', 'minutes', 'room', 'stip-min', 'draw-min'] as const) expect(lockTarget(k)).toBe('length');
    expect(lockTarget('pick-pair')).toBeNull();
  });
});

describe('the hand-off button (the copy deck §5)', () => {
  it('counts the bouts the booker books', () => {
    expect(handoffLabel(6, 6, 'Stan')).toBe('Let Stan book all 6');
    expect(handoffLabel(4, 6, 'Stan')).toBe('Let Stan book the other 4');
    expect(handoffLabel(1, 6, 'Stan')).toBe('Let Stan book the last bout');
    expect(handoffLabel(0, 6, 'Stan')).toBe('Finish card');
  });
});

describe('the length line (the copy deck §5)', () => {
  it('says the best length and when fatigue sets in', () => {
    expect(lengthLine(16, 21)).toBe('Best around 16 min · Fatigue after about 21');
    // With the booker's pitched length (final review I1): its own clause, named, never run on.
    expect(lengthLine(16, 21, { booker: 'Stan', first: true, minutes: 18, why: 'a big night gives its bouts more time' }))
      .toBe("Best around 16 min · Fatigue after about 21 · Stan's pick runs 18: a big night gives its bouts more time");
    expect(lengthLine(16, 21, { booker: 'Stan', first: false, minutes: 12, why: 'cut to fit the time left on the card' }))
      .toBe("Best around 16 min · Fatigue after about 21 · Stan's other idea runs 12: cut to fit the time left on the card");
    expect(lengthLine(16, 21, null)).toBe('Best around 16 min · Fatigue after about 21');
  });
});
