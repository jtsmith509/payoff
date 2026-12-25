/** The printed week. Every line and picture refers to the night actually played. */
import type { Constants } from '@payoff/constants';
import { h, type Child } from '../dom';
import { business, boutGroups, newsBout, weeklyLine, storyNight } from '../courier';
import { bigNews, type NewsLine } from '../big-news';
import { tellsNews, type Told } from '../paper-choice';
import { peopleIn } from '../paper-tell';
import { paperPicks, type PaperPick } from '../recap-notes';
import { againstForecast, heatNote, powerNote, rangeText, weekVerdict, type BoutRead } from '../expected';
import type { WeekReport, NightLine, MatchLine } from '../report';
import type { Difficulty } from '../save';
import { signedDollars } from '../week-money';
import type { Weekday } from '@payoff/engine';
import { pairKey } from '../plans';
import { dayName, dateLong, nightDate, nightLabel } from '../civil';
import { venueState } from '../art';
import type { RingShot, StillNight } from '../ring-still';
import { paidChange, visitName, type RoadVisit } from '../towns';
import { SLOT_TITLES, starText, price } from './formatters';

interface Paper {
  level: Difficulty;
  constants: Constants;
  /** The share of a printed range this level shows (I500). */
  narrow: number;
  /** What the booker says made a match go the way it did, if the night gave a reason. */
  why(m: MatchLine, night: NightLine): string | null;
  history: readonly WeekReport[];
  mast: Child;
  again: Child;
  headline: string;
  /** The week in the paper's words, a paragraph each. */
  story: readonly string[];
  /** The story it ran, if it ran one (I522). */
  told?: Told;
  town?: string;
  featuredBout(n: NightLine): { m: MatchLine; stole: boolean } | null;
  idByName(name: string): string | undefined | null;
  classicShort(): string;
  still(a: string, b: string, top: string, shot: RingShot, night: StillNight): HTMLElement;
  lead: Child;
  /** What the week's broadcast did, right under the lead. */
  air: Child;
  calls: Child;
  money: Child;
  news: Child;
  extra: Child;
  name(id: string): string;
  face(id: string): HTMLElement;
  street(n: NightLine): HTMLElement | null;
  action(p: PaperPick, id: string): HTMLElement | null;
  file(id: string, back: string): void;
  bout(m: MatchLine, night: NightLine, id: string, label: string): Child;
  show(n: NightLine): void;
  nightSaid(r: WeekReport, n: NightLine): string | null;
  visitPrice(r: WeekReport, n: NightLine): number;
  /** To the Books' Circuit returns, open at every town of this week's road (I474); null once the week isn't the latest. */
  compare: (() => void) | null;
  lastVisit(town: string, week: number): RoadVisit<WeekReport, NightLine> | null;
  visitLine(prev: RoadVisit<WeekReport, NightLine>): string;
  soldOutNight(n: NightLine): boolean;
  promos(nights: NightLine[]): string[];
  /** To a line's own story: the wrestler's file, or the station's letter. */
  newsLink(x: NewsLine, id: string): HTMLElement | null;
}

/** The match on the cover, with its finish and what the night adds: the paper draws it, and so does Home's Courier tile (I491). */
export function coverShot(r: WeekReport, p: Pick<Paper, 'told' | 'town' | 'featuredBout' | 'idByName'>) {
  const big = r.nights.find(n => n.kind !== 'loop');
  const loop = r.nights.filter(n => n.kind === 'loop');
  // The photograph shows the match the headline is about, even one below the main event (I490).
  const news = newsBout(r), who = p.told ? peopleIn(p.told.v) : [];
  // A story says which night it's about, and its people were in one of that night's matches.
  const told = r.nights[p.told?.at ?? -1], theirs = told?.matches.findLast(m => who.length && who.slice(0, 2).every(x => x === m.a || x === m.b));
  const n = news?.n ?? told ?? big ?? loop.find(n => n.town === p.town) ?? storyNight(loop) ?? loop[0];
  if (!n) return null;
  const feature = big && !news && !theirs && n === big ? p.featuredBout(n) : null;
  const m = news?.m ?? theirs ?? feature?.m ?? n.matches.at(-1);
  if (!m) return null;
  const [a, b] = m.ids ?? [p.idByName(m.a), p.idByName(m.b)];
  if (!a || !b) return null;
  const top = m.winnerId ?? (m.winner === m.b ? b : a);
  const shot = m.winner === null ? 'draw' : news?.change ? 'belt' : m.finish === 'dirty' || m.finish === 'dq' || m.finish === 'draw' ? m.finish : 'clean';
  return { n, m, a, b, top, news, stole: !!feature?.stole, shot, night: { cage: m.stip === 'cage', thin: venueState(n.attendance, n.capacity) === 'light' } } as const;
}

