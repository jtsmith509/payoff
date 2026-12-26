/** The last edition is set from the same bills that survive packing, never a second simulation. */
import type { Weekday } from '@payoff/engine';
import { venueOf } from './bill';
import { dateFull, dateShort, nightDate, yearName, MONTH_NAMES } from './civil';
import { seasonOfWeek } from './records';
import { nameIn, type MatchLine, type NightLine, type WeekReport } from './report';
import type { Save } from './save';
import { quarterStars, price } from './screens/formatters';
import type { YearFacts } from './year';
import { bylines, fewest, freshWall, frontPage, stories, studyCareer, yearPicture } from './farewell-words';
import { promotionProfile } from '@payoff/engine';
import type { RingShot } from './ring-still';

export const count = (n: number) => n.toLocaleString('en-US');
export const money = (cents: number) => (cents < 0 ? '−' : '') + '$' + count(Math.round(Math.abs(cents) / 100));
export const stars = (n: number) => quarterStars(n) + '★';
export const times = (n: number, word: string) => count(n) + ' ' + word + (n === 1 ? '' : word === 'match' ? 'es' : 's');
export const atHall = (n: NightLine) => n.townId ? venueOf(n.townId, n.town).name : n.town;
const first = <T>(a: T[], score: (x: T) => number) => a.reduce<T | undefined>((best, x) => !best || score(x) > score(best) ? x : best, undefined);
export interface Show { week: number; night: NightLine; date: Date }
export interface Bout extends Show { m: MatchLine; belt: boolean }
export interface Player {
  id: string; name: string; matches: number; nights: number; wins: number; mains: number;
  first: Bout; last: Bout; best: Bout; rivals: Map<string, number>; titles: Date[];
}
export interface Frame { year: string; kind: string; text: string; sub: string; bout?: Bout; show?: Show; shot?: RingShot }
const keys = (m: MatchLine) => m.ids ?? [m.a, m.b];
const rating = (b: Bout) => b.m.official ?? -1;
const stamp = (b: Show) => dateFull(b.date);
export function result(m: Pick<MatchLine, 'a' | 'b' | 'finish' | 'winner'>) {
  if (!m.winner) return m.a + ' and ' + m.b + (m.finish === 'draw' ? ' drew' : ' went to a no contest');
  const other = m.a === m.winner ? m.b : m.a;
  return m.winner + (m.finish === 'dirty' ? ' stole one from ' : ' beat ') + other + (m.finish === 'dq' ? ' by disqualification' : '');
}

function cast(bouts: Bout[]) {
  const people = new Map<string, Player>();
  for (const b of bouts) {
    const { m } = b;
    keys(m).forEach((id, side) => {
      const name = side ? m.b : m.a;
      const p: Player = people.get(id) ?? { id, name, matches: 0, nights: 0, wins: 0, mains: 0,
        first: b, last: b, best: b, rivals: new Map(), titles: [] };
      if (!p.matches || p.last.night !== b.night) p.nights++;
      p.matches++;
      if (m.slot === 'main') p.mains++;
      if (m.winnerId ? m.winnerId === id : m.winner === name) {
        p.wins++;
        if (b.belt) p.titles.push(b.date);
      }
      p.last = b;
      p.name = name;
      if (rating(b) > rating(p.best)) p.best = b;
      const rival = side ? m.a : m.b;
      p.rivals.set(rival, (p.rivals.get(rival) ?? 0) + 1);
      people.set(id, p);
    });
  }
  return [...people.values()].sort((a, b) => b.nights - a.nights || b.wins - a.wins);
}

/** A year with nobody to picture hangs its biggest house, or what its books still say. */
function house(year: string, shows: Show[], facts: YearFacts | undefined, previous: string | undefined): Frame {
  const show = previous === 'house' ? shows.at(-1) : first(shows, x => x.night.attendance);
  const at = show?.night ?? facts?.crowd;
  return { year, kind: previous === 'house' ? 'last' : 'house', ...(show ? { show } : {}),
    text: at ? count(at.attendance) + ' paid in ' + at.town + '.' : facts ? 'The books closed at ' + money(facts.cashEnd) + '.' : 'No bill survives for ' + year + '.',
    sub: show ? stamp(show) : 'From the year’s books.' };
}

