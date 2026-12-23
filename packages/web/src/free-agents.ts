import type { Listing, MarketView, Stretch, StretchCause } from '@payoff/engine';
import { listNames } from './screens/formatters';
import type { Difficulty } from './save';
import { MONTH_NAMES } from './civil';

/** Contacts store the full phrase, such as “the High Desert office”. */
export const officeName = (office: string): string => office.replace(/^the (.+) office$/, '$1');

/** The month someone left, with its year once that month has come round again. */
export function partedIn(then: Date, now: Date): string {
  const month = MONTH_NAMES[then.getUTCMonth()]!, year = then.getUTCFullYear();
  return (now.getUTCFullYear() - year) * 12 + now.getUTCMonth() - then.getUTCMonth() < 12 ? month : `${month} ${year}`;
}

export function reasonLine(l: Listing, o: { age: number; office: string | null; month: string | null; him: string }): string {
  const when = o.month ? ` in ${o.month}` : '';
  switch (l.why) {
    case 'between': return 'Between territories' + (o.office ? `, from ${officeName(o.office)}` : '');
    case 'fading': return `On the way down, age ${o.age}`;
    case 'school': return 'New from a wrestling school';
    case 'new': return 'New to the business';
    case 'undrafted': return 'Not drafted';
    case 'released': return `You let ${o.him} go${when}`;
    case 'back': return `Left you${when}`;
  }
}

/** The week at 'until' is the first week off the list. Veteran is saved as 'standard'. */
export function leavingLine(l: Listing, week: number, level: Difficulty | 'normal'): string | null {
  const left = l.until - week;
  if (left < 1 || level === 'hard') return null;
  if (level !== 'easy') return left <= 3 ? 'Leaving soon' : null;
  return left === 1 ? 'Leaves after this week' : `Leaves within ${left} weeks`;
}

const reasons: Record<StretchCause, [string, string]> = {
  cuts: ['cut its roster', 'cuts wrestlers loose'],
  hall: ['lost its hall', 'loses its hall'],
  television_lost: ['lost its television spot', 'loses its spot on television'],
  hot: ['had a big year and signed more wrestlers', 'signs more names after a big year'],
  town: ['opened a new town', 'opens a new town'],
  television: ['won a television spot', 'lands a television spot'],
};

export function stretchLine(s: Stretch, office: string | null): string | null {
  if (s.kind === 'ordinary' || !s.cause || !office) return null;
  return `${s.kind === 'rich' ? 'Rich' : 'Thin'} stretch: the ${officeName(office)} office ${reasons[s.cause][0]}.`;
}

export function stretchClipping(s: Stretch, office: string): { headline: string; body: string } {
  const name = officeName(office);
  return {
    headline: `${name} ${s.cause ? reasons[s.cause][1] : 'changes its roster'}`,
    body: s.kind === 'rich'
      ? 'More wrestlers are looking for work. The local office has a wider choice of free agents.'
      : 'The office is signing up talent. That leaves fewer free agents for the other territories.',
  };
}

export function sinceLastWeek(m: MarketView, nameOf: (id: string) => string, opening = false): string | null {
  const changes = m.joined.map(id => `+ ${nameOf(id)}`);
  const signed = new Map<string, string[]>();
  for (const x of m.gone) {
    const names = signed.get(x.officeId) ?? [];
    names.push(x.name);
    signed.set(x.officeId, names);
  }
  for (const [id, names] of signed) {
    const where = officeName(m.offices[id]!);
    changes.push(`− ${listNames(names)}${names.length === 1 ? ',' : ''} signed with ${where}`);
  }
  return changes.length ? `${opening ? 'New this week' : 'Since last week'}: ${changes.join(' · ')}` : null;
}

export function emptyList(m: MarketView): string {
  return 'Nobody is free this week.' + (m.last ? ` Last off the list, ${m.last.name} signed with ${officeName(m.offices[m.last.officeId]!)}.` : '');
}
