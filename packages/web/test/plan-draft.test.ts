/**
 * A plan set into the Office's draft (the 0.58.0 review): switching plans withdraws the last plan's moves the owner left
 * alone, keeps the ones the owner changed, and a changed move marks the plan edited.
 */
import { describe, expect, it } from 'vitest';
import { applyPlan, getPath, planEdits, putPath, topPatch, withdrawPlan } from '../src/plan-draft';

interface D { price: number; sat?: number | null; satOffice?: boolean; visitor?: { towns?: Record<string, number>; loss?: string; counter?: boolean }; fromPlan?: { plan: string; moves: { path: string; value: unknown; before: unknown }[] } }
const base: D = { price: 175, visitor: { counter: true } };

describe('paths into a draft', () => {
  it('reads and writes nested paths without touching the original, and removes what becomes empty', () => {
    const a = putPath(base, 'visitor.towns.26', 1);
    expect(getPath(a, 'visitor.towns.26')).toBe(1);
    expect(base.visitor).toEqual({ counter: true });
    expect(putPath(putPath({ price: 1 }, 'visitor.towns.26', 1), 'visitor.towns.26', undefined)).toEqual({ price: 1 });
  });
});

describe('switching plans', () => {
  // Millbrook moves weeks 26 and 28; the local star moves 26 (the hedge) and keeps 28 in Port Quinlan.
  const town = { 'visitor.towns.26': 1, 'visitor.towns.28': 1 };
  const star = { 'visitor.towns.26': 1, sat: 350, satOffice: undefined };

  it('withdraws the last plan\'s moves the owner left alone (Millbrook → a local star: week 28 goes back)', () => {
    const a = applyPlan(base, 'town', town);
    const b = applyPlan(a, 'star', star);
    expect(b.visitor).toEqual({ counter: true, towns: { 26: 1 } });
    expect(b.sat).toBe(350);
    expect(b.fromPlan?.plan).toBe('star');
  });

  it('keeps a move the owner changed after the plan set it, and marks the plan edited', () => {
    const a = applyPlan(base, 'town', town);
    const edited = putPath(a, 'visitor.towns.28', 2);
    expect(planEdits(edited, 'town')).toEqual(['visitor.towns.28']);
    expect(planEdits(edited, 'star')).toEqual([]);
    const b = applyPlan(edited, 'star', star);
    expect(b.visitor?.towns).toEqual({ 26: 1, 28: 2 });
    expect(planEdits(b, 'star')).toEqual([]);
  });

  it('restores the office\'s Saturday price when the plan that set its own is withdrawn', () => {
    const office: D = { ...base, sat: 175, satOffice: true };
    const a = applyPlan(office, 'money', { sat: 350, satOffice: undefined });
    expect(a).toMatchObject({ sat: 350 });
    expect(a.satOffice).toBeUndefined();
    expect(withdrawPlan(a)).toEqual(office);
  });

  it('gives a patch an Object.assign setter can apply, removed fields as undefined', () => {
    const office: D = { ...base, sat: 175, satOffice: true };
    const a = applyPlan(office, 'money', { sat: 350, satOffice: undefined });
    const patch = topPatch(office, a);
    expect(patch).toHaveProperty('satOffice', undefined);
    expect(Object.assign({ ...office }, patch)).toMatchObject({ sat: 350, fromPlan: { plan: 'money' } });
  });
});
