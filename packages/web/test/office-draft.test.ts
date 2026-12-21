/**
 * The Office's talent choices start empty (D208): the office's own signing or release is advice beside the button, never
 * a choice made in the owner's name. An unsaved Office from before this rule, which only echoed the office's picks, is
 * cleared of them when it loads.
 */
import { describe, expect, it } from 'vitest';
import { clearEchoedPicks, officeEdited, officeTalentAdvice } from '../src/office-draft';

const name = (id: string) => ({ H1: 'Sam Hale', R1: 'Rocco Marsh', H2: 'Al Dunn' } as Record<string, string>)[id] ?? id;

describe('an unsaved Office from an older version', () => {
  const p = { hire: 'H1', release: 'R1' };
  it('drops a release and a signing that only echo the office\'s picks, and marks the draft as checked', () => {
    expect(clearEchoedPicks({ hire: 'H1', release: 'R1', price: 100 }, p)).toEqual({ hire: null, release: null, price: 100, own: true });
  });
  it('keeps a choice the owner made that differs from the office\'s', () => {
    expect(clearEchoedPicks({ hire: 'H2', release: 'R1' }, p)).toEqual({ hire: 'H2', release: null, own: true });
  });
  it('leaves a draft made under the new rule as it is, even when it matches the office', () => {
    const d = { hire: 'H1', release: 'R1', own: true };
    expect(clearEchoedPicks(d, p)).toBe(d);
  });
});

describe('the office\'s talent advice', () => {
  it('names a release the owner hasn\'t made', () => {
    expect(officeTalentAdvice({ hire: null, release: 'R1' }, { hire: null, release: null }, name)).toBe('The office would release Rocco Marsh.');
  });
  it('names a signing, and both together', () => {
    expect(officeTalentAdvice({ hire: 'H1', release: null }, { hire: null, release: null }, name)).toBe('The office would sign Sam Hale.');
    expect(officeTalentAdvice({ hire: 'H1', release: 'R1' }, { hire: null, release: null }, name)).toBe('The office would sign Sam Hale and release Rocco Marsh.');
  });
  it('says nothing once the owner has made the office\'s move, or when the office has none', () => {
    expect(officeTalentAdvice({ hire: 'H1', release: 'R1' }, { hire: 'H1', release: 'R1' }, name)).toBeNull();
    expect(officeTalentAdvice({ hire: null, release: null }, { hire: 'H2', release: null }, name)).toBeNull();
  });
  it('still names the office\'s release when the owner signed someone else', () => {
    expect(officeTalentAdvice({ hire: 'H1', release: 'R1' }, { hire: 'H2', release: null }, name)).toBe('The office would sign Sam Hale and release Rocco Marsh.');
  });
});

describe('an Office answer the owner changed', () => {
  // Built in the same key order the page's answer builder uses, so equal answers print the same.
  const base = { ticketPrice: 150, hire: null, release: null };
  const belt = { name: 'Port Quinlan Heavyweight Championship', crowning: 21 };
  it('counts a belt chosen at the Office as an edit', () => {
    expect(officeEdited({ ...base, commission: belt }, { ...base }, false)).toBe(true);
  });
  it('counts a renamed belt as an edit', () => {
    expect(officeEdited({ ...base, commission: belt }, { ...base, commission: { ...belt, name: 'Port Quinlan Championship' } }, false)).toBe(true);
  });
  it('counts the Saturday price, the visitor and the bids as edits', () => {
    expect(officeEdited({ ...base, saturdayPrice: 200 }, { ...base, saturdayPrice: 150 }, false)).toBe(true);
    expect(officeEdited({ ...base, visitor: { answer: 'counter', guarantee: 50000 } }, { ...base }, false)).toBe(true);
    expect(officeEdited({ ...base, bids: { station: 'WHBC', answer: 'accept' } }, { ...base }, false)).toBe(true);
  });
  it('is not an edit when the answers are the same', () => {
    expect(officeEdited({ ...base, commission: belt }, { ...base, commission: { ...belt } }, false)).toBe(false);
  });
  it('always counts a television answer as an edit', () => {
    expect(officeEdited({ ...base }, { ...base }, true)).toBe(true);
  });
});

it('recognises a second signing and release when the office suggests them', () => {
  const mine = { hire: 'H2', extraHires: ['H1'], release: 'R2', extraReleases: ['R1'] };
  expect(officeTalentAdvice({ hire: 'H1', release: 'R1' }, mine, name)).toBeNull();
});
