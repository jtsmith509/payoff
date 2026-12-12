/**
 * The six status marks (the UI polish pass, spec §7): one word beside an icon, and the same detail on hover and on
 * keyboard focus. Pure, so the words are tested once and every place that shows a mark says the same thing.
 */
export type MarkKind = 'booked' | 'locked' | 'winner' | 'contract' | 'sides' | 'due';

/**
 * A deal that needs attention: it runs out after this week and within the four weeks ahead (the Office's rule), for a
 * wrestler still with the promotion: one who has retired, been released or departed has nothing to answer.
 */
export const contractDue = (endsWeek: number, now: number, status?: string): boolean =>
  !(status === 'retired' || status === 'released' || status === 'departed') && endsWeek > now && endsWeek <= now + 4;

export function markDetail(kind: MarkKind, x: { week?: number | string; winner?: string; side?: 'face' | 'heel'; count?: number } = {}): { word: string; detail: string } {
  switch (kind) {
    case 'booked': return { word: 'Booked', detail: 'booked on a card this week' };
    case 'locked': return x.winner ? { word: `Locked · ${x.winner}`, detail: `locked in: ${x.winner} wins` } : { word: 'Locked', detail: 'locked in' };
    case 'winner': return { word: 'Winner', detail: 'won the bout' };
    case 'contract': return { word: `W${x.week ?? '?'}`, detail: `deal runs out in week ${x.week ?? '?'}` };
    case 'sides': return x.side === 'heel' ? { word: 'Two heels', detail: 'both work as heels' } : { word: 'Two faces', detail: 'both work as faces' };
    case 'due': return x.count ? { word: String(x.count), detail: `${x.count} to answer this week` } : { word: 'Due', detail: 'to answer this week' };
  }
}
