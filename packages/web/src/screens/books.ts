import { signedDollars } from '../week-money';
import { q4, dollars, price, cents2, countRange, starText, FINISH_WORDS, worded, Cap, countWord, listNames } from './formatters';
import { HOME_PROMOTION, isMaskedRingName, PREMISE_TITLE, type Weekday } from '@payoff/engine';
import { h, type Child } from '../dom';
import { stripLabel } from '../pictures';
import { townIn, type WeekReport } from '../report';
import { dateShort, fromIsoDay, nightDate, nightLabel, yearName } from '../civil';
import { type YearFacts } from '../year';
import { titleOf } from '../title';
import { bestMatches, biggestCrowds, newRecords, peakStars, premiseFeudNote, premiseFeuds, recordSeasons, seasonOfWeek } from '../records';
import { championPhotoSvg } from '../art';
import { bookkeeper } from '../bookkeeper';
import { bigNights, folioDate, fullHouses, nightSlip, stubPage, STUBS, ticketEdge, ticketFacts } from '../books-paper';
import { cashSummary, closedWeek, countLine, currentSection, groupChoices, JUMP_NAMES, LEDGER_PAGE, type LedgerRow as ListRow, ledgerRows, shortName as jumpName } from '../books-ledger';
import { booksComparison, comparisonBlock } from '../then-now';
import type { PayCheck } from '../paper';
import { board as page } from './board-page';
import { afterBell, roadWeek, tourLine, whyChanged } from './circuit-report';
import { comparePeriods } from './compare-periods';

/** Money (in cents) or counts in a few characters for a chart: $13.7k, 3.2k, 950. */
const compact = (n0: number, money: boolean) => { const n = money ? n0 / 100 : n0; const a = Math.abs(n), sign = n < 0 ? '−' : ''; const v = a >= 1000 ? `${(a / 1000).toFixed(a >= 10000 ? 0 : 1)}k` : String(Math.round(a)); return `${sign}${money ? '$' : ''}${v}`; };
/** A week's label for a chart's axis: "Oct wk 1". */
/** A week on a chart's axis: its Monday's date, "Nov. 17" (I202). */
export const trendLabel = (week: number) => dateShort(page.openDate(week));
/** XML-escaped text for an SVG built as a string. */
export const svgText = (t: string) => t.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
/**
 * One measure by week as columns (D125 E5 trend charts): a single series, so no legend (the title names it). Columns at
 * most 24px with a 4px rounded data end, square at a zero baseline (net can go below it); the latest value beside its date;
 * every column titled for hover. The Books table below is the table view. In the ledger (I520) `few` names and values each
 * of its weeks, and `many` is drawn for a whole page.
 */
export function columnChart(id: string, title: string, rows: ReadonlyArray<{ label: string; v: number }>, money: boolean, tone: 'money' | 'crowd' | 'net', sheet?: 'few' | 'many'): HTMLElement {
  const each = sheet === 'few', W = each ? 190 : sheet ? 400 : 300, H = sheet ? 112 : 92, top = 16, bottom = 16, side = 2;
  const max = Math.max(0, ...rows.map((r) => r.v)), min = Math.min(0, ...rows.map((r) => r.v));
  const span = max - min || 1, plot = H - top - bottom;
  const y = (v: number) => top + ((max - v) / span) * plot, zero = y(0);
  const slot = (W - 2 * side) / rows.length, bw = Math.max(3, Math.min(24, slot - 2));
  const bar = (x: number, v: number) => {
    const y1 = y(v), h0 = Math.abs(zero - y1), r = Math.min(4, h0, bw / 2);
    if (h0 < 0.5) return `M${x} ${zero}h${bw}`;
    return v >= 0
      ? `M${x} ${zero}V${y1 + r}Q${x} ${y1} ${x + r} ${y1}H${x + bw - r}Q${x + bw} ${y1} ${x + bw} ${y1 + r}V${zero}Z`
      : `M${x} ${zero}V${y1 - r}Q${x} ${y1} ${x + r} ${y1}H${x + bw - r}Q${x + bw} ${y1} ${x + bw} ${y1 - r}V${zero}Z`;
  };
  const last = rows.at(-1)!;
  const svg = `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${svgText(`${title}: ${rows.map((r) => `${r.label} ${compact(r.v, money)}`).join(', ')}`)}" focusable="false">`
    + (each ? '' : `<text x="0" y="10" class="tc-tick">${svgText(compact(max, money))}</text>`)
    + `<line x1="0" x2="${W}" y1="${zero}" y2="${zero}" class="tc-base"/>`
    + rows.map((r, k) => `<path class="tc-bar${r.v < 0 ? ' neg' : ''}" d="${bar(side + k * slot + (slot - bw) / 2, r.v)}"><title>${svgText(`${r.label}: ${money ? (r.v < 0 ? '−' : '') + dollars(Math.abs(r.v)) : Math.round(r.v).toLocaleString('en-US')}`)}</title></path>`).join('')
    + (each ? rows.map((r, k) => ((x) => `<text x="${x}" y="${y(Math.max(0, r.v)) - 4}" text-anchor="middle" class="tc-value">${svgText(compact(r.v, money))}</text><text x="${x}" y="${H - 3}" text-anchor="middle" class="tc-tick">${svgText(r.label)}</text>`)((side + k * slot + slot / 2).toFixed(1))).join('')
      : `<text x="0" y="${H - 3}" class="tc-tick">${svgText(rows[0]!.label)}</text><text x="${W}" y="${H - 3}" text-anchor="end" class="tc-tick">${svgText(last.label)}: <tspan class="tc-value">${svgText(compact(last.v, money))}</tspan></text>`)
    + '</svg>';
  return h('figure', { class: `trend-chart tone-${tone}`, id }, h('figcaption', { class: 'label' }, title), page.raw(svg, 'tc-svg'));
}
/** Open a week's report at one night, from the Books (D159, flow pass 2); Back returns to that week in the Books. */
export const bookNights = new Map<number, string>();
function openWeekNight(week: number, day: string, back = `books-week-${week}`): void {
  if (page.view === 'books') bookNights.set(week, day);
  page.dialogFor = { kind: 'week', week, night: day, back };
  page.render();
}
/** The Books' long lists (Version 228): each list's sort, for the session. */
const ledgerSort = new Map<string, string>();
/** Each long list's town or station and its Show all, until the Books are reopened (openFile clears them). */
export const ledgerView = new Map<string, { group: string | null; all: boolean }>();
/**
 * A Books long list (Version 228): a Town or Station picker when the list has one, a Sort picker, the rows in that order,
 * the first LEDGER_PAGE of them, a count, and "Show all N". A picker change shows the first 10 again and says the new count;
 * Show all moves focus to the first row it adds. `id` names the controls (`${id}-group`, `${id}-sort`, `${id}-count`,
 * `${id}-more`); the table is `tableId`, else `id`.
 */
export function ledgerList<T extends ListRow>(id: string, rows: readonly T[], o: { tableId?: string; sorts: ReadonlyArray<{ key: string; name: string }>; group?: { label: 'Town' | 'Station'; all: string }; noun: string; head: () => HTMLElement; row: (r: T) => HTMLElement }): HTMLElement {
  const v = ledgerView.get(id) ?? { group: null, all: false };
  const groups = o.group ? groupChoices(rows) : [];
  const group = v.group !== null && groups.includes(v.group) ? v.group : null;
  const kept = ledgerSort.get(id);
  const sort = kept && o.sorts.some((x) => x.key === kept) ? kept : o.sorts[0]!.key;
  const { shown, total } = ledgerRows(rows, { group, sort, all: v.all });
  const tableId = o.tableId ?? id;
  const set = (next: { group?: string | null; sort?: string }, focus: string) => {
    if (next.sort !== undefined) ledgerSort.set(id, next.sort);
    const g = next.group !== undefined ? next.group : group;
    ledgerView.set(id, { group: g, all: false });
    page.focusAfter = focus;
    page.render();
    const now = ledgerRows(rows, { group: g, sort: next.sort ?? sort, all: false });
    page.announce(countLine(now.shown.length, now.total, o.noun));
  };
  const labelled = (key: string, text: string, sel: HTMLElement) => h('label', { class: 'ledger-pick', for: `${id}-${key}` }, h('span', { class: 'label' }, text), sel);
  return h('div', { class: 'ledger-list stack', id: `${id}-list` },
    h('div', { class: 'ledger-tools row', id: `${id}-tools` },
      o.group && groups.length > 1 ? labelled('group', o.group.label, h('select', { id: `${id}-group`, onchange: (e: Event) => { const x = (e.target as HTMLSelectElement).value; set({ group: x === '' ? null : x }, `${id}-group`); } },
        h('option', { value: '', selected: group === null }, o.group.all), groups.map((g) => h('option', { value: g, selected: g === group }, g)))) : null,
      labelled('sort', 'Sort', h('select', { id: `${id}-sort`, onchange: (e: Event) => set({ sort: (e.target as HTMLSelectElement).value }, `${id}-sort`) },
        o.sorts.map((x) => h('option', { value: x.key, selected: x.key === sort }, x.name))))),
    h('div', { class: 'scroll' }, h('table', { id: tableId, class: 'ledger-table' }, o.head(), shown.map((r) => o.row(r)))),
    h('p', { class: 'note', id: `${id}-count` }, countLine(shown.length, total, o.noun)),
    total > shown.length ? h('button', { class: 'link', id: `${id}-more`, onclick: () => {
      ledgerView.set(id, { group, all: true });
      page.render();
      // Focus goes to the first row Show all added: its first button, else its first cell.
      const row = (document.getElementById(tableId) as HTMLTableElement | null)?.rows[LEDGER_PAGE + 1];
      const to = row?.querySelector<HTMLElement>('button') ?? (row ? [...row.cells].find((c) => c.getClientRects().length > 0) : undefined);
      if (to && !to.matches('button')) to.setAttribute('tabindex', '-1');
      to?.focus();
      page.announce(countLine(total, total, o.noun));
    } }, `Show all ${total}`) : null);
}
/**
 * Occupancy by town and week (D125 E5): a sequential heatmap, one hue, fuller is darker, the 2px surface gap between
 * cells; each cell titled with the crowd and the hall. Saturday's shows are a row of their own.
 */
