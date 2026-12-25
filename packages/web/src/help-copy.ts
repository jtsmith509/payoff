/**
 * The help layer's words (D208). A screen shows the game's facts; how they work is said in the screen's help card, which
 * looks like help and not like the game. Pure, so the wording is tested.
 */
import { ALLOWANCE_RULE, ROOM_WEEKS } from './allowance-copy';

/** One titled paragraph of a help card. */
export interface HelpSection { readonly title: string; readonly text: string }

/** Star Power is part of the office record. The grades are scouting estimates. */
export function fileHelp(name: string): HelpSection[] {
  return [
    { title: 'Drawing Power', text: `Drawing Power shows how well ${name}’s name sells tickets.` },
    { title: 'Potential', text: 'The booker estimates how good a wrestler can become. Progress measures how close they are to that peak, with 100 at the peak.' },
  ];
}

/** The Talent screen's card: signing, the money for it (the allowance while open, else the room to hire), grades, turns, record. */
export function talentHelp(o: { market?: boolean; pointLimit?: number | undefined; allowanceUntil: string | null; room: boolean; turn: { start: number; ramp: number; cooldown: number } }): HelpSection[] {
  const money: HelpSection[] = o.allowanceUntil
    ? [{ title: 'The hiring allowance', text: `Through ${o.allowanceUntil} a signing's charge comes out of the opening allowance, not the bank, and nobody can be signed for more than is left. ${ALLOWANCE_RULE}` }]
    : o.room ? [{ title: 'What you kept', text: `The last ${ROOM_WEEKS} weeks' average after pay, rent, travel and every other weekly cost. A new guarantee comes out of it from the first week.` }] : [];
  return [
    { title: 'Signing and releasing', text: o.pointLimit ? `Choose any number of signings and releases, then review them together. Confirm in the Office to change the roster. Each point pays 1% of the ticket gate on a night worked. All deals count toward ${o.pointLimit} points, even on the bench.` : 'One signing and one release a week. They take effect when you confirm the office. A wrestler can\'t be turned and released in the same week.' },
    ...(o.pointLimit ? [{ title: 'Your own cap', text: `Set the most of each gate you’ll promise, below the ${o.pointLimit}. It looks at points alone, never at what you earn. Your booker keeps to it whenever he signs, raises or renews somebody for you. A cap below what’s already promised cancels nobody.` }] : []),
    ...(o.market ? [{ title: 'Free agents', text: 'Some are new to wrestling. Others have finished a deal in another territory, or worked here before. They can sign elsewhere while you wait. A bigger name sells more tickets. Your booker points out a promising signing when you have the points to spare.' }] : []),
    ...money,
    { title: 'The grades', text: 'Ring work, talk and look are your office\'s estimates. Face and Heel are the booker\'s read of each side. The current side is in bold. A ? is a grade nobody has read yet.' },
    { title: 'Turns', text: `A turn counts on this week's cards. A turned wrestler starts the new side at ${Math.round(100 * o.turn.start)}% of it, comes round over ${o.turn.ramp} weeks, and can't turn again for ${o.turn.cooldown} weeks.` },
    { title: 'Record', text: 'A wrestler\'s reputation for doing business as booked: Reliable, Mixed or Trouble.' },
  ];
}

/** The Feuds screen's card (audit pass 2): heat, eligibility, the payoff date and going stale, said once here. */
export function feudsHelp(o: { minWeeks: number; staleWeeks: number; minMatches?: number }): HelpSection[] {
  // The weeknight matches a payoff needs, in a career with the rotate loop (I410).
  const matches = o.minMatches ? ` and ${o.minMatches === 2 ? 'two' : o.minMatches} weeknight matches` : '';
  return [
    { title: 'Heat, stars and payoffs', text: `Heat helps sell tickets. Stars measure the match. A payoff needs ${o.minWeeks} completed weeks${matches}.` },
    { title: 'Heat', text: 'Heat is the booker\'s estimate of how much the crowd cares; its change is since last week\'s cards.' },
    { title: 'First eligible', text: 'The next big show where the feud can pay off if you book the pair together every week.' },
    { title: 'Going stale', text: `A feud goes stale past ${o.staleWeeks} weeks: the crowd stops believing it.` },
    { title: 'How a feud starts and ends', text: 'A feud is declared, by you or the booker, or grows from the matches. It ends at its payoff, when it\'s dropped, or when it goes unbooked too long.' },
  ];
}

