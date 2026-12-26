/** The last edition is set from the same bills that survive packing, never a second simulation. */
import type { Weekday } from '@payoff/engine';
import { venueOf } from './bill';
import { dateFull, dateShort, nightDate, yearName, MONTH_NAMES } from './civil';
import { seasonOfWeek } from './records';
import { nameIn, type MatchLine, type NightLine, type WeekReport } from './report';
import type { Save } from './save';
import { quarterStars, price } from './screens/formatters';
import type { YearFacts } from './year';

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
export interface Frame { year: string; kind: string; text: string; sub: string; bout?: Bout; show?: Show }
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

export function byline(p: Player, place: number) {
  const rival = first([...p.rivals], x => x[1]);
  const w = count(p.wins), main = count(p.mains);
  const start = dateShort(p.first.date), end = dateShort(p.last.date);
  if (!p.wins) return p.matches === 1 ? result(p.first.m) + ' on ' + start + '.' : 'Came back ' + times(p.matches - 1, 'time') + '. Still looking for a win.';
  if (p.titles.length > 1 && place === 0) return 'Won the belt ' + times(p.titles.length, 'time') + '. First in ' + p.titles[0]!.getUTCFullYear() + ', last in ' + p.titles.at(-1)!.getUTCFullYear() + '.';
  if (place === 1 && rival) return 'Won ' + w + '. Met ' + rival[0] + ' ' + times(rival[1], 'time') + ' alone.';
  if (place === 2 && p.mains) return 'From ' + p.first.night.town + ' to ' + p.last.night.town + ', ' + times(p.mains, 'main event') + '.';
  if (place === 3) return 'Started on ' + start + ' against ' + (p.first.m.a === p.name ? p.first.m.b : p.first.m.a) + '. ' + (p.mains ? 'Won ' + w + ' in all.' : 'Never got top billing.');
  if (place === 5 && p.matches > 1) return 'Last time out, ' + end + ' in ' + p.last.night.town + '. ' + result(p.last.m) + '.';
  if (p.titles.length) return 'Won ' + w + '. One of them was for the belt on ' + dateFull(p.titles[0]!) + '.';
  if (!p.mains) return 'Won ' + w + ' and never got a main event.';
  if (p.wins === p.matches) return 'Won all ' + w + '. Nobody got even.';
  if (rival && rival[1] > 1 && place % 3 === 0) return 'Met ' + rival[0] + ' ' + times(rival[1], 'time') + '. That was just one opponent.';
  if (p.best.m.official && place % 3 === 1) return 'Best night by the official stars, ' + stars(p.best.m.official) + ' in ' + p.best.night.town + '. ' + result(p.best.m) + '.';
  if (p.first.m.winner === p.name && p.last.m.winner === p.name && p.matches > 1) return 'Won the first one on ' + start + ' and the last on ' + end + '.';
  if (p.mains > p.matches / 2) return 'Went on last more often than not. ' + main + ' main events.';
  return place % 2 ? 'Won ' + w + '. Went on last ' + times(p.mains, 'time') + '.' : 'Began in ' + p.first.night.town + '. Got ' + times(p.mains, 'main event') + ' and ' + w + ' wins.';
}

/** Take a curiosity before the annual bill or the title. Count both people pictured, even when only
 * one makes the headline. If the cast runs out, hang the house instead of breaking either limit. */
