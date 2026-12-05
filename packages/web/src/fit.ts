/**
 * Ring styles that fit, on the page (D182 release 3): the booker's words for a pair whose styles fit, and what the
 * bout's length gives it. Pure: no DOM, tested directly.
 */
import { FIT_FULL_MINUTES, FIT_MIN_MINUTES, styleFit, type FitPhase, type RingStyle } from '@payoff/engine';

export interface FitSide { id: string; style?: RingStyle }

/** The phase two wrestlers' styles fit in, and which of them plays which part, or null. */
export function fitOf(a: FitSide, b: FitSide): { phase: FitPhase; a: FitSide; b: FitSide } | null {
  const phase = styleFit(a.style, b.style);
  if (!phase) return null;
  // the brawler first in the heat; the technician first in the comeback; the power wrestler first in the finish
  const lead: Record<FitPhase, RingStyle> = { heat: 'brawler', comeback: 'technical', finish: 'power' };
  return a.style === lead[phase] ? { phase, a, b } : { phase, a: b, b: a };
}

/** "Their styles fit: Dolan gives Sabre something to sell in the heat." */
export function fitWords(f: { phase: FitPhase; a: FitSide; b: FitSide }, name: (id: string) => string): string {
  const A = name(f.a.id), B = name(f.b.id);
  return f.phase === 'heat' ? `Their styles fit: ${A} gives ${B} something to sell in the heat`
    : f.phase === 'comeback' ? `Their styles fit: ${A} should make ${B}'s comeback land`
    : `Their styles fit: ${A}'s power against ${B}'s speed should make the finish a moment`;
}

/** What the length gives the fit: nothing, part of it, all of it. */
export function fitLength(minutes: number): { share: 'none' | 'part' | 'full'; words: string } {
  if (minutes <= FIT_MIN_MINUTES) return { share: 'none', words: `${minutes} minutes gives it no room` };
  if (minutes < FIT_FULL_MINUTES) return { share: 'part', words: `it needs ${FIT_FULL_MINUTES} minutes to land fully` };
  return { share: 'full', words: 'there\'s time for it' };
}

/** The forecast's line: the fit, then what the length gives it. */
export function fitLine(f: { phase: FitPhase; a: FitSide; b: FitSide }, minutes: number, name: (id: string) => string): string {
  return `${fitWords(f, name)}; ${fitLength(minutes).words}.`;
}
