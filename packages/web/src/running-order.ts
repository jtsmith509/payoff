/**
 * The running order's rows (audit pass 3), pure. The page shows the card main event first, the way a bill reads; the
 * night still runs opener first, so each displayed row keeps its index in the night for adding and moving promos.
 */
import { pairKey, type WeekCards, type BookingWarning, type FinishType } from '@payoff/engine';
import type { OrderRow, PromoDraft } from './promos';

/** The rows main event first, each with its index in the night. */
export function displayRows(rows: readonly OrderRow[]): Array<{ row: OrderRow; night: number }> {
  return rows.map((row, night) => ({ row, night })).reverse();
}

/** The `insertPromo` index for an add point: before or after the row at `night`, or above the main event (`top`). */
export function addIndex(where: 'before' | 'after' | 'top', night: number, total: number): number {
  return where === 'top' ? total : where === 'after' ? night + 1 : night;
}

const FINISH_WORDS: Record<FinishType, string> = { clean: 'Clean', dirty: 'Dirty', dq: 'DQ', draw: 'Time-limit draw' };

/** A bout's planned result in words: "<winner> · <Finish> · <n> min", or "Time-limit draw · <n> min". */
export function boutResult(
  m: { plannedWinner?: string; finish?: FinishType; minutes: number; wrestlers: readonly [string, string] },
  shortName: (id: string) => string,
): string {
  const min = `${m.minutes} min`;
  if (m.finish === 'draw') return `${FINISH_WORDS.draw} · ${min}`;
  if (!m.plannedWinner) return min;
  return [shortName(m.plannedWinner), m.finish ? FINISH_WORDS[m.finish] : null, min].filter(Boolean).join(' · ');
}

/** "the main event", "the main event and the opener", "the main event, the third bout and the opener". */
const listed = (xs: readonly string[]): string => (xs.length < 2 ? xs.join('') : `${xs.slice(0, -1).join(', ')} and ${xs.at(-1)}`);

/** A warning for Champion, which shows no figures: the same words without how much the crowd holds back (I488). */
export const withoutFactor = (text: string): string => text.replace(/ \(×[\d.]+\)/, '');

/** The engine's same-side warning names its bout ("Two faces in the opener: …"); grouped, it names every bout once. */
const SAME_SIDE = /^(Two (?:faces|heels)) in (the [^:]+): (.*)$/s;

/**
 * Warnings with the same words once, over every row they cover; rows in the map's (display) order. Same-side warnings
 * of one side are one group whatever bout they name, and the group's words name each of its bouts (final review).
 */
export function groupWarnings(byRow: ReadonlyMap<string, readonly BookingWarning[]>): Array<{ text: string; rows: string[] }> {
  const groups = new Map<string, { rows: string[]; bouts: string[]; text: (bouts: readonly string[]) => string }>();
  for (const [row, warnings] of byRow) {
    for (const w of warnings) {
      const m = w.kind === 'same-side' ? SAME_SIDE.exec(w.text) : null;
      const side = m ? [m[0], m[1]!, m[2]!, m[3]!] as const : null;
      const key = side ? `same-side\u0000${side[1]}\u0000${side[3]}` : w.text;
      const g = groups.get(key) ?? { rows: [], bouts: [], text: side ? (bs: readonly string[]) => `${side[1]} in ${listed(bs)}: ${side[3]}` : () => w.text };
      if (!g.rows.includes(row)) g.rows.push(row);
      if (side && !g.bouts.includes(side[2])) g.bouts.push(side[2]);
      groups.set(key, g);
    }
  }
  return [...groups.values()].map((g) => ({ text: g.text(g.bouts), rows: g.rows }));
}

/** A promo tied to a bout that is no longer on the card, or whose pairing left a rebuilt card (`left`) and has no place yet. */
export function promoAnchorMissing(p: PromoDraft, rows: readonly OrderRow[]): boolean {
  if (!p.at) return !!p.left;
  const id = 'before' in p.at ? p.at.before : p.at.after;
  return !rows.some((r) => r.kind === 'bout' && r.id === id);
}

/** A promo row's Up and Down: a placed promo on top of the night has no Up, one at the bottom no Down; one without a place can always go up (it takes one). */
export function promoMoves(p: PromoDraft, rows: readonly OrderRow[]): { up: boolean; down: boolean } {
  const k = rows.findIndex((r) => r.kind === 'promo' && r.id === p.id);
  const placed = !!p.at && !promoAnchorMissing(p, rows);
  return { up: !(placed && k >= rows.length - 1), down: k > 0 };
}

type RunFlag = { kind: 'dq' | 'mixed'; at: number; length: number; minutes: number };
/** Read only the finishes on this card, in the order the house will see them. A longer run
 * replaces its shorter prefix. Prefer the latest DQ run over any overlapping five-bout flag. */
export function finishReview(bouts: readonly { finish: string; minutes: number }[]) {
  const counts = { clean: 0, dirty: 0, dq: 0, draw: 0, no_contest: 0 };
  let minutes = 0, streak = 0, flag: RunFlag | null = null;
  const span = (at: number, length: number, kind: RunFlag['kind']): RunFlag =>
    ({ kind, at, length, minutes: bouts.slice(at, at + length).reduce((sum, b) => sum + b.minutes, 0) });
  for (const [i, bout] of bouts.entries()) {
    minutes += bout.minutes;
    if (Object.hasOwn(counts, bout.finish)) counts[bout.finish as keyof typeof counts]++;
    streak = bout.finish === 'dq' ? streak + 1 : 0;
    if (streak >= 3) flag = span(i + 1 - streak, streak, 'dq');
    else if (flag?.kind !== 'dq' && i >= 4 && bouts.slice(i - 4, i + 1).filter(b => b.finish === 'dirty' || b.finish === 'dq').length >= 4)
      flag = span(i - 4, 5, 'mixed');
  }
  return { minutes, counts, flag };
}

/** Working together on the loop or in a targeted promo counts for the week. A booked
 * drop is certain. Absence alone can depend on availability, heat or a paused lapse. */
export function omissions(cards: WeekCards, active: readonly { a: string; b: string }[]) {
  const worked = new Set<string>();
  for (const card of [cards.loop, cards.big]) {
    if (!card) continue;
    for (const m of card.matches) worked.add(pairKey(...m.wrestlers));
    for (const p of card.segments ?? []) if (p.targetId) worked.add(pairKey(p.wrestlerId, p.targetId));
  }
  const dropped = new Set(cards.feuds?.drop?.map(({ a, b }) => pairKey(a, b)));
  return active.filter(({ a, b }) => !worked.has(pairKey(a, b))).map(({ a, b }) => ({ a, b, ends: dropped.has(pairKey(a, b)) }));
}
