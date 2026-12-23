import { loadPinnedConstants } from '@payoff/constants';
import { boutIdeas, positionLabel, stepWeek, suggestBout, type WeekAnswers } from '@payoff/engine';
import { CHANNEL6, NEW_GAME } from '../src/scenarios';
import { bookersMarks } from '../src/booker-main';
/** The booker's reason for a bout on the card (D165 step 5), shown only when it says more than the booking (D183). */
import { describe, expect, it } from 'vitest';
import type { BoutIdea, IdeaWhy, Pronouns } from '@payoff/engine';
import { markedAdvice, ideaLine, ideaReason, reasonAdds } from '../src/ideas';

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

describe('a reason says the finish he booked', () => {
  // A protected star is kept from a clean loss by a DQ, whatever the reason was written for (the towns playtest).
  const CODES: IdeaWhy['code'][] = ['settle_payback', 'settle_best', 'settle_upset', 'build_turn', 'build_steal', 'build_protect', 'build_momentum', 'over_better', 'over_protected', 'over_rematch', 'over_again', 'over_upset'];
  it('never calls a dirty finish or a DQ clean', () => {
    for (const code of CODES) for (const finish of ['dq', 'dirty'] as const) for (const escapes of [0, 1, 2]) {
      const said = ideaReason(why({ code, ...(escapes ? { escapes } : {}) }), finish, name, () => HE, 'easy').replace('won clean last time', '').replace('doesn\'t lose clean', '');
      expect(said, `${code} by ${finish}`).not.toMatch(/\bclean\b|decisive/);
    }
  });
  it('says a second win in a row the way it comes', () => {
    const again = (finish: BoutIdea['finish']) => ideaReason(why({ code: 'build_momentum' }), finish, name, () => HE, 'easy');
    expect(again('clean')).toBe('The Midnight Condor won last time and wins again, clean: momentum.');
    expect(again('dq')).toBe('The Midnight Condor won last time and wins again, by DQ.');
    expect(again('dirty')).toBe('The Midnight Condor won last time and wins again, with a dirty finish.');
  });
  it('ends a feud the way it was booked', () => {
    const says = (code: IdeaWhy['code'], finish: BoutIdea['finish']) => ideaReason(why({ code, escapes: 1 }), finish, name, () => HE, 'hard');
    expect(says('settle_payback', 'clean')).toBe('Sid Tully keeps slipping away; The Midnight Condor finally gets him, clean, to end it.');
    expect(says('settle_payback', 'dq')).toBe('Sid Tully keeps slipping away; The Midnight Condor finally gets him, by DQ, to end it.');
    expect(says('settle_best', 'dq')).toBe('The Midnight Condor is the better prospect: he goes over by DQ to end it.');
    expect(says('settle_upset', 'dq')).toBe('The other payoff: The Midnight Condor goes over by DQ, and the feud ends his way.');
    expect(says('over_better', 'dq')).toBe('The Midnight Condor is the better prospect: he wins by DQ.');
  });
});

it('keeps the pitch, winner and finish together across 200 cards on every difficulty', () => {
  const c = loadPinnedConstants();
  let cards = 0, wrong = 0, draws = 0;
  for (let seed = 1; seed <= 24; seed++) {
    let { world } = CHANNEL6.start(seed, c, undefined, { ...NEW_GAME, economy: { version: 2 }, style: CHANNEL6.style,
      premises: true, townMemory: true, styleFit: true, presence: true });
    for (let week = 1; week <= 8; week++) {
      let answers: WeekAnswers = {};
      for (;;) {
        const step = stepWeek(world, c, answers);
        if (step.kind === 'done') { world = step.result.world; break; }
        if (step.kind !== 'decision') throw new Error(step.message);
        const d = step.decision;
        if (d.kind === 'cards') {
          for (const card of [d.proposal.loop, d.proposal.big]) {
            if (!card) continue;
            const m = card.matches.at(-1)!, pair = m.wrestlers;
            const slots = Array.from({ length: card.matches.length }, (_, i) => i === 0 ? { wrestlers: pair } : {});
            const call = suggestBout({ view: d.view, kind: card.kind, segments: card.segments }, slots, 0, c);
            const program = d.view.pairs.get(pair.slice().sort().join('|'))?.program != null;
            const ideas = boutIdeas(d.view, pair[0], pair[1], { label: positionLabel(slots.length - 1, slots.length),
              kind: card.kind, program, blowoff: call?.blowoff === true }, c);
            const marked = bookersMarks(0, pair, m, call);
            cards++;
            if (marked.finish === 'draw') draws++;
            for (const level of ['easy', 'standard', 'hard'] as const) {
              const advice = markedAdvice(marked, ideas, name, () => HE, level);
              if (advice.pick >= 0) expect(ideas[advice.pick]).toMatchObject({ winner: marked.winner, finish: marked.finish });
              if (marked.finish === 'draw') {
                expect(advice.winWhy).toMatch(/keep them level/);
                expect(advice.finWhy).toMatch(/draw/);
              } else {
                expect(advice.winWhy).toContain(marked.winner);
                expect(advice.finWhy).toContain(marked.winner);
                expect(advice.finWhy.toLowerCase()).toContain(marked.finish);
              }
              if (advice.finish !== marked.finish || (advice.finish !== 'draw' && advice.winner !== marked.winner)) wrong++;
            }
          }
        }
        if (d.kind === 'refusal') answers = { ...answers, refusals: { ...answers.refusals, [d.key]: d.proposal } };
        else if (d.kind === 'renewal') answers = { ...answers, renewals: { ...answers.renewals, [d.key]: d.proposal } };
        else if (d.kind === 'recovery') answers = { ...answers, recoveries: { ...answers.recoveries, [d.key]: d.proposal } };
        else answers = { ...answers, [d.kind]: d.proposal };
      }
    }
  }
  expect(cards).toBeGreaterThanOrEqual(200);
  expect(draws).toBeGreaterThan(0);
  expect({ cards, draws, wrong }).toEqual({ cards, draws, wrong: 0 });
}, 30000);

it('backs the marked plan, keeps capitals and states the cost of the other payoff', () => {
  const ideas = [idea('a', 'dirty', 'build_protect'), idea('b', 'clean', 'settle_best')];
  const advice = markedAdvice({ winner: 'b', finish: 'clean' }, ideas, name, () => HE, 'hard', true, 'nopayoff');
  expect(advice.pick).toBe(1);
  expect(advice.winWhy).toMatch(/Your plan.*Sid Tully.*better prospect/);
  expect(advice.finWhy).toContain('The crowd was promised the other ending');
  expect(advice.reason).not.toContain('The Midnight Condor wins');
});