function paperPhoto(r: WeekReport, p: Paper): HTMLElement | null {
  const cover = coverShot(r, p);
  if (!cover) return null;
  const { n, m, a, b, top, news, stole, shot, night } = cover;
  const date = nightDate(r.week, n.day as Weekday);
  const caption = stole ? `${m.a} and ${m.b} stole the show on the undercard${m.critic !== null ? ', ' + starText(m.critic) + ' by our critic' : ''}`
    : m.slot !== 'main' ? `${m.a} and ${m.b}${news?.change ? ', the title match,' : ''} on the undercard`
    : `${m.a} and ${m.b}, ${n.kind === 'tentpole' ? p.classicShort() + "'s " : 'the '}main event`;
  return h('figure', { class: 'fp-photo', id: 'fp-photo' },
    p.still(a, b, top, shot, night), p.again,
    h('figcaption', {}, caption + '. ' + (m.broken ? 'Broken finish. ' : '') + (!m.winner && m.finish !== 'draw' ? 'No contest. ' : '') + dayName(date) + ' in ' + n.town + ', ' + dateLong(date) + '.'));
}

const heading = (title: string, key = '') => h('h3', { class: 'ink-rule' }, title, h('span'), key && h('small', {}, key));
const stamp = (m: MatchLine) => m.broken ? 'Broken finish' : !m.winner && m.finish !== 'draw' ? 'No contest'
  : m.finish === 'draw' ? 'Draw' : m.finish === 'dq' ? 'By DQ' : m.finish === 'dirty' ? 'Dirty win' : 'Won';

/** One card's matches, main event first, each with its link and how it did against its forecast (I500). */
function rowsOf(r: WeekReport, paper: Paper, group: NightLine[]) {
  return boutGroups(group).reverse().map((bout, i) => {
    const { n, m } = bout.runs[0]!;
    const linkId = m.slot === 'main' ? `series-${n.day}` : `series-${n.day}-${i + 1}`;
    const f = paper.level === 'hard' || !m.id ? undefined : r.forecast?.bouts?.[m.id];
    // A forecast belongs to the pair that was booked: a late change isn't set against it.
    const same = f?.pair && [...f.pair].sort().join('|') === [m.a, m.b].sort().join('|');
    const stars = same ? againstForecast(f, bout.runs.flatMap(x => x.m.critic ?? []), paper.narrow) : null;
    return { ...bout, linkId, read: stars && { ...stars, label: `${m.a} vs ${m.b}`, linkId } };
  });
}
type PaperRow = ReturnType<typeof rowsOf>[number];

/** The expected stretch of five stars, and where the critic put the match. */
function expectedLine(read: BoutRead) {
  const at = (stars: number) => `${stars * 20}%`;
  return h('div', { class: `ink-expected ${read.landed}` },
    h('span', { class: 'ink-stretch', 'aria-hidden': 'true', style: `--lo:${at(read.low)};--hi:${at(read.high)};--got:${at(read.got)}` }),
    h('span', {}, `Expected ${rangeText(read)}`, read.landed === 'in' ? null : h('b', {}, read.landed === 'above' ? ' · beat it' : ' · fell short')));
}

