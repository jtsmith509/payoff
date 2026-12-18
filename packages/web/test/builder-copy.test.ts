import { describe, expect, it } from 'vitest';
import { lockTarget } from '../src/builder-copy';

describe('lockTarget', () => {
  it('sends each lock reason to the control that clears it', () => {
    expect(lockTarget('winner')).toBe('step-winner');
    expect(lockTarget('finish')).toBe('step-finish');
    expect(lockTarget('feud-call')).toBe('feud-call');
    for (const k of ['length', 'minutes', 'room', 'stip-min', 'draw-min'] as const) expect(lockTarget(k)).toBe('length');
    expect(lockTarget('pick-pair')).toBeNull();
  });
});
