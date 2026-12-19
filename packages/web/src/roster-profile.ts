import { calendarWeek } from '@payoff/engine';
import { dateLong, nightDate, saturdayOf, yearName } from './civil';
import { h, type Child } from './dom';
import { changeText, featuredReading, measureName, measures, readingText,
  type Measure, type RecordPoint, type RosterHistory, type RosterReading } from './roster-history';
import type { Difficulty } from './save';

interface Line {
  key: string; label: string; reading: RosterReading;
  from?: RosterReading; month?: number;
}

function table(title: string, level: Difficulty, lines: Line[]): HTMLElement {
  return h('table', { class: 'avg-table num', 'aria-label': title },
    h('thead', {}, h('tr', {}, h('th', { scope: 'col' }, 'Roster'),
      measures.map(k => h('th', { scope: 'col' }, measureName[k])))),
    h('tbody', {}, lines.map(({ key, label, reading, from, month }) =>
      h('tr', { 'data-reading': key, 'data-month': month },
        h('th', { scope: 'row' }, label),
        measures.map(k => h('td', {}, from ? changeText(from, reading, k, level) : readingText(reading, k, level)))))));
}

const current = (r: RosterReading): Line => ({ key: 'current', label: 'Current · ' + r.count, reading: r });
const proposed = (r: RosterReading): Line => ({ key: 'proposed', label: 'Proposed · ' + r.count, reading: r });
const change = (from: RosterReading, reading: RosterReading): Line => ({ key: 'change', label: 'Change', from, reading });
const opening = (history: RosterHistory, start: number): Line => ({
  key: 'first', label: (history.first.week === start ? 'Opening' : 'First record') + ' · ' + history.first.reading.count, reading: history.first.reading,
});

export function reviewAverages(now: RosterReading, next: RosterReading, level: Difficulty): HTMLElement {
  return h('section', { class: 'avg-block' }, h('h3', {}, 'Roster averages'),
    table('Roster averages', level, [current(now), proposed(next), change(now, next)]));
}

export function yearAverages(history: RosterHistory, start: number, date: Date, week: number): HTMLElement | null {
  const close = history.months.find(x => x.week === week);
  if (!close) return null;
  const first = opening(history, start);
  return h('section', { id: 'roster-year', class: 'avg-block' }, h('h3', {}, 'Roster averages'),
    h('p', { class: 'note' }, 'Since ' + dateLong(date)),
    table('Year end', history.level, [
      first, { key: 'close', label: 'December · ' + close.reading.count, reading: close.reading },
      change(first.reading, close.reading),
    ]));
}

/** Each line has its own scale. A missing estimate breaks the line. The dated table carries the figures. */
function trend(points: RecordPoint[], key: Measure, level: Difficulty): HTMLElement {
  const values = points.map(p => p.reading[key]);
  const known = values.filter((v): v is number => v !== null);
  const low = Math.min(...known), high = Math.max(...known);
  const ns = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(ns, 'svg');
  svg.setAttribute('viewBox', '0 0 160 40');
  svg.setAttribute('aria-hidden', 'true');
  let path = '';
  values.forEach((v, i) => {
    if (v === null) return;
    const x = 4 + 152 * i / (values.length - 1);
    const y = high === low ? 20 : 36 - 32 * (v - low) / (high - low);
    path += (values[i - 1] == null ? 'M' : 'L') + x.toFixed(1) + ' ' + y.toFixed(1);
    if (i === values.length - 1 || (values[i - 1] == null && values[i + 1] == null)) {
      const dot = document.createElementNS(ns, 'circle');
      dot.setAttribute('cx', String(x));
      dot.setAttribute('cy', String(y));
      dot.setAttribute('r', '3');
      dot.setAttribute('fill', 'currentColor');
      svg.append(dot);
    }
  });
  const line = document.createElementNS(ns, 'path');
  line.setAttribute('d', path);
  line.setAttribute('fill', 'none');
  line.setAttribute('stroke', 'currentColor');
  line.setAttribute('stroke-width', '2');
  svg.append(line);
  return h('div', {}, h('b', {}, measureName[key]), svg, h('span', { class: 'num' },
    readingText(points[0]!.reading, key, level), ' → ', readingText(points.at(-1)!.reading, key, level)));
}

type Fold = (id: string, summary: string, children: Child[]) => HTMLElement;
function archive(history: RosterHistory, now: Line, first: Line, fold: Fold): HTMLElement {
  const { featured, months, level } = history;
  const through = months.at(-1), n = featured.length;
  const closes = months.filter(x => calendarWeek(x.week).weekOfYear === 52);
  const bill = n === 1 ? 'Last main event' : `Last ${n} main events`;
  return fold('roster-history', 'Roster history and who headlines', [
    h('h3', {}, 'Who headlines'),
    n ? [
      table('Who headlines', level, [now, { key: 'featured', label: bill, reading: featuredReading(history) }]),
      h('ul', { class: 'avg-bill' }, [...featured].reverse().map(x => h('li', {},
        h('span', { class: 'note' }, dateLong(nightDate(x.week, x.day))), h('b', {}, x.a + ' vs ' + x.b)))),
      h('p', { class: 'note' }, 'Each main event counts once, with the Office estimates from that week. A repeat on the same loop counts once.'),
    ] : h('p', { class: 'note' }, 'No main events recorded yet.'),
    h('h3', {}, 'Month by month'),
    through ? [
      h('p', { class: 'note' }, `From the first record through ${dateLong(saturdayOf(through.week))}. Each line has its own scale.`),
      h('div', { class: 'avg-trends' }, measures.map(k => trend([history.first, ...months], k, level))),
      fold('roster-months', 'Monthly figures', [table('Monthly figures', level, [first, ...months.map(x => ({
        key: 'month', month: x.week, label: dateLong(saturdayOf(x.week)), reading: x.reading,
      }))])]),
    ] : h('p', { class: 'note' }, 'The first figures come at the end of the month.'),
    closes.length ? [h('h3', {}, 'Year by year'), table('Year by year', level, [first, ...closes.flatMap(x => [
      { key: 'close', label: yearName(calendarWeek(x.week).year) + ' · ' + x.reading.count, reading: x.reading },
      change(first.reading, x.reading),
    ])])] : null,
    h('p', { class: 'note' }, 'Roster averages count every regular, including anyone away. A visiting headliner counts only in the main event figures. Scouting, development and roster changes can all move the figures.'),
  ]);
}

export function profilePanel(history: RosterHistory, start: number, date: Date, now: RosterReading, next: RosterReading | null, fold: Fold, closed: boolean): HTMLElement {
  const first = opening(history, start);
  const latest = closed ? { key: 'close', label: 'Closing · ' + now.count, reading: now } : current(now);
  return h('section', { class: 'avg-block', id: 'roster-profile' },
    h('div', { class: 'avg-heading' }, h('h3', {}, 'Roster averages'), h('span', { class: 'note' }, 'Office estimates since ' + dateLong(date))),
    table('Roster averages', history.level, [first, latest, change(first.reading, now), ...(next ? [proposed(next)] : [])]),
    archive(history, latest, first, fold));
}
