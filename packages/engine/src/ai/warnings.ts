/**
 * The booker's warnings about a card while it can still be changed (D126, the judgment pass): bookings that work
 * against themselves by the game's own rules. Each names the bout, says what it costs, and what he'd do instead. They
 * read only what the booker knows (public records, sides, his estimates) and change nothing.
 */
import type { Constants } from '@payoff/constants';
import { pronouns, type CardKind, type FallScore, type FinishType, type StipulationKind } from '../model/types';
import { alignMult, lengthRange, tOpt } from '../match/quality';
import { positionLabel } from '../sim/card';
import { finishFactor, pairKey } from '../rel/relationships';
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

/** The page knows the event's billing and the booker's original card. Neither changes which warnings fire. */
export interface WarningOptions {
  readonly headliner?: { readonly who: readonly string[]; readonly week: number; readonly classic?: string; readonly night?: string } | null;
  readonly proposed?: readonly { readonly wrestlers: readonly [string, string] }[];
}

export interface BookingWarning {
  /** The bout, top-down; null for the card as a whole. */
  readonly index: number | null;
  readonly kind: 'same-side' | 'main-short' | 'refusal-risk' | 'soft-blowoff' | 'stale-stip' | 'llt-headliner';
  readonly text: string;
  /** In view, the facts inside Why, and the booker's words without attribution or quotation marks. */
  readonly short?: string;
  readonly why?: string;
  readonly stan?: string;
}

/**
 * Two of one side, and what the crowd makes of it: null for a face against a heel. The pitch for a feud, the matchup and
 * the match all read it here (I488), so none can warn of what another passes over. `where` follows "Two heels".
 */
export function sameSide(view: Pick<BookerView, 'roster'>, a: string, b: string): { readonly side: 'face' | 'heel'; readonly factor: number; readonly text: (where?: string) => string } | null {
  const x = view.roster.find((r) => r.id === a), y = view.roster.find((r) => r.id === b);
  if (!x || !y || x.alignment !== y.alignment) return null;
  const side = x.alignment, factor = alignMult(x.est.face, y.est.heel, true);
  return { side, factor, text: (where) => `Two ${side}s${where ? ` ${where}` : ''}: with nobody to ${side === 'face' ? 'boo' : 'cheer'}, the crowd holds back (×${factor}). Put a face against a heel to give them a side.` };
}

