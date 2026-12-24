import { describe, expect, it } from 'vitest';
import { feudGrade } from '@payoff/engine';
import { HARD_HEAT_WIDTHS, bookerShort, changeMark, callAction, frameModel, heatShown, homeLists, hottestFeud, hubModel, loopSpan, prestigeText, roadLine, tileFeud } from '../src/hub/model';
import type { BigState } from '../src/hub/model';
import type { FrameFacts, HubFacts } from '../src/hub/facts';
import type { Call } from '../src/hub/facts';

describe('prestigeText', () => {
  it('rounds and groups', () => {
    expect(prestigeText(1240.4)).toBe('Prestige 1,240');
    expect(prestigeText(0)).toBe('Prestige 0');
    expect(prestigeText(18234.6)).toBe('Prestige 18,235');
    expect(prestigeText(-3)).toBe('Prestige 0');
  });
  it('no promotion (a fold), or no number: a dash', () => {
    expect(prestigeText(null)).toBe('Prestige —');
    expect(prestigeText(NaN)).toBe('Prestige —');
  });
});

describe('changeMark', () => {
  it('marks up, down, flat and none', () => {
    expect(changeMark(12)).toEqual({ text: '▲ 12', dir: 'up' });
    expect(changeMark(-3)).toEqual({ text: '▼ 3', dir: 'down' });
    expect(changeMark(0)).toEqual({ text: '—', dir: 'flat' });
    expect(changeMark(null)).toBeNull();
  });
});

const ff: FrameFacts = { view: 'home', cash: 9855700, prestige: 1240, countdown: null, owed: 0, results: false, review: false };

describe('frameModel', () => {
  it('lists the tabs in order with labels', () => {
    const m = frameModel(ff);
    expect(m.tabs.map((t) => t.view)).toEqual(['home', 'card', 'roster', 'feuds', 'circuit', 'books', 'inbox', 'office']);
    expect(m.tabs.map((t) => t.label)).toEqual(['Home', 'Card', 'Roster', 'Feuds', 'Circuit', 'Books', 'Inbox', 'Office']);
    expect(m.phoneTabs).toEqual(['home', 'card', 'roster', 'feuds']);
    expect(m.more).toEqual(['circuit', 'books', 'inbox', 'office']);
  });
  it('badges: Home owed, null at zero', () => {
    const none = frameModel(ff).tabs;
    expect(none.every((t) => t.badge === null)).toBe(true);
    const m = frameModel({ ...ff, owed: 2 }).tabs;
    expect(m.find((t) => t.view === 'home')!.badge).toBe(2);
    expect(m.find((t) => t.view === 'card')!.badge).toBeNull();
  });
  it('the Inbox carries no count: no unread fact, never a badge', () => {
    expect('inboxUnread' in ff).toBe(false);
    // An old caller's unread count is ignored.
    const m = frameModel({ ...ff, owed: 2, inboxUnread: 5 } as FrameFacts).tabs;
    expect(m.find((t) => t.view === 'inbox')!.badge).toBeNull();
  });
  it('Prestige with no promotion reads a dash', () => {
    expect(frameModel({ ...ff, prestige: null }).prestige).toBe('Prestige —');
  });
  it('marks the current tab', () => {
    expect(frameModel({ ...ff, view: 'roster' }).tabs.filter((t) => t.current).map((t) => t.view)).toEqual(['roster']);
  });
  it('formats cash and prestige, passes the countdown', () => {
    const countdown = { id: 'classic', label: 'The Classic', weeks: 4 };
    const m = frameModel({ ...ff, countdown });
    expect(m.cash).toBe('$98,557');
    expect(m.prestige).toBe('Prestige 1,240');
    expect(m.countdown).toEqual(countdown);
  });
  it('hides the tabs at results and review', () => {
    expect(frameModel(ff).tabsHidden).toBe(false);
    expect(frameModel({ ...ff, results: true }).tabsHidden).toBe(true);
    expect(frameModel({ ...ff, review: true }).tabsHidden).toBe(true);
  });
});

