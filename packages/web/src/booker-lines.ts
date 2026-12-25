/** The booker's lines, a week at a time. The words themselves are in booker-line-list.ts, which the page carries squeezed (I505). */
export * from './booker-line-list';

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
