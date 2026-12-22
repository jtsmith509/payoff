import { describe, expect, it } from 'vitest';
import { finishLesson, officeLesson, reviewLesson, tipsFor } from '../src/coaching';
import type { WeekReport } from '../src/report';

const week: WeekReport = {
  week: 40, label: 'Opening', cashBefore: 10000, cashAfter: 12500, budget: null, folded: false, items: [], cancelled: [], feudsEnded: [],
  nights: [{ town: 'Millbrook', day: 'Tue', kind: 'loop', attendance: 937, capacity: 1300, gate: 93700,
    matches: [{ a: 'Dale', b: 'Kit', winner: null, finish: 'draw', slot: 'main', minutes: 20, critic: 3, official: 3, blowoff: false, broken: false }] }],
  forecast: { towns: { Millbrook: { low: 840, mid: 900, high: 960, floorOnly: false } } },
};

describe('the optional first week', () => {
  it('reads the selected finish and keeps projections and strategy within the chosen difficulty', () => {
    const pick = { winner: 'Kit', gain: 12.3, heat: { now: 5, after: 6, ends: false } };
    const walk = finishLesson('clean', 'easy', { ...pick, walk: true });
    expect(walk).toMatch(/loses well.*Kit.*12.3.*crowd/i);
    expect(walk).not.toMatch(/at the loser|wins alone/);
    const easy = finishLesson('clean', 'easy', pick);
    expect(easy).toMatch(/Kit.*12.3/);
    expect(easy).toMatch(/heat.*5.*6/i);
    expect(finishLesson('draw', 'easy')).toMatch(/return|rematch/);
    expect(finishLesson('dirty', 'standard', pick)).toMatch(/crowd/i);
    expect(finishLesson('dq', 'standard', pick)).toMatch(/disqualification/i);
    expect(finishLesson('clean', 'standard', pick)).not.toContain('12.3');
    expect(finishLesson('clean', 'hard', pick)).not.toMatch(/\d|forecast|I’d/i);
    expect(finishLesson('clean', 'easy', { ...pick, heat: { ...pick.heat, ends: true } })).toMatch(/ends the feud/i);
  });

  it('quotes the current admission, interprets the range and distinguishes gate from net', () => {
    const has = { price: 225, commitment: 340000, crowd: { low: 3100, mid: 3360, high: 3620 } };
    expect(officeLesson('easy', has)).toMatch(/\$2.25.*3,360.*\$7,560.*concessions.*payroll.*net.*\$3,400/i);
    expect(officeLesson('standard', has)).toContain('3,100–3,620');
    expect(officeLesson('hard', has)).not.toMatch(/3,100|3,360|3,620/);
    expect(officeLesson('easy', { price: 200 })).not.toMatch(/December|NaN/);
  });

  it('uses the approved call and what ran, even when a different finish got the same stars', () => {
    const r = { ...week, call: { lead: ['You called Kit over Dale clean. It went to a draw instead.', 'Forecast 800–900 a night.'], next: 'Next week: keep building.' } };
    const text = reviewLesson(r, 'easy').join(' ');
    expect(text).toMatch(/Kit over Dale clean.*draw instead.*800–900.*return|Kit over Dale clean.*draw instead.*800–900.*rematch/);
    expect(reviewLesson(r, 'hard').join(' ')).not.toMatch(/800|forecast|keep building/i);
    expect(reviewLesson(week, 'standard').join(' ')).toMatch(/Dale.*Kit.*draw.*840–960.*Millbrook.*937/i);
    expect(reviewLesson(week, 'hard').join(' ')).not.toMatch(/840|960|forecast/i);
    expect(reviewLesson({ ...week, nights: [] }, 'easy').join(' ')).not.toMatch(/Kit|Dale|937|won/);
  });

  it('compares equal critic ratings without treating a draw or a broken finish as a clean win', () => {
    const finish = (value: string, broken = false) => ({ ...week, nights: week.nights.map(n => ({ ...n,
      matches: n.matches.map(m => ({ ...m, finish: value, winner: value === 'clean' ? 'Kit' : null, broken })) })) });
    const clean = reviewLesson(finish('clean'), 'easy').join(' ');
    const draw = reviewLesson(week, 'easy').join(' ');
    expect(clean).toMatch(/3★.*clear|3★.*answer/);
    expect(draw).toMatch(/3★.*return/);
    expect(draw).toMatch(/\$25/);
    expect(reviewLesson(finish('no_contest', true), 'hard').join(' ')).toMatch(/no contest.*broke/i);
    const mix = { ...week, nights: [...finish('draw', true).nights, ...finish('clean').nights] };
    expect(reviewLesson(mix, 'easy').join(' ')).toMatch(/draw.*broke/i);
    expect(reviewLesson(mix, 'easy').join(' ')).not.toContain('won clean');
  });

  it('offers a later injury and feud lesson only on the report that records each event', () => {
    expect(tipsFor(week)).toEqual([]);
    expect(tipsFor({ ...week, injured: 'Kit' })).toEqual(['injury']);
    const payoff = { ...week, nights: week.nights.map(n => ({ ...n, matches: n.matches.map(m => ({ ...m, blowoff: true, winner: 'Kit', finish: 'clean' })) })) };
    expect(tipsFor(payoff)).toEqual(['feud']);
    expect(tipsFor({ ...week, feudsEnded: [{ a: 'Kit', b: 'Dale', how: 'lapsed' }] })).toEqual(['feud']);
  });
});