const fighter = (id: string, name: string, side: string) => ({ id, name, side, style: 'Brawler' });
const hf: HubFacts = {
  step: 'cards', call: 'open', started: false, owedTitle: null,
  night: { kind: 'big', label: 'Saturday night', date: 'Oct. 4', town: 'Port Quinlan', seats: 4000 },
  pair: [fighter('c', 'Condor', 'Heel'), fighter('t', 'Tully', 'Face')],
  heat: { text: '1.56', arrow: '▲', pct: 28 }, price: '$1.75', house: null, take: null, road: { kind: 'range', lo: 2754, hi: 3100, nights: 4 }, classic: null,
  called: null, bookerName: 'Stan', goal: null, plannedEnd: null,
  star: { id: 's', name: 'Condor', power: 71 },
  feud: { aId: 'a', bId: 'b', aName: 'Condor', bName: 'Tully', heat: { text: '1.56', arrow: '', pct: 28 }, hottest: true },
  gate: { lately: 410000, weeks: [300000, 350000, 410000], n: 4 },
  date: { label: 'The Classic', weeks: 6, classic: true, headliner: false, headlinerOut: null, carry: 2, where: null },
  courier: true, letter: null,
};
const call: Call = { key: 'k', kind: 'call', stamp: 'owed', title: 't', line: '', panel: 'call' };

describe('roadLine (Ringside A06)', () => {
  it('the week, its days and its towns, each only when there are some', () => {
    expect(roadLine(3, ['Tue', 'Wed', 'Thu', 'Fri'], 4)).toBe('On the road · Week 3 · Tue–Fri · 4 towns');
    expect(roadLine(3, ['Mon'], 1)).toBe('On the road · Week 3 · Mon · 1 town');
    expect(roadLine(3, [], 0)).toBe('On the road · Week 3');
  });
});

describe('heatShown (B2)', () => {
  it('Normal and Easy: the figure, its arrow, the bar across heat 1 to 3', () => {
    expect(heatShown(2.134, 2, false)).toEqual({ text: '2.13', arrow: '▲', pct: 57 });
    expect(heatShown(1.5, 1.7, false)).toEqual({ text: '1.50', arrow: '▼', pct: 25 });
    expect(heatShown(1.5, 1.503, false).arrow).toBe('');
    expect(heatShown(1.5, null, false).arrow).toBe('');
    expect(heatShown(4, null, false).pct).toBe(100);
  });
  it('Hard: the grade, never a digit; the bar snapped to the grade\'s band', () => {
    for (const h of [1, 1.3, 1.56, 2, 2.4, 3, 4.5, 6, 9]) {
      const x = heatShown(h, 1.2, true);
      expect(x.text).toBe(feudGrade(h));
      expect(x.text).not.toMatch(/\d/);
      expect(HARD_HEAT_WIDTHS).toContain(x.pct);
    }
    // Two heats in one grade draw the same bar.
    const a = heatShown(2.1, null, true), b = heatShown(2.15, null, true);
    expect(a.text).toBe(b.text);
    expect(a.pct).toBe(b.pct);
    expect(heatShown(2, 1.5, true).arrow).toBe('▲');
  });
});

