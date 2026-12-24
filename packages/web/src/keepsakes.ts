import type { Weekday } from '@payoff/engine';
import { dateLong, nightDate } from './civil';
import type { NightLine, WeekReport } from './report';

/** Tickets stay in the books. Even a packed week keeps the gate, paid house and billed names. */
export function millbrookStubs(reports: readonly WeekReport[], start: number, seed: number) {
  const seat = String.fromCharCode(65 + (seed >>> 0) % 12) + '-' + (1 + Math.floor((seed >>> 0) / 12) % 24);
  type Visit = { week: number; n: NightLine };
  const days = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
  let first: Visit | undefined, best: Visit | undefined, expected = start, gap = false;
  for (const r of reports) {
    if (r.week < start) continue;
    if (!first && r.week !== expected) gap = true;
    expected = r.week + 1;
    const visits = r.nights.filter(n => (n.townId ? n.townId === 'T-B' : n.town === 'Millbrook') && days.includes(n.day));
    // A touring Saturday can follow the regular Tuesday on the same report.
    for (const n of visits.sort((a, b) => days.indexOf(a.day) - days.indexOf(b.day))) {
      first ??= { week: r.week, n };
      if (n.attendance > (best ?? first).n.attendance) best = { week: r.week, n };
    }
  }
  function ticket({ week, n }: Visit, label: string) {
    const m = n.matches.at(-1);
    const result = m?.winner ? m.winner + ' won the main event' : m?.finish === 'draw' ? 'Main event drawn'
      : m?.finish === 'no_contest' ? 'Main event ruled no contest' : 'No winner recorded';
    return { label, week, day: n.day, date: dateLong(nightDate(week, n.day as Weekday)), seat,
      price: n.attendance > 0 ? Math.round(n.gate / n.attendance) : null, paid: n.attendance, result };
  }
  return first ? [ticket(first, gap ? 'Oldest on file' : 'First show'),
    ...(best ? [ticket(best, gap ? 'Best house on file' : 'Best house')] : [])] : [];
}
