import { describe, expect, it } from 'vitest';
import type { Cents, WeekCards } from '@payoff/engine';
import { weekList, type WeekListInput } from '../src/week-list';

const names: Record<string, string> = { a: 'Al Archer', b: 'Bob Birch', c: 'Cal Crane', d: 'Dee Day', e: 'Ed Ellis' };
const cents = (n: number) => n as Cents;
const proposal: WeekCards = { loop: { id: 'road', kind: 'loop', matches: [
  { id: 'one', wrestlers: ['a', 'b'], minutes: 8, plannedWinner: 'a', finish: 'clean' },
  { id: 'two', wrestlers: ['c', 'd'], minutes: 15, plannedWinner: 'c', finish: 'clean' },
] } };
const base: WeekListInput = {
  name: id => names[id]!, booker: 'Johnny Pike', cards: proposal, proposal, mine: () => false,
  result: m => names[m.plannedWinner] + ' wins ' + m.finish, term: 52, points: n => n.toFixed(2),
  prices: [{ where: 'Millbrook', before: 125, after: 125, towns: 1 }], answers: {},
  deals: [], pool: [], previous: [], plans: [], plan: p => 'Protect ' + names[p.who[0]!] + ' through October',
};
describe('the week before approval', () => {
  it('names the booker’s time changes after the one choice the player made', () => {
    const matches = proposal.loop.matches.map(m => ({ ...m, minutes: 10 }));
    const list = weekList({ ...base, cards: { loop: { ...proposal.loop, matches } }, mine: m => m.id === 'two' });
    expect(list.summary).toBe('This week: 1 bout');
    expect(list.rows.map(r => r.text)).toEqual([expect.stringContaining('Cal Crane')]);
    expect(list.staff).toContain('Johnny Pike books the other bout.');
    expect(list.adjustments).toEqual(['Road · Al Archer vs Bob Birch · 8 min → 10 min']);
  });
  it('lists the calls in the weekly record, keeping staff work together at the end', () => {
    const cards: WeekCards = { loop: { ...proposal.loop,
      matches: [{ ...proposal.loop.matches[0]!, plannedWinner: 'b', minutes: 12 }, proposal.loop.matches[1]!],
      segments: [{ id: 'speech', wrestlerId: 'a', targetId: 'b', tone: 'heat', at: { before: 'one' } }] },
      feuds: { declare: [{ a: 'a', b: 'b', by: 'owner' }], drop: [{ a: 'c', b: 'd', by: 'owner' }] } };
    const answers = { cards, owner: { ticketPrice: cents(150), hire: 'a', release: 'e', television: 'accept' as const },
      renewals: { 'renewal:c/1': { kind: 'accept' as const } } };
    const plans = [{ id: 'pin', made: 40, who: ['d'], kind: 'protect' as const, until: 43 }];
    const input: WeekListInput = { ...base, cards, mine: m => m.id === 'one', answers, plans, station: 'Channel 6',
      prices: [{ where: 'Millbrook', before: 125, after: 150, towns: 1 }, { where: 'Saturday', before: 200, after: 200, towns: 1 }],
      town: { before: 'Fairview', now: 'Millbrook' }, pool: [{ id: 'a', ask: { guarantee: 18000, points: 1 } }],
      deals: [{ id: 'c', deal: { guarantee: 25000, points: 2 }, old: { guarantee: 19000, points: 1 } },
        { id: 'e', deal: { guarantee: 10000, points: 1 } }] };
    const list = weekList(input);
    expect(list.summary).toContain('1 price, 1 signing');
    const text = list.rows.map(r => r.text);
    for (const line of ['Millbrook $1.25 → $1.50', 'Sign Al Archer · 52 weeks · $180 a week', 'Release Ed Ellis · $100 a week',
      'Renew Cal Crane · $190 a week', '→ $250 a week', 'Start feud · Al Archer and Bob Birch', 'End feud · Cal Crane and Dee Day',
      'Protect Dee Day through October', 'Fairview → Millbrook', 'Accept Channel 6', 'Bob Birch wins clean · 12 min',
      'Promo · Al Archer', 'before bout 1']) expect(text.some(t => t.includes(line)), line).toBe(true);
    expect(list.rows).toHaveLength(11);
    expect(list.staff).toBe('Johnny Pike books the other bout. Prices stay in 1 town.');
    // Reading a reloaded answer compares values across distinct object identities.
    const log = JSON.parse(JSON.stringify({ answers, plans, winOver: { town: 'Millbrook' } }));
    expect(weekList({ ...input, answers: log.answers, cards: log.answers.cards, plans: log.plans,
      town: { before: 'Fairview', now: log.winOver.town } })).toEqual(list);
  });
  it('says how the salary talks ended, and nothing about one still going (D253)', () => {
    const was = { guarantee: 19000, points: 1 }, offer = { kind: 'counter' as const, guarantee: cents(20000), points: 1.1 };
    const text = (answer: NonNullable<WeekListInput['answers']['renewals']>[string], now: { deal?: { guarantee: number; points: number }; leaving?: true }, pending?: string) =>
      weekList({ ...base, talks: true, ...(pending ? { pending } : {}), answers: { renewals: { 'renewal:c/1': answer } }, deals: [{ id: 'c', old: was, deal: was, ...now }] }).rows.map((r) => r.text);
    expect(text(offer, { deal: offer })).toEqual(['Sign Cal Crane · $190 a week · 1.00 pts → $200 a week · 1.10 pts · 52 weeks']);
    expect(text({ ...offer, last: 'pay' }, { deal: { guarantee: 21000, points: 1.2 } })).toEqual(['Sign Cal Crane · $190 a week · 1.00 pts → $210 a week · 1.20 pts · 52 weeks']);
    expect(text({ ...offer, weeks: 26 }, { deal: offer })[0]).toMatch(/· 26 weeks$/);
    expect(text(offer, { leaving: true })).toEqual(['Cal Crane walked out · $190 a week · 1.00 pts']);
    expect(text({ ...offer, last: 'let_go' }, { leaving: true })).toEqual(['Let Cal Crane go · $190 a week · 1.00 pts']);
    expect(text(offer, {}, 'renewal:c/1')).toEqual([]);
  });
  it('leaves unchanged pins out, records an unpin, and separates a deferred town from this week', () => {
    const pin = { id: 'pin', made: 39, who: ['b'], kind: 'protect' as const, until: 43 };
    expect(weekList({ ...base, previous: [pin], plans: [pin] }).rows).toEqual([]);
    expect(weekList({ ...base, previous: [pin] }).rows[0]?.text).toMatch(/Unpin/);
    expect(weekList({ ...base, town: { before: 'Fairview', now: 'Fairview', next: 'Lone Pine' } }).rows[0]?.text).toMatch(/next week/);
    expect(weekList(base).summary).toBe('You haven’t changed anything this week.');
  });
});
