/**
 * The booker's two ideas for a bout, in his words (D165 step 5): the job ("Build the feud", "Put Slade over", "Settle
 * the score"), the booking, and a one-line reason. Hard keeps the reasons in words and drops any numbers in them; Easy and
 * Normal can name the evidence ("escaped the last two weeks").
 */
import * as lines from './booker-lines';
import { mentions } from './courier';
import type { BoutIdea, BoutJob, IdeaWhy, Pronouns } from '@payoff/engine';

export type IdeaLevel = 'easy' | 'standard' | 'hard';

const TIMES = ['no times', 'once', 'twice', 'three times', 'four times', 'five times', 'six times'];
const times = (n: number) => TIMES[n] ?? `${n} times`;

/** The job's heading. */
export function jobTitle(job: BoutJob, winner: string): string {
  return job === 'settle' ? 'Settle the score' : job === 'build' ? 'Build the feud' : `Put ${winner} over`;
}

/**
 * The pitch's heading as the decision it asks for (the desk review): "Give Hale a clean win", "Let Boyle steal one back".
 * `other` is the booker's other idea for the bout: a protected escape after a run of them reads "escape again".
 */
export function pitchTitle(idea: BoutIdea, other: BoutIdea | undefined, name: (id: string) => string): string {
  const w = name(idea.winner), l = name(idea.why.loser);
  const byFinish = () => (idea.finish === 'clean' ? `Give ${w} a clean win` : idea.finish === 'dq' ? `${w} wins by DQ` : `Let ${w} steal one`);
  switch (idea.why.code) {
    case 'settle_payback': case 'settle_best': case 'settle_upset': return idea.finish === 'clean' ? `${w} ends it, clean` : `${w} ends it`;
    case 'build_steal': return idea.finish === 'dirty' ? `Let ${w} steal one back` : byFinish();
    case 'build_momentum': return idea.finish === 'clean' ? `Give ${w} a second clean win` : byFinish();
    case 'build_protect': {
      const ranAway = other?.why.code === 'build_turn' && (other.why.escapes ?? 0) >= 2 && other.why.loser === idea.winner;
      return idea.finish === 'dq' ? `${w} wins by DQ, nothing settled` : ranAway ? `Let ${w} escape again` : byFinish();
    }
    case 'build_turn': return idea.finish === 'dirty' ? `${w} finally wins, dirty` : byFinish();
    case 'over_rematch': return `${w} gets it back`;
    case 'over_again': return `${w} beats ${l} again`;
    case 'over_upset': return idea.finish === 'clean' ? `Give ${w} the upset` : byFinish();
    default: return byFinish();
  }
}

const SETTLES = new Set<IdeaWhy['code']>(['settle_payback', 'settle_best', 'settle_upset']);
/**
 * An idea as its button says it (the copy deck §5): the winner, the finish and the minutes, "Hale wins clean · 14 min";
 * a settling idea "ends it". The decision is the line; the reason shows only when it adds something (`reasonAdds`).
 */
export function ideaLine(idea: BoutIdea, minutes: number, name: (id: string) => string): string {
  const w = name(idea.winner);
  const how = idea.finish === 'clean' ? 'clean' : idea.finish === 'dq' ? 'by DQ' : idea.finish === 'dirty' ? 'dirty' : 'a draw';
  const what = idea.finish === 'draw' ? `${w} and ${name(idea.why.loser)} go to a draw`
    : SETTLES.has(idea.why.code) ? `${w} ends it ${how}` : idea.finish === 'dq' ? `${w} by DQ` : `${w} wins ${how}`;
  return `${what} · ${minutes} min`;
}

/**
 * Whether the reason tells the player more than the bout's winner and finish already do (D183): "wins, but not cleanly:
 * the feud stays unresolved" restates a dirty finish, while evidence (last week's result, a run of escapes), a star's
 * protection, the Classic or a wrestler's refusal is news.
 */
export function reasonAdds(why: IdeaWhy): boolean {
  if (why.business || why.manager) return true;
  if (why.code === 'build_protect') return false;
  if (why.code === 'build_turn') return why.hold === true || (why.escapes ?? 0) >= 2;
  return true;
}