describe('hubModel', () => {
  const big = (o: Partial<HubFacts>) => hubModel({ ...hf, ...o }, []).big;
  const loop = { kind: 'loop' as const, days: 'Mon–Fri', towns: 5 };
  it('the night line leads with where the pair comes from (copy pass release 1)', () => {
    expect(big({ pairBy: 'booker', night: loop }).night).toBe("Stan's pick · Mon–Fri · 5 towns");
    expect(big({ pairBy: 'booker', bookerName: 'Stan Colter', night: loop }).night).toBe("Stan's pick · Mon–Fri · 5 towns");
    expect(big({ pairBy: 'booker', night: { ...loop, towns: 1 } }).night).toBe("Stan's pick · Mon–Fri · 1 town");
    expect(big({ pairBy: 'booker' }).night).toBe("Stan's pick · Saturday night · Oct. 4 · Port Quinlan · 4,000 seats");
    expect(big({ pairBy: 'editing', call: 'building', night: loop }).night).toBe('Editing · Mon–Fri · 5 towns');
    expect(big({ pairBy: 'locked', call: 'building', night: loop }).night).toBe('Locked · Mon–Fri · 5 towns');
    expect(big({ pairBy: null, call: 'called', night: loop }).night).toBe('Mon–Fri · 5 towns');
    expect(big({ pairBy: 'booker', step: 'owner', night: loop }).night).toBe('Mon–Fri · 5 towns');
    expect(big({ pairBy: 'booker', pair: null, night: loop }).night).toBe('Mon–Fri · 5 towns');
  });
  it('bookerShort: the first word of the booker\'s name', () => {
    expect(bookerShort('Stan Colter')).toBe('Stan');
    expect(bookerShort('Stan')).toBe('Stan');
  });
  it('loopSpan: the first and last loop night (audit A01)', () => {
    expect(loopSpan(['Mon', 'Tue', 'Wed', 'Thu', 'Fri'])).toBe('Mon–Fri');
    expect(loopSpan(['Tue', 'Wed', 'Thu', 'Fri'])).toBe('Tue–Fri');
    expect(loopSpan(['Wed'])).toBe('Wed');
    expect(loopSpan([])).toBe('');
  });
  it('tileFeud: the hottest feud that isn\'t the hero\'s own pair, called the hottest only when it is (I488)', () => {
    const f = (a: string, b: string, heat: number | null) => ({ a, b, heat }), x = f('x', 'y', 1.594), p = f('p', 'q', 1.591);
    expect(hottestFeud([p, x])).toBe(x);
    // The face-off shows the hottest: the tile's is another.
    expect(tileFeud([x, p], ['y', 'x'])).toEqual({ feud: p, hottest: false });
    expect(tileFeud([x, p], ['p', 'q'])).toEqual({ feud: x, hottest: true });
    expect(tileFeud([x], ['x', 'y'])).toBeNull();
    expect(tileFeud([x, p], null)).toEqual({ feud: x, hottest: true });
    // Level, to the last digit, and neither is the hottest.
    expect(tileFeud([f('p', 'q', 1.6), f('x', 'y', 1.6)], ['x', 'y'])).toEqual({ feud: f('p', 'q', 1.6), hottest: false });
    // One on hold isn't in the running, as in Feuds: it's shown only when nothing else is.
    const held = f('h', 'i', 2.9);
    expect(tileFeud([p], null, [held])).toEqual({ feud: p, hottest: true });
    expect(tileFeud([], null, [held])).toEqual({ feud: held, hottest: false });
    expect(tileFeud([f('n', 'm', null)], null)).toBeNull();
  });
  it('big panel state follows the step and the call', () => {
    const st = (o: Partial<HubFacts>) => big(o).state;
    expect(st({ step: 'owner' })).toBe('office-first');
    expect(st({ step: 'renewal' })).toBe('office-first');
    expect(st({ step: 'cards', call: 'open' })).toBe('call');
    expect(st({ step: 'cards', call: 'open', started: true })).toBe('building');
    expect(st({ step: 'cards', call: 'building' })).toBe('building');
    expect(st({ step: 'cards', call: 'called' })).toBe('locked');
    expect(st({ step: 'run', call: 'called' })).toBe('locked');
    expect(st({ step: 'run', call: 'booker' })).toBe('booker');
    expect(st({ step: 'cards', call: 'mine' })).toBe('mine');
    expect(st({ step: 'run', call: 'mine' })).toBe('mine');
  });
  it('the night: a Saturday, the Classic, or the loop (B4)', () => {
    expect(big({}).night).toBe('Saturday night · Oct. 4 · Port Quinlan · 4,000 seats');
    expect(big({ night: { kind: 'tentpole', label: 'The Lamplight Classic', date: 'Dec. 20', town: 'Port Quinlan', seats: null } }).night).toBe('The Lamplight Classic · Dec. 20 · Port Quinlan');
    expect(big({ night: { kind: 'loop', days: 'Mon–Fri', towns: 5 } }).night).toBe('Mon–Fri · 5 towns');
    expect(big({ night: null }).night).toBeNull();
  });
  it('the line, by state (B4)', () => {
    expect(big({ step: 'owner', owedTitle: 'Opening prices' }).line).toBe('First: Opening prices');
    expect(big({ step: 'renewal', owedTitle: null }).line).toBeNull();
    expect(big({}).line).toBeNull();
    expect(big({ call: 'building' }).line).toBeNull();
    expect(big({ call: 'called', called: { a: 'Condor', b: 'Tully', winner: 'Tully', finish: 'by pinfall' } }).line).toBe('Your call: Tully over Condor by pinfall');
    expect(big({ call: 'called', called: { a: 'Condor', b: 'Tully', winner: null, finish: 'to a draw' } }).line).toBe('Your call: Condor and Tully to a draw');
    expect(big({ call: 'mine' }).line).toBe('Your card');
    expect(big({ step: 'run', call: 'booker' }).line).toBe('Stan\'s card');
  });
  it('a feud\'s planned end: the booker ends it tonight, said while the call is open (spec §2)', () => {
    expect(big({ plannedEnd: { booker: 'Stan Colter' } }).end).toBe('Stan Colter ends the feud tonight');
    expect(big({ plannedEnd: { booker: 'Stan Colter' }, started: true }).end).toBe('Stan Colter ends the feud tonight');
    expect(big({}).end).toBeNull();
    expect(big({ call: 'called', plannedEnd: { booker: 'Stan Colter' } }).end).toBeNull();
    expect(big({ step: 'owner', plannedEnd: { booker: 'Stan Colter' } }).end).toBeNull();
  });
  it('before the cards: the night alone, no face-off, no chips', () => {
    const b = big({ step: 'owner', owedTitle: 'Opening prices' });
    expect(b.pair).toBeNull();
    expect(b.chips).toEqual([]);
    expect(b.night).not.toBeNull();
  });
  it('chips: heat, tickets and the road\'s crowd, each only when known', () => {
    expect(big({}).chips.map((c) => [c.key, c.label, c.value])).toEqual([['heat', 'Heat', '1.56'], ['price', 'Tickets', '$1.75'], ['crowd', 'Forecast for 4 nights', '2,754–3,100 paid']]);
    expect(big({ heat: null, road: null }).chips.map((c) => c.key)).toEqual(['price']);
  });
  it('a Saturday shows its own house and gate, and the road apart with its nights (the 0.66.0 playtest (proposal A))', () => {
    const b = big({ house: '3,500–4,000 of 4,000', take: '$10,500–$12,000', road: { kind: 'range', lo: 3215, hi: 4415, nights: 4 } });
    expect(b.chips.map((c) => [c.key, c.label, c.value])).toEqual([
      ['heat', 'Heat', '1.56'], ['price', 'Tickets', '$1.75'], ['house', 'Saturday house', '3,500–4,000 of 4,000'],
      ['take', 'Gate', '$10,500–$12,000'], ['crowd', 'Forecast for 4 nights', '3,215–4,415 paid']]);
  });
  it('a loop week\'s crowd is the road week\'s, with its nights, never "a night" (the 0.66.0 playtest (proposal A))', () => {
    const b = big({ night: { kind: 'loop', days: 'Mon–Fri', towns: 5 }, road: { kind: 'range', lo: 6345, hi: 7495, nights: 5 } });
    expect(b.chips.find((c) => c.key === 'crowd')).toEqual({ key: 'crowd', label: 'Forecast for 5 nights', value: '6,345–7,495 paid' });
    expect(b.chips.some((c) => /a night/i.test(`${c.label} ${c.value}`))).toBe(false);
  });
  it('on Hard the road\'s crowd is words', () => {
    const b = big({ road: { kind: 'words', text: 'A smaller draw than his card' } });
    expect(b.chips.find((c) => c.key === 'crowd')).toEqual({ key: 'crowd', label: 'Forecast', value: 'A smaller draw than his card' });
  });
  it('the Classic: its seats and the gate at a sellout, no house estimate (the 0.66.0 playtest (proposal A))', () => {
    const b = big({ night: { kind: 'tentpole', label: 'The Lamplight Classic', date: 'Dec. 20', town: 'Port Quinlan', seats: 4000 },
      classic: { seats: '4,000 seats', take: '$7,000 at a sellout' }, house: '3,500–4,000 of 4,000', take: '$10,500–$12,000' });
    expect(b.chips.map((c) => [c.key, c.label, c.value])).toEqual([
      ['heat', 'Heat', '1.56'], ['price', 'Tickets', '$1.75'], ['seats', 'Seats', '4,000 seats'],
      ['sellout', 'At a sellout', '$7,000 at a sellout'], ['crowd', 'Forecast for 4 nights', '2,754–3,100 paid']]);
  });
  it('empty line', () => {
    expect(hubModel(hf, []).empty).toBe('Nothing needs you this week. The office has it in hand.');
    expect(hubModel(hf, [call]).empty).toBeNull();
  });
  it('tiles: five kinds in order', () => {
    expect(hubModel(hf, []).tiles.map((t) => t.kind)).toEqual(['star', 'feud', 'gate', 'date', 'courier']);
  });
  it('an unopened letter takes the Hottest feud tile\'s place', () => {
    const m = hubModel({ ...hf, letter: { from: 'Stan', heading: 'A belt for Port Quinlan?' } }, []);
    expect(m.tiles.map((t) => t.kind)).toEqual(['star', 'letter', 'gate', 'date', 'courier']);
    expect(m.tiles[1]).toMatchObject({ kind: 'letter', from: 'Stan', heading: 'A belt for Port Quinlan?' });
    expect(hubModel({ ...hf, letter: null }, []).tiles.map((t) => t.kind)).toEqual(['star', 'feud', 'gate', 'date', 'courier']);
  });
  it('a scenario goal replaces the date tile', () => {
    const m = hubModel({ ...hf, goal: { line: 'Reach Prestige 2,000 by week 52' } }, []);
    expect(m.tiles.map((t) => t.kind)).toEqual(['star', 'feud', 'gate', 'goal', 'courier']);
  });
  it('a tile with no facts is omitted', () => {
    const m = hubModel({ ...hf, feud: null, gate: null, courier: false }, []);
    expect(m.tiles.map((t) => t.kind)).toEqual(['star', 'date']);
  });
  it('no tile carries a change figure (B1)', () => {
    for (const t of hubModel(hf, []).tiles) expect('change' in t).toBe(false);
  });
  it('the gate tile: the figure lately, in whole dollars, headed by the weeks it averages', () => {
    expect(hubModel(hf, []).tiles.find((t) => t.kind === 'gate')).toMatchObject({ head: 'Avg. weekly gate · 4 weeks', figure: '$4,100', weeks: [300000, 350000, 410000] });
    expect(hubModel({ ...hf, gate: { ...hf.gate!, n: 1 } }, []).tiles.find((t) => t.kind === 'gate')).toMatchObject({ head: 'Last week\'s gate' });
  });
  it('a headliner row takes the date tile\'s place (copy pass release 1)', () => {
    const row: Call = { key: 'headliner', kind: 'headliner', stamp: 'optional', title: 'Lamplight Classic', line: '11 weeks away', panel: 'headliner' };
    expect(hubModel(hf, [row]).tiles.map((t) => t.kind)).toEqual(['star', 'feud', 'gate', 'courier']);
    expect(hubModel(hf, []).tiles.map((t) => t.kind)).toContain('date');
  });
  it('the big date: the headliner shortlist\'s count, and where it opens (B3)', () => {
    const d = (o: Partial<NonNullable<HubFacts['date']>>) => hubModel({ ...hf, date: { ...hf.date!, ...o } }, []).tiles.find((t) => t.kind === 'date');
    expect(d({})).toMatchObject({ line: 'No headliner yet. Two feuds could carry it.', opens: 'headliner' });
    expect(d({ carry: 1 })).toMatchObject({ line: 'No headliner yet. One feud could carry it.' });
    expect(d({ carry: 0 })).toMatchObject({ line: 'No headliner yet.' });
    expect(d({ headliner: true })).toMatchObject({ line: 'Headliner chosen.', opens: 'goals' });
    // The 0.66.0 playtest (proposal A): "Headliner chosen" stood over a plan whose wrestler had left.
    expect(d({ headliner: true, headlinerOut: 'The Weasel has left' })).toMatchObject({ line: 'The Weasel has left. Find a new headliner.', opens: 'headliner' });
    expect(d({ classic: false, label: 'Next big show', where: 'Sat. Oct. 25 · Millbrook' })).toMatchObject({ line: 'Sat. Oct. 25 · Millbrook', opens: 'goals' });
  });
});

