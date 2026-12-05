/** The booker's reason for a bout on the card (D165 step 5), shown only when it says more than the booking (D183). */
import { describe, expect, it } from 'vitest';
import type { IdeaWhy } from '@payoff/engine';
import { reasonAdds } from '../src/ideas';

const why = (x: Partial<IdeaWhy> & Pick<IdeaWhy, 'code'>): IdeaWhy => ({ winner: 'a', loser: 'b', ...x }) as IdeaWhy;

describe('a bout\'s reason on the card', () => {
  it('leaves out a reason that only restates the winner and the finish', () => {
    expect(reasonAdds(why({ code: 'build_protect' }))).toBe(false);
    expect(reasonAdds(why({ code: 'build_turn', escapes: 1 }))).toBe(false);
  });
  it('keeps evidence, protection, the Classic and a refusal', () => {
    expect(reasonAdds(why({ code: 'build_turn', escapes: 2 }))).toBe(true);
    expect(reasonAdds(why({ code: 'build_turn', hold: true }))).toBe(true);
    expect(reasonAdds(why({ code: 'build_momentum' }))).toBe(true);
    expect(reasonAdds(why({ code: 'over_protected' }))).toBe(true);
    expect(reasonAdds(why({ code: 'settle_payback' }))).toBe(true);
    expect(reasonAdds(why({ code: 'build_protect', business: true }))).toBe(true);
  });
});
