/**
 * The booker's warnings about a card while it can still be changed (D126, the judgment pass): bookings that work
 * against themselves by the game's own rules. Each names the bout, says what it costs, and what he'd do instead. They
 * read only what the booker knows (public records, sides, his estimates) and change nothing.
 */
import type { Constants } from '@payoff/constants';
import type { CardKind, FinishType } from '../model/types';
import { tOpt } from '../match/quality';
import { positionLabel } from '../sim/card';
import { finishFactor, pairKey } from '../rel/relationships';
import type { BookerView } from './view';

/** A bout on a card being checked, top-down (index 0 is the main event). */
export interface CheckedBout {
  readonly wrestlers?: readonly [string, string];
  readonly plannedWinner?: string;
  readonly finish?: FinishType;
  readonly minutes?: number;
  readonly blowoff?: boolean;
}

export interface BookingWarning {
  /** The bout, top-down; null for the card as a whole. */
  readonly index: number | null;
  readonly kind: 'same-side' | 'main-short' | 'refusal-risk' | 'soft-blowoff' | 'same-town';
  readonly text: string;
}

/** Do Business below this on a big match, and the booker would rather not ask him to lose (his own rule). */
const RISKY_DO_BUSINESS = 40;

/**
 * Warnings for one card. `loopPairs` (pair keys on the week's loop card) lets a Saturday card flag a pair booked twice
 * in Saturday's town, which is also Monday's loop town.
 */
export function bookingWarnings(view: BookerView, kind: CardKind, bouts: readonly (CheckedBout | null)[], _c: Constants, loopPairs: ReadonlySet<string> = new Set()): BookingWarning[] {
  const byId = new Map(view.roster.map((r) => [r.id, r] as const));
  const n = bouts.length;
  const out: BookingWarning[] = [];
  const title = (k: number) => ({ main: 'main event', semi: 'semi-main', third: 'third bout', fourth: 'fourth bout', fifth: 'fifth bout', opener: 'opener' } as Record<string, string>)[positionLabel(n - 1 - k, n)] ?? `bout ${k + 1}`;
  bouts.forEach((b, k) => {
    if (!b?.wrestlers) return;
    const [a, bb] = b.wrestlers;
    const x = byId.get(a), y = byId.get(bb);
    if (!x || !y) return;
    if (x.alignment === y.alignment) {
      out.push({ index: k, kind: 'same-side', text: `The ${title(k)} puts two ${x.alignment === 'face' ? 'faces' : 'heels'} together: with no one to boo${x.alignment === 'face' ? '' : ' against'}, it works at about 85% of a face against a heel.` });
    }
    const loser = b.plannedWinner === a ? y : b.plannedWinner === bb ? x : undefined;
    const bigMatch = kind !== 'loop' || k === 0;
    if (loser && bigMatch && (b.finish ?? 'clean') !== 'dq' && loser.doBusiness < RISKY_DO_BUSINESS) {
      out.push({ index: k, kind: 'refusal-risk', text: `${loser.name}'s record says he doesn't like losing (Do Business ${Math.round(loser.doBusiness)}). On a ${kind === 'loop' ? 'main event' : 'big show'} he may refuse; a DQ lowers the stakes, or have him win.` });
    }
    if (b.blowoff && (b.finish ?? 'clean') !== 'clean') {
      out.push({ index: k, kind: 'soft-blowoff', text: `Ending the feud on a ${b.finish === 'dq' ? 'DQ' : 'dirty finish'} pays off only ${Math.round(100 * finishFactor(b.finish!))}% of what a clean one would: the feud still ends.` });
    }
    if (kind !== 'loop' && loopPairs.has(pairKey(a, bb))) {
      out.push({ index: k, kind: 'same-town', text: `${x.name} and ${y.name} also work Monday's loop show in Saturday's town: the same town twice in a week cools the feud.` });
    }
  });
  const main = bouts[0];
  if (main?.minutes !== undefined && Number.isFinite(main.minutes)) {
    const longer = bouts.map((b, k) => ({ b, k })).filter(({ b, k }) => k > 0 && b?.minutes !== undefined && Number.isFinite(b.minutes) && b.minutes > main.minutes!);
    if (longer.length) {
      const top = longer.sort((p, q) => q.b!.minutes! - p.b!.minutes!)[0]!;
      out.push({ index: 0, kind: 'main-short', text: `The main event (${main.minutes} min) runs shorter than the ${title(top.k)} (${top.b!.minutes} min); a main event plays best near ${tOpt('main')}.` });
    }
  }
  return out;
}