function yearRow(g: Save, year: number, weeks: WeekReport[], facts: YearFacts | undefined) {
  const shows = weeks.flatMap(r => r.nights.map(night => ({ week: r.week, night, date: nightDate(r.week, night.day as Weekday) })));
  const belt = g.world.promotion?.title;
  const bouts: Bout[] = shows.flatMap(s => s.night.matches.map(m => ({ ...s, m,
    belt: !!m.winner && (!!m.belt?.holder && m.belt.from !== m.belt.to || !!belt?.lineage.some(t => t.won === s.week && (t.day ?? 'Sat') === s.night.day && t.holder === m.winnerId)) })));
  const label = yearName(year);
  const c = facts?.classic?.main ?? bouts.find(b => b.night.kind === 'tentpole' && b.m.slot === 'main')?.m;
  const biggest = first(shows, s => s.night.attendance);
  const head = c ? result(c) : biggest ? atHall(biggest.night) + ', ' + dateShort(biggest.date) + ' · ' + count(biggest.night.attendance) : 'No Classic on file';
  const review = g.reviews?.find(r => r.year === year);
  const title = review?.title ?? (year === seasonOfWeek(g.world.week) && belt ? { holder: belt.holder ? nameIn(g.world, belt.holder) : null } : undefined);
  const notices = weeks.flatMap(r => r.rosterEvents ?? []);
  const names = (inward: boolean) => [...new Set(notices.flatMap(x => {
    const name = nameIn(g.world, x.id);
    return ['hire', 'returned'].includes(x.kind) === inward && name !== x.id ? [name] : [];
  }))];
  const end = facts?.cashEnd ?? weeks.at(-1)!.cashAfter;
  const profit = review?.profit ?? end - (facts?.cashStart ?? weeks[0]!.cashBefore);
  const gate = facts?.gate ?? shows.reduce((s, x) => s + x.night.gate, 0);
  const paid = shows.reduce((s, x) => s + x.night.attendance, 0);
  const best = facts?.best ?? first(bouts.filter(b => b.m.official !== null), rating)?.m;
  return { label, shows, bouts, paid, gate, profit, end, hasClassic: !!c, head, champion: title ? title.holder ?? 'Vacant' : '—',
    settled: facts?.blowoffs ?? weeks.reduce((n, r) => n + r.feudsEnded.filter(f => f.how === 'blowoff').length, 0),
    best: best?.official != null ? result(best) + ' · ' + stars(best.official) : '', arrived: names(true), left: names(false) };
}