function occupancyGrid(reports: readonly WeekReport[]): HTMLElement | null {
  const towns: string[] = [];
  const cell = new Map<string, { att: number; cap: number; day: string }>();
  const rowOf = (n: WeekReport['nights'][number]) => (n.kind === 'loop' ? n.town : n.kind === 'tentpole' ? `${n.town} · Classic` : `${n.town} · Sat.`);
  for (const r of reports) for (const n of r.nights) {
    if (n.capacity <= 0) continue;
    const row = rowOf(n);
    if (!towns.includes(row)) towns.push(row);
    const k = `${row}|${r.week}`, c0 = cell.get(k) ?? { att: 0, cap: 0, day: n.day };
    cell.set(k, { att: c0.att + n.attendance, cap: c0.cap + n.capacity, day: c0.day });
  }
  if (!towns.length) return null;
  const L = 112, W = 300, gap = 2, cw = Math.max(6, Math.min(24, (W - L) / reports.length - gap)), ch = 16;
  const H = towns.length * (ch + gap) + 14;
  const svg = `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Occupancy by town and week: the table below has every value" focusable="false">`
    + towns.map((t, i) => `<text x="0" y="${i * (ch + gap) + ch - 4}" class="tc-tick">${svgText(t.length > 22 ? `${t.slice(0, 21)}…` : t)}</text>`
      + reports.map((r, j) => {
        const c0 = cell.get(`${t}|${r.week}`);
        if (!c0) return '';
        const occ = Math.min(1, c0.att / c0.cap);
        return `<rect class="tc-cell tc-link" data-week="${r.week}" data-day="${svgText(c0.day)}" x="${L + j * (cw + gap)}" y="${i * (ch + gap)}" width="${cw}" height="${ch}" rx="2" fill-opacity="${(0.16 + 0.84 * occ).toFixed(2)}"><title>${svgText(`${t}, ${trendLabel(r.week)}: ${Math.round(occ * 100)}% (${c0.att.toLocaleString('en-US')} of ${c0.cap.toLocaleString('en-US')})`)}</title></rect>`;
      }).join('')).join('')
    + `<text x="${L}" y="${H - 2}" class="tc-tick">${svgText(trendLabel(reports[0]!.week))}</text>${reports.length > 1 ? `<text x="${Math.max(L + 2 * (cw + gap) + 40, L + reports.length * (cw + gap) - gap)}" y="${H - 2}" text-anchor="end" class="tc-tick">${svgText(trendLabel(reports.at(-1)!.week))}</text>` : ''}`
    + '</svg>';
  // The same values as a table, folded away (Codex R8): town (Saturday apart), week, seats filled. A long list (Version 228):
  // a Town picker and a Sort picker over the latest 10 nights; on a phone the week sits under the town, the percent under the seats.
  type OccRow = ListRow & { day: string; att: number; cap: number };
  const occRows: OccRow[] = towns.flatMap((t) => reports.map((r) => ({ t, r, c0: cell.get(`${t}|${r.week}`) })).filter((x) => x.c0).map(({ t, r, c0 }) => {
    const n = r.nights.findIndex((x) => x.day === c0!.day), pct = Math.round(Math.min(1, c0!.att / c0!.cap) * 100);
    return { key: `${t}|${r.week}`, group: r.nights[n]?.town ?? t, label: t, week: r.week, order: n, values: { fullest: pct, seats: c0!.att }, day: c0!.day, att: c0!.att, cap: c0!.cap };
  }));
  const occGroup = ledgerView.get('occupancy-table')?.group ?? null;
  const table = h('details', { class: 'occ-table', id: 'occupancy-table', ...(page.openDetails.has('occupancy-table') ? { open: true } : {}), ontoggle: (e: Event) => { if ((e.target as HTMLDetailsElement).open) page.openDetails.add('occupancy-table'); else page.openDetails.delete('occupancy-table'); } },
    h('summary', {}, `Occupancy as a table${occGroup !== null && groupChoices(occRows).includes(occGroup) ? ` · ${occGroup}` : ''}`),
    ledgerList('occupancy-table', occRows, {
      tableId: 'occupancy-rows', noun: 'nights', sorts: [{ key: 'newest', name: 'Newest' }, { key: 'fullest', name: 'Fullest' }, { key: 'seats', name: 'Most seats' }],
      group: { label: 'Town', all: 'All towns' },
      head: () => h('tr', {}, h('th', {}, 'Town'), h('th', { class: 'wide-only' }, 'Week'), h('th', { class: 'r' }, 'Seats filled'), h('th', { class: 'r wide-only' }, 'Full')),
      row: (x) => h('tr', { class: 'occ-row', 'data-group': x.group, 'data-week': String(x.week), 'data-fill': String(x.values.fullest), 'data-seats': String(x.att) },
        h('td', {}, h('button', { class: 'link', id: `occ-${x.week}-${x.day}`, 'aria-current': bookNights.get(x.week) === x.day ? 'date' : undefined, onclick: (e: Event) => openWeekNight(x.week, x.day, (e.currentTarget as HTMLElement).id) }, x.label), h('span', { class: 'ph-only note' }, trendLabel(x.week))),
        h('td', { class: 'wide-only' }, trendLabel(x.week)),
        h('td', { class: 'r num' }, `${x.att.toLocaleString('en-US')} of ${x.cap.toLocaleString('en-US')}`, h('span', { class: 'ph-only note' }, `${x.values.fullest}% full`)),
        h('td', { class: 'r num wide-only' }, `${x.values.fullest}%`)),
    }));
  // A cell opens that town's night in that week's report (D159, flow pass 2); the table's town links do the same by keyboard.
  const pick = (e: Event) => { const c = (e.target as Element).closest?.('rect[data-week]'); if (c) openWeekNight(Number(c.getAttribute('data-week')), c.getAttribute('data-day') ?? ''); };
  return h('figure', { class: 'trend-chart tone-crowd', id: 'trend-occupancy', onclick: pick }, h('figcaption', { class: 'label' }, 'Occupancy by town: open a cell for its night'), page.raw(svg, 'tc-svg'),
    h('div', { class: 'tc-scale', 'aria-hidden': 'true' }, h('span', { class: 'note' }, 'Empty'), h('span', { class: 'tc-ramp' }), h('span', { class: 'note' }, 'Full')), table);
}
/**
 * Dollars for figures shown to be added up (the 0.54.0 packet): whole dollars when every figure is whole, else all to the
 * cent, so "$689.50 − $810.00 = −$120.50" and never "$690 − $810 = −$121".
 */
export const sumDollars = (...xs: number[]) => (xs.every((x) => x % 100 === 0) ? dollars : (c: number) => `$${(c / 100).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`);
const weekGate = (r: WeekReport) => r.nights.reduce((a, n) => a + n.gate, 0);
const weekCrowd = (r: WeekReport) => r.nights.reduce((a, n) => a + n.attendance, 0);
/** The towns whose histories are open in the Circuit returns (I208): a town with earlier visits opens them under its row. */
export const openTowns = new Set<string>();
/** Ordinarily the last six loop visits. A memo opens on its own date, including a Saturday, and looks back from there. */
function townVisits(t: string): Array<{ r: WeekReport; n: WeekReport['nights'][number] }> {
  const memo = page.booksMemoNight;
  const visits = page.game!.reports.flatMap((r) => r.nights.filter((n) => n.town === t && n.capacity > 0 && (memo || n.kind === 'loop')).map((n) => ({ r, n }))).reverse();
  const start = memo ? Math.max(0, visits.findIndex((v) => v.n === memo)) : 0;
  // One more than the six shown, so the oldest has the show before it to be set against.
  return visits.slice(start, start + 7);
}
/** The last show of the same kind before a visit: a road show is set beside a road show (I474). */
const showBefore = (visits: readonly TownVisit[], v: TownVisit) => visits.slice(visits.indexOf(v) + 1).find((x) => (x.n.kind === 'loop') === (v.n.kind === 'loop'));
const fullPct = (n: WeekReport['nights'][number]) => Math.round(Math.min(1, n.attendance / n.capacity) * 100);
/** A visit against the office's forecast for it (none on Hard, or before forecasts were kept). */
function townVerdict(r: WeekReport, t: string, n: WeekReport['nights'][number]): 'below' | 'as' | 'above' | null {
  const f = page.blind() || n.kind !== 'loop' ? undefined : r.forecast?.towns?.[t];
  return !f ? null : n.attendance < f.low ? 'below' : f.floorOnly || n.attendance <= f.high ? 'as' : 'above';
}
/** A ledger section: a strong rule, a small heading with anything that acts on the section beside it, then the body. */
const ledgerSection = (id: string, title: string, aside: Child, ...body: Child[]) =>
  h('section', { class: 'ledger-sec', id, 'aria-labelledby': `${id}-title` },
    h('div', { class: 'ledger-sec-head' }, h('h3', { id: `${id}-title`, tabindex: '-1' }, title), aside), ...body);