function verdict(rows: PaperRow[]) {
  const v = weekVerdict(rows.flatMap(x => x.read ?? []));
  const link = (x: BoutRead & { linkId: string }, id: string) => h('button', { class: 'link', id, onclick: () => {
    const card = document.getElementById(x.linkId);
    card?.closest('.fp-bout')?.scrollIntoView({ block: 'center' }); card?.focus({ preventScroll: true });
  } }, x.label);
  return v && h('p', { class: 'fp-verdict', id: 'fp-verdict' }, h('b', {}, v.line),
    v.best && [' ', link(v.best, 'fp-best'), ` beat its forecast${v.above > 1 ? ' by the most' : ''}: ${v.best.got}★, expected ${rangeText(v.best)}.`],
    v.worst && [' ', link(v.worst, 'fp-worst'), ` fell ${v.below > 1 ? 'furthest ' : ''}short: ${v.worst.got}★, expected ${rangeText(v.worst)}.`]);
}

function matches(r: WeekReport, paper: Paper, group: NightLine[], bouts: PaperRow[]) {
  const first = group[0]!, road = first.kind === 'loop';
  return h('section', { class: road ? 'fp-road' : 'fp-saturday' },
    h('h4', { class: 'fp-card-title' }, road ? 'On the road' : nightLabel(r.week, first.day as Weekday) + ' · ' + first.town),
    !bouts.length ? 'No matches' : h('div', { class: 'ink-grid' }, bouts.map(({ runs, decision, critic, linkId, read: stars }) => {
      const { n, m } = runs[0]!;
      const where = runs.length < group.length ? runs.map(x => x.n.town).join(', ') : '';
      const slot = ['main', 'semi', 'opener'].includes(m.slot) ? SLOT_TITLES[m.slot] : `Bout ${n.matches.indexOf(m) + 1}`;
      const read = runs.find(x => x.m.weekly)?.m;
      const hidden = paper.level === 'hard';
      const onCall = read?.ids && r.call?.heatPair === [...read.ids].sort().join('|');
      const heat = !hidden && read?.weekly?.heat;
      const reached = heat && r.forecast?.after && read.ids ? heatNote(r.forecast.after[pairKey(...read.ids)], heat[1]) : null;
      const weekly = hidden || (onCall && read.weekly?.ended) ? read?.weekly?.note : weeklyLine(read?.weekly, paper.level, reached);
      const why = paper.why(m, n);
      const same = runs.every(x => x.m.winner === m.winner && x.m.finish === m.finish && x.m.broken === m.broken);
      const winner = same && m.winner ? m.winner : null;
      const mine = r.decisions?.some(x => x.kind === 'call' && x.bout && x.bout === m.id);
      const faces = m.ids?.map((id, j) => h('span', { class: winner && winner !== (j ? m.b : m.a) ? 'ink-loser' : '' }, paper.face(id)));
      const label = m.a + ' vs ' + m.b;
      return h('div', { class: 'fp-bout' },
        h('div', { class: 'ink-photo', 'aria-hidden': 'true' }, faces,
          h('span', { class: 'fp-slot' }, slot, where ? ' · ' + where : ''),
          h('b', { class: 'ink-stamp' + (winner && winner === m.b ? ' ink-right' : '') }, same ? stamp(m) : 'Split results')),
        h('div', { class: 'fp-pair' }, m.id ? paper.bout(m, n, linkId, label) : label),
        h('div', { class: 'fp-result' }, decision),
        h('div', { class: 'fp-grade' }, critic),
        stars ? expectedLine(stars) : null,
        why ? h('div', { class: 'ink-why' }, why) : null,
        heat ? h('div', { class: 'ink-heat', 'aria-hidden': 'true', style: `--before:${Math.min(100, heat[0] * 35)}%;--now:${Math.min(100, heat[1] * 35)}%` }) : null,
        mine ? h('b', { class: 'ink-mine' }, 'Your call') : null,
        weekly ? h('div', { class: 'fp-weekly' }, read?.weekly?.otherTowns?.length
          ? h('details', {}, h('summary', {}, weekly), read.weekly.otherTowns.map(line => h('div', {}, line)))
          : weekly) : null);
    })), paper.promos(group).map(line => h('p', { class: 'note' }, line)));
}

