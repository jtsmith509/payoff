/** One row per week of the rotation. W and L are names, H and P the loser's
 * object and possessive pronouns, N the number of escapes. After a verb use
 * F (wins dirty). Where a noun is needed use V (a dirty win). The town lists
 * use T for a town or towns and F for a finish. @ names a special booking. */
export const manager = [
  "W wins F. Take it up with the manager.",
  "W's manager won't sign for a loss. W wins F.",
  "The manager gets W V.",
  "I can't buy a loss from that manager. W wins F.",
  "W goes over F. Ask the manager.",
  "Want W beaten? Ask the manager again. W wins F.",
  "W wins F. That's the manager's price.",
  "No deal on a loss. Give W V.",
  "W gets it F. Those are the manager's terms.",
] as const;

export const refusal = [
  "Somebody balked. W wins F.",
  "I couldn't sell the loss. W goes over F.",
  "W wins F. That's as close as I could get.",
  "They balked at the finish. W wins F.",
  "I had to change it. Give W V.",
  "W gets it F. One of them balked.",
  "One of them won't do business. W wins F.",
  "I had to give a little. W goes over F.",
  "W takes it F. The loss was out.",
] as const;

export const protectDQ = [
  "Throw L out. W gets the win and L gets the excuse.",
  "Give W the DQ. Let L argue the case next time.",
  "W by DQ. I can sell a quarrel with the referee.",
  "Disqualify L. I'd like to see W try it without the referee.",
  "W wins by DQ. Leave L something to holler about.",
  "Let the referee throw L out. W can have the decision.",
  "A DQ for W. Nobody has to admit who's better.",
  "W gets it by DQ. I'd pay to see them try again.",
  "Put W over by DQ. Save the fall.",
] as const;

export const protectDirty = [
  "Let W steal it. I've got another match to sell.",
  "W wins dirty. L can come back for the debt.",
  "Have W cheat. Leave L a good excuse.",
  "W takes a shortcut. I'd sooner leave them arguing.",
  "Give W a crooked win. L can ask for another go.",
  "W steals one. Let's see L collect.",
  "Let W get away with one. Save the fair fight.",
  "W wins on a trick. I want L sore about it.",
  "A dirty win for W buys L another argument.",
] as const;

export const hold = [
  "W by DQ. Save the fall for the Classic.",
  "Throw L out. I'm holding these two for the Classic.",
  "W gets a DQ. December gets the answer.",
  "Disqualify L. We need a fight for the Classic.",
  "Give W the decision by DQ. Keep December open.",
  "W wins by DQ. I want them arguing till the Classic.",
  "L gets thrown out. Settle up at the Classic.",
  "A DQ for W buys us time till December.",
  "W by DQ. Let them wait for the Classic.",
] as const;

export const turnEscapes = [
  "L got away N. W wins F.",
  "L slipped away N. Give W V.",
  "W goes over F. L has wriggled out N.",
  "I've let L off N. W gets it F.",
  "L has escaped N. Time W won F.",
  "Let W take it F. L got clear N.",
  "W wins F this time. L has slipped the hook N.",
  "L got by N. This time W wins F.",
  "W takes it F. I've seen L get away N.",
] as const;

export const turn = [
  "W wins F. Give L something to answer.",
  "Give W V. I want L chasing.",
  "W goes over F to turn this around.",
  "W gets V. Put L on the spot.",
  "W takes it F. Let's see how L likes that.",
  "W gets it F. I want a fight out of L.",
  "Put W over F. L can do the asking.",
  "W wins F and L has a score to settle.",
  "I'd put W over F. Make L come after it.",
] as const;

export const payback = [
  "L got away N. W settles it F.",
  "W ends it F. L slipped away N.",
  "L escaped N. W wins F to finish it.",
  "L got clear N. W catches H F to end it.",
  "Let W finish it F. L got by N.",
  "L has wriggled out N. W closes the book with V.",
  "W wins F to settle up. L got away N.",
  "L slipped the hook N. W ends it F.",
  "L got away N. W finishes it F.",
] as const;

export const best = [
  "W is the better prospect. Let W end it F.",
  "W finishes it F. That's my pick for the future.",
  "I'd build on W. W wins F to end it.",
  "Give W the last word with V. I like the looks of W.",
  "End it with W winning F. I see more there.",
  "W goes over F to end it. I'd bet on W.",
  "I like W for the long haul. W settles it F.",
  "Put W over F at the finish. That's my prospect.",
  "W closes it F. That's the one I'd bring along.",
] as const;

