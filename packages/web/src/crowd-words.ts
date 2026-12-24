/**
 * Heavy bookings from before the player arrived (I488). The crowd counts a wrestler's last four weeks, and everybody
 * arrives with four busy ones behind them, so a first week's paper blamed "four weeks of heavy bookings" on somebody who
 * had booked one. For a career's first four weeks the page says whose bookings they were. The results are unchanged.
 */
import type { CrowdMark } from '@payoff/engine';

const HEAVY = ' after four weeks of heavy bookings.';
/** The four weeks the crowd remembers reach back before the player's first. */
const before = (week: number, start: number): boolean => week < start + 4;

/** A reaction's line as the paper prints it. */
export function crowdWords(line: string, week: number, start: number): string {
  if (!before(week, start) || !line.includes(HEAVY)) return line;
  const said = line.replace(HEAVY, '.');
  const who = said.includes(' So did ') ? 'They’d' : said.includes(' in Drawing Power.') ? 'The crowds had' : 'The town had';
  return `${said} ${who} seen plenty of that act before you took over.`;
}

/** What a run of big or quiet nights began with, for the Talent File; empty when nobody can say. */
export function latelyCause(reason: CrowdMark['reason'], first: number, start: number, opponent?: string): string {
  switch (reason) {
    case 'classic': return 'a bout that beat the forecast';
    case 'upset': return opponent ? `the upset of ${opponent}` : 'an upset';
    case 'home': return 'a hometown bout';
    case 'signature': return 'a signature finish';
    case 'back': return 'a return to the ring';
    case 'wins': return 'a winning streak';
    case 'losses': return 'a losing streak';
    case 'stale': return before(first, start) ? 'a heavy schedule before you took over' : 'four weeks of heavy bookings';
    case 'luck': return '';
  }
}
