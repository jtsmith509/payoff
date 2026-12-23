import { describe, expect, it } from 'vitest';
import {
  attractionAdvice, attractionUrgency, compareHouses, blowoffAdvice, headlinerAdvice, houseForecast, planClash,
  promoTime, titleAdvice, type PlanClash,
} from '../src/card-advice';

const stan = 'Cal';

describe('time and the belt', () => {
  const time = { used: 97, limit: 100, mic: 0, promoMinutes: 3 };

  it('lets another promo fit exactly without a warning', () => {
    expect(promoTime(stan, time)).toEqual({
      short: '97 of 100 min', add: '+ Add a promo · 3 min', notes: ['In the ring · 97 min · 3 min to spare'],
    });
  });

  it('asks for just the missing minutes, including unfinished promos in the total', () => {
    expect(promoTime(stan, { ...time, used: 98, mic: 6 })).toEqual({
      short: '98 of 100 min', add: '+ Add a promo · 3 min · Would run 1 min over',
      why: 'Cal says, “Find me 1 minute in the bouts and I can fit it in.”',
      notes: ['In the ring · 92 min · On the microphone · 6 min · 2 min to spare'],
    });
    expect(promoTime(stan, { ...time, used: 100, promoMinutes: 4 })).toMatchObject({
      add: '+ Add a promo · 4 min · Would run 4 min over',
      why: 'Cal says, “Find me 4 minutes in the bouts and I can fit it in.”',
      notes: ['In the ring · 100 min · 0 min to spare'],
    });
  });

  it('puts the cut beside the total when already over, with only available remedies', () => {
    const over = { ...time, used: 131, limit: 130, mic: 3 };
    expect(promoTime(stan, over)).toEqual({
      short: '131 of 130 min · Cut 1 min to approve', add: '+ Add a promo · 3 min',
      why: 'Cal says, “Shorten a bout or drop a promo.”',
      notes: ['In the ring · 128 min · On the microphone · 3 min · 1 min over'],
    });
    expect(promoTime(stan, { ...over, mic: 0 }).why).toBe('Cal says, “Shorten a bout.”');
    const locked = promoTime(stan, { ...over, promoMinutes: null });
    expect(locked.why).toBe('Cal says, “Shorten a bout.”');
    expect(locked.add).toBeUndefined();
    expect(promoTime(stan, { ...time, used: 100, promoMinutes: null }).why).toBeUndefined();
  });

  it('only calls out a bookable title missing from the card', () => {
    const belt = { belt: 'Coast Championship', champion: 'June', booked: false, onLine: false };
    expect(titleAdvice(stan, null)).toBeNull();
    expect(titleAdvice(stan, { ...belt, onLine: true })).toBeNull();
    expect(titleAdvice(stan, belt)).toEqual({
      short: 'June off the card · No title defense', why: 'Cal says, “Book June and mark Title on that bout.”',
    });
    expect(titleAdvice(stan, { ...belt, booked: true })).toEqual({
      short: 'June booked · No title defense', why: 'Cal says, “Mark Title on the champion’s bout to put the belt up.”',
    });
    expect(titleAdvice(stan, { ...belt, champion: null })).toEqual({
      short: 'No title match · Coast Championship stays vacant', why: 'Cal says, “Pick an eligible pair and mark Title. Give them a decisive finish.”',
    });
  });

  it('keeps the Classic’s split focus in notes only with both bouts', () => {
    expect(blowoffAdvice(stan, false, true)).toBeNull();
    expect(blowoffAdvice(stan, true, false)?.notes).toEqual([]);
    expect(blowoffAdvice(stan, true, true)).toEqual({
      short: 'Blowoff · Ends the feud tonight', why: 'Cal says, “Mark the feud you mean to end tonight.”',
      notes: ['The main event and the semi-final share the night’s focus.'],
    });
  });
});