/**
 * The circuit's returns for the towns the Books were opened for (I207, I208): one lead observation, then one table, a
 * row a town at its last visit; a town with earlier visits opens them under its row. The lead (the review after I218)
 * says the one thing worth reading first and leaves the rest to the table. With only some of the week's towns listed it still
 * speaks for the whole road, so opening the rest never changes what it says (I534): the biggest move on the visit before (the
 * towns that share it, at what price), else how the houses met the office's forecast, then the lightest house.
 */
function circuitReturns(towns: readonly string[], picked: boolean): HTMLElement | null {
  const read = (ts: readonly string[]) => {
    const per = ts.map((t) => ({ t, visits: townVisits(t) })).filter((x) => x.visits.length);
    return { per, latest: per.map((x) => ({ t: x.t, ...x.visits[0]! })), forecasts: per.some((x) => x.visits.some((v) => townVerdict(v.r, x.t, v.n) !== null)) };
  };
  const shown = read(towns), { per, latest, forecasts } = shown;
  if (!per.length) return null;
  const week = latest[0]!.r, road = weekTowns(), about = picked && towns.every((t) => road.includes(t)) ? read(road) : shown;
  const memo = page.booksMemoNight;
  const said = memo
    ? `Bookkeeper’s memo · ${page.weekLabel(latest[0]!.r.week, false)} · ${memo.town} drew ${memo.attendance.toLocaleString('en-US')} of ${memo.capacity.toLocaleString('en-US')}.`
    : circuitLead(about.per, about.latest, about.forecasts);
  // One main event over every night shown is said once, under the table; otherwise each row names its own.
  const mainOf = (n: WeekReport['nights'][number]) => { const m = n.matches.find((x) => x.slot === 'main'); return m ? `${m.a} vs ${m.b}` : ''; };
  const mains = latest.map((v) => mainOf(v.n));
  const shared = latest.length > 1 && mains.every((m) => m && m === mains[0]);
  const slug = (t: string) => t.replace(/[^A-Za-z0-9]+/g, '-');
  // The whole road is shown: the week's big show goes on a line of its own under the road's total (I520).
  const whole = !memo && latest.every((x) => x.r === week) && latest.length === week.nights.filter((n) => n.kind === 'loop').length;
  const bigs: TownVisit[] = whole ? bigNights(week).map((n) => ({ r: week, n })) : [];
  // Gate and net are printed to be added up, so all of a column is in whole dollars or none of it is.
  const tour = whole && latest.length > 1 ? roadWeek(week) : null;
  const money = sumDollars(...[...per.flatMap((x) => x.visits), ...bigs].flatMap(({ n }) => [n.gate, n.money?.net ?? 0]));
  const signed = (c: number | null | undefined) => (c == null ? '—' : `${c < 0 ? '−' : '+'}${money(Math.abs(c))}`);
  const people = (d: number | null) => (d === null ? '—' : d === 0 ? 'Same' : `${d > 0 ? '+' : '−'}${Math.abs(d).toLocaleString('en-US')}`);
  const since = (v: TownVisit, visits: readonly TownVisit[]) => { const was = showBefore(visits, v); return was ? v.n.attendance - was.n.attendance : null; };
  /** A row's figures: columns where there's room for them, otherwise one line under the house. */
  const figures = (d: number | null, ticket: string, gate: number, net: number | null | undefined) => ({
    phone: h('span', { class: 'ph-only note num figures' }, [d === null ? null : d === 0 ? 'Same house' : `${Math.abs(d).toLocaleString('en-US')} ${d > 0 ? 'more' : 'fewer'} paid`, ticket, `${money(gate)} gate`, net == null ? null : `${signed(net)} net`]
      .filter(Boolean).map((x, i) => [i ? ' · ' : '', h('span', { class: x!.startsWith('−') ? 'bad' : '' }, x)])),
    wide: [h('td', { class: 'r num fig' }, people(d)), h('td', { class: 'r num fig' }, ticket), h('td', { class: 'r num fig' }, money(gate)),
      h('td', { class: `r num fig${net != null && net < 0 ? ' bad' : ''}` }, signed(net))],
  });
  const cells = (t: string, v0: TownVisit, d: number | null) => {
    const { r, n } = v0, row = figures(d, price(page.visitPrice(r, n)), n.gate, n.money?.net);
    const f = forecasts && n.kind === 'loop' ? r.forecast?.towns?.[t] : undefined, v = townVerdict(r, t, n);
    const m = n.matches.find((x) => x.slot === 'main');
    // On a phone (Version 228) the ticket goes under the house strip and the forecast under the night; the main event, when
    // the nights don't share one, goes on a row of its own under the visit (mainRow).
    const fc = () => f ? [f.floorOnly ? `${f.low.toLocaleString('en-US')}+` : countRange(f.low, f.high), ' · ', h('span', { class: v === 'below' ? 'bad' : v === 'above' ? 'good' : '' }, v === 'below' ? 'Below' : v === 'above' ? 'Above' : 'As forecast')] : '—';
    return [
      h('td', { class: 'when' }, h('button', { class: 'link', id: `visit-${r.week}-${n.day}-${slug(t)}`, 'aria-current': bookNights.get(r.week) === n.day ? 'date' : undefined, onclick: (e: Event) => openWeekNight(r.week, n.day, (e.currentTarget as HTMLElement).id) }, nightLabel(r.week, n.day as Weekday)),
        forecasts ? h('span', { class: 'ph-only note fc-line' }, fc()) : null),
      // The house as a strip (spec §4): the actual fill, the office's range for it as the bracket where the level shows one.
      h('td', { class: 'house' }, page.fillStrip(n.capacity, n.attendance, f ? [f.low, f.floorOnly ? n.capacity : f.high] : null, stripLabel(n.attendance, n.capacity), r.week),
        row.phone), ...row.wide,
      forecasts ? h('td', { class: 'fc num wide-only' }, fc()) : null,
      shared ? null : h('td', { class: 'main wide-only' }, mainText(m)),
    ];
  };
  const mainText = (m: WeekReport['nights'][number]['matches'][number] | undefined) => m ? [`${m.a} vs ${m.b}`, m.critic !== null ? h('span', { class: 'note' }, ` · ${starText(q4(m.critic))}`) : null] : h('span', { class: 'note' }, '—');
  const mainRow = (n: WeekReport['nights'][number]) => shared ? [] : [h('tr', { class: 'ph-row' }, h('td', { colspan: '3', class: 'main' }, mainText(n.matches.find((x) => x.slot === 'main'))))];
  const history = per.some((x) => x.visits.length > 1), columns = 7 + (forecasts ? 1 : 0) + (shared ? 0 : 1);
  /** An open town's answer: what sold its tickets against the show before, apart from what happened in the ring. Champion reads the figures alone. */
  const why = (v: TownVisit, visits: readonly TownVisit[]) => {
    if (page.blind() || v.n.kind !== 'loop') return [];
    const was = showBefore(visits, v), { kind, lines } = whyChanged(v, was), d = since(v, visits);
    return [h('tr', { class: 'why-row' }, h('td', { colspan: String(columns) }, h('div', { class: 'town-why', 'data-kind': kind },
      h('p', {}, h('b', { class: 'label' }, 'At the box office:'), ' ', was && d ? h('b', {}, `${Math.abs(d).toLocaleString('en-US')} ${d > 0 ? 'more' : 'fewer'} than on ${dateShort(nightDate(was.r.week, was.n.day as Weekday))}. `) : null, lines.map((x, i) => [i ? ' ' : '', h('span', { class: 'why-line' }, x)])),
      h('p', {}, h('b', { class: 'label' }, 'After the bell:'), ' ', afterBell(v.n, page.level())))))];
  };
  const roadTotal = (x: NonNullable<typeof tour>) => {
    const moved = per.map(({ visits }) => since(visits[0]!, visits)), row = figures(moved.some((d) => d === null) ? null : moved.reduce((a, d) => a! + d!, 0), '', x.gate, x.net);
    return h('tr', { class: 'road-total' }, h('td', { class: 'town' }, 'The road'), h('td', { class: 'when' }, `${x.nights} nights`),
      h('td', { class: 'house' }, h('span', { class: 'num' }, `${x.paid.toLocaleString('en-US')} of ${x.seats.toLocaleString('en-US')}`), row.phone), ...row.wide, forecasts ? h('td', { class: 'wide-only' }) : null, shared ? null : h('td', { class: 'wide-only' }));
  };
  /** A big show is set beside the last one in the same hall. */
  const bigRow = (v: TownVisit) => {
    const was = page.game!.reports.filter((r) => r.week < v.r.week).flatMap((r) => bigNights(r)).findLast((n) => n.town === v.n.town);
    return [h('tr', { class: 'big-row' }, h('td', { class: 'town' }, v.n.town, h('div', { class: 'note' }, Cap(page.showWord(v.n.kind)))), ...cells(v.n.town, v, was ? v.n.attendance - was.attendance : null)), ...mainRow(v.n)];
  };
  const nights = ['', 'one', 'both', 'all three', 'all four', 'all five', 'all six'][latest.length] ?? `all ${latest.length}`;
  return ledgerSection('books-visits', 'Circuit returns', picked ? h('button', { class: 'link', id: 'books-visits-all', onclick: () => { page.booksTowns = null; page.booksMemoNight = undefined; openTowns.clear(); page.focusAfter = 'books-visits-title'; page.render(); } }, 'Show all the circuit') : null,
    h('p', { class: 'ledger-said', id: 'books-visits-said' }, said),
    tour && !page.blind() ? ((x) => (x ? h('p', { id: 'books-tour' }, x) : null))(tourLine(week)) : null,
    h('div', { class: 'returns' }, h('div', { class: 'returns-sheet' }, h('div', { class: 'scroll' }, h('table', { class: `visits-table ledger-table${forecasts && !shared ? ' busy' : ''}` },
      h('tr', {}, h('th', {}, 'Town'), h('th', {}, 'Night'), h('th', {}, 'House'), ...['Since last', 'Ticket', 'Gate', 'Net'].map((x) => h('th', { class: 'r fig' }, x)), forecasts ? h('th', { class: 'wide-only' }, 'Office forecast') : null, shared ? null : h('th', { class: 'wide-only' }, 'Main event')),
      per.flatMap(({ t, visits }) => {
        const open = openTowns.has(t), shown = visits.slice(0, 6), earlier = shown.length - 1;
        const name = earlier ? h('button', { class: 'link town-toggle', id: `visits-town-${slug(t)}`, 'aria-expanded': String(open), onclick: () => { if (open) openTowns.delete(t); else openTowns.add(t); page.focusAfter = `visits-town-${slug(t)}`; page.render(); } },
          t, h('span', { class: 'note' }, ` ${open ? '▾' : '▸'}`, h('span', { class: 'earlier-n' }, ` ${earlier} earlier`))) : [t, h('div', { class: 'note' }, '1 visit on file. Compare after the next show here.')];
        return [h('tr', { class: 'town-row' }, h('td', { class: 'town' }, name), ...cells(t, visits[0]!, since(visits[0]!, visits))), ...mainRow(visits[0]!.n),
          ...(open && earlier ? [...why(visits[0]!, visits), ...shown.slice(1).flatMap((v) => [h('tr', { class: 'history' }, h('td', { class: 'town note' }, 'earlier'), ...cells(t, v, since(v, visits))), ...mainRow(v.n)])] : [])];
      }), tour ? roadTotal(tour) : null, bigs.flatMap(bigRow))),
    h('p', { class: 'note', id: 'books-visits-note' }, shared ? [h('span', { class: 'label' }, `Main event on ${nights} nights `), mains[0]!, '. '] : null,
      `Open a night for its card${history ? page.blind() ? '; a town with earlier visits opens its history' : '; open a town for what changed there, and its history' : ''}.`,
      ...(tour?.net == null ? [] : [' The road’s nights came to ', h('span', { class: 'unit' }, signed(tour.net)), ', and the whole week to ', h('span', { class: 'unit' }, signedDollars(week.cashAfter - week.cashBefore)), ' with everything else in it.']))), ...ticketPile([...latest, ...bigs])));
}
/** The night whose slip lies on the page, and whether it was pulled just now (I520). */
let slipNight: string | null = null, slipPulled = false;
/**
 * The last ticket sold on each night shown (I520): the town's own stock, torn and punched, its number the tickets sold.
 * Pressing one lays that night's adding-machine slip on the page, the big show's first. Every figure on a ticket stands
 * in its row of the table, and every figure on the slip in the night's own report.
 */
