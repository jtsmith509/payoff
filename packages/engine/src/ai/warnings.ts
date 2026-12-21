/**
 * The booker's warnings about a card while it can still be changed (D126, the judgment pass): bookings that work
 * against themselves by the game's own rules. Each names the bout, says what it costs, and what he'd do instead. They
 * read only what the booker knows (public records, sides, his estimates) and change nothing.
 */
import type { Constants } from '@payoff/constants';
import { pronouns, type CardKind, type FallScore, type FinishType, type StipulationKind } from '../model/types';
import { lengthRange, tOpt } from '../match/quality';
import { positionLabel } from '../sim/card';
import { finishFactor } from '../rel/relationships';
import { reliabilityBand } from './backstage';
import { LLT_AWAY_WEEKS, STIPULATION_RULES } from '../sim/stipulation';
import type { BookerView } from './view';

/** A bout on a card being checked, top-down (index 0 is the main event). */
export interface CheckedBout {
  readonly wrestlers?: readonly [string, string];
  readonly plannedWinner?: string;
  readonly finish?: FinishType;
  readonly minutes?: number;
  readonly blowoff?: boolean;
  /** The stipulation (D207); null or absent: none. */
  readonly stip?: StipulationKind | null;
  readonly falls?: FallScore;
}

/** What else the warnings weigh: the owner's planned December headliner (its pair and the tentpole's week). */
export interface WarningOptions {
  readonly headliner?: { readonly who: readonly string[]; readonly week: number } | null;
}

export interface BookingWarning {
  /** The bout, top-down; null for the card as a whole. */
  readonly index: number | null;
  readonly kind: 'same-side' | 'main-short' | 'refusal-risk' | 'soft-blowoff' | 'stale-stip' | 'llt-headliner';
  readonly text: string;
}


/** Warnings for one card. */
export function bookingWarnings(view: BookerView, kind: CardKind, bouts: readonly (CheckedBout | null)[], c: Constants, opts: WarningOptions = {}): BookingWarning[] {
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
      out.push({ index: k, kind: 'same-side', text: `Two ${x.alignment === 'face' ? 'faces' : 'heels'} in the ${title(k)}: with nobody to ${x.alignment === 'face' ? 'boo' : 'cheer'}, the crowd holds back (×0.85). Put a face against a heel to give them a side.` });
    }
    // A draw can still carry the winner stored before its finish changed; it has no loser (D150), as the sim treats it.
    const drawn = b.finish === 'draw';
    const loser = drawn ? undefined : b.plannedWinner === a ? y : b.plannedWinner === bb ? x : undefined;
    const bigMatch = kind !== 'loop' || k === 0;
    // The player sees the public record as a band (D86, O89), never the number.
    if (loser && bigMatch && reliabilityBand(loser.doBusiness, c) === 'trouble') {
      const dq = (b.finish ?? 'clean') === 'dq';
      const p = pronouns(loser.division); // the loser's words (backlog 34)
      out.push({ index: k, kind: 'refusal-risk', text: `${loser.name}'s record says trouble about doing business. Booked to lose ${kind === 'loop' ? 'the main event' : 'on a big show'}, ${p.he} may refuse${dq ? ' even on a DQ, though it lowers the stakes' : `; a DQ lowers the stakes, or have ${p.him} win`}.` });
    }
    // A stale stipulation (D150): it ran recently, so its lift has faded. Falls on the loop doesn't fade (D207).
    const fresh = b.stip ? view.stipFresh?.[b.stip] ?? 1 : 1;
    if (b.stip && fresh < 1 && !(b.stip === 'falls' && kind === 'loop')) {
      out.push({ index: k, kind: 'stale-stip', text: `${STIPULATION_RULES[b.stip].name} ran recently: the crowd has seen it, and its lift is down to ${Math.round(100 * fresh)}%. A fresher stipulation draws more.` });
    }
    // Loser leaves town on the owner's December headliner: away LLT_AWAY_WEEKS, he'd miss the night.
    const h = opts.headliner;
    const lltLoser = b.stip === 'llt' ? loser : undefined;
    if (h && lltLoser && h.who.includes(lltLoser.id) && view.calendar.week < h.week && view.calendar.week + LLT_AWAY_WEEKS >= h.week) {
      out.push({ index: k, kind: 'llt-headliner', text: `Loser leaves town would send ${lltLoser.name} away for ${LLT_AWAY_WEEKS} weeks, past your December headliner. Have ${pronouns(lltLoser.division).him} win, or choose another stipulation.` });
    }
    // A draw can't blow off a feud (the card's problems say so); it is no soft one.
    if (b.blowoff && !drawn && (b.finish ?? 'clean') !== 'clean') {
      out.push({ index: k, kind: 'soft-blowoff', text: `Ending the feud on a ${b.finish === 'dq' ? 'DQ' : 'dirty finish'} pays off only ${Math.round(100 * finishFactor(b.finish!))}% of what a clean one would: the feud still ends.` });
    }
  });
  const main = bouts[0];
  if (c.LENGTH_RULE === 1) {
    // On the pair's range (D165 step 3) a main event needn't be the longest bout; it loses only below what the pair's
    // work suits, by the booker's estimates.
    const x = main?.wrestlers ? byId.get(main.wrestlers[0]) : undefined, y = main?.wrestlers ? byId.get(main.wrestlers[1]) : undefined;
    if (x && y && main?.minutes !== undefined && Number.isFinite(main.minutes)) {
      const work = (r: typeof x) => ({ physicality: r.est.physicality, storytelling: r.est.storytelling, persona: r.est.persona });
      const r = lengthRange(work(x), work(y), 'main');
      const lo = Math.round(r.low), hi = Math.round(r.high);
      if (main.minutes < lo) out.push({ index: 0, kind: 'main-short', text: `The main event (${main.minutes} min) is short for ${x.name} and ${y.name}: their work suits ${lo}–${hi} minutes, and below that the bout loses some of its rating.` });
    }
  } else if (main?.minutes !== undefined && Number.isFinite(main.minutes)) {
    const longer = bouts.map((b, k) => ({ b, k })).filter(({ b, k }) => k > 0 && b?.minutes !== undefined && Number.isFinite(b.minutes) && b.minutes > main.minutes!);
    if (longer.length) {
      const top = longer.sort((p, q) => q.b!.minutes! - p.b!.minutes!)[0]!;
      out.push({ index: 0, kind: 'main-short', text: `The main event (${main.minutes} min) runs shorter than the ${title(top.k)} (${top.b!.minutes} min); a main event plays best near ${tOpt('main')} (the slot's ladder, LENGTH_RULE 0).` });
    }
  }
  return out;
}