describe('special attraction', () => {
  const tour = {
    name: 'Vale', hook: 'the giant', from: 40, to: 49, span: 'Sept. 29–Dec. 6, 1952', endDate: 'Dec. 6',
    week: 40, dates: { left: 3, total: 3 }, booked: true, bigWeek: true, lift: 17, level: 'standard' as const,
  };
  const dates = 'Weeks 40–49 · Sept. 29–Dec. 6, 1952 · 3 of 3 dates left';
  const lift = 'On the poster · About +17% on the house where there’s room';
  const visitor = { terms: '$750 a date plus 15% above $1,000' };

  it('puts ordinary tours in Card notes and leaves a closed tour blank', () => {
    expect(attractionAdvice(stan, null)).toEqual({ inView: [], notes: [] });
    expect(attractionUrgency(tour)).toEqual([]);
    expect(attractionAdvice(stan, tour)).toEqual({
      inView: [], notes: ['Special attraction · Vale, the giant', lift, dates, 'This week uses one date.'],
    });
    expect(attractionAdvice(stan, { ...tour, booked: false, bigWeek: false })).toEqual({
      inView: [], notes: ['Special attraction · Vale is off this card', dates, 'Cal says, “I’m saving those dates for the big shows.”'],
    });
    expect(attractionAdvice(stan, { ...tour, dates: null, level: 'hard', bigWeek: false })).toEqual({
      inView: [], notes: ['Special attraction · Vale, the giant', 'On the poster · The house should rise where there’s room', 'Weeks 40–49 · Sept. 29–Dec. 6, 1952'],
    });
  });

  it('distinguishes a scarce date from an existing shortage and counts the current week', () => {
    const scarce = { ...tour, bigWeek: false, week: 46 };
    expect(attractionUrgency({ ...scarce, week: 47 })).toEqual([]);
    expect(attractionUrgency(scarce)).toEqual(['save']);
    expect(attractionAdvice(stan, scarce).inView).toEqual([{
      short: 'Vale · Uses a date · Cal would wait', why: 'Cal says, “We’ve fewer dates than weeks left. I’d save Vale for a big show.”',
    }]);
    expect(attractionUrgency({ ...scarce, needed: true })).toEqual(['short-roster']);
    expect(attractionAdvice(stan, { ...scarce, needed: true }).inView).toEqual([{
      short: 'Short roster · Vale needed to fill the card', why: 'Cal says, “I’d save the date if I could. Take Vale out and I’m a bout short.”',
    }]);
  });

  it('keeps the last date, final week and booking conflicts together without duplicating the window', () => {
    const last = { ...tour, week: 49, dates: { left: 1, total: 1 } };
    expect(attractionUrgency(last)).toEqual(['last-date', 'final-week']);
    expect(attractionAdvice(stan, { ...last, booked: false })).toEqual({
      inView: [{ short: 'Vale · One date left' }, { short: 'Vale · Tour ends Dec. 6', why: 'Cal says, “This is our last chance to book Vale.”' }],
      notes: ['Special attraction · Vale is off this card', 'Weeks 40–49 · Sept. 29–Dec. 6, 1952 · 1 of 1 date left'],
    });
    expect(attractionAdvice(stan, { ...last, barred: 'saturday-only' }).inView).toEqual([
      { short: 'Vale · Last date' }, { short: 'Vale · Tour ends Dec. 6' }, { short: 'Vale · Saturday only · Change the loop' },
    ]);
    expect(attractionAdvice(stan, { ...last, booked: false, bookedElsewhere: true })).toEqual({
      inView: [{ short: 'Vale · Last date' }, { short: 'Vale · Tour ends Dec. 6' }],
      notes: ['Special attraction · Vale is off this card', 'Weeks 40–49 · Sept. 29–Dec. 6, 1952 · 1 of 1 date left'],
    });
    expect(attractionUrgency({ ...last, dates: null })).toEqual(['final-week']);
  });

  it('keeps terms and a barred loss in view with one set of poster facts', () => {
    const star = { ...tour, visitor, barred: 'loss' as const };
    expect(attractionUrgency(star)).toEqual(['terms', 'loss']);
    expect(attractionAdvice(stan, star)).toEqual({
      inView: [
        { short: 'Vale · $750 a date plus 15% above $1,000 · No title match for Vale' },
        { short: 'Vale · Win, draw or DQ only', why: 'Cal says, “For a clean or dirty loss we need the manager’s word.”' },
        { short: 'Loss barred · Book Vale to win, draw or finish by DQ' },
      ], notes: ['In person · Vale, the giant', lift, dates],
    });
  });

  it.each([['They', 'don’t'], ['She', 'doesn’t'], ['He', 'doesn’t']])('attributes the champion’s words about the visitor (%s)', (He, verb) => {
    const champion = { name: 'Pat', pronouns: { He } };
    const advice = attractionAdvice(stan, { ...tour, visitor: { ...visitor, champion } });
    expect(advice.notes.at(-1)).toBe(`Pat: “${He} can have the Saturdays. ${He} ${verb} get near the belt.”`);
  });

  it('uses the agreed fee once, with the named local and night when known', () => {
    const reply = { agreed: true as const, fee: '$275' };
    const agreed = attractionAdvice(stan, { ...tour, visitor: { ...visitor, reply } });
    expect(agreed.inView.slice(1)).toEqual([{ short: 'Vale · Loss agreed tonight · Extra $275', why: 'Cal says, “I’d put that one on top.”' }]);
    const named = { ...reply, local: 'Pat', night: 'Sat. Oct. 4' };
    expect(attractionAdvice(stan, { ...tour, visitor: { ...visitor, reply: named } }).inView.slice(1)).toEqual([
      { short: 'Sat. Oct. 4 · Pat can beat Vale · Extra $275', why: 'Cal says, “I’d put that one on top.”' },
    ]);
  });

  it.each([
    [{ reason: 'asked_before' }, 'The manager already turned it down.'],
    [{ reason: 'not_last_date' }, 'The manager only considers a loss on the last date.'],
    [{ reason: 'never_met', local: 'Pat' }, 'Pat never faced Vale.'],
    [{ reason: 'drew_poorly', house: 1731, required: 2000 }, 'First meeting · 1,731 paid. The manager wanted 2,000.'],
    [{ reason: 'poor_match', stars: 1.427, required: 1.6 }, 'First meeting · 1.43★. The manager wanted 1.6★.'],
  ] as const)('puts the refusal reason only in Why (%j)', (refusal, reason) => {
    const reply = { agreed: false as const, ...refusal };
    expect(attractionAdvice(stan, { ...tour, visitor: { ...visitor, reply } }).inView.slice(1)).toEqual([{
      short: 'Manager refused · Vale must win, draw or finish by DQ', why: `${reason} Cal says, “I’d change the finish.”`,
    }]);
  });
});

