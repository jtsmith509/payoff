/**
 * Side by side, in the Books (I476, backlog 117's Review 30): two weeks, months or years as one table of money in, money
 * out and profit, with how the shows ran and where the cash went under it. The sums are `periods.ts`'s; this draws them.
 */
import { overhead, promotionSpend, staffSalaries } from '@payoff/engine';
import { h, type Child } from '../dom';
import { CAME, pairs, pairWords, ratios, rounds, statement, WENT, whole, type Line, type PairKind, type PeriodName, type Statement } from '../periods';
import { board as page } from './board-page';
import { Cap, countWord, dollars, price } from './formatters';

/** The pair last chosen, and the lines opened, for the session. */
let picked: PairKind | null = null;
const opened = new Set<string>();

const money = (cents: number) => `${whole(cents) < 0 ? '−' : ''}${dollars(Math.abs(cents))}`;
const signed = (cents: number) => `${whole(cents) < 0 ? '−' : whole(cents) > 0 ? '+' : ''}${dollars(Math.abs(cents))}`;
/** The difference between two figures as they're printed. */
const moneyChange = (a: number, b: number) => { const d = whole(a) - whole(b); return d === 0 ? 'Same' : `${d < 0 ? '−' : '+'}$${Math.abs(d).toLocaleString('en-US')}`; };

/** How much of the period is here, and whether it held a big show. */
function extent(name: PeriodName, s: Statement): string {
  const weeks = s.weeks < s.of ? `${s.weeks} of ${s.of} weeks on file` : name.of ? `first ${s.of} of ${name.of} weeks` : s.of > 1 ? `${s.of} weeks` : null;
  return Cap([weeks, s.big.length ? `${countWord(s.big.length)} big show${s.big.length > 1 ? 's' : ''}` : 'no big show'].filter(Boolean).join(' · '));
}

