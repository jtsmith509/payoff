/**
 * Stan's belt proposal in an earned promotion (Promotion Mode §5.3): when it is due, and which Saturdays it can name
 * for the crowning. Pure.
 */
import type { Paper } from '@payoff/media';
import { initialOf, type DeskLetter } from './desk-letters';
import { calendarWeek, careerAllows, earliestCrowning, type CareerOpening } from '@payoff/engine';

/** The crowning Stan suggests: Week 8. */
export const SUGGESTED_CROWNING = 8;

/** 'full' at the introduction week, 'quiet' at each later big show while Not yet stands, else null. */
export function proposalDue(o: { career?: CareerOpening; hasTitle: boolean; week: number; later?: boolean; isBigShowWeek: boolean }): 'full' | 'quiet' | null {
  if (!o.career || o.hasTitle || !careerAllows({ career: o.career }, 'championships')) return null;
  if (o.week === o.career.window.introduction) return o.later ? null : 'full';
  return o.week > o.career.window.introduction && o.later && o.isBigShowWeek ? 'quiet' : null;
}

/** The big-show weeks a belt commissioned in `week` can be crowned at, from the earliest to `last`, at most 8. */
export function crowningChoices(week: number, last: number): number[] {
  const out: number[] = [];
  for (let w = earliestCrowning(week); w <= last && out.length < 8; w++) if (calendarWeek(w).isBigShowWeek) out.push(w);
  return out;
}

/** Stan's proposal as it sits in Office → Letters after Not yet: null unless it is due and was put off. */
export function proposalLetter(o: { career?: CareerOpening; hasTitle: boolean; week: number; later: boolean; date?: string; booker?: string; promoter?: string; office?: string; town?: string }): DeskLetter | null {
  if (!o.later || !o.career || o.hasTitle || !careerAllows({ career: o.career }, 'championships') || o.week < o.career.window.introduction) return null;
  const choices = crowningChoices(o.week, o.career.lastTurn);
  const crowning = choices.includes(SUGGESTED_CROWNING) ? SUGGESTED_CROWNING : choices[0];
  const heading = `A belt for ${o.town ?? 'Port Quinlan'}?`;
  const booker = o.booker ?? 'Stan Colter';
  const body = `${booker.split(' ')[0]}'s proposal is on file: a Heavyweight Championship${crowning === undefined ? '' : `, its first champion crowned at Week ${calendarWeek(crowning).weekOfYear}`}. It comes back to the Office at each month's show.`;
  const paper: Paper = { kind: 'memo', date: o.date ?? '', subject: heading, from: booker, office: o.office ?? '', to: o.promoter ?? 'The Boss', fromName: booker, re: heading, paragraphs: [body], initial: initialOf(booker) };
  return { key: 'proposal', kind: 'proposal', paper, waiting: false, owed: false, invite: true, stamp: 'FILED', heading, body, actions: [{ id: 'open', label: 'Open the proposal' }] };
}
