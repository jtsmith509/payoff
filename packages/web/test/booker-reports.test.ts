import { describe, expect, it } from 'vitest';
import { reportPick, availableAtOpening, reportDue, issueReport, planThreat, watchPlans, activeNote, type Brief, type Issue, type Threat } from '../src/booker-reports';

const start: Brief = {
  week: 40, office: 'Port Quinlan Wrestling', from: 'Stan Colter', level: 'easy', takeover: true,
  star: { id: 'a', name: 'Kit', power: 557 },
  pair: { ids: ['a', 'b'], names: ['Kit', 'Ace'], weeks: 3, forecast: '2–3★', last: 'Ace won by DQ last time.' },
  show: { week: 43, town: 'Millbrook' }, cash: 1200000, costs: 200000,
  classic: { needed: 3600, target: 3.25, week: 51, margin: '$0.01 needed' },
};
const first = () => issueReport(start);
const threat: Threat = { key: 'plan1', who: ['a','b'], until: 43, reason: 'Kit was released.' };
const alert = (issues: Issue[], threats = [threat], week = 41) => watchPlans(issues, { ...start, week, minimum: 4 }, threats);

describe('the booker’s private correspondence', () => {
  it('counts takeover once even at the month boundary and follows the four, four, five booking calendar', () => {
    expect(reportDue([], 40, true)).toBe(true);
    expect(reportDue([first()], 40, true)).toBe(false);
    expect(reportDue([], 42, true)).toBe(true);
    expect(reportDue([first()], 43, false)).toBe(false);
    expect(reportDue([first()], 44, false)).toBe(true);
    expect(reportDue([], 13, false)).toBe(false);
    expect(reportDue([], 14, false)).toBe(true);
    expect(reportDue([], 53, false)).toBe(true);
  });
  it('recommends a concrete move and gives the bookable date, costs and qualifying target on Easy', () => {
    const r = first(), lines = r.notes.map(n => n.title + ' ' + n.text).join(' ');
    expect(r.notes.length).toBeGreaterThanOrEqual(3);
    expect(r.notes.length).toBeLessThanOrEqual(5);
    for (const s of ['Kit', 'Ace won by DQ', '2–3★', 'Millbrook', 'Oct. 25', '3,600', '3.25', '$2,000', '$0.01 needed']) expect(lines).toContain(s);
    expect(r.notes.map(n => n.to)).toEqual(expect.arrayContaining(['file','feud','books','card']));
  });
  it('keeps the same dates, ranges on Normal and private estimates out of Hard', () => {
    const text = (level: Brief['level']) => issueReport({ ...start, level }).notes.map(n => n.title + ' ' + n.text).join(' ');
    expect(text('standard')).toContain('2–3★');
    expect(text('standard')).not.toContain('I’d');
    expect(text('hard')).toContain('Oct. 25');
    expect(text('hard')).toContain('Ace won by DQ');
    expect(text('hard')).not.toMatch(/2–3|557|I’d|forecast|estimate/i);
  });
  it('dates the Saturday it looks back on, so last month’s house never passes for the next show’s', () => {
    for (const [week, last, day] of [[5, 4, 'January 26'], [9, 8, 'February 23'], [14, 12, 'March 22'], [18, 17, 'April 26']] as const) {
      const r = issueReport({ ...start, week, takeover: false, classic: undefined, show: { week: last + 4, town: 'Port Quinlan' },
        saturday: { week: last, town: 'Port Quinlan', attendance: 4000, capacity: 4000, a: 'Kit', b: 'Ace', stars: 4.25 } });
      const note = r.notes.find(n => n.to === 'card')!;
      expect(note.text).toContain(day);
      expect(note.text).toMatch(/4,000/);
      expect(note.title).toMatch(/^Next: Port Quinlan · Sat\. /);
      expect(note.title).not.toContain(day.replace('January', 'Jan.').replace('February', 'Feb.'));
    }
  });
  it('lets a quiet month pass without making up a trend or another opening pitch', () => {
    const notes = issueReport({ ...start, week: 44, takeover: false, change: 0, show: undefined }).notes;
    expect(notes).toHaveLength(1);
    expect(notes[0]!.text).not.toMatch(/Kit|Ace|lost|grew/);
  });
  it('files a changed threat once, retires it and keeps the original words', () => {
    const sent = alert([first()]), again = alert(sent, [threat], 42);
    expect(sent).toHaveLength(2);
    expect(again).toEqual(sent);
    const closed = alert(again, [], 42);
    expect(closed[1]?.closed).toBe(true);
    expect(closed[1]?.notes[0]?.text).toContain('Kit was released.');
    expect(sent[1]?.closed).toBeUndefined();
    expect(alert(closed, [{ ...threat, key: 'other' }], 43)).toHaveLength(3);
  });
  it('withdraws advice about a released wrestler or a replaced headline without altering the paper', () => {
    const r = first(), file = r.notes.find(n => n.to === 'file')!, pair = r.notes.find(n => n.to === 'feud')!;
    expect(activeNote(file, 41, new Set(['a']), undefined)).toBe(true);
    expect(activeNote(file, 41, new Set(['b']), undefined)).toBe(false);
    expect(activeNote(pair, 41, new Set(['a','b']), ['c','d'])).toBe(false);
    expect(activeNote(pair, 41, new Set(['a','b']), ['b','a'])).toBe(true);
    expect(activeNote(r.notes.find(n => n.to === 'card')!, 44, new Set(), undefined)).toBe(false);
  });
});

