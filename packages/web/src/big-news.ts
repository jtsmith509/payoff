/**
 * The news beside the lead (I501, the owner's testing: a retirement was only in the wrestler's own file, and the
 * station's refusal only in the Inbox). Whoever retired or left, a show called off and a program that won't be renewed
 * all change what can be booked next, so the paper, Home and Play ahead's summary each say so that week. Pure.
 */
import type { WeekReport } from './report';

/** A line of it, with what opens the rest: the wrestler's file by `id`, or the station's letter. Home has room for `head` and `brief`. */
export interface NewsLine { stamp: string; text: string; head: string; brief: string; id?: string; letter?: true }

const DAYS: Record<string, string> = { Mon: 'Monday', Tue: 'Tuesday', Wed: 'Wednesday', Thu: 'Thursday', Fri: 'Friday', Sat: 'Saturday', Sun: 'Sunday' };
const COUNT = ['No', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven'];
const list = (xs: readonly string[]): string => (xs.length < 2 ? xs.join('') : `${xs.slice(0, -1).join(', ')} and ${xs.at(-1)}`);

export function bigNews(r: Pick<WeekReport, 'cancelled' | 'rosterEvents' | 'tv'>, nameOf: (id: string) => string): NewsLine[] {
  const out: NewsLine[] = [];
  for (const { kind, id, why, to = 'another office', age } of r.rosterEvents ?? []) {
    const add = (stamp: string, text: string, brief: string) => out.push({ stamp, text: nameOf(id) + text, head: `${nameOf(id)} · ${stamp}`, brief, id });
    const at = age ? ` at ${age}` : '';
    if (kind === 'retirement') add('Retired', ` has retired${at}.`, `Retired last week${at}`);
    else if (kind !== 'departure') continue;
    else if (why === 'jumped') add('Jumped', ` has jumped to ${to}.`, `Now with ${to}`);
    else if (why === 'tour_ended') add('Moved on', '’s tour is over.', 'The tour is over');
    else if (why === 'not_renewed') add('Gone', ' is gone. The contract ended without a new one.', 'The contract ended without a new one');
    else add('Gone', ' has left the promotion.', 'Left the promotion last week');
  }
  // "Mon · Millbrook", as the report has it.
  const off = r.cancelled.map((c) => /^(?:(\w+) · )?(.*)$/.exec(c)!.slice(1) as [string | undefined, string]);
  if (off.length) {
    const [day, town] = off[0]!, one = `${day ? `${DAYS[day] ?? day}’s` : 'One'} show`, towns = list([...new Set(off.map((x) => x[1]))]);
    out.push({ stamp: 'Called off', brief: 'For want of wrestlers',
      ...(off.length === 1 ? { text: `${day ? one : 'The show'} in ${town} was called off, for want of wrestlers.`, head: `${one} · Called off` }
        : { text: `The shows in ${towns} were called off, for want of wrestlers.`, head: `${COUNT[off.length] ?? off.length} shows · Called off` }) });
  }
  const look = r.tv?.review;
  if (look?.kind === 'renewal' && !look.ok) {
    out.push({ stamp: 'Off the air', head: `${r.tv!.station} · Off the air`, brief: 'The station isn’t renewing', letter: true,
      text: `${r.tv!.station} isn’t renewing. The audience averaged ${look.score.toFixed(2)} against the ${look.bar.toFixed(2)} it asked for, and this week’s broadcast was the last.` });
  }
  return out;
}
