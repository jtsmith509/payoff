/**
 * The booker's warnings about a card while it can still be changed (D126, the judgment pass): bookings that work
 * against themselves by the game's own rules. Each names the bout, says what it costs, and what he'd do instead. They
 * read only what the booker knows (public records, sides, his estimates) and change nothing.
 */
import type { Constants } from '@payoff/constants';
import type { CardKind, FinishType } from '../model/types';
import { tOpt } from '../match/quality';
import { positionLabel } from '../sim/card';
import { finishFactor } from '../rel/relationships';
import { reliabilityBand } from './backstage';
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
  readonly kind: 'same-side' | 'main-short' | 'refusal-risk' | 'soft-blowoff';
  readonly text: string;
}


/** Warnings for one card. */
export function bookingWarnings(view: BookerView, kind: CardKind, bouts: readonly (CheckedBout | null)[], c: Constants): BookingWarning[] {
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
      out.push({ index: k, kind: 'same-side', text: `The ${title(k)} puts two ${x.alignment === 'face' ? 'faces' : 'heels'} together: the crowd has no side to take, so it works at 0.85× its base quality, where a face against a heel runs 0.70–1.30× by how well each plays his side.` });
    }
    const loser = b.plannedWinner === a ? y : b.plannedWinner === bb ? x : undefined;
    const bigMatch = kind !== 'loop' || k === 0;
    // The player sees the public record as a band (D86, O89), never the number.
    if (loser && bigMatch && reliabilityBand(loser.doBusiness, c) === 'trouble') {
      const dq = (b.finish ?? 'clean') === 'dq';
      out.push({ index: k, kind: 'refusal-risk', text: `${loser.name}'s record says trouble about doing business. Booked to lose ${kind === 'loop' ? 'the main event' : 'on a big show'}, he may refuse${dq ? ' even on a DQ, though it lowers the stakes' : '; a DQ lowers the stakes, or have him win'}.` });
    }
    if (b.blowoff && (b.finish ?? 'clean') !== 'clean') {
      out.push({ index: k, kind: 'soft-blowoff', text: `Ending the feud on a ${b.finish === 'dq' ? 'DQ' : 'dirty finish'} pays off only ${Math.round(100 * finishFactor(b.finish!))}% of what a clean one would: the feud still ends.` });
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