function ticketPile(shows: readonly TownVisit[]): HTMLElement[] {
  const key = (v: TownVisit) => `${v.r.week}-${v.n.day}`, settled = shows.filter((v) => v.n.money), paid = (v: TownVisit) => price(page.visitPrice(v.r, v.n));
  const on = settled.find((v) => key(v) === slipNight) ?? settled.find((v) => v.n.kind !== 'loop') ?? settled[0];
  const stub = (v: TownVisit, k: number) => {
    const { hall, serial, full, stock } = ticketFacts(v.n), when = nightLabel(v.r.week, v.n.day as Weekday), id = `stub-${key(v)}`;
    const words = `${v.n.town}, ${when}. ${serial} sold at ${paid(v)}${full ? ', a full house' : ''}.`;
    return h(v.n.money ? 'button' : 'span', { class: 'stub', id, style: `--stock:${stock};--torn:${ticketEdge(v.r.week, k)}`, 'aria-label': v.n.money ? `${words} See how the night added up.` : undefined, 'aria-current': v === on ? 'true' : undefined,
      onclick: v.n.money ? () => {
        slipNight = key(v); slipPulled = true; page.focusAfter = id; page.render(); slipPulled = false;
        const net = v.n.money!.net;
        page.announce(`${v.n.town} ${net < 0 ? 'lost' : 'kept'} ${cents2(Math.abs(net))}.`);
        document.getElementById('books-slip')?.scrollIntoView({ block: 'nearest' });
      } : undefined },
      h('span', { class: 'stub-paper' }, h('span', { class: 'stub-admit', 'aria-hidden': 'true' }, 'Admit one'),
        h('span', { class: 'stub-what' }, h('small', {}, page.game!.world.promotion?.name ?? HOME_PROMOTION), h('b', {}, v.n.town), h('span', {}, when, h('i', {}, ` · ${hall}`))),
        h('span', { class: 'stub-cost' }, h('b', {}, paid(v)), h('em', {}, `No. ${serial}`))),
      full ? h('span', { class: 'stub-out', 'aria-hidden': 'true' }, 'Sold out') : null);
  };
  const pile = h('aside', { class: 'stubs', id: 'books-tickets', 'aria-labelledby': 'books-tickets-h' }, h('h4', { id: 'books-tickets-h' }, 'The last ticket sold'), h('div', { class: 'stub-pile' }, shows.map(stub)),
    on ? h('p', { class: 'note' }, 'Press a ticket to see how its night added up.') : null);
  const slip = on && nightSlip(on.n);
  if (!on || !slip) return [pile];
  const line = (label: string, cents: number, sign: string, cls?: string) => h('div', cls ? { class: cls } : {}, h('dt', {}, label), h('dd', { class: 'num' }, `${cents2(Math.abs(cents)).slice(1)} ${sign}`));
  return [pile, h('div', { class: `adding-slip${slipPulled ? ' pulled' : ''}`, id: 'books-slip', 'data-night': key(on) }, h('p', {}, h('b', {}, on.n.town), ' ', h('span', {}, nightLabel(on.r.week, on.n.day as Weekday))),
    h('dl', {}, slip.lines.map((x) => line(x.label, x.cents, x.cents < 0 ? '−' : '+')), line(slip.net < 0 ? 'Lost' : 'Kept', slip.net, slip.net < 0 ? '−' : '*', slip.net < 0 ? 'slip-total bad' : 'slip-total')))];
}
/** The check laid out in the checkbook, and whether every stub is shown (I520), for the session. */
let openCheck: number | null = null, allStubs = false;
/** The payroll (I520): the week's checks as a checkbook, the biggest four on the stubs, beside the year's table. */
function payrollSection(week: number): HTMLElement | null {
  const checks = page.game!.pay?.weeks.find((w) => w.week === week)?.checks ?? [], table = page.payrollTable();
  if (!checks.length && !table) return null;
  const on = checks.find((c) => c.no === openCheck) ?? stubPage(checks, false)[0], more = checks.length > STUBS;
  const again = (id: string) => { page.focusAfter = id; page.render(); };
  const stub = (c: PayCheck) => h('button', { class: 'check-stub', id: `check-stub-${c.no}`, 'aria-current': c === on ? 'true' : undefined, 'aria-controls': 'checkbook-page', onclick: () => {
    openCheck = c.no; again(`check-stub-${c.no}`); document.getElementById('checkbook-page')?.scrollIntoView({ block: 'nearest' });
  } }, h('small', { class: 'num' }, `No. ${c.no}`), h('span', { class: 'by-hand' }, page.game!.world.wrestlers[c.id]?.name ?? page.nameOf(c.id)), h('b', { class: 'num' }, cents2(c.total)));
  return ledgerSection('books-payroll', 'Payroll', null,
    checks.length ? h('p', { class: 'ledger-said', id: 'payroll-said' }, `${checks.length === 1 ? 'One check' : `${Cap(countWord(checks.length))} checks`} went out for the week, ${cents2(checks.reduce((a, c) => a + c.total, 0))} in all.${more && !allStubs ? ` The ${countWord(STUBS)} biggest are on the stubs.` : ''}`) : null,
    h('div', { class: `payroll${on ? '' : ' alone'}` },
      on ? h('div', { class: 'checkbook', id: 'checkbook' }, h('div', { class: `check-stubs${allStubs ? ' all' : ''}`, role: 'group', 'aria-label': 'Check stubs' }, stubPage(checks, allStubs).map(stub),
        more ? h('button', { class: 'link', id: 'checks-all', 'aria-expanded': String(allStubs), onclick: () => { allStubs = !allStubs; again('checks-all'); } }, allStubs ? `The ${countWord(STUBS)} biggest` : `All ${checks.length} checks`) : null),
        h('div', { class: 'check-page', id: 'checkbook-page' }, page.payCheck(on, 'book-'), page.paySlip(on, 'book-', `${page.nameOf(on.id)}: what it paid for`))) : null,
      table));
}
/** Last week's road, town by town: what the returns open on, and what their first sentence is about. */
const weekTowns = (): string[] => [...new Set(page.game!.reports.at(-1)!.nights.filter((n) => n.kind === 'loop').map((n) => n.town))];
type TownVisit = { r: WeekReport; n: WeekReport['nights'][number] };
/**
 * The Circuit returns' lead (the review after I218), without claiming a cause (I208): "Cedar Falls and Lone Pine each
 * gained 12 percentage points at $2.25. Lone Pine still drew the lightest house." The first sentence is the biggest move
 * on the visit before, shared by the towns that made it; with no visit before, how the houses met the office's forecast
 * (the misses first), or the fullest house. The second names the lightest house when more than one town is shown.
 */