function photograph(year: string, bouts: Bout[], shows: Show[], facts: YearFacts | undefined, wall: Frame[], used: Map<string, number>): Frame {
  const previous = wall.at(-1)?.kind;
  const biggest = first(shows, x => x.night.attendance);
  const best = first(bouts.filter(b => b.m.official !== null), rating);
  const classic = bouts.find(b => b.night.kind === 'tentpole' && b.m.slot === 'main');
  const belt = bouts.filter(b => b.belt).at(-1);
  const candidates: Frame[] = [];
  const add = (kind: string, bout: Bout, text: string, sub: string) => {
    if (kind !== previous && keys(bout.m).every(id => (used.get(id) ?? 0) < 3)) candidates.push({ year, kind, bout, show: bout, text, sub });
  };
  if (belt && belt.night === biggest?.night) add('belt', belt, belt.m.winner + ' took the belt.', count(belt.night.attendance) + ' paid, the year’s biggest house.');
  if (best) {
    const { m, night: n } = best, score = stars(m.official!);
    if (m.finish === 'draw') add('draw', best, m.a + ' and ' + m.b + ' drew.', score + ' in ' + n.town + ' on ' + dateShort(best.date) + ', as high as it got that year.');
    if (m.upset && m.winner) add('upset', best, result(m) + '.', 'An upset in ' + n.town + ' on ' + dateShort(best.date) + ' and the year’s top mark, ' + score + '.');
    if (m.finish === 'dq' && m.winner) {
      const out = m.winner === m.a ? m.b : m.a;
      add('dq', best, out + ' got thrown out in ' + n.town + '.', m.winner + ' got the decision and the pair got ' + score + '.');
    }
    if (n.attendance * 2 < n.capacity) add('thin', best, score + ' in ' + n.town + ' with ' + count(n.capacity - n.attendance) + ' empty seats.', result(m) + ' on ' + dateShort(best.date) + '.');
    if (m.slot !== 'main' && n.matches.some(x => x.slot === 'main' && x.official !== null)) add('early', best, result(m) + '.', 'The main event couldn’t better that ' + score + ' in ' + n.town + ' on ' + dateShort(best.date) + '.');
  }
  if (classic) {
    const prior = wall.at(-1)?.bout?.m;
    const loser = classic.m.winner && (classic.m.winner === classic.m.a ? classic.m.b : classic.m.a);
    const sub = loser && prior && prior.winner && prior.winner !== loser && [prior.a, prior.b].includes(loser)
      ? loser + ' lost the one in the last picture, too.' : count(classic.night.attendance) + ' paid to see ' + (classic.m.winner ?? classic.m.a) + ' on ' + dateShort(classic.date) + '.';
    add('classic', classic, result(classic.m) + ' at the Classic.', sub);
  }
  if (belt) add('belt', belt, belt.m.winner + ' took the belt in ' + belt.night.town + '.', result(belt.m) + ' on ' + dateShort(belt.date) + '.');
  if (best) add('best', best, result(best.m) + '.', 'Top of the book in ' + year + '. ' + stars(best.m.official!) + ' in ' + best.night.town + '.');
  if (!candidates.length) {
    for (const b of bouts) {
      if (b.m.blowoff) add('settled', b, result(b.m) + '.', 'They settled it in ' + b.night.town + ' on ' + dateShort(b.date) + '.');
      if (b.m.slot === 'main') add('main', b, result(b.m) + '.', 'On last in ' + b.night.town + ' before ' + count(b.night.attendance) + ' people.');
      if (candidates.length) break;
    }
  }
  const pick = candidates[0];
  if (pick?.bout) {
    for (const id of keys(pick.bout.m)) used.set(id, (used.get(id) ?? 0) + 1);
    return pick;
  }
  const show = previous === 'house' ? shows.at(-1) : biggest;
  const house = show?.night ?? facts?.crowd;
  return { year, kind: previous === 'house' ? 'last' : 'house', show,
    text: house ? count(house.attendance) + ' paid in ' + house.town + '.' : facts ? 'The books closed at ' + money(facts.cashEnd) + '.' : 'No bill survives for ' + year + '.',
    sub: show ? stamp(show) : 'From the year’s books.' };
}

