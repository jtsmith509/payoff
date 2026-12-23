import { describe, expect, it } from 'vitest';
import { careerOpening, FIRST_CHAMPION_WINDOW } from '@payoff/engine';
import { beltLetter } from '../src/desk-letters';
import { crowningChoices, proposalDue, proposalLetter, SUGGESTED_CROWNING } from '../src/belt-proposal';

const earned = careerOpening(['championships']);
const zero = careerOpening([]);

describe('proposalDue', () => {
  it('is full at the introduction week for an earned promotion with no title', () => {
    expect(proposalDue({ career: earned, hasTitle: false, week: FIRST_CHAMPION_WINDOW.introduction, isBigShowWeek: false })).toBe('full');
  });
  it('is null at the introduction week once Not yet is set', () => {
    expect(proposalDue({ career: earned, hasTitle: false, week: 2, later: true, isBigShowWeek: false })).toBeNull();
  });
  it('is null in week 3', () => {
    expect(proposalDue({ career: earned, hasTitle: false, week: 3, isBigShowWeek: false })).toBeNull();
  });
  it('is quiet at a later big show when Not yet stands', () => {
    expect(proposalDue({ career: earned, hasTitle: false, week: 4, later: true, isBigShowWeek: true })).toBe('quiet');
  });
  it('is null at a later week without Not yet, or off a big show', () => {
    expect(proposalDue({ career: earned, hasTitle: false, week: 4, isBigShowWeek: true })).toBeNull();
    expect(proposalDue({ career: earned, hasTitle: false, week: 5, later: true, isBigShowWeek: false })).toBeNull();
  });
  it('is null for a zero-win promotion, no career, or a world with a title', () => {
    expect(proposalDue({ career: zero, hasTitle: false, week: 2, isBigShowWeek: false })).toBeNull();
    expect(proposalDue({ career: zero, hasTitle: false, week: 4, later: true, isBigShowWeek: true })).toBeNull();
    expect(proposalDue({ hasTitle: false, week: 2, isBigShowWeek: false })).toBeNull();
    expect(proposalDue({ career: earned, hasTitle: true, week: 2, isBigShowWeek: false })).toBeNull();
    expect(proposalDue({ career: earned, hasTitle: true, week: 4, later: true, isBigShowWeek: true })).toBeNull();
  });
});

describe('crowningChoices', () => {
  it('starts at the second big show after the week and has eight', () => {
    const c = crowningChoices(2, 416);
    expect(c.slice(0, 2)).toEqual([8, 12]);
    expect(c).toHaveLength(8);
    expect(c).toContain(SUGGESTED_CROWNING);
  });
  it('is empty when no big show is far enough ahead', () => {
    // Big shows fall at 411 and 415: from 413 only one lies ahead, so the second (420) is past the last turn.
    expect(crowningChoices(413, 416)).toEqual([]);
    expect(crowningChoices(410, 416)).toEqual([415]);
  });
});

describe('proposalLetter', () => {
  const base = { hasTitle: false, week: 3, later: true, town: 'Port Quinlan' };
  it('files the proposal as a letter after Not yet', () => {
    const l = proposalLetter({ ...base, career: earned });
    expect(l?.key).toBe('proposal');
    expect(l?.stamp).toBe('FILED');
    expect(l?.waiting).toBe(false);
    expect(l?.invite).toBe(true);
    expect(l?.heading).toBe('A belt for Port Quinlan?');
    expect(l?.body).toMatch(/Week 8/);
    expect(l?.actions?.map((a) => a.id)).toEqual(['open']);
  });
  it('is absent before Not yet, with a title, or without earned championships', () => {
    expect(proposalLetter({ ...base, career: earned, later: false })).toBeNull();
    expect(proposalLetter({ ...base, career: earned, hasTitle: true })).toBeNull();
    expect(proposalLetter({ ...base, career: zero })).toBeNull();
    expect(proposalLetter({ ...base })).toBeNull();
    expect(proposalLetter({ ...base, career: earned, week: 1 })).toBeNull();
  });
  it('never shows beside the zero-win belt letter', () => {
    for (const career of [earned, zero]) for (const week of [1, 2, 3, 4, 9]) {
      const a = proposalLetter({ ...base, career, week });
      const b = beltLetter({ week, window: career.window, earned: false, filed: false, town: 'Port Quinlan' });
      // beltLetter is only drawn for a world lacking championships; the proposal only for one that has them.
      const beltDrawn = b !== null && !career.features.includes('championships');
      expect(a !== null && beltDrawn).toBe(false);
    }
  });
});

it('keeps the actual booker on a proposal held for later', () => {
  const letter = proposalLetter({ career: earned, week: earned.window.introduction, later: true, hasTitle: false, booker: 'Vic Wilder' })!;
  expect(letter.body).toContain("Vic's proposal");
  expect(letter.paper).toMatchObject({ initial: 'V.' });
});