describe('homeLists', () => {
  const mk = (kind: Call['kind'], stamp: Call['stamp'] = 'owed', key: string = kind, extra: Partial<Call> = {}): Call => ({ key, kind, stamp, title: kind, line: '', panel: 'office' as Call['panel'], ...extra });
  const renewal = mk('renewal'), recovery = mk('recovery'), callOwed = mk('call'), callWaiting = mk('call', 'waiting');
  const underpaid = mk('underpaid', 'optional', 'underpaid:w1'), headliner = mk('headliner', 'optional'), fault = mk('fault'), plans = mk('plans');
  const fixtures: Array<[Call[], BigState]> = [
    [[renewal, recovery, callWaiting], 'office-first'], [[callOwed, underpaid, headliner], 'call'], [[fault, callOwed, underpaid], 'call'],
    [[callOwed, plans], 'building'], [[underpaid], 'locked'], [[], 'mine'],
  ];
  it('office-first: the first owed answer is the decision, the next owed one beneath it', () => {
    const l = homeLists([renewal, recovery], 'office-first');
    expect(l.decision).toBe(renewal);
    expect(l.alsoOwed).toEqual([recovery]);
    expect(l.business).toEqual([]);
  });
  it('the call: the main event is the decision, the rest other business in order', () => {
    expect(homeLists([callOwed, underpaid, headliner], 'call')).toEqual({ decision: callOwed, alsoOwed: [], business: [underpaid, headliner], owedLead: 'Also needs your answer' });
  });
  it('building: Card in progress is the decision', () => {
    expect(homeLists([callOwed], 'building').decision).toBe(callOwed);
  });
  it('locked with nothing owed: no decision', () => {
    expect(homeLists([underpaid], 'locked').decision).toBeNull();
  });
  it('a waiting main event call is other business while the office comes first', () => {
    const l = homeLists([renewal, callWaiting], 'office-first');
    expect(l.business).toEqual([callWaiting]);
    expect(l.alsoOwed).toEqual([]);
  });
  it('a fault while the call is open, and an owed plans call, are also owed', () => {
    expect(homeLists([fault, callOwed], 'call').alsoOwed).toEqual([fault]);
    expect(homeLists([callOwed, plans], 'building').alsoOwed).toEqual([plans]);
  });
  it('an answer owed under a panel that holds no decision (the card called, a broadcast or refusal week) is not "also"', () => {
    const broadcast = mk('broadcast'), refusal = mk('refusal');
    for (const state of ['locked', 'mine', 'booker'] as const) {
      const l = homeLists([broadcast, refusal], state);
      expect(l.decision).toBeNull();
      expect(l.alsoOwed).toEqual([broadcast, refusal]);
      expect(l.owedLead).toBe('Needs your answer');
    }
    expect(homeLists([fault, callOwed], 'call').owedLead).toBe('Also needs your answer');
  });
  it('no call appears twice', () => {
    for (const [calls, state] of fixtures) {
      const l = homeLists(calls, state);
      const keys = [...(l.decision ? [l.decision.key] : []), ...l.alsoOwed.map((c) => c.key), ...l.business.map((c) => c.key)];
      expect(new Set(keys).size).toBe(keys.length);
    }
  });
});