function circuitLead(per: ReadonlyArray<{ t: string; visits: readonly TownVisit[] }>, latest: ReadonlyArray<{ t: string } & TownVisit>, forecasts: boolean): string {
  const at = (vs: ReadonlyArray<TownVisit>) => { const ps = new Set(vs.map((v) => page.visitPrice(v.r, v.n))); return ps.size === 1 ? ` at ${price([...ps][0]!)}` : ''; };
  const each = (n: number) => (n > 1 ? 'each ' : '');
  const pts = (d: number) => `${Math.abs(d)} percentage point${Math.abs(d) === 1 ? '' : 's'}`;
  if (latest.every((v) => v.n.attendance >= v.n.capacity)) return `${latest.length > 1 ? 'Every town' : latest[0]!.t} sold out${at(latest)}.`;
  const moves = per.filter((x) => x.visits.length > 1).map((x) => ({ t: x.t, now: x.visits[0]!, was: x.visits[1]!, d: fullPct(x.visits[0]!.n) - fullPct(x.visits[1]!.n) }));
  let lead: string, leaders: string[] = [], rose = false;
  const big = moves.length ? Math.max(...moves.map((m) => Math.abs(m.d))) : 0;
  if (moves.length && big > 0) {
    // The biggest move, with every town that made the same one (gains first when a gain and a loss are as big).
    const up = moves.filter((m) => m.d === big), down = moves.filter((m) => m.d === -big), ms = up.length ? up : down;
    leaders = ms.map((m) => m.t); rose = up.length > 0;
    const was = new Set(ms.map((m) => page.visitPrice(m.was.r, m.was.n))), now = ms.map((m) => m.now);
    const priceMove = was.size === 1 && at(now) && [...was][0] !== page.visitPrice(now[0]!.r, now[0]!.n) ? ` as the ticket went from ${price([...was][0]!)} to ${price(page.visitPrice(now[0]!.r, now[0]!.n))}` : at(now);
    lead = `${listNames(leaders)} ${each(ms.length)}${rose ? 'gained' : 'lost'} ${pts(big)} on the visit before${priceMove}.`;
  } else if (moves.length) {
    lead = `${moves.length === latest.length && latest.length > 1 ? 'Every town' : listNames(moves.map((m) => m.t))} drew the same house as the visit before${at(latest)}.`;
  } else if (forecasts) {
    const off = (['below', 'above'] as const).map((k) => ({ k, ts: latest.filter((v) => townVerdict(v.r, v.t, v.n) === k) })).find((x) => x.ts.length);
    if (off) { leaders = off.ts.map((v) => v.t); lead = `${listNames(leaders)} ${off.ts.length > 1 ? (off.ts.length === 2 ? 'both ' : 'all ') : ''}drew ${off.k} the office's forecast${at(off.ts)}.`; }
    else lead = `${latest.length > 1 ? 'Every town' : latest[0]!.t} drew as the office forecast${at(latest)}.`;
  } else {
    const top = [...latest].sort((x, y) => fullPct(y.n) - fullPct(x.n))[0]!;
    leaders = [top.t];
    lead = `${top.t} drew the fullest house, ${fullPct(top.n)}% full${at([top])}.`;
  }
  if (latest.length < 2) return lead;
  const light = [...latest].sort((x, y) => x.n.attendance / x.n.capacity - y.n.attendance / y.n.capacity)[0]!;
  if (light.n.attendance >= light.n.capacity) return lead;
  const still = leaders.includes(light.t) && rose && leaders.length > 0;
  return `${lead} ${light.t} ${still ? 'still drew' : 'drew'} the lightest house${still ? '' : `, ${fullPct(light.n)}% full`}.`;
}
export function booksFile(): HTMLElement {
  const g = page.game!;
  if (!g.reports.length) return h('p', { class: 'note' }, 'Your books fill in as the weeks run.');
  const cash = g.world.promotion?.cash ?? g.reports.at(-1)!.cashAfter, summary = cashSummary(cash, g.scenario.startCash, page.scorecard());
  // This year's December budget only: last year's is in its review (D135 S5).
  const thisYear = page.calendarWeek(g.world.week + 1).year;
  const budget = [...g.reports].reverse().find((r) => r.budget && page.calendarWeek(r.week).year === thisYear)?.budget;
  const yearReports = page.scorecard() ? g.reports.filter((r) => page.calendarWeek(r.week).year === thisYear) : g.reports;
  // A long run charts its recent half-year, and keeps a line a year (D135 S3).
  const charted = page.scorecard() ? g.reports.slice(-RECENT_WEEKS) : g.reports;
  const last = g.reports.at(-1)!, lastNet = last.cashAfter - last.cashBefore;
  const fullest = last.nights.filter((n) => n.capacity > 0).reduce<WeekReport['nights'][number] | null>((b, n) => (!b || n.attendance / n.capacity > b.attendance / b.capacity ? n : b), null);
  // One open ledger (I208): the promotion and the week at its head, the cash first, then the sections under rules.
  const head = h('header', { class: 'ledger-head' },
    h('div', {}, h('p', { class: 'ledger-promo' }, g.world.promotion?.name ?? HOME_PROMOTION), h('h2', { class: 'ledger-title' }, 'The Books')),
    h('p', { class: 'ledger-kept by-hand', id: 'ledger-kept' }, `Kept by ${bookkeeper(g.scenario.seed).name}`),
    // The ledger is dated by the week its accounts close on, while the game's header shows the week being played (the review after I218).
    h('p', { class: 'ledger-week', id: 'ledger-week' }, closedWeek(last.week, !!page.calendarWeek(last.week).quietMonday, page.scorecard())));
  const figure = (id: string, label: string, value: Child, sub: Child, tone = '') =>
    h('div', { class: `ledger-figure${tone ? ` ${tone}` : ''}`, id }, h('span', { class: 'label' }, label), h('b', { class: 'ledger-value num' }, value), h('span', { class: 'note' }, sub));
  const totals = h('div', { class: 'ledger-totals', id: 'books-summary' },
    figure('fig-cash', 'Cash', summary.balance, summary.movement, 'lead'),
    figure('fig-last', 'Week\'s net', signedDollars(lastNet), `Gate ${dollars(weekGate(last))} · ${weekCrowd(last).toLocaleString('en-US')} paid`, lastNet >= 0 ? 'up' : 'down'),
    figure('fig-gate', page.scorecard() ? `${yearName(thisYear)}'s gate` : 'Gate so far', dollars(yearReports.reduce((a, r) => a + weekGate(r), 0)), `${yearReports.length} week${yearReports.length === 1 ? '' : 's'}`));
  // The latest ten, as the Books' other long lists open; Show all lays out the rest of the year (I520).
  const everyWeek = ledgerView.get('books-table')?.all ?? false, rows = yearReports.slice().reverse(), sum = (f: (r: WeekReport) => number) => yearReports.reduce((a, r) => a + f(r), 0);
  const netOf = (r: WeekReport) => r.cashAfter - r.cashBefore, yearNet = sum(netOf);
  const weeks = h('div', { class: 'scroll books-weeks' }, h('table', { id: 'books-table', class: 'ledger-table' }, h('tr', {}, h('th', {}, 'Week'), h('th', { class: 'r' }, 'Paid'), h('th', { class: 'r' }, 'Gate'), h('th', { class: 'r' }, 'Net')),
    (everyWeek ? rows : rows.slice(0, LEDGER_PAGE)).map((r) => {
      const net = netOf(r), note = fullHouses(r.nights);
      return h('tr', {},
        h('td', {}, h('button', { class: 'link', id: `books-week-${r.week}`, onclick: () => { page.dialogFor = { kind: 'week', week: r.week, night: bookNights.get(r.week), back: `books-week-${r.week}` }; page.render(); } }, page.weekLabel(r.week, false)),
          r.nights.some((n) => n.kind !== 'loop') ? h('button', { class: 'link books-bill', id: `books-bill-${r.week}`, 'aria-label': `Show File, ${page.weekLabel(r.week, false)}`, onclick: () => page.openShow(r.week, `books-bill-${r.week}`) }, page.ic('ticket', 12), 'Show File') : null,
          note ? h('span', { class: 'by-hand week-note' }, note) : null),
        h('td', { class: 'r num' }, weekCrowd(r).toLocaleString('en-US')),
        h('td', { class: 'r num' }, dollars(weekGate(r))), h('td', { class: `r num ${net >= 0 ? 'up' : 'down'}` }, signedDollars(net)));
    }),
    rows.length > 1 ? h('tr', { class: 'weeks-total', id: 'books-weeks-total' }, h('td', {}, page.scorecard() ? `${yearName(thisYear)} so far` : 'Since takeover'), h('td', { class: 'r num' }, sum(weekCrowd).toLocaleString('en-US')), h('td', { class: 'r num' }, dollars(sum(weekGate))), h('td', { class: `r num ${yearNet >= 0 ? 'up' : 'down'}` }, signedDollars(yearNet))) : null));
  const showAll = !everyWeek && rows.length > LEDGER_PAGE ? h('button', { class: 'link', id: 'books-table-more', onclick: () => {
    ledgerView.set('books-table', { group: null, all: true }); page.focusAfter = `books-week-${rows[LEDGER_PAGE]!.week}`; page.render();
    page.announce(countLine(rows.length, rows.length, 'weeks'));
  } }, `Show all ${rows.length} weeks`) : null;
  const weeksNote = h('p', { class: 'note' }, page.scorecard()
    ? (yearReports.length ? `${yearName(thisYear)}'s weeks; open one for its night-by-night report.${g.reviews?.length ? ' Earlier years are under Past years.' : ''}` : `${yearName(thisYear)}'s weeks fill in as they run.${g.reviews?.length ? ' Earlier years are under Past years.' : ''}`)
    : 'Open a week for its night-by-night report.');
  const label = (r: WeekReport) => trendLabel(r.week);
  const two = charted.length >= 2, few = charted.length <= 5;
  const lineage = lineageTable(), compared = comparePeriods(), then = comparisonBlock('books-then', 'Weekly accounts then and now', booksComparison(g.reports, g.scenario.startWeek));
  const sections = [
    // The towns the Books were opened for, or else last week's whole circuit (I208).
    page.booksTowns?.length ? circuitReturns(page.booksTowns, !!page.booksMemoNight || weekTowns().some((t) => !page.booksTowns!.includes(t))) : circuitReturns(weekTowns(), false),
    ledgerSection('books-money', 'Weekly accounts', null,
      // An open ledger (I520): the weeks on one page, what they come to on the other.
      h('div', { class: `spread${two ? '' : ' one'}`, id: 'books-spread' },
        h('div', { class: 'spread-page left' }, h('p', { class: 'folio' }, h('span', { class: 'by-hand' }, folioDate(yearReports.map((r) => r.week))), h('span', {}, g.world.promotion?.name ?? HOME_PROMOTION)),
          weeks, showAll, weeksNote,
          budget ? h('p', { class: 'note', id: 'books-budget' }, `December budget: ${dollars(budget.production)} production, ${dollars(budget.promotion)} promotion.`) : null,
          two ? null : then),
        two ? h('div', { class: 'spread-page right' },
          rows.length > 1 ? h('p', { class: 'folio', id: 'books-averages' }, h('span', {}, 'Average gate ', h('b', { class: 'num' }, dollars(sum(weekGate) / rows.length))), h('span', {}, 'Average crowd ', h('b', { class: 'num' }, Math.round(sum(weekCrowd) / rows.length).toLocaleString('en-US')))) : null,
          h('div', { class: `trends${few ? ' few' : ''}`, id: 'trends-money' },
            columnChart('trend-gate', 'Gate by week', charted.map((r) => ({ label: label(r), v: weekGate(r) })), true, 'money', few ? 'few' : 'many'),
            columnChart('trend-net', 'Net by week', charted.map((r) => ({ label: label(r), v: netOf(r) })), true, 'net', few ? 'few' : 'many')),
          then) : null)),
    payrollSection(last.week),
    compared ? ledgerSection('books-compare', 'Side by side', null, ...compared) : null,
    ledgerSection('books-crowds', 'Crowds', null,
      fullest ? h('p', { class: 'ledger-said', id: 'fig-fullest' }, h('span', { class: 'label' }, 'Fullest house last week '), `${fullest.town}, ${fullPct(fullest)}%`,
        h('span', { class: 'note' }, ` · ${fullest.attendance.toLocaleString('en-US')} of ${fullest.capacity.toLocaleString('en-US')} · ${nightLabel(last.week, fullest.day as Weekday)}`)) : null,
      two ? h('div', { class: 'trends', id: 'trends-crowd' },
        columnChart('trend-crowd', 'Crowd by week', charted.map((r) => ({ label: label(r), v: weekCrowd(r) })), false, 'crowd'),
        occupancyGrid(charted)) : null),
    g.world.tv && g.world.week >= g.world.tv.offered - (g.world.tv.rolling ? 1 : 0) ? ledgerSection('books-tv', g.world.tv.station.name, null, page.tvBooks()) : null,
    g.world.presence ? ledgerSection('books-draws', 'Who draws where', null, page.drawsPanel()) : null,
    recordsSection(),
    lineage ? ledgerSection('books-title', titleOf(page.game?.world)!.name, null, lineage) : null,
    page.scorecard() && g.reviews?.length ? ledgerSection('books-years', 'Past years', null, yearsTable()) : null,
  ].filter((x): x is HTMLElement => !!x);
  // The cloth cover and its spine (I520): the page inside is the ledger.
  return h('div', { class: 'books ledger' }, h('div', { class: 'book-spine', 'aria-hidden': 'true' }, h('span', {}, g.world.promotion?.name ?? HOME_PROMOTION), h('b', {}, yearName(page.calendarWeek(last.week).year)), h('span', {}, 'Accounts')),
    h('div', { class: 'book-ribbon', 'aria-hidden': 'true' }), h('div', { class: 'ledger-sheet' }, head, totals, booksJump(sections.map((x) => x.id)), ...sections));
}
/**
 * The Books' jump row (Version 228): a name for each section on the page, in page order. A name lands its section under
 * the row and focuses its heading. On a phone the row is pinned under the top bar (fitBooksJump); the section being read
 * is marked (markJump).
 */