/**
 * The forecast's help card (the copy deck §5): whose estimate the stars are, and, in a run with a star goal, what decides
 * it. `starGoal` is true in Road to December and The First Champion. `repeats` adds the rotate loop's rule (I410), `night`
 * the night's (I411).
 */
export function forecastHelp(booker: string, starGoal: boolean, repeats = false, night = false): HelpSection[] {
  return [{ title: 'The forecast', text: `${booker} estimates the match. The critic's score can differ.${starGoal ? ' Official stars decide the goal.' : ''}` },
    ...(repeats ? [{ title: 'Repeats and fresh matches', text: 'On weeknights, a pairing that met last week rates lower, and lower again for each week running, up to three. One that didn\'t meet rates higher. Big shows aren\'t affected.' }] : []),
    ...(night ? [{ title: 'How long a match runs', text: 'The time you book is a plan. A good night can run longer and a flat one shorter. No DQ and cage matches swing the most.' }] : [])];
}

/** What towns want (I418), from a town's page and beside the town being won over. `give` is the share of his crowd the booker keeps. */
export function townsHelp(o: { give: number }): HelpSection[] {
  return [
    { title: 'Loves and hates', text: 'Every town loves one thing and hates another. They\'re dealt new in each world and never change.' },
    { title: 'What a town counts', text: 'It judges the whole night, and the main event counts most. Talk is the number of promos.' },
    { title: 'Warm and cold', text: 'A night it loves warms a town, and a night it hates cools it. Every town drifts back to fair, so a hot one has to be kept hot.' },
    { title: 'Local appetite', text: 'The same feeling as a letter: A is hot, B warm, C fair, D cool and F cold.' },
    { title: 'Winning a town over', text: `Name a town and the booker leans its cards that way. He'll give up at most ${Math.round(100 * (1 - o.give))}% of the crowd he expects to do it. The road towns all see the same card, so what pleases one can cool another.` },
  ];
}

/**
 * The broadcast desk's card (I439): what each reason to be on television is for, what a free match costs, and the live
 * moment. `counts` is how many of the last broadcasts the station goes by, `need` the average it wants; `towns` is
 * whether the towns want anything in particular in this world.
 */
export function airHelp(o: { station: string; counts: number; need: number; towns: boolean }): HelpSection[] {
  const COUNT = ['no', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight'];
  return [
    { title: 'Win the audience', text: `${o.station} looks at your last ${COUNT[o.counts] ?? o.counts} broadcasts before it renews, and wants them to average ${o.need}. In the other weeks you can spend the time on something else.` },
    { title: 'Heat up a feud', text: 'Heat sells tickets wherever the two of them meet, and it carries over to next week.' },
    { title: 'Make a star', text: 'A wrestler carries Drawing Power from town to town. It changes a little most weeks, and a lot when a broadcast catches fire.' },
    { title: 'Sell a show', text: 'More people want to come to that one night. A full hall can’t hold them, but you can charge more for the seats.' },
    ...(o.towns ? [{ title: 'Win over a town', text: 'Put on what a town loves and it warms to you, so more people come each time you’re there. It cools again if you leave it alone.' }] : []),
    { title: 'Giving a match away', text: 'A clean win on television settles things, so the feud cools and fewer people pay to see it again. A dirty win costs half as much. A draw or a disqualification costs nothing.' },
    { title: 'When it’s live', text: 'Now and then a show goes off the plan and you have to answer on the spot. The bold answer can catch fire or flop. The safe one comes out close to what you expected.' },
  ];
}
