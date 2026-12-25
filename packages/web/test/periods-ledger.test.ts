/**
 * Side by side (I476) against the engine's own ledger: a season with a December budget committed, raised once and cut once, read
 * back from its saved weeks. Every line of the statement is the sum of the ledger entries it stands for, to the cent.
 */
import { beforeAll, describe, expect, it } from 'vitest';
import { constantsHash, loadPinnedConstants } from '@payoff/constants';
import { ENGINE_VERSION, overhead, promotionSpend, RULESET_VERSION, staffSalaries, STANDARD_SCENARIO, startRoadToDecember, stepWeek, takeProposal, type OwnerDecisions, type TickResult, type WeekAnswers, type World } from '@payoff/engine';
import { statement, type WeeklyCosts } from '../src/periods';
import { weekReport, type WeekReport } from '../src/report';
import { checkSave, saveText, type Save } from '../src/save';
import { packReports, unpackReports } from '../src/year';

const C = loadPinnedConstants();
const opening = startRoadToDecember({ seed: 2, scenarioId: STANDARD_SCENARIO, engineVersion: ENGINE_VERSION, rulesetVersion: RULESET_VERSION, constantsHash: constantsHash(C) }, C, { economy: { version: 2 } });
const start: World = opening.world, reports: WeekReport[] = [], ledger: Array<{ week: number; account: string; amount: number }> = [];
let end: World = start, weekly: WeeklyCosts;
/** The December budget is committed in October, raised in one week and cut in another. */
const COMMITTED = 40;
const CHANGES: Readonly<Record<number, { production: number; promotion: number }>> = { 44: { production: 1_000_00, promotion: 0 }, 47: { production: -400_00, promotion: -200_00 } };

function play(world: World): TickResult {
  let a: WeekAnswers = {};
  for (let guard = 0; guard < 30; guard++) {
    const s = stepWeek(world, C, a);
    if (s.kind === 'done') return s.result;
    if (s.kind !== 'decision') throw new Error(s.message);
    const week = world.week + 1, change = CHANGES[week];
    a = s.decision.kind === 'owner' ? { ...a, owner: { ...s.decision.proposal, ...(week === COMMITTED ? { eventBudget: { production: 1_500_00, promotion: 600_00 } } : {}), ...(change ? { eventBudgetChange: change } : {}) } as OwnerDecisions } : takeProposal(a, s.decision);
  }
  throw new Error('too many decisions');
}

beforeAll(() => {
  const promo = start.promotion!, staff = staffSalaries(C);
  weekly = { booker: staff.booker, announcer: staff.announcer, advertising: promotionSpend(promo.dials.promotion, C), overhead: overhead(promo.staff.owner.grades.financialMgmt, C) };
  while (end.week < 51) {
    const r = play(end);
    reports.push(weekReport(end, r));
    ledger.push(...r.ledger.map((e) => ({ week: r.summary.calendar.week, account: e.account, amount: Number(e.amount) })));
    end = r.world;
  }
}, 60_000);

const taken = (from: number, to: number, ...accounts: string[]) => ledger.filter((e) => e.week >= from && e.week <= to && accounts.includes(e.account)).reduce((a, e) => a + e.amount, 0);
/** The same as money spent. Subtracted, so that nothing spent is 0 and not −0. */
const spent = (from: number, to: number, ...accounts: string[]) => 0 - taken(from, to, ...accounts);

describe('a statement against the ledger', () => {
  it('keeps what a change to the December budget paid or got back', () => {
    const changed = reports.filter((r) => r.budget?.adjusted);
    expect(changed.map((r) => r.week)).toEqual([44, 47]);
    for (const r of changed) expect(r.budget!.paid).toBe(spent(r.week, r.week, 'event_budget'));
    expect(changed[0]!.budget!.paid).toBeGreaterThan(0);
    expect(changed[1]!.budget!.paid).toBeLessThan(0);
    // A first commitment has nothing to keep: its two figures are what was paid.
    const first = reports.find((r) => r.budget && !r.budget.adjusted)!;
    expect('paid' in first.budget!).toBe(false);
    expect(first.budget!.production + first.budget!.promotion).toBe(spent(first.week, first.week, 'event_budget'));
  });

  for (const [name, from, to] of [['October', 40, 43], ['November', 44, 47], ['December to the Classic', 48, 51], ['one week', 45, 45]] as const) it(`adds up to the cent: ${name}`, () => {
    const s = statement({ from, to }, reports, weekly), at = (key: string) => [...s.came, ...s.went].find((x) => x.key === key)?.amount ?? 0;
    expect(at('gate')).toBe(taken(from, to, 'gate'));
    expect(at('concessions')).toBe(taken(from, to, 'concessions'));
    expect(at('wrestlers')).toBe(spent(from, to, 'payoff', 'guarantee', 'attraction_fee'));
    expect([at('halls'), at('travel'), at('production')]).toEqual([spent(from, to, 'rent'), spent(from, to, 'travel'), spent(from, to, 'production')]);
    expect(at('office')).toBe(spent(from, to, 'staff_booker', 'staff_announcer', 'promotion', 'overhead'));
    expect(at('settled')).toBe(spent(from, to, 'refusal_payoff', 'make_it_right', 'retainer'));
    // The budget is charged where the Classic is, whenever it was paid.
    expect(at('classic')).toBe(to === 51 ? spent(1, 51, 'event_budget') : 0);
    const cash = ledger.filter((e) => e.week >= from && e.week <= to).reduce((a, e) => a + e.amount, 0);
    expect(s.closing - s.opening).toBe(cash);
    expect(s.opening + s.profit - s.paidAhead + s.paidBefore + s.unfiled).toBe(s.closing);
    expect(s.payroll).toBe(spent(from, to, 'payoff', 'guarantee'));
    expect(taken(from, to, 'guarantee')).toBeLessThan(0);
  });

  it('reads the same from the archive and a reloaded save, and a save with a broken amount is refused', () => {
    const kept = unpackReports(packReports(reports)) as WeekReport[], span = { from: 44, to: 47 };
    expect(statement(span, kept, weekly)).toEqual(statement(span, reports, weekly));
    const id = { engine: ENGINE_VERSION, compatible: [] as string[], constantsHash: constantsHash(C), rulesetVersion: RULESET_VERSION, scenarioIds: [opening.scenario.id as string] };
    const save = (rs: WeekReport[]): Save => ({ v: 2, engine: ENGINE_VERSION, world: end, scenario: opening.scenario, answers: {}, answersWeek: end.week + 1, reports: rs, verdict: null, draft: null });
    const read = (rs: WeekReport[]) => checkSave(JSON.parse(saveText(save(rs))), id);
    const back = read(reports);
    if (typeof back === 'string') throw new Error(back);
    expect(back.reports.find((r) => r.week === 47)!.budget!.paid).toBe(reports.find((r) => r.week === 47)!.budget!.paid);
    for (const paid of ['600', 12.5, null]) expect(typeof read(reports.map((r) => (r.week === 47 ? { ...r, budget: { ...r.budget!, paid: paid as never } } : r)))).toBe('string');
  });
});