function yearRow(g: Save, year: number, weeks: WeekReport[], facts: YearFacts | undefined, wall: Frame[], used: Map<string, number>) {
  const shows = weeks.flatMap(r => r.nights.map(night => ({ week: r.week, night, date: nightDate(r.week, night.day as Weekday) })));
  const belt = g.world.promotion?.title;
  const bouts: Bout[] = shows.flatMap(s => s.night.matches.map(m => ({ ...s, m,
    belt: !!m.winner && (!!m.belt?.holder && m.belt.from !== m.belt.to || !!belt?.lineage.some(t => t.won === s.week && (t.day ?? 'Sat') === s.night.day && t.holder === m.winnerId)) })));
  const label = yearName(year);
  wall.push(photograph(label, bouts, shows, facts, wall, used));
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

/** A rivalry can reopen. Count bills only up to each recorded ending, then start again.
 * The record is measured in meetings, never an inferred date of declaration. */
function longest(reports: WeekReport[]) {
  const key = (a: string, b: string) => JSON.stringify([a, b].sort());
  const running = new Map<string, Bout[]>();
  let record: Bout[] = [];
  for (const r of reports) {
    for (const night of r.nights) for (const m of night.matches) {
      const k = key(m.a, m.b), group = running.get(k) ?? [];
      group.push({ week: r.week, night, date: nightDate(r.week, night.day as Weekday), m, belt: false });
      running.set(k, group);
    }
    for (const f of r.feudsEnded) {
      const k = key(f.a, f.b), group = running.get(k);
      if (group && group.length > record.length) record = group;
      running.delete(k);
    }
  }
  return record;
}

export function farewell(g: Save) {
  const folded = g.world.status === 'folded' || !g.world.promotion;
  const all = [...(g.reviews ?? []), ...(g.year ? [g.year] : [])];
  const wall: Frame[] = [], used = new Map<string, number>();
  const years = [...new Set([...all.map(y => y.year), ...g.reports.map(r => seasonOfWeek(r.week))])].sort((a,b) => a-b);
  const rows = years.map(y => yearRow(g, y, g.reports.filter(r => seasonOfWeek(r.week) === y), all.find(r => r.year === y), wall, used));
  const shows = rows.flatMap(r => r.shows), bouts = rows.flatMap(r => r.bouts);
  const people = cast(bouts), feud = longest(g.reports);
  const last = shows.at(-1), biggest = first(shows, s => s.night.attendance);
  const best = first(bouts.filter(b => b.m.official !== null), rating);
  const t = g.world.promotion?.title, champion = t?.holder ? nameIn(g.world, t.holder) : null;
  const champ = people.find(p => p.id === t?.holder), crown = bouts.filter(b => b.belt && b.m.winnerId === t?.holder).at(-1);
  const top = people[0], winner = first(people, p => p.wins);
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
  const loss = costly + occupancy + (lost === g.reports.length ? 'The office lost money every week.' : 'The office lost money in ' + lost + ' of ' + times(g.reports.length, 'week') + '.')
    + (opening !== undefined ? ' It opened with ' + money(opening) + '.' : '');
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
  const leads = folded ? [
    count(tickets) + ' paid. It wasn’t enough',
    biggest && count(biggest.night.attendance) + ' on ' + dateShort(biggest.date) + '. The doors are shut',
    champion && champion + ' takes the belt home',
    top && top.name + ' is looking for work after ' + times(top.nights, 'night'),
    times(lost, 'losing week') + ' and the office closes',
  ] : [
    champ && champion + ' leaves with the belt and ' + record,
    top && top.name + ' worked ' + count(top.nights) + ' of the ' + times(shows.length, 'show'),
    winner && winner.name + ' won ' + count(winner.wins) + '. Nobody won more',
    best && (best.m.winner ?? best.m.a) + ' got ' + stars(rating(best)) + ' in ' + best.night.town,
    count(tickets) + ' tickets later, the box office shuts',
    full && 'They put up the Sold Out sign ' + times(full, 'time'),
    settled && count(settled) + ' feuds settled by closing time',
    crown && champion + ' keeps the belt won on ' + stamp(crown),
    last && count(last.night.attendance) + ' saw the last show in ' + last.night.town,
    end !== undefined && 'The last count came to ' + money(end),
    feud.length && feud[0]!.m.a + ' and ' + feud[0]!.m.b + ' met ' + times(feud.length, 'time') + ' before the feud ended',
  ];
  const forms = leads.filter((x): x is string => !!x);
  const headline = forms[Math.abs(g.world.identity.seed) % forms.length] ?? 'The last accounts for ' + span;
  return { folded, rows, wall, people, shows, last, biggest, best, champion, champ, crown, record, feud, rise, tickets, full, settled,
    week, span, opening, end, loss, good, booker, staff, words, headline };
}
export type Farewell = ReturnType<typeof farewell>;
