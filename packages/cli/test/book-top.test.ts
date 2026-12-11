/** The harnesses' top-slot booking (belt, Three Saturdays) under the finishes rules (D207). */
import { describe, expect, it } from 'vitest';
import type { MatchBooking } from '@payoff/engine';
import { bookTop } from '../src/belt-harness';

describe('bookTop', () => {
  it('drops a changed bout\'s fall score with its stipulation, so the card stays valid', () => {
    const ms: MatchBooking[] = [
      { id: 'M1', wrestlers: ['A', 'B'], plannedWinner: 'A', finish: 'draw', minutes: 30, stip: 'falls', falls: '1-1' },
      { id: 'M2', wrestlers: ['C', 'D'], plannedWinner: 'C', finish: 'clean', minutes: 25, stip: 'falls', falls: '2-0' },
    ];
    const out = bookTop(ms, 'A', 'E', 'E', 'dq');
    expect(out[1]).toEqual({ id: 'M2', wrestlers: ['A', 'E'], plannedWinner: 'E', finish: 'dq', minutes: 25 });
    // The bout the pair's man left takes the displaced man, and loses its stipulation and score too.
    expect(out[0]!.stip).toBeUndefined();
    expect(out[0]!.falls).toBeUndefined();
  });
});
