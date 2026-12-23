/**
 * The booker's two ideas for a bout, in his words (D165 step 5): the job ("Build the feud", "Put Slade over", "Settle
 * the score"), the booking, and a one-line reason. Hard keeps the reasons in words and drops any numbers in them; Easy and
 * Normal can name the evidence ("escaped the last two weeks").
 */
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

/** The same nine slots run through every reason, including a change of finish,
 * speaker or year. A slot is never available in the previous eight weeks.
 * With nine distinct lines per case we can never exhaust them. */
export function thisWeek(lines: string, seed: number, week: number): string {
  return lines.split('|')[((seed >>> 0) + week) % 9]!;
}

export function ideaReason(why: IdeaWhy, finish: BoutIdea['finish'], name: (id: string) => string, pro: (id: string) => Pronouns, level: IdeaLevel, seed = 0, week = 0): string {
  const w = name(why.winner), l = name(why.loser), n = why.escapes ?? 0;
  const how = finish === 'dq' ? 'by DQ' : finish === 'dirty' ? 'dirty' : 'clean';
  const words: Record<string, string> = {
    W: w, L: l, F: how, H: pro(why.loser).him, P: pro(why.loser).his,
    N: level === 'hard' || n < 2 ? 'before' : times(n),
  };
  const say = (lines: string) => thisWeek(lines, seed, week).replace(/\b[WLFHPN]\b/g, token => words[token]!);
  // Terms can reverse the proposed result. Don't attribute the original winner's history to the replacement.
  if (why.manager) return say("W wins F. Take it up with the manager.|W's manager won't sign for a loss. W wins F.|The manager gets W a win F.|I can't buy a loss from that manager. W wins F.|W goes over F. The manager won't take a loss.|Want W beaten? Ask the manager again. W wins F.|W wins F. That's the price of doing business with the manager.|The manager hasn't said yes to a loss. Give W the win F.|W gets it F. Those are the manager's terms.");
  if (why.business) return say("Somebody balked. W wins F.|I couldn't sell the loss. W goes over F.|W wins F. That's as close as I could get.|The first finish didn't suit both sides. W wins F.|I had to change it. Give W the win F.|W gets it F. Try getting them to agree to the other way.|One of them won't do business. W wins F.|I had to give a little. W goes over F.|W takes it F. I couldn't get the loss agreed.");
  switch (why.code) {
    case 'build_protect': return finish === 'dq'
      ? say("Throw L out. W gets the win and L gets the excuse.|Give W the DQ. Let L argue the case next time.|W by DQ. I can sell a quarrel with the referee.|Disqualify L. I'd like to see W try it without the referee.|W wins by DQ. Leave L something to holler about.|Let the referee throw L out. W can have the decision.|A DQ for W. Nobody has to admit who's better.|W gets it by DQ. I'd pay to see them try again.|Put W over by DQ. Save the fall.")
      : say("Let W steal it. I've got another match to sell.|W wins dirty. L can come back for the debt.|Have W cheat. Leave L a good excuse.|W takes a shortcut. I'd sooner leave them arguing.|Give W a crooked win. L can ask for another go.|W steals one. Let's see L collect.|Let W get away with one. Save the fair fight.|W wins on a trick. I want L sore about it.|A dirty win for W buys L another argument.");
    case 'build_turn':
      if (why.hold) return say("W by DQ. Save the fall for the Classic.|Throw L out. I'm holding these two for the Classic.|W gets a DQ. December gets the answer.|Disqualify L. We need a fight for the Classic.|Give W the decision by DQ. Keep December open.|W wins by DQ. I want them arguing till the Classic.|L gets thrown out. Settle up at the Classic.|A DQ for W buys us time till December.|W by DQ. Let them wait for the Classic.");
      if (n >= 2) return say("L got away N. W wins F.|L slipped away N. Give W this one F.|W goes over F. L has wriggled out N.|I've let L off N. W gets it F.|L has escaped N. Time W won F.|Let W take it F. L got clear N.|W wins F this time. L has slipped the hook N.|L got by N. This time W wins F.|W takes it F. I've seen L get away N.");
      return say("W wins F. Give L something to answer.|Give W the win F. I want L chasing.|W goes over F to turn this around.|Give W a win F. Put L on the spot.|W takes it F. Let's see how L likes that.|W gets it F. I want a fight out of L.|Put W over F. L can do the asking.|W wins F and L has a score to settle.|I'd give W this one F. Make L come after it.");
    case 'settle_payback': return say("L got away N. W settles it F.|W ends it F. L slipped away N.|L escaped N. Give W the last word F.|L got clear N. W catches H F to end it.|Let W finish it F. L got by N.|L has wriggled out N. W closes the book F.|W gets the last win F. L got away N.|L slipped the hook N. W ends it here F.|L got away N. W finishes it F.");
    case 'settle_best': return say("W is the better prospect. Let W end it F.|W finishes it F. That's my pick for the future.|I'd build on W. Give W the last win F.|W gets the last word F. I like the looks of W.|End it with W winning F. I see more there.|W goes over F to end it. I'd bet on W.|I like W for the long haul. W settles it F.|Put W over F at the finish. That's my prospect.|W closes it F. That's the one I'd bring along.");
    case 'settle_upset': return say("End it the other way. W wins F.|W takes the last one F for a surprise.|Let W spring it F and call it settled.|W gets the last word F. I'd try the long shot.|A different ending for you. W goes over F.|Close it with a surprise. W wins F.|W settles it F. How's that for a turn?|Try W for the last win F. Cross them up.|W ends it F. I like a surprise at the bell.");
    case 'build_steal': return say("L won fair. W gets one back F.|W wins F. Give L a taste of losing.|Last one went to L. Give W this one F.|L had the last win. W takes this one F.|W gets even F after losing to L.|L beat W fair. Give W the decision F.|Let W turn it around F on L.|W goes over F to answer that loss.|L had P way last time. W wins F.");
    case 'build_momentum': return say("W won last time. Let W win again F.|W wins again F. Keep it going.|Give W another win F. I like a streak.|W goes over F on the heels of that win.|W took the last one. Put W over F again.|W backs up that win with another F.|W goes over F. Don't waste the last win.|Give W another one F. Make it two running.|W wins F. Show them the last one counted.");
    case 'over_better': return say("I see more in W. W wins F.|Give W the win F. I like the prospect.|W goes over F. I'd bring W along.|I'd stake my pay on W. Put W over F.|W takes it F. That's my pick of the pair.|I like W down the road. W wins F.|W gets the nod F. There's more to work with.|Give me W F. That's the one to build up.|W wins F. I'm betting on tomorrow.");
    case 'over_protected': return say("W wins F. I look after my stars.|Keep W on top F. That's a big name.|W goes over F. Protect the draw.|Give W this one F. Stars cost money.|W takes it F. I need that name strong.|Put W over F. Mind the star.|W gets it F. I want to keep that name strong.|W wins F. Don't give a star away.|I want my star standing. W wins F.");
    case 'over_rematch': return say("W lost last week. W gets it back F.|W wins F to even up last week.|Last week went to L. W takes this one F.|Give W the return F after that loss.|W gets even F for last week.|L beat W last week. Reverse it F.|W turns last week's loss around F.|Let W pay L back F for last week.|W goes over F. L had last week.");
    case 'over_again': return say("W beat L last week. Do it again F.|Give W another one F after last week.|W wins F to back up last week.|Same winner as last week. W goes over F.|W takes it F. That makes two weeks running.|Last week W won. This week W wins F.|W over L again F. I liked it last week.|W won last week. I'd take W again F.|W beat L last week. Put W over F again.");
    case 'over_upset': return say("Try it backwards. W wins F.|W goes over F for a change of tune.|Give W the nod F. Cross them up.|W wins F. I'd take a chance.|Let W take it F for a surprise.|W gets it F. I like a long shot.|Try a surprise with W winning F.|W takes it F. How about that for a switch?|I'd go the other way. W wins F.");
    case 'draw_even': case 'draw_equal': case 'draw_rematch': return drawReason(seed, week);
    case 'falls_main': case 'falls_sweep': case 'stip_blowoff': {
      const call = why.code === 'falls_main' ? 'two out of three' : why.code === 'falls_sweep' ? `${w} in straight falls` : 'a special rule to settle it';
      return say("I want @.|Make it @.|I'd like @.|Give me @.|Try @.|I'd go with @.|Put down @.|How about @?|My pick is @.").replace('@', () => call);
    }
  }
}

