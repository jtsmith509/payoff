import { describe, expect, it } from 'vitest';
import { callsFor } from '../src/hub/calls';
import type { OfficeReason, WeekFacts } from '../src/hub/facts';

const base: WeekFacts = {
  step: 'cards', office: null, who: null, call: 'open', broadcastLater: false,
  results: false, review: false, finished: false, underpaid: [], pricesDiffer: false,
  headliner: false, planWarnings: 0, officeAnswered: true, bookerName: 'Stan',
};
const f = (o: Partial<WeekFacts>): WeekFacts => ({ ...base, ...o });

describe('callsFor', () => {
  it('renewal step: one owed renewal call titled with the wrestler', () => {
    const c = callsFor(f({ step: 'renewal', who: 'Sid Tully' }));
    expect(c).toHaveLength(2);
    expect(c[0]).toMatchObject({ kind: 'renewal', stamp: 'owed', title: 'Renewal — Sid Tully', panel: 'step' });
    expect(c[1]).toMatchObject({ kind: 'call', stamp: 'waiting', line: 'After the deals' });
  });

  it('recovery step: owed, panel step', () => {
    const c = callsFor(f({ step: 'recovery' }));
    expect(c[0]).toMatchObject({ kind: 'recovery', stamp: 'owed', panel: 'step' });
  });

  it('owner step owed for each reason gives the reason\'s title', () => {
    const titles: Array<[OfficeReason, string]> = [
      ['opening', 'Opening prices'], ['budget', "December's budget"], ['tv', "Channel 6's offer"],
      ['commission', 'The championship'], ['visitor', "The visitor's dates"], ['bids', 'The television bids'],
      ['held', 'The office'], ['changing', 'Office changes not confirmed'],
    ];
    for (const [reason, title] of titles) {
      const c = callsFor(f({ step: 'owner', office: reason })).filter((x) => x.kind === 'office');
      expect(c).toHaveLength(1);
      expect(c[0]).toMatchObject({ stamp: 'owed', title });
    }
    const changing = callsFor(f({ step: 'owner', office: 'changing' })).find((x) => x.kind === 'office')!;
    expect(changing.line).toBe('Confirm or undo them');
  });

  it('owner step not owed: no office call', () => {
    expect(callsFor(f({ step: 'owner', office: null })).some((x) => x.kind === 'office')).toBe(false);
  });

  it('the call is owed at the cards step while open, panel call', () => {
    const c = callsFor(f({ call: 'open' }));
    expect(c).toHaveLength(1);
    expect(c[0]).toMatchObject({ kind: 'call', stamp: 'owed', panel: 'call' });
  });

  it('the call is waiting before the cards, after the office', () => {
    const c = callsFor(f({ step: 'owner', office: 'opening' }));
    expect(c.find((x) => x.kind === 'call')).toMatchObject({ stamp: 'waiting', line: 'After the office' });
  });

  it('building: the call card reads Card in progress with panel step', () => {
    const c = callsFor(f({ call: 'building' }));
    expect(c).toHaveLength(1);
    expect(c[0]).toMatchObject({ kind: 'call', title: 'Card in progress', panel: 'step' });
  });

  it('called: no owed call', () => {
    expect(callsFor(f({ call: 'called' }))).toEqual([]);
    expect(callsFor(f({ call: 'booker' }))).toEqual([]);
  });

  it('broadcast later: waiting card after the call', () => {
    const c = callsFor(f({ broadcastLater: true }));
    expect(c.map((x) => x.kind)).toEqual(['call', 'broadcast']);
    expect(c[1]).toMatchObject({ stamp: 'waiting', line: 'After the card' });
  });

  it('broadcast step: owed', () => {
    const c = callsFor(f({ step: 'broadcast', call: 'called' }));
    expect(c).toHaveLength(1);
    expect(c[0]).toMatchObject({ kind: 'broadcast', stamp: 'owed', panel: 'step' });
  });

  it('refusal step: owed with the wrestler', () => {
    const c = callsFor(f({ step: 'refusal', who: 'Sid Tully', call: 'called' }));
    expect(c[0]).toMatchObject({ kind: 'refusal', stamp: 'owed', who: 'Sid Tully', panel: 'step' });
    expect(c[0]!.title).toContain('Sid Tully');
  });

  it('optional cards show only while their condition holds', () => {
    const c = callsFor(f({
      step: 'run', call: 'called',
      underpaid: [{ id: 'a', name: 'Ann' }, { id: 'b', name: 'Bo' }],
      pricesDiffer: true, headliner: true, planWarnings: 2,
    }));
    expect(c.map((x) => x.key)).toEqual(['underpaid:a', 'underpaid:b', 'prices', 'headliner', 'plans']);
    expect(c.every((x) => x.stamp === 'optional')).toBe(true);
    expect(c.filter((x) => x.kind === 'underpaid').every((x) => x.panel === 'office')).toBe(true);
    expect(c.find((x) => x.kind === 'prices')!.panel).toBe('office');
    expect(c.find((x) => x.kind === 'headliner')!.panel).toBe('headliner');
    const plans = c.find((x) => x.kind === 'plans')!;
    expect(plans.panel).toBe('plans');
    expect(plans.line).toContain('2');
    expect(callsFor(f({ step: 'run', call: 'called' }))).toEqual([]);
  });

  it('order: owed, then waiting, then optional', () => {
    const c = callsFor(f({ step: 'renewal', who: 'Sid Tully', pricesDiffer: true, broadcastLater: true }));
    expect(c.map((x) => x.stamp)).toEqual(['owed', 'waiting', 'waiting', 'optional']);
  });

  it('nothing at run with no optional: empty list', () => {
    expect(callsFor(f({ step: 'run', call: 'called' }))).toEqual([]);
  });
});
