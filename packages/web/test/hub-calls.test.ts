import { describe, expect, it } from 'vitest';
import { callsFor } from '../src/hub/calls';
import { callAction } from '../src/hub/model';
import type { OfficeReason, WeekFacts } from '../src/hub/facts';

const base: WeekFacts = {
  step: 'cards', office: null, who: null, call: 'open', broadcastLater: false,
  results: false, review: false, finished: false, resultsNext: null, planAsk: false, cardsBlocked: null, fault: null, officeNext: null,
  underpaid: [], pricesDiffer: false, pricesKept: false, headliner: null, planWarnings: 0, officeAnswered: true, bookerName: 'Stan',
  renewalKey: null, refusalKey: null, planConflict: null,
};
const f = (o: Partial<WeekFacts>): WeekFacts => ({ ...base, ...o });

describe('callsFor', () => {
  it('renewal step: one owed renewal call titled with the wrestler', () => {
    const c = callsFor(f({ step: 'renewal', who: 'Sid Tully' }));
    expect(c).toHaveLength(2);
    expect(c[0]).toMatchObject({ kind: 'renewal', stamp: 'owed', title: 'Sid Tully · Contract up this week', panel: 'step' });
    expect(c[1]).toMatchObject({ kind: 'call', stamp: 'waiting', line: 'After the deals' });
  });

  it('last week’s big news comes before the other business, one row however much there is (I501)', () => {
    const gone = { stamp: 'Gone', text: 'Milt Sutter has left the promotion.', head: 'Milt Sutter · Gone', brief: 'Left the promotion last week', id: 'C0009' };
    const off = { stamp: 'Off the air', text: 'Channel 6 isn’t renewing.', head: 'Channel 6 · Off the air', brief: 'The station isn’t renewing', letter: true as const };
    const one = callsFor(f({ news: [gone], pricesDiffer: true }));
    expect(one.map((c) => c.kind)).toEqual(['call', 'news', 'prices']);
    expect(one[1]).toMatchObject({ stamp: 'optional', title: 'Milt Sutter · Gone', line: 'Left the promotion last week' });
    expect(callAction(one[1]!)).toBe('Open file');
    expect(callAction(callsFor(f({ news: [off] }))[1]!)).toBe('Read letter');
    const two = callsFor(f({ news: [gone, off] })).filter((c) => c.kind === 'news');
    expect(two).toHaveLength(1);
    expect(two[0]).toMatchObject({ title: 'Milt Sutter · Gone', line: 'And Channel 6 · Off the air' });
    expect(callAction(two[0]!)).toBe('Read the paper');
    expect(callsFor(f({ news: [gone, off, gone] }))[1]!.line).toBe('And two more stories in the paper');
    expect(callsFor(f({ news: [] })).some((c) => c.kind === 'news')).toBe(false);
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
    expect(changing.line).toBe('Confirm them to go on');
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

  it('building: the call card reads Finish card with panel step', () => {
    const c = callsFor(f({ call: 'building' }));
    expect(c).toHaveLength(1);
    expect(c[0]).toMatchObject({ kind: 'call', title: 'Finish card', line: 'The card is started', panel: 'step' });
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

  it('a raise that can be answered three ways asks for an answer, and says when a last price is waiting (D257)', () => {
    const one = (more: object) => callsFor(f({ step: 'run', call: 'called', underpaid: [{ id: 'a', name: 'Al Vance', sore: false, champ: false, state: 'raise', talks: true, ...more }] })).find((c) => c.kind === 'underpaid')!;
    expect(one({})).toMatchObject({ title: 'Al Vance wants a raise', act: 'Answer letter' });
    expect(one({ named: true })).toMatchObject({ line: 'Named a last price', act: 'Answer letter' });
    expect(one({ state: 'answered' })).toMatchObject({ title: 'Al Vance', act: 'Read letter' });
  });
  it('the underpaid come as one call, the champion apart (the 0.66.0 playtest)', () => {
    const p = (id: string, sore = false, champ = false) => ({ id, name: id.toUpperCase(), sore, champ });
    const c = callsFor(f({ step: 'run', call: 'called', underpaid: [p('a', true), p('b'), p('c'), p('d', true), p('e'), p('f'), p('g', false, true)] }));
    expect(c.filter((x) => x.kind === 'underpaid').map((x) => [x.key, x.title, x.line])).toEqual([
      ['underpaid:g', 'G wants a raise', 'The champion is short on pay'],
      ['underpaid', 'Six wrestlers below market rate', 'Two are sore about it, four are short on pay'],
    ]);
    expect(c.find((x) => x.key === 'underpaid')).toMatchObject({ panel: 'office', stamp: 'optional' });
    expect(c.find((x) => x.key === 'underpaid')!.who).toBeUndefined();
  });
  it('one underpaid wrestler keeps a call of his own', () => {
    const c = callsFor(f({ step: 'run', call: 'called', underpaid: [{ id: 'a', name: 'Ann', sore: true, champ: false }] }));
    expect(c.filter((x) => x.kind === 'underpaid').map((x) => [x.key, x.line])).toEqual([['underpaid:a', 'Sore about the pay']]);
  });
  it('an underpaid row says what can be done now (copy audit §1, Version 231)', () => {
    const one = (state: 'raise' | 'raised' | 'renewal' | 'before-office' | 'next-week' | 'none') => callsFor(f({ step: 'run', call: 'called', underpaid: [{ id: 'w', name: 'The Weasel', sore: false, champ: false, state, renewalWeek: '45 · Mon. Nov. 3' }] })).filter((x) => x.kind === 'underpaid');
    expect(one('renewal').map((x) => [x.title, x.line, callAction(x)])).toEqual([['The Weasel wants a raise', 'Renewal in Week 45 · Mon. Nov. 3', 'Read letter']]);
    expect(one('raise').map((x) => [x.title, x.line, callAction(x)])).toEqual([['The Weasel wants a raise', 'Short on pay', 'Offer raise']]);
    expect(one('raised').map((x) => [x.title, x.line, callAction(x)])).toEqual([['The Weasel', 'Raise approved · Starts when the week runs', 'Read letter']]);
    expect(one('next-week')[0]).toMatchObject({ line: 'Revisit next week', act: 'Read letter', letter: 'underpaid:w' });
    expect(one('before-office')[0]).toMatchObject({ line: 'At the Office after the first decisions', act: 'Read letter' });
    expect(one('none')).toEqual([]);
  });
  it('a group of underpaid offers raises only when one can be given now', () => {
    const p = (id: string, state: 'raise' | 'renewal' | 'raised' | 'none') => ({ id, name: id.toUpperCase(), sore: false, champ: false, state, renewalWeek: '45 · Mon. Nov. 3' });
    const grp = (...ps: ReturnType<typeof p>[]) => callsFor(f({ step: 'run', call: 'called', underpaid: ps })).filter((x) => x.kind === 'underpaid');
    expect(grp(p('a', 'raise'), p('b', 'renewal')).map((x) => [x.key, callAction(x)])).toEqual([['underpaid', 'Offer raises']]);
    expect(grp(p('a', 'renewal'), p('b', 'renewal')).map((x) => [x.key, callAction(x)])).toEqual([['underpaid', 'Read letters']]);
    expect(grp(p('a', 'renewal'), p('b', 'renewal'))[0]!.line).toBe('Renewal in Week 45 · Mon. Nov. 3');
    expect(grp(p('a', 'raised'), p('b', 'raise'))[0]!.line).toBe('One raise approved');
    expect(grp(p('a', 'none'), p('b', 'raise'))[0]).toMatchObject({ key: 'underpaid:b', title: 'B wants a raise', act: 'Offer raise', letter: 'underpaid:b' });
    // The row opens the first letter that can be answered: the sore ones lie on top.
    expect(grp(p('a', 'renewal'), p('b', 'raise'), { ...p('c', 'raise'), sore: true })[0]).toMatchObject({ key: 'underpaid', letter: 'underpaid:c' });
    expect(grp(p('a', 'none'), p('b', 'none'))).toEqual([]);
  });
  it('optional cards show only while their condition holds', () => {
    const c = callsFor(f({
      step: 'run', call: 'called',
      underpaid: [{ id: 'a', name: 'Ann', sore: false, champ: false }],
      pricesDiffer: true, headliner: { label: 'Lamplight Classic', weeks: 11, out: null }, planWarnings: 2,
    }));
    expect(c.map((x) => x.key)).toEqual(['underpaid:a', 'prices', 'headliner', 'plans']);
    expect(c.every((x) => x.stamp === 'optional')).toBe(true);
    expect(c.filter((x) => x.kind === 'underpaid').every((x) => x.panel === 'office')).toBe(true);
    expect(c.find((x) => x.kind === 'prices')!.panel).toBe('office');
    expect(c.find((x) => x.kind === 'headliner')!.panel).toBe('headliner');
    const plans = c.find((x) => x.kind === 'plans')!;
    expect(plans.panel).toBe('plans');
    expect(plans.line).toContain('2');
    expect(callsFor(f({ step: 'run', call: 'called' }))).toEqual([]);
  });

  // The 0.66.0 playtest (proposal A): Play ahead stopped on a plan and the button said "Answer: Your plans" while the list
  // called the row optional.
  it('a Play ahead stop on a plan: the plans row is owed, as the button says', () => {
    const c = callsFor(f({ step: 'run', call: 'called', planAsk: true, planWarnings: 0 }));
    expect(c.find((x) => x.kind === 'plans')).toMatchObject({ key: 'plans', stamp: 'owed', title: 'Your plans', line: 'Play ahead stopped: answer your plans', panel: 'plans' });
  });
  it('a stop for the Classic is owed under its own name (I489)', () => {
    const c = callsFor(f({ step: 'run', call: 'mine', planAsk: true, classicAsk: true }));
    expect(c.find((x) => x.kind === 'plans')).toMatchObject({ stamp: 'owed', title: 'The Classic', line: 'Nothing left to settle there', panel: 'plans' });
  });
  it('plans with warnings and no stop: the row stays optional', () => {
    const c = callsFor(f({ step: 'run', call: 'called', planAsk: false, planWarnings: 2 }));
    expect(c.find((x) => x.kind === 'plans')).toMatchObject({ stamp: 'optional', line: '2 plans need a look' });
  });

  it('order: owed, then waiting, then optional', () => {
    const c = callsFor(f({ step: 'renewal', who: 'Sid Tully', pricesDiffer: true, broadcastLater: true }));
    expect(c.map((x) => x.stamp)).toEqual(['owed', 'waiting', 'waiting', 'optional']);
  });

  it('the fault comes first: the engine refused an answer', () => {
    const c = callsFor(f({ step: 'run', call: 'called', planWarnings: 1, fault: { key: 'cards', message: 'X is booked twice' } }));
    expect(c[0]).toEqual({ key: 'fault', kind: 'fault', stamp: 'owed', title: 'That won\'t work', line: 'X is booked twice', panel: 'step' });
    expect(c.map((x) => x.kind)).toEqual(['fault', 'plans']);
  });

  it('a fault stands for its own step: the refused renewal is not owed twice', () => {
    const c = callsFor(f({ step: 'renewal', fault: { key: 'renewal:1:a', message: 'No such offer' } }));
    expect(c.filter((x) => x.stamp === 'owed').map((x) => x.kind)).toEqual(['fault']);
  });

  it('recovery\'s line: a broken finish to settle', () => {
    expect(callsFor(f({ step: 'recovery' }))[0]!.line).toBe('A broken finish to settle');
  });

  it('a waiting Office card at renewal and recovery when the Office will be owed after them', () => {
    const r = callsFor(f({ step: 'renewal', who: 'Sid Tully', officeNext: 'budget' })).find((x) => x.kind === 'office');
    expect(r).toMatchObject({ stamp: 'waiting', title: "December's budget", line: 'After the deals' });
    const v = callsFor(f({ step: 'recovery', officeNext: 'budget' })).find((x) => x.kind === 'office');
    expect(v).toMatchObject({ stamp: 'waiting', title: "December's budget", line: 'After the broken finish' });
    expect(callsFor(f({ step: 'renewal', officeNext: null })).some((x) => x.kind === 'office')).toBe(false);
  });

  it('the card in progress opens the Card tab', () => {
    expect(callsFor(f({ call: 'building' })).find((x) => x.kind === 'call')).toMatchObject({ tab: 'card' });
  });

  it('mine: no owed call at the cards', () => {
    expect(callsFor(f({ call: 'mine' }))).toEqual([]);
  });

  it('a broadcast pick to follow at the refusal step still shows waiting', () => {
    const c = callsFor(f({ step: 'refusal', who: 'Sid Tully', call: 'called', broadcastLater: true }));
    expect(c.find((x) => x.kind === 'broadcast')).toMatchObject({ stamp: 'waiting' });
  });

  it('a broadcast that stopped to ask is its own call: the pick is made, and the show is waiting', () => {
    const at = (live: boolean) => callsFor(f({ step: 'broadcast', call: 'called', live })).find((x) => x.kind === 'broadcast');
    expect(at(false)).toMatchObject({ title: 'The broadcast pick', line: 'Choose what goes on air' });
    expect(at(true)).toMatchObject({ key: 'broadcast', stamp: 'owed', title: 'The live call', line: 'You’re on the air, and they need an answer', panel: 'step' });
  });

  it('waiting rows carry what they wait on', () => {
    expect(callsFor(f({ step: 'renewal', call: 'open' })).find((x) => x.kind === 'call')).toMatchObject({ stamp: 'waiting', after: 'deals' });
    expect(callsFor(f({ step: 'owner', office: 'opening', call: 'open' })).find((x) => x.kind === 'call')).toMatchObject({ stamp: 'waiting', after: 'office' });
    expect(callsFor(f({ step: 'recovery', call: 'open' })).find((x) => x.kind === 'call')).toMatchObject({ stamp: 'waiting', after: 'recovery' });
    expect(callsFor(f({ step: 'renewal', officeNext: 'budget' })).find((x) => x.kind === 'office')).toMatchObject({ stamp: 'waiting', after: 'deals' });
    expect(callsFor(f({ step: 'recovery', officeNext: 'budget' })).find((x) => x.kind === 'office')).toMatchObject({ stamp: 'waiting', after: 'recovery' });
    expect(callsFor(f({ step: 'cards', broadcastLater: true })).find((x) => x.kind === 'broadcast')).toMatchObject({ stamp: 'waiting', after: 'card' });
    expect(callsFor(f({ step: 'refusal', broadcastLater: true })).find((x) => x.kind === 'broadcast')).toMatchObject({ stamp: 'waiting', after: 'refusal' });
  });

  it('the headliner row: the Classic, the weeks to it, and what to do', () => {
    const row = (h: WeekFacts['headliner']) => callsFor(f({ headliner: h })).find((x) => x.kind === 'headliner')!;
    expect(row({ label: 'Lamplight Classic', weeks: 11, out: null })).toMatchObject({ title: 'Lamplight Classic', line: '11 cards to book before it', act: 'Choose headliner' });
    expect(row({ label: 'Lamplight Classic', weeks: 1, out: null }).line).toBe('1 card to book before it');
    expect(row({ label: 'Lamplight Classic', weeks: 0, out: null }).line).toBe('This week');
    expect(row({ label: 'Lamplight Classic', weeks: 6, out: 'Hale' })).toMatchObject({ line: 'Hale is out', act: 'Replace headliner' });
  });

  it('nothing at run with no optional: empty list', () => {
    expect(callsFor(f({ step: 'run', call: 'called' }))).toEqual([]);
  });

  it('a renewal step carries its letter', () => {
    expect(callsFor(f({ step: 'renewal', who: 'Sid Tully', renewalKey: 'renewal:k1' }))[0]).toMatchObject({ kind: 'renewal', letter: 'renewal:k1' });
  });
  it('a refusal carries its letter', () => {
    const c = callsFor(f({ step: 'refusal', who: 'Rocky Oakes', refusalKey: 'refusal:r1', call: 'called' }));
    expect(c.find((x) => x.kind === 'refusal')).toMatchObject({ letter: 'refusal:r1' });
  });
  it('the underpaid and prices carry their letters', () => {
    const p = (id: string, champ = false) => ({ id, name: id.toUpperCase(), sore: false, champ });
    const c = callsFor(f({ step: 'run', call: 'called', pricesDiffer: true, underpaid: [p('a'), p('b'), p('g', true)] }));
    expect(c.filter((x) => x.kind === 'underpaid' || x.kind === 'prices').map((x) => [x.key, x.letter])).toEqual([
      ['underpaid:g', 'underpaid:g'], ['underpaid', 'underpaid:a'], ['prices', 'prices'],
    ]);
    const one = callsFor(f({ step: 'run', call: 'called', underpaid: [p('a')] }));
    expect(one.find((x) => x.kind === 'underpaid')).toMatchObject({ letter: 'underpaid:a' });
  });
  it('a kept price drops the Ticket prices call (final review: Home kept it after Keep)', () => {
    expect(callsFor(f({ step: 'run', call: 'called', pricesDiffer: true, pricesKept: true })).some((x) => x.kind === 'prices')).toBe(false);
    expect(callsFor(f({ step: 'run', call: 'called', pricesDiffer: true, pricesKept: false })).some((x) => x.kind === 'prices')).toBe(true);
  });
  it('recovery, office and broadcast calls have no letter', () => {
    const c = [
      ...callsFor(f({ step: 'recovery' })), ...callsFor(f({ step: 'owner', office: 'budget' })), ...callsFor(f({ step: 'broadcast', call: 'called' })),
    ].filter((x) => x.kind === 'recovery' || x.kind === 'office' || x.kind === 'broadcast');
    expect(c.length).toBe(3);
    for (const x of c) expect(x.letter).toBeUndefined();
  });
});