export function farewell(g: Save) {
  const folded = g.world.status === 'folded' || !g.world.promotion;
  const all = [...(g.reviews ?? []), ...(g.year ? [g.year] : [])];
  const years = [...new Set([...all.map(y => y.year), ...g.reports.map(r => seasonOfWeek(r.week))])].sort((a,b) => a-b);
  const rows = years.map(y => yearRow(g, y, g.reports.filter(r => seasonOfWeek(r.week) === y), all.find(r => r.year === y)));
  const shows = rows.flatMap(r => r.shows), bouts = rows.flatMap(r => r.bouts);
  const people = cast(bouts);
  const last = shows.at(-1), biggest = first(shows, s => s.night.attendance);
  const best = first(bouts.filter(b => b.m.official !== null), rating);
  const t = g.world.promotion?.title, champion = t?.holder ? nameIn(g.world, t.holder) : null;
  const champ = people.find(p => p.id === t?.holder), crown = bouts.filter(b => b.belt && b.m.winnerId === t?.holder).at(-1);
  const top = people[0];
  const rise = first(people.flatMap(p => {
    const opening = g.openings?.files[p.id];
    const peaks = Object.values(g.stars?.seasons ?? {}).flatMap(s => s[p.id] ? [s[p.id]!] : []);
    const start = opening?.star ?? peaks[0]?.sp;
    const peak = first(peaks.filter(x => !opening || x.week >= opening.week), x => x.sp);
    return start != null && peak && peak.sp > start ? [{ p, start, peak, initial: opening?.week ?? peaks[0]!.week }] : [];
  }), x => x.peak.sp - x.start);
  const tickets = rows.reduce((s, r) => s + r.paid, 0);
  const full = shows.filter(s => s.night.attendance === s.night.capacity && s.night.capacity > 0).length;
  const settled = rows.reduce((s, r) => s + r.settled, 0);
  const week = g.reports.at(-1)?.week ?? g.world.week;
  const span = folded ? 'January 1952–' + MONTH_NAMES[nightDate(week, 'Sat').getUTCMonth()] + ' ' + yearName(seasonOfWeek(week)) : '1952–1959';
  const opening = g.reports[0]?.cashBefore ?? all[0]?.cashStart;
  const end = rows.at(-1)?.end ?? g.world.promotion?.cash;
  const record = champ && times(champ.wins, 'win') + ' in ' + count(champ.matches);
  const lost = g.reports.filter(r => r.cashAfter < r.cashBefore).length;
  const prices = new Map<number, number>();
  for (const s of shows) {
    const { attendance, gate } = s.night;
    if (attendance) prices.set(gate / attendance, (prices.get(gate / attendance) ?? 0) + 1);
  }
  const common = first([...prices], p => p[1]);
  const costly = common && common[1] > shows.length / 2 ? 'Tickets were ' + price(common[0]) + ' most nights. ' : '';
  const home = shows.filter(s => s.night.townId === g.world.towns[0]?.id);
  const seats = home[0]?.night.capacity;
  const attendance = home.reduce((sum, s) => sum + s.night.attendance, 0);
  const occupancy = seats && home.every(s => s.night.capacity === seats) ? atHall(home[0]!.night) + ' seats ' + count(seats) + ' and averaged ' + count(Math.round(attendance / home.length)) + '. ' : '';
  const loss = costly + occupancy + (lost === g.reports.length ? (lost === 1 ? 'The office lost money.' : 'The office lost money every week.') : 'The office lost money in ' + lost + ' of ' + times(g.reports.length, 'week') + '.'), opened = opening !== undefined ? ' It opened with ' + money(opening) + '.' : '';
  const fine = bouts.filter(b => rating(b) >= 4.25).length;
  const good = fine ? count(fine) + (fine === 1 ? ' match' : ' matches') + ' of 4¼ stars or better on the official card.' : best ? result(best.m) + ' in ' + best.night.town + '. ' + stars(rating(best)) + ' on the official card.' : biggest ? count(biggest.night.attendance) + ' came to ' + atHall(biggest.night) + ' on ' + stamp(biggest) + '.' : '';
  const promotions = g.world.promotion;
  const staff = promotions?.staff.booker.id;
  const booker = staff && g.world.characters[staff]?.name;
  const announce = g.log?.find(x => x.answers.owner?.commission)?.answers.owner?.commission;
  const words = folded && costly && common && common[0] > 25 ? 'You charged ' + price(common[0]) + ' most nights. I’d have tried a quarter less.' + (best ? ' Give me ' + best.m.a + ' and ' + best.m.b + ' again at that price.' : '')
    : announce && champion ? 'You told me to put up the ' + announce.name + '. Now you tell ' + champion + ' we want it back.'
    : g.drafted?.mine && top ? 'You picked the opening roster. I’d take ' + top.name + ' next time. I got ' + times(top.nights, 'night') + ' out of that one.'
    : g.log?.[0]?.answers.owner?.ticketPrice && top ? 'You opened at ' + price(g.log[0].answers.owner.ticketPrice) + '. I’d book ' + top.name + ' again tomorrow. Get me the hall.'
    : top ? 'You gave me ' + times(shows.length, 'show') + '. I’d book ' + top.name + ' again tomorrow. Get me the hall.' : 'You kept the office open ' + times(week, 'week') + '.';
  const names = new Map(people.map(p => [p.id, p.name]));
  const c = studyCareer(shows, bouts, people, { world: g.world, folded, classic: promotionProfile(g.world.promotion).tentpoleName.replace(/^the /i, ''), nameOf: id => names.get(id) ?? nameIn(g.world, id) });
  const used = freshWall(), wall: Frame[] = [];
  rows.forEach((r, i) => {
    const pick = yearPicture(c, r.bouts, used);
    wall.push(pick ? { year: r.label, show: pick.bout, ...pick } : house(r.label, r.shows, all.find(x => x.year === years[i]), wall.at(-1)?.kind));
  });
  const poorest = first(g.reports.filter(r => r.week > 1), r => -r.cashAfter), gates = first(rows.filter(r => r.shows.length > 40), r => r.gate);
  const swings = g.reports.map(r => r.cashAfter - r.cashBefore);
  const { lead, side } = frontPage(stories(c, { opening, end, tickets, weeks: g.reports.length,
    ...(poorest ? { low: { cash: poorest.cashAfter, date: nightDate(poorest.week, 'Sat') } } : {}), ...(gates ? { bestYear: { label: gates.label, gate: gates.gate } } : {}),
    best: Math.max(...swings), worst: Math.min(...swings) }));
  const start = new Set(c.bouts.filter(b => b.week === shows[0]?.week).flatMap(b => b.m.ids!));
  const stayed = c.bouts.length ? [...new Set(c.bouts.filter(b => b.week === last?.week).flatMap(b => b.m.ids!))].filter(id => start.has(id)).map(id => names.get(id)!) : [];
  return { folded, rows, wall, people, shows, last, biggest, best, champion, champ, crown, record, rise, tickets, full, settled, lead, side, stayed,
    bylines: bylines(c, people.slice(0, 6)), fewest: fewest(people), week, span, opening, end, loss, opened, good, booker, staff, words,
    headline: lead?.head ?? 'The last accounts for ' + span };
}
export type Farewell = ReturnType<typeof farewell>;
