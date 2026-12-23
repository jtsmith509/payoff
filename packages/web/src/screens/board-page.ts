import type { loadPinnedConstants } from '@payoff/constants';
import type { calendarOf, OwnerRosterEntry, OwnerView, weeksToward } from '@payoff/engine';
import type { FeudPage } from './feud-actions';

export type FeudProgram = Parameters<typeof weeksToward>[0];

/** Live values and actions shared by the boards. The page connects these once, before its first render. */
export interface BoardPage extends FeudPage {
  readonly C: ReturnType<typeof loadPinnedConstants>;
  readonly lastOwnerView: OwnerView | null;
  calendarWeek(week: number): ReturnType<typeof calendarOf>;
  pairKeyOf(a: string, b: string): string;
  nameOf(id: string | null | undefined): string;
  towardBlowoff(p: FeudProgram): number;
  blind(): boolean;
  deskRoster(): { entries: OwnerRosterEntry[]; available: Set<string> } | null;
  weekLabel(week: number, withYear?: boolean): string;
  calledOn(kind: 'declare' | 'drop', a: string, b: string): boolean;
  feudEndWeek(): number;
  buildWeek(week: number): string;
  byEnd(): string;
  feudOutlook(program: NonNullable<FeudProgram>): { now: boolean; december: boolean; stale: boolean; atTentpole: number };
  matchesOwed(p: FeudProgram): number;
  atEnd(): string;
}

export let board: BoardPage;
export function connectBoards(page: BoardPage): void { board = page; }