it('distinguishes a temporary absence from losing the bill and only calls out a new draw once', () => {
  const plan = { id: 'date', kind: 'end' as const, made: 40, who: ['a','b'], until: 43, headliner: true };
  const absent = () => ({ reason: 'Kit is away.', gone: false });
  expect(planThreat(plan, 41, absent)).toBeNull();
  expect(planThreat(plan, 43, absent)?.reason).toBe('Kit is away.');
  expect(planThreat(plan, 41, () => ({ reason: 'Kit was released.', gone: true }))).toBeTruthy();
  expect(planThreat(plan, 44, absent)).toBeNull();
  const month = { ...start, week: 44, takeover: false, newDraw: true };
  expect(issueReport(month).notes.find(n => n.to === 'file')?.text).toMatch(/now/);
  expect(issueReport({ ...month, newDraw: false }).notes.some(n => n.to === 'file')).toBe(false);
});

it('warns while a replacement is possible when a departure settled the plan in the week just played', () => {
  const failed = { id: 'sat', kind: 'end' as const, made: 40, who: ['a','b'], until: 51, headliner: true,
    result: { week: 41, met: false, why: 'Kit left the roster.' } };
  const gone = () => ({ reason: 'Kit left the roster.', gone: true });
  expect(planThreat(failed, 42, gone)).toBeTruthy();
  expect(planThreat(failed, 42, () => undefined)).toBeNull();
  expect(planThreat(failed, 43, gone)).toBeNull();
  expect(planThreat({ ...failed, until: 41 }, 42, gone)).toBeNull();
});

it('respects a known return date and avoids suggesting a rebuild on the last night', () => {
  const plan = { id: 'date', kind: 'end' as const, made: 40, who: ['a','b'], until: 43, headliner: true };
  const away = (returns: number) => () => ({ reason: 'Kit cannot work the show.', gone: false, returns });
  expect(planThreat(plan, 41, away(43))).toBeNull();
  expect(planThreat(plan, 41, away(44))).toBeTruthy();
  const urgent = watchPlans([], { ...start, level: 'standard', week: 43, minimum: 4 }, [threat]);
  expect(urgent[0]?.notes[0]?.text).not.toMatch(/today|new pair/);
});

it('does not let a dismissed warning bury a new report', () => {
  const file = alert([first()]);
  file[1]!.dismissed = true;
  const monthly = issueReport({ ...start, takeover: false, week: 44 });
  expect(reportPick([...file, monthly])).toBe(monthly);
  expect(reportPick(alert([first()]))?.alert).toBe('plan1');
});

it('counts departures and returns before naming a draw between weeks', () => {
  const x = { status: 'active' as const, suspendedWeeksLeft: 0, pendingDeparture: false, pendingRetirement: false };
  expect(availableAtOpening(x, 44)).toBe(true);
  expect(availableAtOpening({ ...x, pendingDeparture: true }, 44)).toBe(false);
  expect(availableAtOpening({ ...x, pendingRetirement: true }, 44)).toBe(false);
  expect(availableAtOpening({ ...x, status: 'away', awayWeeksLeft: 0 }, 44)).toBe(true);
  expect(availableAtOpening({ ...x, status: 'suspended', suspendedWeeksLeft: 1 }, 44)).toBe(false);
});

it('points to a running feud when there is no time to build one', () => {
  const sent = watchPlans([], { ...start, week: 41, minimum: 4 }, [threat]);
  expect(sent[0]?.notes[0]?.text).toContain('running feud');
});

it('uses the last possible start and reopens an undone release without another copy', () => {
  const plan = { id: 'pair', kind: 'end' as const, made: 40, who: ['a','b'], until: 51, headliner: true };
  const away = (returns: number) => () => ({ reason: 'Kit is out.', gone: false, returns });
  expect(planThreat(plan, 46, away(47), { minimum: 4, built: 0 })).toBeNull();
  expect(planThreat(plan, 47, away(48), { minimum: 4, built: 0 })).toBeTruthy();
  expect(planThreat(plan, 47, away(48), { minimum: 4, built: 1 })).toBeNull();
  const sent = alert([first()]), reopened = alert(alert(sent, []));
  expect(reopened).toEqual(sent);
});

it('leads with the booking call and the figure on the books', () => {
  const notes = first().notes;
  expect(notes.find(n => n.to === 'file')?.text).toMatch(/^I’d .*Kit/);
  expect(notes.find(n => n.to === 'feud')?.text).toMatch(/^I’d save the payoff/);
  expect(notes.find(n => n.to === 'books')?.text).toMatch(/^\$12,000/);
  expect(issueReport({ ...start, takeover: false, show: undefined }).notes[0]?.text).toMatch(/^\$12,000/);
});
