import { describe, expect, it } from 'vitest';
import type { Card, World } from '@payoff/engine';
import { bookersMarks, bookersPair, bookersSuggestion, decemberReasons, proposalLines } from '../src/booker-main';
import { forDecember, waitForDecember } from '../src/booker-lines';

const main = { wrestlers: ['Logan', 'Rourke'] as [string, string], plannedWinner: 'Rourke', finish: 'dirty' as const };
const suggested = ['Tully', 'Condor'] as const;

describe("the builder's main event follows the booker's call", () => {
  it('offers the called pair on the main event when it can still be booked', () => {
    expect(bookersPair(0, main, () => true, suggested)).toEqual(['Logan', 'Rourke']);
  });
  it('falls back to the suggestion when the called pair cannot be booked', () => {
    expect(bookersPair(0, main, () => false, suggested)).toEqual(['Tully', 'Condor']);
    expect(bookersPair(0, main, () => false, undefined)).toBeNull();
  });
  it('leaves every other slot to the suggestion', () => {
    expect(bookersPair(2, main, () => true, suggested)).toEqual(['Tully', 'Condor']);
  });
  it("marks the call's winner and finish on the called pair, whatever the fresh ask says", () => {
    expect(bookersMarks(0, ['Rourke', 'Logan'], main, { plannedWinner: 'Logan', finish: 'clean' })).toEqual({ winner: 'Rourke', finish: 'dirty' });
  });
  it('marks the fresh ask on a different pair or slot', () => {
    expect(bookersMarks(0, ['Tully', 'Condor'], main, { plannedWinner: 'Tully', finish: 'clean' })).toEqual({ winner: 'Tully', finish: 'clean' });
    expect(bookersMarks(1, ['Logan', 'Rourke'], main, { plannedWinner: 'Logan', finish: 'clean' })).toEqual({ winner: 'Logan', finish: 'clean' });
    expect(bookersMarks(1, ['Logan', 'Rourke'], main, null)).toEqual({ winner: undefined, finish: undefined });
  });

  // "Suggest this bout" is the booker's voice too (final review): on an empty main event it fills his called pair with
  // his called winner and finish, not a second answer.
  type Plan = { wrestlers?: readonly [string, string]; one?: string; plannedWinner?: string; finish?: 'clean' | 'dirty' | 'dq' | 'draw'; minutes?: number };
  const ask = (slot: Plan | null): Plan | null => ({ wrestlers: slot?.wrestlers ?? ['Tully', 'Condor'], plannedWinner: slot?.plannedWinner ?? (slot?.wrestlers?.[0] ?? 'Tully'), finish: slot?.finish ?? 'clean', minutes: 14 });
  it('suggest on an empty main event gives the called pair, winner and finish', () => {
    expect(bookersSuggestion(0, null, main, () => true, ask)).toEqual({ wrestlers: ['Logan', 'Rourke'], plannedWinner: 'Rourke', finish: 'dirty', minutes: 14 });
  });
  it('suggest keeps what the owner already chose', () => {
    expect(bookersSuggestion(0, { wrestlers: ['Rourke', 'Logan'], finish: 'dq' }, main, () => true, ask)).toEqual({ wrestlers: ['Rourke', 'Logan'], plannedWinner: 'Rourke', finish: 'dq', minutes: 14 });
  });
  it('suggest falls back to the fresh ask when the called pair cannot be booked, on another pair, or another slot', () => {
    expect(bookersSuggestion(0, null, main, () => false, ask)).toEqual(ask(null));
    expect(bookersSuggestion(0, { wrestlers: ['Tully', 'Condor'] }, main, () => true, ask)).toEqual(ask({ wrestlers: ['Tully', 'Condor'] }));
    expect(bookersSuggestion(0, { one: 'Tully' }, main, () => true, ask)).toEqual(ask({ one: 'Tully' }));
    expect(bookersSuggestion(1, null, main, () => true, ask)).toEqual(ask(null));
  });
});

describe('his reasons for December (I489)', () => {
  const bout = (a: string, b: string) => ({ id: a + b, wrestlers: [a, b] as [string, string], plannedWinner: a, finish: 'clean' as const, minutes: 10 });
  const loop: Card = { id: 'L', kind: 'loop', matches: [bout('Dale', 'Quinn'), bout('Roark', 'Tully')] };
  const big: Card = { id: 'B', kind: 'big', matches: [bout('Dale', 'Quinn')] };
  const notes = [{ why: 'waits', pair: ['Dale', 'Quinn'] }, { why: 'start', pair: ['Roark', 'Tully'] }] as const;

  it('has a line for each week of a run, and none names the wrong thing', () => {
    for (const lines of [waitForDecember, forDecember]) {
      expect(new Set(lines).size).toBe(9);
      for (const line of lines) {
        expect(line).toMatch(/\bX\b.*\bY\b/);
        expect(line).toMatch(/Classic|December/);
        // It can be a fourth feud, and the one that waits may be past its best.
        expect(line).not.toMatch(/third|hottest|best/i);
        expect(line.length).toBeLessThanOrEqual(90);
      }
    }
  });

  it('says why one waits on the big card and why another starts on the loop, once each', () => {
    const said = decemberReasons(notes, { loop, big }, 5, 47, id => id);
    expect(said.big.map(r => r.pair)).toEqual([['Dale', 'Quinn']]);
    expect(said.loop.map(r => r.pair)).toEqual([['Roark', 'Tully']]);
    expect(said.big[0]!.text).toMatch(/Dale.*Quinn/);
    expect(said.loop[0]!.text).toMatch(/Roark.*Tully/);
    expect(decemberReasons([], { loop, big }, 5, 47, id => id)).toEqual({ loop: [], big: [] });
  });

  it('puts it with the pair and under Why he proposed this', () => {
    const said = decemberReasons(notes, { loop, big }, 5, 47, id => id);
    const lines = proposalLines({ relationships: [] } as unknown as World, big, id => id, said.big);
    expect(lines.memory).toEqual([said.big[0]!.text]);
    expect(lines.forPair('Quinn', 'Dale')).toEqual([said.big[0]!.text]);
    expect(lines.forPair('Roark', 'Tully')).toEqual([]);
  });

  it('never says the same line two weeks running, or in the next run', () => {
    const at = (seed: number, week: number) => decemberReasons(notes, { loop, big }, seed, week, id => id).loop[0]!.text;
    expect(at(5, 45)).not.toBe(at(5, 46));
    expect(at(5, 45)).not.toBe(at(6, 45));
  });
});