const pair = 'Pat vs Red';
const classic = 'the Harbor Classic';
const blockers = [['Pat', 'Ed'], ['Red', 'June']] as const;
const block = 'Pat is still feuding with Ed, and Red with June · Can’t start Pat vs Red';

describe('the December recommendation', () => {
  const start = { week: 41, label: 'Week 41 · Oct. 6–11' };
  const lastStart = { week: 48, label: 'Week 48 · Nov. 24–29' };
  const candidate = { kind: 'new' as const, pair, classic, now: 40, start, lastStart };
  const action = 'Choose a headliner';

  it('keeps a future cutoff in Why even if the best week is now', () => {
    expect(headlinerAdvice(stan, candidate)).toEqual({
      short: 'Cal would start Pat vs Red next week for the Harbor Classic.', action,
      why: 'Cal says, “Work them together every week from then and I reckon they’ll bring the most heat into the Harbor Classic.” Last start · Week 48 · Nov. 24–29',
    });
    expect(headlinerAdvice(stan, { ...candidate, now: 41 }).short).toBe('Cal would start Pat vs Red this week for the Harbor Classic.');
    expect(headlinerAdvice(stan, { ...candidate, now: 39 }).short).toBe('Cal would start Pat vs Red in Week 41 · Oct. 6–11 for the Harbor Classic.');
  });

  it('shows Last start above the bouts only at the cutoff, keeping both blockers', () => {
    const atLimit = { ...candidate, start: lastStart, blockers };
    expect(headlinerAdvice(stan, { ...atLimit, now: 47 }).deadline).toBeUndefined();
    const due = headlinerAdvice(stan, { ...atLimit, now: 48 });
    expect(due.deadline).toBe('Last start · Week 48 · Nov. 24–29');
    expect(due.why).not.toContain('Last start');
    expect(due.blocked?.short).toBe(block);
    expect(due.action).toBe(action);
    expect(headlinerAdvice(stan, { ...atLimit, now: 49 }).deadline).toBeUndefined();
  });

  it('counts down for a running feud, with a fallback when no candidate is available', () => {
    const running = { kind: 'running' as const, classic, pair, now: 51, end: 52 };
    expect(headlinerAdvice(stan, running)).toEqual({
      short: 'The Harbor Classic · Sat. Dec. 27 · 1 card to book before it', action,
      why: 'Cal says, “The feud’s already running. I’d keep Pat vs Red together for the Harbor Classic.”',
    });
    expect(headlinerAdvice(stan, { ...running, now: 50 }).short).toBe('The Harbor Classic · Sat. Dec. 27 · 2 cards to book before it');
    expect(headlinerAdvice(stan, { ...running, now: 52 }).short).toBe('The Harbor Classic · Sat. Dec. 27 · This week');
    expect(headlinerAdvice(stan, { kind: 'open', event: 'Port Harbor Classic', night: 'Sat. Dec. 27' })).toEqual({
      short: 'Port Harbor Classic · Sat. Dec. 27', why: 'The Office follows the feud week by week.', action,
    });
  });
});

