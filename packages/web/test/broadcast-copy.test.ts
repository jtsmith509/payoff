/** The broadcast desk's words (the text pilot, TEXT-PLAN §4): choices named by what they do, audiences against a target. */
import { describe, expect, it } from 'vitest';
import { cents, type Episode, type Television, renewalCount } from '@payoff/engine';
import { interviewLine, airedBouts, airNote, airSlot, renewalLine, trialLine, choiceTitle, counterLead, counterTarget, deskOptionPick, LOCAL_SLOT_LABEL, reachText } from '../src/broadcast-copy';
import { LOCAL_SLOT, slotStart } from '../src/bidspaper';

describe('the broadcast desk', () => {
  it('keeps the trials out of the average and labels the target separately from the remaining need', () => {
    const episodes = [20, 21, 22, 23, 24, 25].map(week => ({ week, audience: week === 20 ? 8 : 21 } as Episode));
    const tv: Television = {
      status: 'pilot', station: { name: 'Channel 6', callSign: 'WHCT', reach: {} }, offered: 19,
      from: 20, review: 23, decide: 26, until: 52, production: cents(100), pilotFee: cents(50), fee: cents(125),
      episodes, reviews: [], recognition: {},
    };
    const count = (now: number) => renewalCount(tv, now)!;
    expect(trialLine(count(20))).toBe('Trial broadcast 1 · Ratings count from Week 21.');
    const renewed = renewalCount({ ...tv, status: 'renewed', rolling: true, reviews: [], until: 52 }, 40)!;
    expect(trialLine(renewed)).toBe('Renewed season · Ratings count from Week 47.');
    expect(renewalLine(count(21))).toBe('0 of 6 counted · Average — · Need 20.50');
    expect(renewalLine(count(23))).toBe('2 of 6 counted · Average 21.00 · Need 20.50 · Last 4 need to average 20.25');
    expect(renewalLine(count(26))).toBe('5 of 6 counted · Average 21.00 · Need 20.50 · Tonight needs 18.00');
    expect(renewalLine({ ...count(26), need: null, toCome: 0 })).not.toContain('Tonight');
  });
  it('names each choice by what it does', () => {
    expect(choiceTitle('clean')).toBe('Settles a pairing');
    expect(choiceTitle('dirty')).toBe('Settles a pairing');
    expect(choiceTitle('dq')).toBe('Keeps the rematch open');
    expect(choiceTitle('draw')).toBe('Keeps the rematch open');
    expect(choiceTitle(null, { interview: 'w1' })).toBe('Interview only');
    expect(choiceTitle(null, { interview: null })).toBe('No bout or interview');
    expect(choiceTitle(null, { interview: 'w1', second: 'm2' })).toBe('Second bout and interview');
    expect(choiceTitle(null, { interview: null, second: 'm2' })).toBe('Second bout only');
  });
  it('says whether an audience range reaches the counter week target', () => {
    expect(reachText({ low: 18.4, high: 20.1 }, null)).toBe('18.4–20.1');
    expect(reachText({ low: 18.4, high: 20.1 }, 22.5)).toBe('18.4–20.1, short of 22.5');
    expect(reachText({ low: 21.1, high: 23.4 }, 22.5)).toBe('21.1–23.4, can reach 22.5');
    expect(reachText({ low: 22.6, high: 24 }, 22.5)).toBe('22.6–24.0, clears 22.5');
    expect(reachText({ low: 19, high: 19 }, null)).toBe('19.0');
  });
  it('a station goes out live on the loop night; a network airs in its slot, filmed on the loop night (the TV audit)', () => {
    expect(airNote(null, 'Monday', 'Port Quinlan')).toBe('Live Monday from Port Quinlan');
    expect(airNote('Saturday 7:00–8:00 p.m.', 'Monday', 'Port Quinlan')).toBe('Filmed Monday in Port Quinlan for Saturday 7:00–8:00 p.m.');
    expect(airNote('Saturday 11:00–11:30 p.m.', 'Tuesday', null)).toBe('Filmed Tuesday for Saturday 11:00–11:30 p.m.');
    expect(airNote(null, 'Mon', 'Port Quinlan')).toBe('Live Mon from Port Quinlan');
    expect(airNote('Saturday 7:00–8:00 p.m.', 'Mon', 'Port Quinlan')).toBe('Filmed Mon in Port Quinlan for Saturday 7:00–8:00 p.m.');
  });
  it('the counter week\'s target: gone after an outright accept, "your counter" only with one out (the TV audit)', () => {
    expect(counterTarget({ recordWeek: false, accepted: false, counterOut: true }, 22.5)).toBeNull();
    expect(counterTarget({ recordWeek: true, accepted: true, counterOut: false }, 22.5)).toBeNull();
    expect(counterTarget({ recordWeek: true, accepted: true, counterOut: true }, 22.5)).toBeNull();
    expect(counterTarget({ recordWeek: true, accepted: false, counterOut: true }, 22.5)).toBe('Your counter needs 22.5 this week.');
    expect(counterTarget({ recordWeek: true, accepted: false, counterOut: false }, 22.5)).toBe('A counteroffer needs an audience of 22.5 or higher this week.');
  });
  it('a desk option\'s forecast keeps the hour\'s second bout, swapped as choosing it would (the bug release\'s review)', () => {
    const pick = { matchId: 'm1', interview: 'w3', second: 'm2' };
    expect(deskOptionPick(pick, 'm3', true)).toEqual({ matchId: 'm3', interview: 'w3', second: 'm2' });
    expect(deskOptionPick(pick, 'm2', true)).toEqual({ matchId: 'm2', interview: 'w3', second: 'm1' });
    expect(deskOptionPick(pick, null, true)).toEqual({ matchId: null, interview: 'w3', second: 'm2' });
    expect(deskOptionPick({ matchId: 'm1', interview: null }, 'm3', true)).toEqual({ matchId: 'm3', interview: null, second: null });
    expect(deskOptionPick(pick, 'm3', false)).toEqual({ matchId: 'm3', interview: 'w3' });
  });
  it('in the Television Bids the home station airs in the Courier\'s Saturday half-hour; elsewhere a station goes out live', () => {
    expect(slotStart(LOCAL_SLOT_LABEL)).toBe(LOCAL_SLOT.start);
    expect(airSlot('Saturday 7:00–8:00 p.m.', true)).toBe('Saturday 7:00–8:00 p.m.');
    expect(airSlot('Saturday 7:00–8:00 p.m.', false)).toBe('Saturday 7:00–8:00 p.m.');
    expect(airSlot(null, true)).toBe(LOCAL_SLOT_LABEL);
    expect(airSlot(undefined, false)).toBeNull();
  });
  it('the counter\'s lead, for the desk\'s target and Easy\'s plan alike: only in a week that goes on the record', () => {
    expect(counterLead({ recordWeek: false, accepted: false, counterOut: false })).toBeNull();
    expect(counterLead({ recordWeek: false, accepted: false, counterOut: true })).toBeNull();
    expect(counterLead({ recordWeek: true, accepted: true, counterOut: false })).toBeNull();
    expect(counterLead({ recordWeek: true, accepted: false, counterOut: true })).toBe('Your counter needs');
    expect(counterLead({ recordWeek: true, accepted: false, counterOut: false })).toBe('A counteroffer needs an audience of');
  });
});

describe('the broadcast as aired', () => {
  it('keeps both slots in order, including a second bout on its own', () => {
    const a = { a: 'Sam Hale', b: 'Gil Boyle' }, b = { a: 'Logan', b: 'Rourke' };
    expect(airedBouts({ bout: a, second: b })).toEqual([a, b]);
    expect(airedBouts({ bout: null, second: b })).toEqual([b]);
    expect(airedBouts({ bout: null })).toEqual([]);
  });
});

it('names the pilot on its first broadcast and quotes the actual weekly cost thereafter', () => {
  const tv = { from: 14, status: 'pilot' as const, production: cents(60000), pilotFee: cents(40000), fee: cents(90000) };
  const money = (v: number) => '$' + v / 100;
  expect(interviewLine(tv, 14, money)).toBe('Keeps every finish off TV · $200 net pilot cost');
  for (const week of [15, 17, 26]) expect(interviewLine(tv, week, money)).toBe('Keeps every finish off TV · $200 net cost');
  expect(interviewLine({ ...tv, status: 'renewed' }, 27, money)).toBe('Keeps every finish off TV · $300 net income');
});