export const upset = [
  "End it the other way. W wins F.",
  "I'd spring a surprise at the finish. W wins F.",
  "Let W spring it F and call it settled.",
  "W gets the last word with V. I'd try the long shot.",
  "A different ending for you. W goes over F.",
  "Close it with a surprise. W wins F.",
  "W settles it F. How's that for a turn?",
  "Put W over F at the end. Cross them up.",
  "W ends it F. I like a surprise at the bell.",
] as const;

export const steal = [
  "L won fair. W gets even with V.",
  "W wins F. Give L a taste of losing.",
  "Last one went to L. Give W V.",
  "L had the last win. W goes over F this time.",
  "W answers that loss with V.",
  "L beat W fair. Give W V.",
  "Let W win F. Turn the tables on L.",
  "W goes over F to answer that loss.",
  "L had P way last time. W wins F.",
] as const;

export const momentum = [
  "W won last time. Let W win again F.",
  "W wins again F. Keep it going.",
  "Give W V to go with the last one. I like a streak.",
  "W goes over F on the heels of that win.",
  "W took the last one. Put W over F again.",
  "One win could be luck. W wins F.",
  "W goes over F. Don't waste the last win.",
  "Give W V. Make it two running.",
  "W wins F. Show them the last one counted.",
] as const;

export const prospect = [
  "I see more in W. W wins F.",
  "Give W V. I like the prospect.",
  "W goes over F. I'd bring W along.",
  "I'd stake my pay on W. Put W over F.",
  "W takes it F. That's my pick of the pair.",
  "I like W down the road. W wins F.",
  "W gets V. I see more there.",
  "Put W over F. That's the one to build up.",
  "W wins F. I'm betting on tomorrow.",
] as const;

export const protectStar = [
  "W wins F. I look after my stars.",
  "Keep W on top with V. That's a big name.",
  "W goes over F. Protect the draw.",
  "Give W V. Stars cost money.",
  "W takes it F. I need that name strong.",
  "Put W over F. Mind the star.",
  "W gets it F. I want to keep that name strong.",
  "W wins F. Don't give a star away.",
  "I want my star standing. W wins F.",
] as const;

export const rematch = [
  "W lost last week. W gets even with V.",
  "W wins F to even up last week.",
  "L last week. W wins F now.",
  "Give W V after that loss.",
  "W squares last week’s account with V.",
  "L beat W last week. Let W win F.",
  "W answers last week's loss with V.",
  "W wins F. L owes one for last week.",
  "W goes over F. L had last week.",
] as const;

export const again = [
  "W beat L last week. W wins F again.",
  "Give W V on top of last week.",
  "W wins F to back up last week.",
  "Same winner as last week. W goes over F.",
  "W takes it F. That makes two weeks running.",
  "Last week W won. This week W wins F.",
  "W beats L F again. I liked it last week.",
  "W won last week. I'd put W over F again.",
  "W beat L last week. Put W over F again.",
] as const;

export const surprise = [
  "Try it backwards. W wins F.",
  "W goes over F for a change of tune.",
  "Give W V. Cross them up.",
  "W wins F. I'd take a chance.",
  "Let W take it F for a surprise.",
  "W gets it F. I like a long shot.",
  "Try a surprise with W winning F.",
  "W takes it F. How about that for a switch?",
  "I'd go the other way. W wins F.",
] as const;

export const special = [
  "I want @.",
  "Make it @.",
  "I'd like @.",
  "Give me @.",
  "Try @.",
  "I'd go with @.",
  "Put down @.",
  "How about @?",
  "My pick is @.",
] as const;

export const draw = [
  "I'd sell the return on a draw.",
  "Draw. Let the clock beat them both.",
  "Call it a draw. I'd run it again.",
  "A draw leaves us a fight to sell.",
  "Time-limit draw. Nobody loses.",
  "Draw at the bell. So who's better?",
  "A draw keeps both in the running.",
  "A draw tonight. I want another go.",
  "Give me a draw. Leave it square.",
] as const;

export const otherDQ = [
  "Leave a claim.",
  "I'd save the fall.",
  "Let the referee decide.",
  "Keep a return open.",
  "Nobody has to give up.",
  "I'd leave room to argue.",
  "Let them try again.",
  "Give me a ruling.",
  "Let them argue.",
] as const;

export const otherDirty = [
  "Leave a grievance.",
  "I can sell a grudge.",
  "Let a trick decide it.",
  "Leave a debt.",
  "Save a return.",
  "Leave a score to settle.",
  "Leave a little bad blood.",
  "I'd make the loser sore.",
  "Save the fair fight.",
] as const;

