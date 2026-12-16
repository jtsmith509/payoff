/**
 * The promo slip (audit pass 3): the head of an open promo, a typed slip with its kind, the two faces, a quoted line in
 * the speaker's voice and its effect. The line is picked by the promo's id, so it holds while the promo is booked.
 */
import { describe, expect, it } from 'vitest';
import { loadPinnedConstants } from '@payoff/constants';
import { QUOTES, slipEffect, slipKind, slipQuote } from '../src/promo-slip';
import type { PromoDraft } from '../src/promos';

const C = loadPinnedConstants();
const names: Record<string, string> = { a: 'Lefty Logan', b: 'Otto Rourke' };
const nameOf = (id: string) => names[id] ?? id;
const GENDERED = /\b(his|her|him|himself|herself|she|he)\b/i;

describe('slipKind', () => {
  it('is a ringside interview with a target, an in-ring address without one', () => {
    expect(slipKind({ id: 'p', wrestlerId: 'a', targetId: 'b' })).toBe('RINGSIDE INTERVIEW');
    expect(slipKind({ id: 'p', wrestlerId: 'a', targetId: null })).toBe('IN-RING ADDRESS');
    expect(slipKind({ id: 'p' })).toBe('IN-RING ADDRESS');
  });
});

describe('slipQuote', () => {
  const full: PromoDraft = { id: 'C40-L-P1', wrestlerId: 'a', targetId: 'b', focus: 'match', tone: 'heat' };
  it('is null until focus and tone are both set', () => {
    expect(slipQuote({ id: 'p', wrestlerId: 'a' }, nameOf)).toBeNull();
    expect(slipQuote({ id: 'p', wrestlerId: 'a', focus: 'self' }, nameOf)).toBeNull();
    expect(slipQuote({ id: 'p', wrestlerId: 'a', tone: 'over' }, nameOf)).toBeNull();
  });
  it('is the same line for the same promo, every time', () => {
    expect(slipQuote(full, nameOf)).toBe(slipQuote({ ...full }, nameOf));
  });
  it('moves with the promo id', () => {
    const lines = new Set(['P1', 'P2', 'P3', 'P4', 'P5', 'P6', 'S1', 'S2'].map((id) => slipQuote({ ...full, id }, nameOf)));
    expect(lines.size).toBeGreaterThanOrEqual(2);
  });
  it('names the target and leaves no placeholder', () => {
    for (const focus of ['self', 'match'] as const) for (const tone of ['over', 'heat'] as const) for (const id of ['P1', 'P2', 'P3', 'P4']) {
      const at = slipQuote({ ...full, id, focus, tone }, nameOf)!;
      expect(at).toContain('Otto Rourke');
      expect(at).not.toContain('{');
      const alone = slipQuote({ ...full, id, focus, tone, targetId: null }, nameOf)!;
      expect(alone).not.toContain('{');
    }
  });
});

describe('QUOTES', () => {
  const lists = (['self', 'match'] as const).flatMap((f) => (['over', 'heat'] as const).flatMap((t) => (['at', 'alone'] as const).map((w) => ({ f, t, w, lines: QUOTES[f][t][w] }))));
  it('has eight lists of six lines or more', () => {
    expect(lists).toHaveLength(8);
    for (const l of lists) expect(l.lines.length, `${l.f}/${l.t}/${l.w}`).toBeGreaterThanOrEqual(6);
  });
  it('names the target in every line aimed at someone', () => {
    for (const l of lists.filter((x) => x.w === 'at')) for (const line of l.lines) expect(line).toContain('{target}');
    for (const l of lists.filter((x) => x.w === 'alone')) for (const line of l.lines) expect(line).not.toContain('{target}');
  });
  it('uses no gendered pronoun and stays short', () => {
    for (const l of lists) for (const line of l.lines) {
      expect(line).not.toMatch(GENDERED);
      expect(line.length, line).toBeLessThanOrEqual(120);
    }
  });
});

describe('slipEffect', () => {
  it('is the row\'s words without the speaker', () => {
    expect(slipEffect({ id: 'p', wrestlerId: 'a', targetId: 'b', focus: 'match', tone: 'heat', at: { after: 'm6' } }, () => 'the main event', C))
      .toBe('sells the match · heat · 3 min · after the main event');
  });
});
