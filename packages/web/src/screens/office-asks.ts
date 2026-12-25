/** What the booker is asking about the roster this week, less what the player has already said no to (I519, backlog 211). */
import type { OwnerView } from '@payoff/engine';
import type { TalentPicks } from '../office-draft';
import { askSettled, keepAsk, manFigures, type KeptAsk } from '../office-picture';
import { board as page } from './board-page';

/** How things stand with him now: what a no is held against. */
function standing(v: OwnerView, id: string, kind: KeptAsk['kind']): KeptAsk {
  const books = manFigures(v.roster, v.history), r = [...v.roster, ...v.pool].find((x) => x.id === id);
  const f = !r ? null : kind === 'release' ? books.of(id, r.starPower) : r.ask ? books.newcomer(r.starPower, r.ask) : null;
  return { kind, week: v.calendar.week, cash: v.cash, rate: f && f.cost > 0 ? f.brings / f.cost : 0, active: v.roster.filter((x) => x.status === 'active').length };
}
/** The player's no about him: said this week, said before and still standing, or neither. */
export function saidNo(v: OwnerView, id: string, kind: KeptAsk['kind']): 'now' | 'before' | null {
  const no = page.game!.officeKept?.[id];
  if (!no || no.kind !== kind) return null;
  return no.week === v.calendar.week ? 'now' : askSettled(no, kind, standing(v, id, kind)) ? 'before' : null;
}
/** Say no to the booker about him, or take it back. */
export function answerNo(v: OwnerView, id: string, kind: KeptAsk['kind']): void {
  const g = page.game!, next = keepAsk(g.officeKept, id, saidNo(v, id, kind) === 'now' ? null : standing(v, id, kind), v.calendar.week);
  if (next) g.officeKept = next; else delete g.officeKept;
}
/** The signing and the release he still asks for. */
export const stillAsked = (v: OwnerView, p: TalentPicks): TalentPicks => ({
  hire: p.hire && !saidNo(v, p.hire, 'hire') ? p.hire : null, release: p.release && !saidNo(v, p.release, 'release') ? p.release : null });
