/** The Courier on a Saturday, in sentences (I516): who won and how, the house, the time, and how often the two have met. */
import { keptFalls } from './finish-words';
import { beltDecision, sceneFor } from './official';
import type { MatchLine } from './report';
import { starText } from './screens/formatters';
import type { FinishType } from '@payoff/engine';

const FEW = ['no', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine'];
export const fewWords = (n: number): string => FEW[n] ?? n.toLocaleString('en-US');

/** Their meetings on our cards through this one: how many, and how many each side won. */
export interface Met { n: number; a: number; b: number }
export function metSoFar(m: Pick<MatchLine, 'ids'>, reports: readonly { nights: readonly { matches: readonly MatchLine[] }[] }[]): Met {
  const met: Met = { n: 0, a: 0, b: 0 };
  if (!m.ids) return met;
  const [a, b] = m.ids;
  for (const r of reports) for (const n of r.nights) for (const x of n.matches) {
    if (!x.ids?.includes(a) || !x.ids.includes(b)) continue;
    met.n++;
    const won = x.winner === null ? null : x.winnerId ?? x.ids[x.winner === x.a ? 0 : 1];
    if (won === a) met.a++; else if (won === b) met.b++;
  }
  return met;
}

const STIP: Partial<Record<NonNullable<MatchLine['stip']>, string>> = { cage: ' in a steel cage', nodq: ' with no disqualifications', llt: ', loser to leave town,' };

function decision(m: MatchLine): string {
  const score = m.broken ? null : keptFalls({ winner: m.winner, finish: m.finish as FinishType, falls: m.falls });
  const terms = (m.stip && STIP[m.stip]) ?? '';
  if (m.winner === null) return m.finish === 'draw' ? `${m.a} and ${m.b} went to a draw${score === '1-1' ? ', one fall each,' : terms}` : `${m.a} and ${m.b} went to a no contest${terms}`;
  const loser = m.winner === m.a ? m.b : m.a;
  const falls = score === '2-1' ? ', two falls to one,' : score === '2-0' ? ' in straight falls' : '';
  const how = m.finish === 'dq' ? ' by disqualification' : '';
  return m.finish === 'dirty' ? `${m.winner} stole one from ${loser}${falls || terms}` : `${m.winner} beat ${loser}${how}${falls || terms}`;
}

function tally(m: MatchLine, met: Met, over: boolean): string {
  const none = met.n - met.a - met.b, drawn = none ? `, ${fewWords(none)} with no winner` : '';
  if (over) return met.n < 3 ? ' That settles it between them.' : ` That settles it after ${fewWords(met.n)} meetings: ${met.a >= met.b ? `${fewWords(met.a)} for ${m.a}, ${fewWords(met.b)} for ${m.b}` : `${fewWords(met.b)} for ${m.b}, ${fewWords(met.a)} for ${m.a}`}${drawn}.`;
  if (met.n < 3) return '';
  return met.a === met.b ? ` They have met ${fewWords(met.n)} times: ${met.a ? `${fewWords(met.a)} each${drawn}` : 'nobody has won one yet'}.`
    : ` They have met ${fewWords(met.n)} times, and ${met.a > met.b ? m.a : m.b} has won ${Math.max(met.a, met.b) === met.n ? 'all of them' : fewWords(Math.max(met.a, met.b))}.`;
}

/** `met` is null under a story, which has its own way of counting (I522). */
export function saturdayLead(m: MatchLine, at: { town: string; day: string; classic?: string; attendance: number; capacity: number }, met: Met | null): string {
  const n = at.attendance.toLocaleString('en-US'), full = at.capacity > 0 && at.attendance >= at.capacity;
  const house = full ? `with all ${n} seats sold` : at.attendance * 2 < at.capacity ? `before ${n} in a hall that holds ${at.capacity.toLocaleString('en-US')}` : `before ${n}`;
  const loser = m.winner === m.a ? m.b : m.a;
  const rating = m.critic === null ? '' : `, and our critic gave it ${starText(m.critic)}`;
  const cause = m.scene === 'break-1' && sceneFor(m) === m.scene ? ` ${loser} refused to break.` : '';
  return `${decision(m)} in the main event ${at.classic ? `of the ${at.classic}` : `in ${at.town} on ${at.day}`}, ${house}. It went ${m.minutes} minute${m.minutes === 1 ? '' : 's'}${rating}.${cause}${m.belt ? ` ${beltDecision(m.belt)}` : ''}${met ? tally(m, met, m.blowoff) : ''}`;
}
