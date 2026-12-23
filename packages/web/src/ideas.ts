/**
 * The booker's two ideas for a bout, in his words (D165 step 5): the job ("Build the feud", "Put Slade over", "Settle
 * the score"), the booking, and a one-line reason. Hard keeps the reasons in words and drops any numbers in them; Easy and
 * Normal can name the evidence ("escaped the last two weeks").
 */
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

/**
 * The reason, one sentence. `name` gives a wrestler's billed name, `pro` his pronouns. `escapes` is shown as evidence
 * except on Hard. The finish is always the one passed in: a protected star is kept from a clean loss by a DQ whatever the
 * reason was written for (the towns playtest: "wins again, clean" under his DQ).
 */
export function ideaReason(why: IdeaWhy, finish: BoutIdea['finish'], name: (id: string) => string, pro: (id: string) => Pronouns, level: IdeaLevel): string {
  const w = name(why.winner), l = name(why.loser), wp = pro(why.winner), lp = pro(why.loser);
  const n = why.escapes ?? 0;
  // The evidence in the booker's voice (the copy deck §5), in the loser's own pronouns; Hard keeps the count off.
  const escaped = level === 'hard' || n < 2 ? `${l} keeps slipping away` : `That's ${times(n)} ${lp.he}'s slipped away`;
  const how = finish === 'clean' ? 'clean' : finish === 'dq' ? 'by DQ' : 'with a dirty finish';
  // A visiting star's manager (D192): the reason is his terms, whatever the bout's job would have said.
  if (why.manager) return `${w}'s manager hasn't agreed to a loss: ${wp.he} wins ${how}.`;
  let text: string;
  switch (why.code) {
    case 'settle_payback': text = `${n >= 1 ? escaped : `${l} got away with it`}; ${w} finally gets ${lp.him}, ${how}, to end it.`; break;
    case 'settle_best': text = `${w} is the better prospect: ${wp.he} goes over ${how} to end it.`; break;
    case 'settle_upset': text = `The other payoff: ${w} goes over ${how}, and the feud ends ${wp.his} way.`; break;
    case 'build_turn': text = why.hold
      ? `${escaped}; ${w} wins by DQ, so it turns without settling before the Classic.`
      : n >= 2 ? (finish === 'clean' ? `${escaped}; a clean win makes ${w} a credible challenger.` : `${escaped}; ${w} finally wins, ${how}, and the feud turns.`) : `${w} wins ${how}: the feud turns, and ${l} has something to answer.`; break;
    case 'build_steal': text = `${l} won clean last time; ${w} steals one back ${how}.`; break;
    case 'build_protect': text = `${w} wins, but not cleanly: the feud stays unresolved and ${l} has a reason to come back.`; break;
    case 'build_momentum': text = `${w} won last time and wins again, ${how}${finish === 'clean' ? ': momentum' : ''}.`; break;
    case 'over_better': text = finish === 'clean' ? `${w} is the better prospect, worth building with a decisive win.` : `${w} is the better prospect: ${wp.he} wins ${how}.`; break;
    case 'over_protected': text = `${w} is one of the top three stars: ${wp.he} doesn't lose clean.`; break;
    case 'over_rematch': text = `${w} lost last week: ${wp.he} gets it back.`; break;
    case 'over_again': text = `${w} beat ${l} last week and does it again.`; break;
    case 'over_upset': text = `The other way: ${w} wins ${how}.`; break;
    // The finishes pass's reasons (D207): a bout's own idea never carries them, but the type is shared.
    case 'draw_even': text = `${w} and ${l} are too even to split: the time limit runs out.`; break;
    case 'draw_equal': text = `${w} goes the distance with the champion: it makes ${wp.him} ${lp.his} equal.`; break;
    case 'draw_rematch': text = `A draw sells the rematch.`; break;
    case 'falls_main': text = `Two out of three falls for the main event.`; break;
    case 'falls_sweep': text = `${w} goes over in straight falls.`; break;
    case 'stip_blowoff': text = `A stipulation to end the feud.`; break;
  }
  return why.business ? `${text} (${l} won't agree to lose here, so the booking changed.)` : text;
}

/** The badge is the decision. A pitch for the bare pair may explain it, but never overrides it. */
export function markedAdvice(mark: { winner?: string; finish?: BoutIdea['finish'] }, ideas: readonly BoutIdea[],
  name: (id: string) => string, pro: (id: string) => Pronouns, level: IdeaLevel, plan = false, conflict?: 'stall' | 'nopayoff') {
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
    reason: 'The draw leaves them level and gives us a return match.' + cost,
  };
  if (!winner || !finish) return { pick: -1, winner, finish, winWhy: '', finWhy: '', reason: '' };
  const who = name(winner);
  const how = finish === 'dq' ? 'by DQ' : finish;
  const reason = chosen ? ideaReason(chosen.why, finish, name, pro, level)
    : finish === 'dq' ? 'A disqualification leaves the loser a claim to another match.'
    : finish === 'dirty' ? 'A stolen win gives the loser a score to settle.'
    : 'A clean win leaves no doubt about who was better tonight.';
  return { pick, winner, finish,
    winWhy: `${subject} put ${who} over. ${reason}`,
    finWhy: `${who} wins ${how}.${cost}`,
    reason: `${who} wins ${how}. ${reason}${cost}`,
  };
}
