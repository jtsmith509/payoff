/** The booker's reason for a bout on the card (D165 step 5), shown only when it says more than the booking (D183). */
import { describe, expect, it } from 'vitest';
import type { IdeaWhy, Pronouns } from '@payoff/engine';
import { ideaReason, reasonAdds } from '../src/ideas';

const why = (x: Partial<IdeaWhy> & Pick<IdeaWhy, 'code'>): IdeaWhy => ({ winner: 'a', loser: 'b', ...x }) as IdeaWhy;
const SHE: Pronouns = { he: 'she', him: 'her', his: 'her', himself: 'herself', He: 'She', His: 'Her' };
const name = (id: string) => (id === 'a' ? 'Ava Reyes' : 'Bea Stone');
const reason = (w: IdeaWhy, finish: 'clean' | 'dirty' | 'dq' = 'clean') => ideaReason(w, finish, name, () => SHE, 'standard');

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
  it('names the wrestlers in the feud-turn, prospect and repeat reasons, with no pronoun for either (the women\'s division)', () => {
    expect(reason(why({ code: 'build_turn', escapes: 2 }), 'dirty')).toBe('Bea Stone has escaped the last two weeks; Ava Reyes finally wins, with a dirty finish, and the feud turns.');
    expect(reason(why({ code: 'build_turn', escapes: 1 }), 'dirty')).toBe('Ava Reyes wins with a dirty finish: the feud turns, and Bea Stone has something to answer.');
    expect(reason(why({ code: 'over_better' }))).toBe('Ava Reyes is the better prospect, worth building with a decisive win.');
    expect(reason(why({ code: 'over_again' }))).toBe('Ava Reyes beat Bea Stone last week and does it again.');
  });
});