/** Warnings for one card. */
export function bookingWarnings(view: BookerView, kind: CardKind, bouts: readonly (CheckedBout | null)[], c: Constants, opts: WarningOptions = {}): BookingWarning[] {
  const byId = new Map(view.roster.map((r) => [r.id, r] as const));
  const n = bouts.length;
  const out: BookingWarning[] = [];
  // Count only his running feuds still on this card, separately for the two warning groups.
  const kept = { face: new Set<string>(), heel: new Set<string>() };
  for (const { wrestlers: [a, b] } of opts.proposed ?? []) {
    const side = byId.get(a)?.alignment;
    if (!side || byId.get(b)?.alignment !== side || a === b) continue;
    const key = pairKey(a, b);
    if (view.pairs.get(key)?.program && bouts.some(m => m?.wrestlers?.includes(a) && m.wrestlers.includes(b))) kept[side].add(key);
  }
  const title = (k: number) => ({ main: 'main event', semi: 'semi-main', third: 'third bout', fourth: 'fourth bout', fifth: 'fifth bout', opener: 'opener' } as Record<string, string>)[positionLabel(n - 1 - k, n)] ?? `bout ${k + 1}`;
  bouts.forEach((b, k) => {
    if (!b?.wrestlers) return;
    const [a, bb] = b.wrestlers;
    const x = byId.get(a), y = byId.get(bb);
    if (!x || !y) return;
    const same = sameSide(view, a, bb);
    if (same) {
      const faces = same.side === 'face';
      const side = faces ? 'faces' : 'heels', crowd = faces ? 'boo' : 'cheer', other = faces ? 'heel' : 'face';
      const factor = same.factor;
      const feuds = kept[same.side];
      const his = feuds.size > 0 && a !== bb && feuds.has(pairKey(a, bb));
      out.push({
        index: k, kind: 'same-side',
        text: same.text(`in the ${title(k)}`),
        short: `Two ${side} · The crowd holds back`, why: `Same side · ×${factor}`,
        stan: his
          ? `Nobody to ${crowd}. I’d usually put a ${other} across the ring. I’m keeping ${feuds.size === 1 ? 'this feud' : 'those feuds'} on the bill.`
          : `Nobody to ${crowd}. I’d put a ${other} across the ring.`,
      });
    }
    // A draw can still carry the winner stored before its finish changed; it has no loser (D150), as the sim treats it.
    const drawn = b.finish === 'draw';
    const loser = drawn ? undefined : b.plannedWinner === a ? y : b.plannedWinner === bb ? x : undefined;
    const bigMatch = kind !== 'loop' || k === 0;
    // The player sees the public record as a band (D86, O89), never the number.
    if (loser && bigMatch && reliabilityBand(loser.doBusiness, c) === 'trouble') {
      const dq = (b.finish ?? 'clean') === 'dq';
      const p = pronouns(loser.division); // the loser's words (backlog 34)
      const barred = b.stip && !STIPULATION_RULES[b.stip].finishes.includes('dq');
      const advice = barred ? `I’d put ${loser.name} over.`
        : dq ? `A DQ asks less, but I’d put ${loser.name} over to avoid the argument.`
        : `A DQ asks less of ${loser.name}. Or put ${p.him} over.`;
      out.push({
        index: k, kind: 'refusal-risk',
        text: `${loser.name}'s record says trouble about doing business. Booked to lose ${kind === 'loop' ? 'the main event' : 'on a big show'}, ${p.he} may refuse${dq ? ' even on a DQ, though it lowers the stakes' : `; a DQ lowers the stakes, or have ${p.him} win`}.`,
        short: `${loser.name} may refuse ${dq && !barred ? 'even a DQ' : 'the loss'}`,
        stan: `The record says trouble. ${advice}`,
      });
    }
    // A stale stipulation (D150): it ran recently, so its lift has faded. Falls on the loop doesn't fade (D207).
    const fresh = b.stip ? view.stipFresh?.[b.stip] ?? 1 : 1;
    if (b.stip && fresh < 1 && !(b.stip === 'falls' && kind === 'loop')) {
      const stip = STIPULATION_RULES[b.stip].name, pct = Math.round(100 * fresh);
      out.push({
        index: k, kind: 'stale-stip',
        text: `${stip} ran recently: the crowd has seen it, and its lift is down to ${pct}%. A fresher stipulation draws more.`,
        short: `${stip} again · Smaller lift`, why: `${pct}% of the usual lift remains`,
        stan: 'They’ve seen it lately. I’d give them a different stipulation.',
      });
    }
    // Loser leaves town on the owner's December headliner: away LLT_AWAY_WEEKS, he'd miss the night.
    const h = opts.headliner;
    const lltLoser = b.stip === 'llt' ? loser : undefined;
    if (h && lltLoser && h.who.includes(lltLoser.id) && view.calendar.week < h.week && view.calendar.week + LLT_AWAY_WEEKS >= h.week) {
      const { name, division } = lltLoser, { him } = pronouns(division);
      out.push({
        index: k, kind: 'llt-headliner',
        text: `Loser leaves town would send ${name} away for ${LLT_AWAY_WEEKS} weeks, past your December headliner. Have ${him} win, or choose another stipulation.`,
        short: `Loser leaves town · ${name} would miss ${h.classic ?? 'your December headliner'}${h.night ? ` · ${h.night}` : ''}`,
        why: `Away for ${LLT_AWAY_WEEKS} weeks`,
        stan: `We need ${name} for the main event. Put ${him} over or change the stipulation.`,
      });
    }
    // A draw can't blow off a feud (the card's problems say so); it is no soft one.
    if (b.blowoff && !drawn && (b.finish ?? 'clean') !== 'clean') {
      const dq = b.finish === 'dq', pct = Math.round(100 * finishFactor(b.finish!));
      out.push({
        index: k, kind: 'soft-blowoff',
        text: `Ending the feud on a ${dq ? 'DQ' : 'dirty finish'} pays off only ${pct}% of what a clean one would: the feud still ends.`,
        short: `${dq ? 'DQ' : 'Dirty finish'} ends the feud · Smaller payoff`, why: `Payoff · ${pct}% of a clean finish`,
        stan: 'That’s the end of the feud either way. I’d give them a clean fall.',
      });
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
      if (main.minutes < lo) out.push({
        index: 0, kind: 'main-short',
        text: `The main event (${main.minutes} min) is short for ${x.name} and ${y.name}: their work suits ${lo}–${hi} minutes, and below that the bout loses some of its rating.`,
        short: 'Short main event · Rating suffers', why: `Booked · ${main.minutes} min`,
        stan: `I’d give ${x.name} and ${y.name} ${lo}–${hi} minutes. They need time to get the match over.`,
      });
    }
  } else if (main?.minutes !== undefined && Number.isFinite(main.minutes)) {
    const longer = bouts.map((b, k) => ({ b, k })).filter(({ b, k }) => k > 0 && b?.minutes !== undefined && Number.isFinite(b.minutes) && b.minutes > main.minutes!);
    if (longer.length) {
      const top = longer.sort((p, q) => q.b!.minutes! - p.b!.minutes!)[0]!;
      const label = positionLabel(n - 1 - top.k, n), slot = label[0]!.toUpperCase() + label.slice(1);
      const opt = tOpt('main');
      out.push({
        index: 0, kind: 'main-short',
        text: `The main event (${main.minutes} min) runs shorter than the ${title(top.k)} (${top.b!.minutes} min); a main event plays best near ${opt} (the slot's ladder, LENGTH_RULE 0).`,
        short: `${slot} runs longer than the main event`, why: `Main event · ${main.minutes} min. ${slot} · ${top.b!.minutes} min`,
        stan: `I’d give the main event about ${opt} minutes.`,
      });
    }
  }
  return out;
}