function booksJump(ids: readonly string[]): HTMLElement {
  const w = page.game!.world;
  const name = (id: string) => (id === 'books-tv' && w.tv ? jumpName(w.tv.station.name, 'TV') : id === 'books-title' && titleOf(w) ? jumpName(titleOf(w)!.name, 'Title') : JUMP_NAMES[id] ?? id);
  return h('nav', { class: 'books-jump', id: 'books-jump', 'aria-label': 'Books sections' },
    ids.map((id) => h('button', { class: 'link', id: `jump-${id}`, onclick: () => {
      document.getElementById(id)?.scrollIntoView({ block: 'start' });
      document.getElementById(`${id}-title`)?.focus({ preventScroll: true });
      markJump();
    } }, name(id))));
}
let booksJumpObserver: ResizeObserver | undefined;
/** Keep both section jumps and keyboard focus below the pinned row as its links resize. */
export function fitBooksJump(): void {
  booksJumpObserver?.disconnect();
  const row = document.getElementById('books-jump'), books = row?.closest<HTMLElement>('.books');
  if (!row || !books) return;
  const bars = [...document.querySelectorAll<HTMLElement>('.masthead, .views')].filter((e) => e.getClientRects().length && /sticky|fixed/.test(getComputedStyle(e).position));
  const top = Math.max(0, ...bars.map((e) => e.offsetHeight + (parseFloat(getComputedStyle(e).top) || 0)));
  books.style.setProperty('--books-jump-top', `${top}px`);
  const measure = () => {
    books.style.setProperty('--books-stick', `${(getComputedStyle(row).position === 'sticky' ? top + row.offsetHeight : 0) + 8}px`);
    markJump();
  };
  measure();
  booksJumpObserver = new ResizeObserver(measure);
  booksJumpObserver.observe(row);
}
/** Marks the section being read in the jump row: the last whose top is above the line just under the row. */
function markJump(): void {
  const row = document.getElementById('books-jump');
  if (!row) return;
  const line = row.getBoundingClientRect().bottom + 12;
  const tops = [...row.querySelectorAll<HTMLElement>('button')].map((b) => b.id.replace(/^jump-/, '')).map((id) => ({ id, top: document.getElementById(id)?.getBoundingClientRect().top ?? Infinity }));
  // At the page's foot every later section is in view: the last one reached is the one being read.
  const foot = window.scrollY + window.innerHeight >= document.documentElement.scrollHeight - 2;
  const at = foot && window.scrollY > 0 ? tops.filter((t) => t.top < window.innerHeight).at(-1)?.id ?? null : currentSection(tops, line);
  for (const b of row.querySelectorAll<HTMLElement>('button')) {
    if (b.id === `jump-${at}`) {
      b.setAttribute('aria-current', 'true');
      // Bring the name into the row's own view sideways; scrollIntoView would also move the page where the row isn't pinned.
      const rb = row.getBoundingClientRect(), bb = b.getBoundingClientRect();
      if (bb.left < rb.left) row.scrollLeft -= rb.left - bb.left; else if (bb.right > rb.right) row.scrollLeft += bb.right - rb.right;
    } else b.removeAttribute('aria-current');
  }
}
let jumpFrame = 0;
try {
  window.addEventListener('scroll', () => { if (!jumpFrame) jumpFrame = requestAnimationFrame(() => { jumpFrame = 0; markJump(); }); }, { passive: true });
  window.addEventListener('resize', () => fitBooksJump());
} catch { /* no window */ }