export function drawReason(seed: number, week: number): string {
  return thisWeek("I'd sell the return on a draw.|Draw. Let the clock beat them both.|Call it a draw. I'd run it again.|A draw leaves us a fight to sell.|Time-limit draw. Nobody loses.|Draw at the bell. So who's better?|A draw keeps both in the running.|A draw tonight. I want another go.|Give me a draw. Leave it square.", seed, week);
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
    : thisWeek(finish === 'dq'
      ? "Leave the loser a claim.|I'd save the fall.|Let the referee settle it.|Keep a return open.|Nobody has to give up.|I'd leave room to argue.|Let them try again.|Give me a ruling.|They can quarrel over the call."
      : finish === 'dirty'
        ? "Give the loser a grievance.|I can sell a grudge.|Let a trick decide it.|I want a debt to collect.|A stolen win leaves room for another go.|Give them a score to settle.|Leave a little bad blood.|I'd make the loser sore.|Save the fair fight for later."
        : "I want an honest answer.|Give them a square fight.|No excuses this way.|Leave no room to argue.|I'd do it fair.|Let's see who's better.|Make the win count.|Leave the tricks out of it.|Let the best one win.", seed, week);
  return { pick, winner, finish,
    winWhy: mentions(names)(`${subject} put ${who} over. ${reason}`),
    finWhy: `${who} wins ${how}.${cost}`,
    reason: mentions(names)((chosen && reason.includes(who) ? reason : `${who} wins ${how}. ${reason}`) + cost),
  };
}
