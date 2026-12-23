/**
 * A broadcast taken apart (D166's audience figure), pure: the bout's stars, a result, an hour's second bout, the
 * interview, repeats, and whatever is left over as known faces. The second bout is its own part (the TV audit): before,
 * its stars landed in "known faces".
 */
import { AUDIENCE, SECOND_BOUT, type Episode } from '@payoff/engine';

export interface PartNames { nameOf: (id: string) => string; starText: (s: number | null) => string }
const samePairs = (x: readonly [string, string], y: readonly [string, string]) => (x[0] === y[0] && x[1] === y[1]) || (x[0] === y[1] && x[1] === y[0]);

export function episodeParts(e: Episode, prev: Episode | undefined, n: PartNames): Array<{ what: string; v: number }> {
  const parts: Array<{ what: string; v: number }> = [];
  if (e.bout) {
    parts.push({ what: n.starText(e.bout.starsRaw), v: AUDIENCE.perStar * Math.max(0, e.bout.starsRaw ?? 0) });
    if (e.bout.decisive) parts.push({ what: 'a result', v: AUDIENCE.decisive });
  }
  if (e.second) parts.push({ what: `the second bout's ${n.starText(e.second.starsRaw)}`, v: SECOND_BOUT * AUDIENCE.perStar * Math.max(0, e.second.starsRaw ?? 0) });
  if (e.interview) parts.push({ what: `${n.nameOf(e.interview.wrestlerId)} talking`, v: AUDIENCE.talk * e.interview.talk });
  const rerunPair = !!(e.bout && prev?.bout && prev.week === e.week - 1 && samePairs(e.bout.wrestlers, prev.bout.wrestlers));
  const rerunVoice = !!(e.interview && prev?.interview && prev.week === e.week - 1 && prev.interview.wrestlerId === e.interview.wrestlerId);
  if (rerunPair) parts.push({ what: 'the same pairing as the week before', v: -AUDIENCE.rerunPair });
  if (rerunVoice) parts.push({ what: 'the same speaker as the week before', v: -AUDIENCE.rerunVoice });
  const familiar = e.audience - AUDIENCE.base - parts.reduce((a, p) => a + p.v, 0);
  if (familiar >= 0.05) parts.push({ what: 'known faces', v: familiar });
  return parts;
}

interface AiredBout { a: string; b: string; finish: string }
/** A broadcast's row in the Books: every bout it aired (both of an hour's), then the interview; the station first in the archive. `doing`: what went on when it wasn't a match (I439). */
export function airedCell(e: { bout: AiredBout | null; second?: AiredBout | null; interview: { name: string } | null }, finish: (f: string) => string, station?: string, doing?: string): string {
  const bout = (x: AiredBout) => `${x.a} vs ${x.b} (${finish(x.finish)})`;
  const text = [e.bout ? bout(e.bout) : doing ?? 'no bout', e.second ? bout(e.second) : null, e.interview ? `${e.interview.name} talks` : null].filter(Boolean).join(' · ');
  return station ? `${station}: ${text}` : text;
}

/**
 * The desk's forecast range, summed the way the station sums the audience: the fixed part (base, talk, faces, Presence,
 * repeats), the first bout's stars and result, and an hour's second bout at SECOND_BOUT of the first's weight (the TV
 * audit: the forecast had left the second bout out).
 */
export function outlookRange(fixed: number, first: { low: number; high: number; won: number } | null, second: { low: number; high: number } | null): { low: number; high: number } {
  const at = (k: 'low' | 'high') => fixed + (first ? AUDIENCE.perStar * first[k] + first.won : 0) + (second ? SECOND_BOUT * AUDIENCE.perStar * second[k] : 0);
  return { low: at('low'), high: at('high') };
}