describe('the house on the loop', () => {
  const basis = 'Based on recent weeks’ cards.';
  const loop = { level: 'standard' as const, lo: 5823, hi: 8010, nights: 5, edited: false };

  it('uses Home’s whole loop label and keeps the comparison inside Card notes', () => {
    expect(houseForecast(stan, loop)).toEqual({ short: 'Forecast for 5 nights · 5,823–8,010 paid', notes: [basis] });
    expect(houseForecast(stan, { ...loop, edited: true })).toEqual({
      short: 'Forecast for 5 nights · 5,823–8,010 paid', notes: [basis, 'Same draw as Cal’s card.'],
    });
    expect(houseForecast(stan, { ...loop, level: 'easy', lo: 6400, hi: 7500, edited: true, comparison: { base: '7,000–8,000', pct: -7 } })).toEqual({
      short: 'Forecast for 5 nights · 6,400–7,500 paid', notes: ['Cal’s card · 7,000–8,000 paid · Your card · −7%', basis],
    });
  });

  it('preserves every missing town and collapses a single night or equal endpoints', () => {
    const one = { ...loop, lo: 1200, hi: 1200, nights: 1 };
    expect(houseForecast(stan, one)?.short).toBe('Forecast · 1,200 paid');
    const partial = { ...one, towns: 4, missing: ['Millbrook', 'Bay', 'Port'], edited: true };
    expect(houseForecast(stan, { ...partial, comparison: { base: '1,000', pct: 20 } })).toEqual({
      short: 'Forecast for 1 of 4 towns · 1,200 paid', gap: 'No estimate yet for Millbrook, Bay and Port',
      notes: ['Cal’s card · 1,000 paid · Your card · +20%', basis],
    });
    expect(houseForecast(stan, { ...partial, comparison: { base: '1,199', pct: 0 } })?.notes[0]).toContain('Your card · about the same');
  });

  it('shows only the Office judgment on Hard, and nothing without a usable loop forecast', () => {
    const hard = { ...loop, level: 'hard' as const, draw: 'same' as const };
    expect(houseForecast(stan, null)).toBeNull();
    expect(houseForecast(stan, hard)).toBeNull();
    expect(houseForecast(stan, { ...hard, edited: true })).toEqual({ short: 'Office forecast · About the same draw as Cal’s card', notes: [] });
    expect(houseForecast(stan, { ...hard, edited: true, draw: 'bigger' })?.short).toBe('Office forecast · A bigger draw than Cal’s card');
    expect(houseForecast(stan, { ...hard, edited: true, draw: 'smaller' })?.short).toBe('Office forecast · A smaller draw than Cal’s card');
  });
});

