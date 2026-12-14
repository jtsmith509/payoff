import { describe, expect, it } from 'vitest';
import { handoffAlert, plainRejection } from '../src/rejection';

describe('rejection words', () => {
  it('drops the engine prefix and the bout id', () => {
    expect(plainRejection("tick: C26-B-6: Vern Graves's manager hasn't agreed to a loss")).toBe("Vern Graves's manager hasn't agreed to a loss");
    expect(plainRejection('tick: C3-L-1: too long; C3-S2: no speaker')).toBe('Too long. No speaker');
  });
  it('the hand-off alert is a sentence, with no engine words', () => {
    const a = handoffAlert("tick: C26-B-6: Vern Graves's manager hasn't agreed to a loss");
    expect(a).toBe("Vern Graves's manager hasn't agreed to a loss. Nothing was handed off; your cards are as you left them.");
    expect(handoffAlert('The loop card runs 4 minutes over.')).toBe('The loop card runs 4 minutes over. Nothing was handed off; your cards are as you left them.');
  });
});