function hall(r: WeekReport, n: NightLine, paper: Paper) {
  const fill = n.capacity ? Math.round(100 * n.attendance / n.capacity) : 0;
  const { visitPrice, soldOutNight, nightSaid, lastVisit, visitLine } = paper;
  const said = nightSaid(r, n);
  const date = nightDate(r.week, n.day as Weekday);
  const when = nightLabel(r.week, n.day as Weekday);
  const paid = `${n.attendance.toLocaleString('en-US')} of ${n.capacity.toLocaleString('en-US')}`;
  const prev = n.kind === 'loop' ? lastVisit(n.town, r.week) : null;
  const button = h('button', { class: 'link night-link', id: `fp-night-${n.day}`, 'aria-label': `Open ${dayName(date)}’s card in ${n.town}`,
    'aria-describedby': `fp-house-${n.day}`, onclick: () => paper.show(n) },
    h('b', {}, `${when} · ${n.town} ›`),
    h('span', { class: 'num', id: `fp-house-${n.day}` }, `${paid}${soldOutNight(n) ? ' · sold out' : ''}${n.attendance ? ' · ' + price(visitPrice(r, n)) : ''}`,
      prev ? h('span', { class: 'last-house' }, ` · ${paidChange(n.attendance, prev.n.attendance, paper.level)} since ${prev.since ? 'the ' : ''}${visitName(prev)}`) : null),
    prev ? h('span', { class: 'note last-house' }, visitLine(prev)) : null);
  const main = n.matches.find(m => m.slot === 'main');
  button.prepend(h('span', { class: 'hall-fill', style: `--fill:${fill}%`, 'aria-hidden': 'true' },
    paper.street(n), h('span', { class: 'hall-mono' }, paper.street(n)), h('b', {}, fill + '%')));
  button.append(h('span', { class: 'hall-bottom' }, main ? 'Main event ' + starText(main.critic) : '',
    n.money ? h('b', { class: n.money.net < 0 ? 'bad' : 'good' }, signedDollars(n.money.net)) : null));
  return h('div', { class: 'ink-hall' }, button,
    said ? h('p', { class: 'night-said', id: `fp-said-${n.day}` }, said) : null);
}

function findings(r: WeekReport, paper: Paper) {
  const { up, down } = paperPicks(r, paper.history, paper.level === 'hard', paper.constants);
  const group = (title: string, side: string, rows: PaperPick[]) => !rows.length ? null :
    h('section', { class: 'ink-' + side }, heading(title), rows.map((x, i) => {
      const id = 'ink-' + side + '-' + i;
      return h('div', { class: 'ink-pick' },
        h('span', { class: 'ink-thumb', 'aria-hidden': 'true' }, x.match?.ids ? x.match.ids.map(paper.face) : paper.street(x.night)),
        h('div', {}, h('strong', x.lost ? { class: 'lost' } : {}, x.fact), x.reason && h('div', { class: 'ink-reason' }, x.reason)),
        paper.action(x, id));
    }));
  return !up.length && !down.length ? null : h('div', { class: 'ink-findings' },
    h('p', { class: 'ink-key', id: 'ink-key' }, 'What moved a rating or a crowd the most, up or down.'),
    group('What worked', 'up', up), group('What didn’t', 'down', down));
}