describe('plan clashes after the dated commitment', () => {
  it('only promises an immediate end under the older rule', () => {
    expect(planClash(stan, { kind: 'idle', feudRules: true })).toEqual({
      short: 'No bout or promo · Feud at risk', why: 'Cal says, “Give them a bout or let one cut a promo on the other.”',
    });
    expect(planClash(stan, { kind: 'idle', feudRules: false }).short).toBe('No bout or promo · Feud ends');
  });

  it('names each feud that must end', () => {
    expect(planClash(stan, { kind: 'blocked', pair, blockers })).toEqual({
      short: block, why: 'Cal says, “Both feuds have to end first.”',
    });
    expect(planClash(stan, { kind: 'blocked', pair, blockers: [blockers[0]] })).toEqual({
      short: 'Pat is still feuding with Ed · Can’t start Pat vs Red', why: 'Cal says, “End that feud first.”',
    });
  });

  const cases: [PlanClash, string][] = [
    [{ kind: 'unavailable', name: 'Pat', reason: 'is out of town, back Oct. 4' }, 'Pat is out of town, back Oct. 4 · Pair unavailable'],
    [{ kind: 'unavailable', name: 'Pat', reason: 'has retired', departed: true }, 'Pat has retired · Plan can’t be kept'],
    [{ kind: 'below-main' }, 'Blowoff below the main event'],
    [{ kind: 'early', show: classic }, 'Early blowoff · Feud ends this week'],
    [{ kind: 'last-start', min: 4, show: classic }, 'Last start this week · Blowoff at risk'],
    [{ kind: 'last-start', min: 4, show: classic, headliner: true }, 'Last start this week · Headliner at risk'],
    [{ kind: 'too-late', left: 2, min: 4, night: 'Sat. Dec. 27' }, 'Too late · No blowoff by Sat. Dec. 27'],
    [{ kind: 'due', booked: true }, 'Booked · Blowoff missing'],
    [{ kind: 'due', booked: false }, 'Blowoff due tonight · Missing'],
    [{ kind: 'protected', name: 'Pat', opponents: ['Red'], bothCards: true }, 'Protected · Pat loses to Red on both cards'],
    [{ kind: 'protected', name: 'Pat', opponents: ['Red', 'Ed'], bothProtected: true }, 'Both protected · Pat loses to Red and Ed'],
    [{ kind: 'clean-win', name: 'Pat', booked: false }, 'Clean win due · Pat off the card'],
    [{ kind: 'clean-win', name: 'Pat', booked: true }, 'No clean win for Pat'],
    [{ kind: 'too-short', built: 1, min: 4 }, '1 of 4 weeks · Blowoff blocked'],
    [{ kind: 'too-short', built: 0, min: 1 }, '0 of 1 week · Blowoff blocked'],
    [{ kind: 'missing-pair', beat: 'Red beat Pat clean' }, 'Pair missing · Off script'],
    [{ kind: 'off-script', winner: 'Red', finish: 'clean' }, 'Off script · Red’s clean win due'],
    [{ kind: 'off-script', winner: 'Pat', finish: 'dirty' }, 'Off script · Pat’s dirty win due'],
    [{ kind: 'off-script', winner: 'Pat', finish: 'dq' }, 'Off script · Pat’s win by DQ due'],
    [{ kind: 'off-script', winner: 'Pat', finish: 'draw' }, 'Off script · Draw due'],
    [{ kind: 'layout-gone' }, 'Layout gone · Can’t reschedule'],
    [{ kind: 'no-show' }, 'No later show in time'],
    [{ kind: 'dates-clash', pair }, 'Pat vs Red booked · Dates clash'],
  ];
  it.each(cases)('words %j', (clash, short) => expect(planClash(stan, clash).short).toBe(short));

  it('puts the scripted beat and the actual number of weeks in Why', () => {
    expect(planClash(stan, { kind: 'missing-pair', beat: 'Red beat Pat by DQ' }).why).toBe('This week’s script · Red beat Pat by DQ. Cal says, “Put the pair on the card first.”');
    expect(planClash(stan, { kind: 'last-start', min: 1, show: classic }).why).toBe('Cal says, “I need 1 full week before the Harbor Classic. We can’t miss this one.”');
    expect(planClash(stan, { kind: 'too-late', left: 2, min: 4, headliner: true, night: 'Saturday' }).why).toBe('2 of 4 weeks available. Cal says, “I’d choose another headliner.”');
  });
});

it('keeps close card forecasts together and calls a lead only for separate ranges', () => {
  const base = { low: 900, mid: 1000, high: 1100 };
  const pair = (low: number, mid: number, high: number) => compareHouses({ low, mid, high }, base);
  expect(pair(920, 1029, 1120)).toBe('close');
  expect(pair(1000, 1150, 1300)).toBe('overlap');
  expect(pair(1100, 1170, 1300)).toBe('overlap');
  expect(pair(1101, 1170, 1300)).toBe('higher');
  expect(pair(600, 700, 890)).toBe('lower');
  expect(compareHouses({ low: 0, mid: 0, high: 0 }, { low: 0, mid: 0, high: 0 })).toBe('close');
});