describe('callAction', () => {
  const mk = (kind: Call['kind'], extra: Partial<Call> = {}): Call => ({ key: kind, kind, stamp: 'owed', title: kind, line: '', panel: 'office' as Call['panel'], ...extra });
  it('names each call\'s action as a verb and its object', () => {
    expect(callAction(mk('renewal', { who: 'Rocky Oakes' }))).toBe('Answer Rocky Oakes');
    expect(callAction(mk('renewal'))).toBe('Answer the renewals');
    expect(callAction(mk('refusal', { who: 'Sid Tully' }))).toBe('Answer Sid Tully');
    expect(callAction(mk('recovery'))).toBe('Settle the broken finish');
    expect(callAction(mk('office'))).toBe('Open the Office');
    expect(callAction(mk('call'))).toBe('Call the main event');
    expect(callAction(mk('broadcast'))).toBe('Pick the broadcast');
    expect(callAction(mk('underpaid', { key: 'underpaid:w1', stamp: 'optional' }))).toBe('Offer raise');
    expect(callAction(mk('underpaid', { key: 'underpaid', stamp: 'optional', act: 'Read letter' }))).toBe('Read letter');
    expect(callAction(mk('prices', { stamp: 'optional' }))).toBe('Compare prices');
    expect(callAction(mk('headliner', { stamp: 'optional' }))).toBe('Choose headliner');
    expect(callAction(mk('headliner', { stamp: 'optional', act: 'Replace headliner' }))).toBe('Replace headliner');
    expect(callAction(mk('plans'))).toBe('Check your plans');
    expect(callAction(mk('fault'))).toBe('Fix it');
  });
  it('a waiting call has no action', () => {
    expect(callAction(mk('call', { stamp: 'waiting' }))).toBeNull();
  });
});