function movers(r: WeekReport, p: Paper) {
  const { causes, power, moved } = r.forecast ?? {};
  const people = Object.entries(causes?.power ?? {}).map(([id, [a, b]]) => ({ id, a, b, change: b - a, note: p.level === 'hard' ? null : powerNote(power?.[id], moved?.[id]) }))
    .sort((x, y) => Math.abs(y.change) - Math.abs(x.change)).slice(0, 6);
  return !people.length ? null : h('section', {}, heading('Who’s moving', 'Drawing Power this week'),
    h('div', { class: 'ink-movers' }, people.map(({ id, a, b, change, note }) => {
      const back = 'ink-mover-' + id, name = p.name(id);
      return h('button', { id: back, class: 'ink-mover', 'aria-label': name + ', Drawing Power ' + a + ' to ' + b + (note ? ', ' + note : ''), onclick: () => p.file(id, back) },
        p.face(id), h('span', {}, name), h('b', { class: change < 0 ? 'bad' : 'good' }, change < 0 ? '▼ ' : '▲ ', Math.abs(change)), note && h('small', {}, note));
    })));
}

/** Who left, a show called off, a program dropped (I501): beside the lead, never in place of it, so the picture still fits the headline. What the story has told isn't said again (I522). */
function alsoNews(r: WeekReport, p: Paper) {
  const lines = bigNews(r, p.name).filter(x => !tellsNews(p.told, { ...(x.id ? { who: p.name(x.id) } : {}), ...(x.letter ? { letter: x.letter } : {}) }));
  return !lines.length ? null : h('section', { class: 'ink-also', id: 'fp-also' }, heading('Also in the news'), lines.map((x, i) =>
    h('div', { class: 'ink-pick' + (x.id ? '' : ' no-face') },
      x.id ? h('span', { class: 'ink-thumb', 'aria-hidden': 'true' }, p.face(x.id)) : null,
      h('div', {}, h('b', { class: 'ink-stamp' }, x.stamp), ' ', h('strong', {}, x.text)), p.newsLink(x, `fp-also-${i}`))));
}

export function illustratedPaper(r: WeekReport, p: Paper) {
  const photograph = paperPhoto(r, p);
  const road = r.nights.filter(n => n.kind === 'loop');
  const cards = [...(road.length ? [road] : []), ...r.nights.filter(n => n.kind !== 'loop').map(n => [n])].map(group => ({ group, rows: rowsOf(r, p, group) }));
  const net = r.cashAfter - r.cashBefore;
  const money = business(r.nights, net).split(' · ');
  return h('article', { class: 'front-page ink-paper', id: 'front-page', 'aria-labelledby': 'results-title' },
    p.mast,
    h('h2', { class: 'fp-banner', id: 'results-title', tabindex: -1 }, p.headline),
    h('div', { class: 'ink-cover' + (photograph ? ' paired' : '') }, photograph,
      h('div', { class: 'ink-story' },
        h('div', { class: 'fp-lead headline', id: 'week-headline' }, p.story.map(x => h('p', {}, x))),
        h('div', { class: 'fp-money' }, h('div', { class: 'num results-money', id: 'results-money' },
          money.map((item, i) => {
            const [figure, label] = item.split(' ');
            return [i ? h('span', { class: 'sr' }, ' · ') : null, h('span', {}, h('b', { class: i === 2 && net < 0 ? 'bad' : '' }, figure), ' ', label)];
          })), p.money), p.lead, verdict(cards.flatMap(x => x.rows)))),
    alsoNews(r, p), p.air, findings(r, p), p.calls, p.news,
    h('div', { class: 'fp-nights', id: 'fp-nights' },
      cards.length ? heading('The matches', 'The critic’s stars') : null, cards.map(({ group, rows }) => matches(r, p, group, rows)),
      cards.length ? heading('Around the circuit', 'Color shows how full each hall was') : null,
      h('div', { class: 'ink-halls' }, r.nights.map(n => hall(r, n, p))),
      p.compare && road.length > 1 ? h('p', { class: 'note' }, h('button', { class: 'link', id: 'fp-compare', onclick: p.compare }, 'Compare the towns in the Books')) : null),
    movers(r, p), p.extra);
}
