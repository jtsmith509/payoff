/**
 * The harnesses' rules switch (I302): since 0.60.0 a new game runs the hall and admission rules without the move rules
 * (D203), so turning on the hall or admission rules no longer brings the move rules with them. Its own file: the switch
 * is module state.
 */
import { describe, expect, it } from 'vitest';
import { pageRules, pageWorld, setHarnessAdmission } from '../src/rules';

describe('the harnesses\' rules switch', () => {
  it('runs a new game\'s rules, moves off, when only the admission rules are asked for', () => {
    setHarnessAdmission(true);
    expect(pageRules().moves).toBeUndefined();
    expect(pageRules().halls).toBe(true);
    expect(pageWorld()).toEqual({ halls: true, admission: true });
  });
});