export function comparePeriods(): Child[] | null {
  const g = page.game!, latest = g.reports.at(-1), first = g.reports[0], promotion = g.world.promotion;
  if (!latest || !first) return null;
  const all = pairs(latest.week, first.week);
  const pair = all.find((p) => p.kind === picked) ?? all.find((p) => p.kind === 'month') ?? all.find((p) => p.kind === 'months') ?? all[0];
  if (!pair) return null;
  const words = pairWords(pair), staff = staffSalaries(page.C);
  const costs = { booker: Number(staff.booker), announcer: Number(staff.announcer), advertising: Number(promotionSpend(promotion?.dials.promotion ?? 'normal', page.C)),
    overhead: Number(overhead(promotion?.staff.owner.grades.financialMgmt ?? 50, page.C)) };
  const now = statement(pair.after, g.reports, costs), then = statement(pair.before, g.reports, costs);
  const columns = [{ name: words.after, s: now }, { name: words.before, s: then }];

  const row = (label: Child, a: Child, b: Child, change: Child, cls = '') => h('tr', { class: cls },
    h('th', { scope: 'row' }, label), h('td', { class: 'r num' }, a, h('span', { class: 'ph-only note cmp-change' }, change)), h('td', { class: 'r num' }, b), h('td', { class: 'r num wide-only' }, change));
  const head = (title: string) => h('tr', { class: 'cmp-head' }, h('th', { colspan: '4', scope: 'colgroup' }, title));
  /** A side of the statement: each line, its parts under it when it's open, and the total. */
  const side = (keys: readonly string[], lines: (s: Statement) => readonly Line[], total: string) => {
    const sum = (s: Statement) => lines(s).reduce((a, x) => a + x.amount, 0);
    const rows = keys.flatMap((key) => {
      const a = lines(now).find((x) => x.key === key), b = lines(then).find((x) => x.key === key);
      if (!a && !b) return [];
      const label = (a ?? b)!.label, parts = [...new Set([...a?.parts ?? [], ...b?.parts ?? []].map((p) => p.label))], open = opened.has(key), id = `compare-${key}`;
      const part = (l: Line | undefined, name: string) => l?.parts.find((p) => p.label === name)?.amount ?? 0;
      const name = parts.length ? h('button', { class: 'link cmp-open', id, 'aria-expanded': String(open), onclick: () => { if (open) opened.delete(key); else opened.add(key); page.focusAfter = id; page.render(); } },
        label, h('span', { class: 'note', 'aria-hidden': 'true' }, ` ${open ? '▾' : '▸'}`)) : label;
      return [row(name, money(a?.amount ?? 0), money(b?.amount ?? 0), moneyChange(a?.amount ?? 0, b?.amount ?? 0)),
        ...(open ? parts.map((p) => row(p, money(part(a, p)), money(part(b, p)), moneyChange(part(a, p), part(b, p)), 'cmp-part')) : [])];
    });
    return [...rows, row(total, money(sum(now)), money(sum(then)), moneyChange(sum(now), sum(then)), 'cmp-total')];
  };

  const x = ratios(now), y = ratios(then);
  /** A rate, or why there isn't one: nothing to divide by, or not kept in an older save. */
  const rate = (label: string, means: string, a: number | null | undefined, b: number | null | undefined, show: (n: number) => string, change: (a: number, b: number) => string) => {
    const say = (n: number | null | undefined) => (n === undefined ? 'Not kept' : n === null ? 'None' : show(n));
    return row([label, h('span', { class: 'note' }, means)], say(a), say(b), a == null || b == null ? '—' : change(a, b), 'cmp-rate');
  };
  const percent = (n: number) => `${Math.round(100 * n)}%`;
  const points = (a: number, b: number) => { const d = Math.round(100 * a) - Math.round(100 * b); return d === 0 ? 'Same' : `${d < 0 ? '−' : '+'}${Math.abs(d)} point${Math.abs(d) === 1 ? '' : 's'}`; };
  const cents = (a: number, b: number) => { const d = Math.round(a) - Math.round(b); return d === 0 ? 'Same' : `${d < 0 ? '−' : '+'}${price(Math.abs(d))}`; };

  const either = (f: (s: Statement) => number) => f(now) !== 0 || f(then) !== 0;
  const cash = (label: string, f: (s: Statement) => number, show = signed) => row(label, show(f(now)), show(f(then)), moneyChange(f(now), f(then)));
  const parted = either((s) => s.paidAhead) || either((s) => s.paidBefore);
  const gap = Math.abs(now.of - then.of);
  const notes = [
    words.longer ? `${words.longer} is ${gap === 1 ? 'a week' : `${countWord(gap)} weeks`} longer, so its totals run higher.` : null,
    parted ? 'The December budget is paid in the fall and counted against the Classic it pays for, so cash and profit part ways until then.' : null,
    rounds(now) || rounds(then) ? 'Each line is rounded to the dollar, so a column can add up a dollar or two away from its total.' : null,
  ].filter((n): n is string => n !== null);

  return [
    h('label', { class: 'ledger-pick', for: 'compare-pick' }, h('span', { class: 'label' }, 'Compare'),
      h('select', { id: 'compare-pick', onchange: (e: Event) => {
        picked = (e.target as HTMLSelectElement).value as PairKind;
        page.focusAfter = 'compare-pick';
        page.render();
        page.announce(document.getElementById('compare-said')?.textContent ?? '');
      } }, all.map((p) => h('option', { value: p.kind, selected: p === pair }, pairWords(p).option)))),
    h('p', { class: 'ledger-said', id: 'compare-said' }, verdict(words, now, then)),
    h('div', { class: 'scroll' }, h('table', { class: 'ledger-table cmp-table', id: 'compare-table' },
      h('thead', {}, h('tr', {}, h('th', { scope: 'col' }, h('span', { class: 'sr-only' }, 'Line'), h('span', { class: 'ph-only note' }, 'The change is under each figure')),
        columns.map(({ name, s }) => h('th', { class: 'r', scope: 'col' }, h('b', {}, name.name), h('span', { class: 'note' }, name.dates), h('span', { class: 'note' }, extent(name, s)))),
        h('th', { class: 'r wide-only', scope: 'col' }, 'Change'))),
      h('tbody', {}, head('Money in'), side(CAME, (s) => s.came, 'Total in')),
      h('tbody', {}, head('Money out'), side(WENT, (s) => s.went, 'Total out')),
      h('tbody', {}, row('Profit', signed(now.profit), signed(then.profit), moneyChange(now.profit, then.profit), 'cmp-profit')),
      h('tbody', { id: 'compare-ran' }, head('How it ran'),
        rate('Seats filled', 'Tickets sold, out of every seat on sale', x.seats, y.seats, percent, points),
        rate('Money per ticket', 'The gate over the tickets sold', x.ticket, y.ticket, price, cents),
        rate('Profit per show', 'Profit over the nights that ran', x.show, y.show, signed, moneyChange),
        rate('Payroll', 'Guarantees and payoffs, out of the money in', x.payroll, y.payroll, percent, points)),
      h('tbody', { id: 'compare-cash' }, head('Cash'),
        cash('At the start', (s) => s.opening, money), cash('Profit', (s) => s.profit),
        either((s) => s.paidAhead) ? cash('December budget, paid ahead', (s) => -s.paidAhead) : null,
        either((s) => s.paidBefore) ? cash('December budget, already paid', (s) => s.paidBefore) : null,
        either((s) => s.unfiled) ? cash('Weeks not on file', (s) => s.unfiled) : null,
        row('At the end', money(now.closing), money(then.closing), moneyChange(now.closing, then.closing), 'cmp-total')))),
    notes.length ? h('p', { class: 'note', id: 'compare-notes' }, notes.join(' ')) : null,
  ];
}

/** The one thing to read first: which period made more, and how much of the difference came in and how much went out. */
export function verdict(words: { readonly before: PeriodName; readonly after: PeriodName }, now: Statement, then: Statement): string {
  // The differences are the table's own: between the printed totals, so the sentence and the columns never disagree.
  const out = (s: Statement) => s.went.reduce((x, l) => x + l.amount, 0);
  const d = whole(now.profit) - whole(then.profit), a = words.after.name, b = words.before.name;
  const made = (s: Statement) => `${whole(s.profit) < 0 ? 'lost' : 'made'} ${dollars(Math.abs(s.profit))}`;
  if (d === 0) return `${a} and ${b} each ${made(now)}.`;
  const cameIn = whole(now.cashIn) - whole(then.cashIn), wentOut = whole(out(now)) - whole(out(then));
  const said = (n: number, more: string) => (n === 0 ? null : `$${Math.abs(n).toLocaleString('en-US')} ${n > 0 ? 'more' : 'less'} ${more}`);
  return `${a} ${made(now)}. ${b} ${made(then)}. ${Cap([said(cameIn, 'came in'), said(wentOut, 'went out')].filter(Boolean).join(' and '))}.`;
}