/** The Books' Records section, landed on from the paper's record line (D162 part 2). */
export function openRecords(scope: 'season' | 'all' = page.recordScope): void {
  page.recordScope = scope;
  page.openFile('books');
  const el = document.getElementById('books-records');
  if (el) { el.scrollIntoView({ block: 'start' }); document.getElementById('books-records-title')?.focus({ preventScroll: true }); }
}
/** A name on a board as it was billed then, opening the wrestler's card when the record kept who it was. */
function billedName(id: string | undefined, name: string, bid: string): Child {
  return id && page.game!.world.wrestlers[id] ? h('button', { class: 'name', id: bid, 'data-wrestler': id, onclick: () => { page.dialogFor = { kind: 'wrestler', id, back: bid }; page.render(); } }, name) : name;
}
/** A show on a board: its night and town, opening that night in the week's report. */
function recordShow(week: number, day: string, town: string, bid: string): HTMLElement {
  const c = page.calendarWeek(week), other = c.year !== seasonOfWeek(page.game!.reports.at(-1)?.week ?? week);
  return h('button', { class: 'link', id: bid, onclick: () => { page.dialogFor = { kind: 'week', week, night: day, back: bid }; page.render(); } },
    `${nightLabel(week, day as Weekday)}${other ? `, ${yearName(c.year)}` : ''} · ${town}`);
}
/**
 * The promotion's record book (D162 part 2): Best Matches, Biggest Crowds and Peak Star Power, five each, for this
 * season or All Time, every entry opening what's behind it. Read from the reports and the Star Power book the weekly
 * commit keeps, so a reload, compaction or rebuild shows the same entries.
 */
function recordsSection(): HTMLElement | null {
  const g = page.game!;
  if (!g.reports.length) return null;
  const seasons = recordSeasons(g.reports, g.stars), season = seasonOfWeek(g.reports.at(-1)!.week);
  // A run inside one season has one view; the switch appears once there's a second.
  const both = seasons.length > 1, scope = both && page.recordScope === 'all' ? 'all' as const : { season };
  const matches = bestMatches(g.reports, scope), crowds = biggestCrowds(g.reports, scope), stars = peakStars(g.stars, scope), prem = g.world.premises ? premiseFeuds(g.reports, scope) : [];
  const rank = (r: number, list: ReadonlyArray<{ rank: number }>) => h('span', { class: 'rec-rank num' }, list.filter((x) => x.rank === r).length > 1 ? `T${r}` : String(r));
  const board = (id: string, title: string, note: string | null, rows: HTMLElement[], empty?: string) => h('section', { class: 'rec-board', id, 'aria-labelledby': `${id}-h` },
    h('h4', { class: 'rec-h', id: `${id}-h` }, title), note ? h('p', { class: 'note rec-what' }, note) : null,
    rows.length ? h('ol', { class: 'rec-list' }, rows) : h('p', { class: 'note' }, empty));
  const since = g.stars && g.stars.since > (g.reports[0]?.week ?? 0) ? g.stars.since : null;
  const notes = [
    g.run?.rebuilt ? `Rebuilt from a save made on ${g.run.rebuilt}: these records are the rebuilt run's.` : null,
    since !== null ? `Drawing Power tracked since ${page.weekLabel(since, false).replace(/^Year \d+ · /, '')}${page.calendarWeek(since).year !== season ? `, ${yearName(page.calendarWeek(since).year)}` : ''}.` : null,
  ].filter((x): x is string => !!x);
  return ledgerSection('books-records', 'Records',
    both ? h('div', { class: 'tabs rec-tabs', role: 'group', 'aria-label': 'Records for' },
      h('button', { class: 'tab', id: 'records-season', 'aria-pressed': String(scope !== 'all'), onclick: () => { page.recordScope = 'season'; page.focusAfter = 'records-season'; page.render(); } }, `${yearName(season)}`),
      h('button', { class: 'tab', id: 'records-all', 'aria-pressed': String(scope === 'all'), onclick: () => { page.recordScope = 'all'; page.focusAfter = 'records-all'; page.render(); } }, 'All Time')) : null,
    h('div', { class: 'rec-boards' },
      board('rec-matches', 'Best matches · Official ratings', null, matches.map((m, k) => h('li', { class: 'rec-row', id: `rec-match-${k}` },
        rank(m.rank, matches), h('b', { class: 'rec-value stars' }, starText(m.official)),
        h('span', { class: 'rec-what' }, billedName(m.ids?.[0], m.a, `rec-match-${k}-a`), ' vs ', billedName(m.ids?.[1], m.b, `rec-match-${k}-b`),
          h('small', {}, `${((wd) => wd ? `${m.winner ?? `${m.a} and ${m.b}`} ${wd.short}` : `${m.winner === null ? 'No result' : `${m.winner} won`}, ${FINISH_WORDS[m.finish] ?? m.finish}`)(m.minutes !== undefined ? worded({ ...m, minutes: m.minutes, broken: false }) : null)} · ${page.showWord(m.kind)}`)),
        h('span', { class: 'rec-when' }, recordShow(m.week, m.day, m.town, `rec-match-${k}-show`)))), 'No rated matches yet.'),
      board('rec-crowds', 'Biggest crowds', 'Paid attendance, with the building\'s capacity beside it.', crowds.map((c, k) => h('li', { class: 'rec-row', id: `rec-crowd-${k}` },
        rank(c.rank, crowds), h('b', { class: 'rec-value num' }, c.attendance.toLocaleString('en-US')),
        h('span', { class: 'rec-what' }, page.venueLink(c.townId, c.town, `rec-crowd-${k}-venue`), h('small', {}, `of ${c.capacity.toLocaleString('en-US')}${c.attendance >= c.capacity ? ', sold out' : ''} · ${page.showWord(c.kind)}`)),
        h('span', { class: 'rec-when' }, recordShow(c.week, c.day, c.town, `rec-crowd-${k}-show`)))), 'No shows yet.'),
      board('rec-stars', 'Peak Drawing Power', 'Each wrestler\'s highest, once, kept after leaving.', stars.map((x, k) => h('li', { class: 'rec-row', id: `rec-star-${k}` },
        rank(x.rank, stars), h('b', { class: 'rec-value num' }, String(x.sp)),
        h('span', { class: 'rec-what rec-who' }, g.world.wrestlers[x.id] ? page.face(x.id, 24) : null, billedName(x.id, x.name, `rec-star-${k}-name`),
          h('small', {}, g.world.promotion?.roster.includes(x.id) ? 'on the roster' : 'no longer on the roster')),
        h('span', { class: 'rec-when note' }, `Week ${page.calendarWeek(Math.max(1, x.week)).weekOfYear} · ${page.spanOf(Math.max(1, x.week)).replace(/, \d{4}$/, '')}${page.calendarWeek(Math.max(1, x.week)).year !== season ? `, ${yearName(page.calendarWeek(Math.max(1, x.week)).year)}` : ''}`))), 'No Drawing Power recorded yet.'),
      // The feuds sold on a premise (D178), newest first: each names its premise and whether it paid off as the crowd wanted.
      prem.length ? board('rec-premises', 'Premise feuds', 'Feuds sold on a premise, newest first, and whether the blowoff was the payoff the crowd wanted.', prem.map((x, k) => h('li', { class: 'rec-row', id: `rec-premise-${k}` },
        h('span', { class: `rec-rank premise-mark ${x.paidOff ? 'payoff' : x.paidOff === false ? 'nopayoff' : ''}` }, x.paidOff ? '✓' : x.paidOff === false ? '✗' : '·'),
        h('b', { class: 'rec-value' }, PREMISE_TITLE[x.kind]),
        h('span', { class: 'rec-what' }, `${x.a} vs ${x.b}`, h('small', {}, premiseFeudNote(x))),
        h('span', { class: 'rec-when note' }, `Week ${page.calendarWeek(x.week).weekOfYear} · ${page.spanOf(x.week).replace(/, \d{4}$/, '')}`)))) : null),
    g.cards?.length ? h('section', { class: 'rec-board pc-check', id: 'rec-cards', 'aria-labelledby': 'rec-cards-h' },
      h('h4', { class: 'rec-h', id: 'rec-cards-h' }, 'Picture Cards'),
      h('p', { class: 'note rec-what' }, 'The printer\'s checklist: every card handed out, by number, as it was printed.'),
      h('ol', { class: 'rec-list pc-checklist' }, g.cards.map((c) => h('li', { class: 'rec-row', id: `rec-card-${c.no}` },
        h('span', { class: 'rec-rank' }, String(c.no)), page.cardFront(c, 'pc-card pc-thumb'),
        h('span', { class: 'rec-what' }, billedName(c.id, c.name, `rec-card-${c.no}-name`), c.other ? [' vs. ', billedName(c.other.id, c.other.name, `rec-card-${c.no}-other`)] : null,
          h('small', {}, c.kind === 'champion' ? `Champion · ${c.line}` : c.change ? `${c.line} · New portrait` : c.line)),
        h('span', { class: 'rec-when note' }, page.cardsLink(c, `rec-card-${c.no}-show`, `${dateShort(fromIsoDay(c.date))}, ${c.town}`)))))) : null,
    notes.length ? h('p', { class: 'note', id: 'records-notes' }, notes.join(' ')) : null);
}
/** The paper's record line (D162 part 2): an all-time record this week took outright, with the way to the Records. */
export function recordLine(r: WeekReport): HTMLElement | null {
  const set = newRecords(page.game!.reports, r.week);
  if (!set.length) return null;
  const words = set.map((x) => x.board === 'match'
    ? `${x.now.a} vs ${x.now.b}, ${starText(x.now.official)}, is the promotion's best match, past ${x.was.a} vs ${x.was.b} (${starText(x.was.official)})`
    : `${x.now.attendance.toLocaleString('en-US')} in ${x.now.town} is the promotion's biggest crowd, past ${x.was.attendance.toLocaleString('en-US')} in ${x.was.town}`);
  return h('p', { class: 'fp-record', id: 'fp-record' }, h('span', { class: 'label' }, 'New promotion record'), ' ', `${words.join('; ')}.`, ' ',
    h('button', { class: 'link', id: 'fp-records', onclick: () => openRecords('all') }, page.ic('books', 13), 'The Records'));
}

