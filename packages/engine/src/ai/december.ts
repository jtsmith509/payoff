/**
 * What the December rules (I489) give the page: the feuds the booker books with the Classic in mind, for his reasons,
 * and whether a week's cards would leave the Classic with no feud to settle, for the one warning before they run.
 */
import type { Constants } from '@payoff/constants';
import { calendarWeek } from '../sim/calendar';
import { pairKey } from '../rel/relationships';
import type { WeekCards } from '../model/types';
import type { World } from '../model/world';
import { weeksToward } from '../rel/repeat';
import { feudsWanted, runningPrograms, weeksToTentpole } from './booker';
import type { BookerView } from './view';

/** `waits`: a feud he'd have settled in November, kept for the Classic. `start`: one he starts so it's ready by then. */
export interface DecemberNote { readonly why: 'waits' | 'start'; readonly pair: readonly [string, string] }

export function decemberNotes(view: BookerView, cards: WeekCards, c: Constants): DecemberNote[] {
  if (!view.decemberRules) return [];
  const running = runningPrograms(view, c);
  const extra = feudsWanted(view, c) > c.PROGRAMS_MIN && running.length >= c.PROGRAMS_MIN;
  return [
    // Said at November's show, where he makes the choice, and not again in the weeks that carry it out.
    ...(view.calendar.isBigShowWeek ? running : []).filter((p) => p.waits).map((p) => ({ why: 'waits' as const, pair: [p.a, p.b] as const })),
    ...(extra ? (cards.feuds?.declare ?? []).filter((d) => d.by === 'booker').map((d) => ({ why: 'start' as const, pair: [d.a, d.b] as const })) : []),
  ];
}

/**
 * Would these cards leave no feud to settle at the Classic, with no time left to build one? Read from the cards and what
 * the office knows, never from how the week comes out. `last-start` in the last week a new feud has time, `too-late` after
 * it. Null when a feud can still be ready, or when there was nothing to lose already, so it's said once.
 */
export function leavesClassicBare(world: World, cards: WeekCards, c: Constants): 'last-start' | 'too-late' | null {
  if (!world.decemberRules) return null;
  const week = world.week + 1, left = weeksToTentpole(week);
  if (calendarWeek(week).isTentpole || left > c.BLOWOFF_MIN_WEEKS) return null;
  const stays = (id: string) => { const w = world.wrestlers[id]; return !!w && !w.leaving && !w.pendingRetirement; };
  const coming = world.relationships.filter((r) => r.program && stays(r.a) && stays(r.b)
    && weeksToward(r.program, world.repeatRules, c) + left >= c.BLOWOFF_MIN_WEEKS);
  // The week of November's show is the last that can start one; after it, only a feud already coming can be lost.
  const canStart = left === c.BLOWOFF_MIN_WEEKS;
  if (!coming.length && !canStart) return null;
  if (canStart && cards.feuds?.declare?.length) return null;
  const over = new Set([
    ...[cards.loop, cards.big].flatMap((card) => card?.matches ?? []).filter((m) => m.blowoff).map((m) => pairKey(...m.wrestlers)),
    ...(cards.feuds?.drop ?? []).map((d) => pairKey(d.a, d.b)),
  ]);
  if (!coming.every((r) => over.has(r.key))) return null;
  return canStart ? 'last-start' : 'too-late';
}