export const otherClean = [
  "I want an honest answer.",
  "Fight fair.",
  "No excuses this way.",
  "No argument.",
  "I'd do it fair.",
  "Let's see who's better.",
  "Make the win count.",
  "No tricks.",
  "Best one wins.",
] as const;

export const full = [
  "We filled the hall in T.",
  "We sold the last seat in T.",
  "We filled every seat in T.",
  "No empty seats in T.",
  "We sold out in T.",
  "We packed T last time.",
  "They bought every seat in T.",
  "A full house in T.",
  "No room left in T last time.",
] as const;

export const multiple = [
  "We get some leeway in T.",
  "I'd risk those finishes in T.",
  "T can wait for a fall.",
  "They'll stand for more in T.",
  "I'd take my chances in T.",
  "We get room to work in T.",
  "We can stretch a point in T.",
  "T will put up with plenty.",
  "I'd risk a little trouble in T.",
] as const;

export const single = [
  "They'll take F in T.",
  "I'd risk F in T.",
  "We can get by with F in T.",
  "T can live with F.",
  "I'd try F in T.",
  "I'd let T see F.",
  "There's room for F in T.",
  "We can sell T F.",
  "T won't mind F much.",
] as const;

export const wantsFall = [
  "They want a decision in T.",
  "I'd give T a fall.",
  "They like it straight in T.",
  "Watch that finish in T.",
  "Give them a square deal in T.",
  "I don't like that for T.",
  "Give T a clear winner.",
  "I'd keep it honest in T.",
  "Play it straight in T.",
] as const;

export const reply = [
  "They can holler. I'd still do it.",
  "I'd take the booing.",
  "I know. I'm doing it anyway.",
  "It'll cost us a few there. It's worth it.",
  "Let them be sore for a week.",
  "I'd do it regardless.",
  "We'll hear about it. Fine.",
  "I'll answer for it there.",
  "That's five nights and one match. I'll live with it.",
] as const;

/** Under the December rules (I489), X and Y are the feud he'd have settled or dropped, kept for the Classic. */
export const waitForDecember = [
  "I'm holding X and Y back. The Classic needs a fight.",
  "X and Y aren't finished. That's for December.",
  "Finish X and Y now and what do I sell at the Classic?",
  "X and Y stay mad till the Classic.",
  "I know X and Y are ready. I'd rather have them in December.",
  "Let X and Y stew. I want them sore at the Classic.",
  "X and Y get the last word at the Classic, not before.",
  "I could end X and Y this week and regret it in December.",
  "The Classic can't be a card full of strangers. X and Y wait.",
] as const;

/** X and Y are the feud he starts on top of his usual number, so the Classic has one (I489). */
export const forDecember = [
  "X and Y start now, so they can be ready for the Classic.",
  "The Classic wants a grudge. X and Y have time to grow one.",
  "X and Y won't mean much yet. Ask me again at the Classic.",
  "I don't want to walk into December short. X and Y start now.",
  "Somebody has to be angry in December. I picked X and Y.",
  "I'd sooner have one feud too many at the Classic. Start X and Y.",
  "X and Y are for December. Be patient with them.",
  "Count the weeks to the Classic. X and Y had better get started.",
  "I want another one cooking for December. X and Y.",
] as const;

/** A slot never returns within eight weeks, even across December. */
export function thisWeek(choices: readonly string[], seed: number, week: number): string {
  return choices[((seed >>> 0) + week) % 9]!;
}

/** The booker's private read of a rematch, after the names on the bill have actually met. */
export function rematchLine(week: number, won: number, winner: string, loser: string,
  why: 'passed' | 'settled' | 'turn' | 'title' | 'dispute', who: string): string {
  const ago = week - won === 1 ? 'last week' : `${week - won} weeks ago`;
  const facts = [`${winner} beat ${loser} clean ${ago}`, `${winner} took a clean win over ${loser} ${ago}`, `${loser} lost clean to ${winner} ${ago}`];
  const calls = {
    passed: ['I’d leave them apart this week', 'I passed on the rematch', 'Give me another pairing this week'],
    settled: ['A hard ticket to sell twice', 'We’ve sold them the answer already', 'I’d give that one a rest now'],
    turn: [`${who} changed sides and gave us another gate`, `I can sell it again since ${who} switched sides`, `${who} crossed the aisle and put it back in business`],
    title: [`${who} came in with the belt`, `${who} walked in as champion this time`, `That was before ${who} took the title`],
    dispute: ['The last one left room for an argument', 'The next decision didn’t end the argument', 'After that last one I can sell them a straight answer'],
  };
  return `${facts[week % 3]}. ${calls[why][(week + Math.floor(week / 3)) % 3]}.`;
}