export type Reign = NonNullable<ReturnType<typeof titleOf>>['lineage'][number];
/** The reign a week's title change began (D167 slice 3): the new champion's, won that week. */
export function reignOf(r: WeekReport): Reign | null {
  if (r.champ?.kind !== 'new') return null;
  return titleOf(page.game?.world)?.lineage.findLast((x) => x.won === r.week) ?? null;
}
/** How a reign began, in a line: the night, the town, from whom, the finish and the official stars. */
export const wonLine = (x: Reign): string => `Won it ${nightLabel(x.won, x.day)} in ${townIn(page.game!.world, x.townId)}, ${x.from ? `from ${page.nameOf(x.from)}` : 'when it was vacant'}, ${x.finish}${x.starsRaw !== null ? `, ${starText(q4(x.starsRaw))} official` : ''}.`;
/**
 * A reign's photograph for the office wall (D167 slice 3), the same wherever it's shown: it's drawn from the champion's
 * ID with a fixed pose (only a mask changes it), so a turn or a birthday later doesn't retake it.
 */
export function championPhoto(x: Reign, anim: boolean, cls: string): HTMLElement {
  const t = titleOf(page.game?.world);
  return page.sceneSvg(() => championPhotoSvg(x.holder, { masked: isMaskedRingName(page.nameOf(x.holder)) }, `Photograph: ${page.nameOf(x.holder)}${t ? `, ${t.name}` : ''}, from ${nightLabel(x.won, x.day)}`, page.nameOf(x.holder)), `champ-pic ${cls}${anim ? ' pv-anim' : ''}`);
}
/** The Books' championship section, landed on from the wall. */
function openLineage(): void {
  page.openFile('books');
  const el = document.getElementById('lineage');
  if (el) { el.scrollIntoView({ block: 'start' }); el.focus({ preventScroll: true }); }
}
/**
 * The title changes hands (D167 slice 3): on the week's results, the new champion's photograph goes up on the office
 * wall beside the last few champions', once (it swings on its nail and settles; the flash goes off). The record says how
 * it was won; the Books keep the lineage with the same photographs.
 */
export function titleWall(r: WeekReport): HTMLElement | null {
  const x = reignOf(r), t = titleOf(page.game?.world);
  if (!x || !t) return null;
  const k = t.lineage.indexOf(x), before = t.lineage.slice(Math.max(0, k - 3), k);
  return h('figure', { class: 'title-wall', id: 'title-wall', onclick: (e: Event) => page.skipReveal(e.currentTarget as HTMLElement) },
    h('div', page.wallAttrs(), before.map((p) => championPhoto(p, false, 'tw-old')), page.startWhenSeen(championPhoto(x, page.firstReveal(`champ:${r.week}`), 'tw-new'))),
    h('figcaption', { class: 'tw-copy' },
      h('span', { class: 'label' }, `On the office wall · ${t.name}`),
      h('b', { id: 'tw-name' }, `${page.nameOf(x.holder)}, champion`),
      h('span', { id: 'tw-line' }, wonLine(x)),
      before.length ? h('span', { class: 'note' }, `Beside ${before.length === 1 ? 'the last champion' : `the last ${countWord(before.length)} champions`}: ${listNames(before.map((p) => page.nameOf(p.holder)))}.`) : h('span', { class: 'note' }, 'The first photograph on the wall.'),
      h('button', { class: 'link', id: 'tw-lineage', onclick: openLineage }, page.ic('books', 13), 'The lineage in the Books')));
}
/** The championship's lineage (D138): every reign, newest first, dated, with how it began and ended. */
function lineageTable(): HTMLElement | null {
  const t = titleOf(page.game?.world);
  if (!t) return null;
  const ENDED: Record<string, string> = { lost: 'lost it', retired: 'retired', departed: 'left', released: 'released' };
  const HOW: Record<string, string> = { clean: 'clean', dirty: 'dirty' };
  return h('div', { class: 'stack', style: 'gap: 6px', id: 'lineage', tabindex: -1 },
    h('p', { class: 'lineage-now' }, `${page.championLine()}.`),
    h('details', { class: 'fold-note', id: 'title-rules' }, h('summary', {}, 'How the title changes hands'),
      h('p', { class: 'note' }, 'Only on a clean or a dirty win in a title match at a big show; a DQ or a no contest leaves it where it is, and the champion\'s leaving vacates it. Prestige follows the title matches\' official ratings.')),
    t.lineage.length ? h('div', { class: 'scroll' }, h('table', { id: 'lineage-table' },
      h('tr', {}, h('th', {}, 'Champion'), h('th', {}, 'Won'), h('th', {}, 'From'), h('th', { class: 'r' }, 'Defenses'), h('th', {}, 'Ended')),
      t.lineage.slice().reverse().map((r) => h('tr', {},
        // The night it was won opens that week's Show File (D168): the bill, the house and the photograph.
        h('td', { class: 'lineage-who' }, championPhoto(r, false, 'lineage-pic'), page.nameOf(r.holder)), h('td', {}, page.game!.reports.some((x) => x.week === r.won) ? h('button', { class: 'link', id: `lineage-night-${r.won}`, onclick: () => page.openShow(r.won, `lineage-night-${r.won}`) }, Cap(page.dated(r.won))) : Cap(page.dated(r.won)), ` in ${townIn(page.game!.world, r.townId)}, ${HOW[r.finish] ?? r.finish}${r.starsRaw !== null ? `, ${starText(q4(r.starsRaw))} official` : ''}`),
        h('td', {}, r.from ? page.nameOf(r.from) : 'vacant'), h('td', { class: 'r num' }, String(r.defenses)),
        h('td', {}, r.ended === undefined ? 'reigning' : `${ENDED[r.endedBy ?? ''] ?? r.endedBy}, ${page.dated(r.ended)}`))))) : null);
}

/** The weeks a long run's charts show (D135 S3): the occupancy grid fits about this many. */
const RECENT_WEEKS = 26;
/** A long run's years in the Books (D135 S3): each closed year, and this one so far. */
function yearsTable(): HTMLElement | null {
  const g = page.game!, rows: YearFacts[] = [...(g.reviews ?? []), ...(g.year ? [g.year] : [])];
  if (!rows.length) return null;
  return h('div', { class: 'scroll' }, h('table', { id: 'years-table' },
    h('tr', {}, h('th', {}, 'Year'), h('th', { class: 'r' }, 'Weeks'), h('th', { class: 'r' }, 'Gate'), h('th', { class: 'r' }, 'Cash at the end'), h('th', {}, 'Best match'), h('th', { class: 'r' }, 'Blown off')),
    rows.slice().reverse().map((f) => h('tr', {},
      h('td', {}, `${yearName(f.year)}${g.year === f ? ' (so far)' : ''}`), h('td', { class: 'r num' }, String(f.weeks)), h('td', { class: 'r num' }, dollars(f.gate)),
      h('td', { class: 'r num' }, dollars(f.cashEnd)), h('td', {}, f.best ? `${f.best.a} vs ${f.best.b}, ${starText(f.best.official)}` : '—'), h('td', { class: 'r num' }, String(f.blowoffs))))));
}
