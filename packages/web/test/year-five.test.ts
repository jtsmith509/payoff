import { expect, it } from 'vitest';
import { incidentNight } from '../src/civil';
import { classicReviewLine } from '../src/year';
import { type BeltResult } from '../src/official';
import { issueReport } from '../src/booker-reports';

it('dates a finding from the actual incident even after a year-end investigation', () => {
  expect(incidentNight('W103-Sat/C103-B-3')).toBe('Saturday, December 19');
  expect(incidentNight('W103-Fri/C103-L-4')).toBe('Friday, December 18');
  expect(incidentNight('unknown')).toBe('');
});

it('distinguishes the two Classics and credits a champion who kept the belt on a DQ', () => {
  const bout = { a: 'Varga', b: 'Farrell', winner: 'Varga', finish: 'clean' };
  const belt: BeltResult = { id: 'h', title: 'Heavyweight', from: 'F', to: 'V', holder: 'Varga', first: false };
  expect(classicReviewLine(bout, belt)).toBe('Varga beat Farrell for the belt');
  expect(classicReviewLine({ ...bout, winner: 'Farrell' })).toBe('Farrell beat Varga');
  expect(classicReviewLine({ ...bout, winner: 'Farrell', finish: 'dq' }, { ...belt, from: 'V' })).toBe('Farrell beat Varga by DQ. Varga kept the belt');
  expect(classicReviewLine({ ...bout, winner: null, finish: 'draw' })).toBe('Varga and Farrell drew');
});

it('gives four different Saturday notes drawn from the last house and official rating', () => {
  const notes = [5, 9, 14, 18].map(week => issueReport({
    week, office: 'Port Quinlan', from: 'Pike', takeover: false, cash: 1000, level: 'standard',
    show: { week: week + 3, town: 'Millbrook' },
    saturday: { week: week - 1, town: 'Port Quinlan', attendance: 3960, capacity: 4000, a: 'Varga', b: 'Farrell', stars: 4.75 },
  }).notes.find(n => n.to === 'card')!.text);
  for (const text of notes) {
    expect(text).toContain('3,960');
    expect(text).toContain('4.75');
    expect(text).toContain('Port Quinlan');
  }
  expect(new Set(notes).size).toBe(4);
});
