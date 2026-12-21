/** The booker's reason for a bout on the card (D165 step 5), shown only when it says more than the booking (D183). */
import { describe, expect, it } from 'vitest';
import type { BoutIdea, IdeaWhy, Pronouns } from '@payoff/engine';
import { ideaLine, ideaReason, reasonAdds } from '../src/ideas';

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

const HE: Pronouns = { he: 'he', him: 'him', his: 'his', himself: 'himself', He: 'He', His: 'His' };
const SHE: Pronouns = { he: 'she', him: 'her', his: 'her', himself: 'herself', He: 'She', His: 'Her' };
const names: Record<string, string> = { a: 'The Midnight Condor', b: 'Sid Tully', x: 'Hale' };
const name = (id: string) => names[id] ?? id;
const idea = (winner: string, finish: BoutIdea['finish'], code: IdeaWhy['code']): BoutIdea =>
  ({ job: 'build', winner, finish, minutes: 0, why: why({ code, winner, loser: winner === 'a' ? 'b' : 'a' }) }) as BoutIdea;

describe('an idea on one line (the copy deck §5)', () => {
  it('says the winner, the finish and the minutes', () => {
    expect(ideaLine(idea('a', 'clean', 'build_momentum'), 14, name)).toBe('The Midnight Condor wins clean · 14 min');
    expect(ideaLine(idea('b', 'dq', 'build_protect'), 16, name)).toBe('Sid Tully by DQ · 16 min');
    expect(ideaLine(idea('x', 'dirty', 'build_steal'), 12, name)).toBe('Hale wins dirty · 12 min');
  });
  it('says a settling idea ends it', () => {
    expect(ideaLine(idea('x', 'clean', 'settle_payback'), 18, name)).toBe('Hale ends it clean · 18 min');
    expect(ideaLine(idea('x', 'dq', 'settle_best'), 18, name)).toBe('Hale ends it by DQ · 18 min');
    expect(ideaLine(idea('x', 'dirty', 'settle_upset'), 18, name)).toBe('Hale ends it dirty · 18 min');
  });
});

describe('the escape evidence (the copy deck §5)', () => {
  const turn = (escapes: number) => why({ code: 'build_turn', winner: 'a', loser: 'b', escapes });
  it('counts the escapes in the loser\'s pronouns on Normal', () => {
    expect(ideaReason(turn(2), 'clean', name, () => HE, 'standard')).toMatch(/^That's twice he's slipped away/);
    expect(ideaReason(turn(3), 'clean', name, () => SHE, 'standard')).toMatch(/^That's three times she's slipped away/);
  });
  it('keeps the count off on Hard', () => {
    const r = ideaReason(turn(3), 'clean', name, () => HE, 'hard');
    expect(r).toContain('keeps slipping away');
    expect(r).not.toMatch(/three|twice|\d/);
  });
});

describe('the reasons that name both wrestlers (the women\'s division)', () => {
  const reason = (w: IdeaWhy, finish: BoutIdea['finish'] = 'clean') => ideaReason(w, finish, name, () => SHE, 'standard');
  it('names them in the feud-turn, prospect and repeat reasons, with no pronoun for either', () => {
    expect(reason(why({ code: 'build_turn', escapes: 2 }), 'dirty')).toBe('That\'s twice she\'s slipped away; The Midnight Condor finally wins, with a dirty finish, and the feud turns.');
    expect(reason(why({ code: 'build_turn', escapes: 1 }), 'dirty')).toBe('The Midnight Condor wins with a dirty finish: the feud turns, and Sid Tully has something to answer.');
    expect(reason(why({ code: 'over_better' }))).toBe('The Midnight Condor is the better prospect, worth building with a decisive win.');
    expect(reason(why({ code: 'over_again' }))).toBe('The Midnight Condor beat Sid Tully last week and does it again.');
  });
});