export function ideaReason(why: IdeaWhy, finish: BoutIdea['finish'], name: (id: string) => string, pro: (id: string) => Pronouns, level: IdeaLevel, seed = 0, week = 0): string {
  const w = name(why.winner), l = name(why.loser), n = why.escapes ?? 0;
  const how = finish === 'dq' ? 'by DQ' : finish === 'dirty' ? 'dirty' : 'clean';
  const words: Record<string, string> = {
    W: w, L: l, F: how, V: finish === 'dq' ? 'a win by DQ' : `a ${how} win`, H: pro(why.loser).him, P: pro(why.loser).his,
    N: level === 'hard' || n < 2 ? 'before' : times(n),
  };
  const say = (choices: readonly string[]) => lines.thisWeek(choices, seed, week).replace(/\b[WLFHPNV]\b/g, token => words[token]!);
  // Terms can reverse the proposed result. Don't attribute the original winner's history to the replacement.
  if (why.manager) return say(lines.manager);
  if (why.business) return say(lines.refusal);
  switch (why.code) {
    case 'build_protect': return finish === 'dq'
      ? say(lines.protectDQ)
      : say(lines.protectDirty);
    case 'build_turn':
      if (why.hold) return say(lines.hold);
      if (n >= 2) return say(lines.turnEscapes);
      return say(lines.turn);
    case 'settle_payback': return say(lines.payback);
    case 'settle_best': return say(lines.best);
    case 'settle_upset': return say(lines.upset);
    case 'build_steal': return say(lines.steal);
    case 'build_momentum': return say(lines.momentum);
    case 'over_better': return say(lines.prospect);
    case 'over_protected': return say(lines.protectStar);
    case 'over_rematch': return say(lines.rematch);
    case 'over_again': return say(lines.again);
    case 'over_upset': return say(lines.surprise);
    case 'draw_even': case 'draw_equal': case 'draw_rematch': return drawReason(seed, week);
    case 'falls_main': case 'falls_sweep': case 'stip_blowoff': {
      const call = why.code === 'falls_main' ? 'two out of three' : why.code === 'falls_sweep' ? `${w} in straight falls` : 'a special rule to settle it';
      return say(lines.special).replace('@', () => call);
    }
  }
}

export function drawReason(seed: number, week: number): string {
  return lines.thisWeek(lines.draw, seed, week);
}

/** The badge is the decision. A pitch for the bare pair may explain it, but never overrides it. */
export function markedAdvice(mark: { winner?: string; finish?: BoutIdea['finish'] }, ideas: readonly BoutIdea[],
  name: (id: string) => string, pro: (id: string) => Pronouns, level: IdeaLevel, plan = false, conflict?: 'stall' | 'nopayoff', seed = 0, week = 0, card: string[] = []) {
  const { winner, finish } = mark;
  const pick = ideas.findIndex(i => i.finish === finish && i.winner === winner);
  const chosen = ideas[pick];
  const cost = conflict === 'nopayoff' ? ' The crowd was promised the other ending. This costs the winner the payoff bonus.'
    : conflict === 'stall' ? ' That goes against the story we sold. It stalls the feud.' : '';
  const subject = plan ? 'Your plan is to' : 'I’d';
  if (finish === 'draw') return {
    pick, winner: undefined, finish,
    winWhy: `${subject} keep them level. Neither needs to take a loss tonight.`,
    finWhy: 'A time-limit draw leaves the rematch open.' + cost,
    reason: drawReason(seed, week) + cost,
  };
  if (!winner || !finish) return { pick: -1, winner, finish, winWhy: '', finWhy: '', reason: '' };
  const who = name(winner);
  const how = finish === 'dq' ? 'by DQ' : finish;
  const names = [...card, who, ...(chosen ? [name(chosen.why.loser)] : [])];
  const reason = chosen ? ideaReason(chosen.why, finish, name, pro, level, seed, week)
    : lines.thisWeek(finish === 'dq'
      ? lines.otherDQ
      : finish === 'dirty'
        ? lines.otherDirty
        : lines.otherClean, seed, week);
  return { pick, winner, finish,
    winWhy: mentions(names)(`${subject} put ${who} over. ${reason}`),
    finWhy: `${who} wins ${how}.${cost}`,
    reason: mentions(names)((chosen && reason.includes(who) ? reason : `${who} wins ${how}. ${reason}`) + cost),
  };
}
