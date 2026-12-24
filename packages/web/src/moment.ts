/**
 * The night's moment in the ring (D200): which bout of a big night the ring shot shows, and what it may show of it,
 * read only from the settled result. Pure, so it can be tested on its own; it never touches the simulation.
 *
 * A belt raise needs a holder change found by wrestler ID: the week's title change for that bout and night, or, for a
 * report saved without it, the reign the lineage dates to that night and town. A defense, a disqualification that keeps
 * the belt, a vacancy and a cancelled show raise nothing.
 */
import { moveDef } from '@payoff/engine';
import { venueState } from './art';
import type { NightLine, TitleChange, WeekReport } from './report';

export type Bout = NightLine['matches'][number];
/**
 * What the shot shows, from what the result recorded and nothing more: the belt raise for a holder change; the deciding
 * knee drop, slam and press, or hold (a tap, or the referee stopping a sleeper) when the move that took the deciding fall
 * is one of those; a decisive win with no move the shot can draw as the referee's signal and the raised hand; and a
 * disqualification, a broken finish, a no contest or a draw as the referee calling it off, with no one raised.
 */
export type MomentKind = 'belt' | 'knee' | 'slam' | 'tap' | 'stoppage' | 'decisive' | 'called_off';
/**
 * How the house reacts, from the finish: a crowning or a decisive payoff gets everything the house has, a clean win a
 * cheer; a dirty crowning splits it between cheers and fists; a dirty win, a DQ or a broken finish gets short, uneven bursts.
 */
export type Reaction = 'full' | 'cheer' | 'mixed' | 'burst';
export type House = 'light' | 'strong' | 'sellout';

export interface RingMoment {
  /** Stable across redraws and reloads: the week, the night and the bout. */
  key: string;
  kind: MomentKind;
  /** The bout's result line, as the report has it. */
  bout: Bout;
  night: NightLine;
  /** Why this bout: the title changed hands in it, or it was the big night's main event. */
  why: 'title' | 'main';
  /** The winner and the loser by wrestler ID; with no winner (called off), the two in billing order. */
  winner: string | null;
  loser: string | null;
  /** Both wrestlers by ID, in billing order. */
  ids: readonly [string, string];
  /** The move that took the deciding fall (a `MOVES` id), when the result recorded one. */
  fall?: string;
  /**
   * The belt's name, and the man he took it from (null: he won it vacant); only on a belt raise. `first`: the belt's first
   * champion ever, not a vacancy filled again (the Promotion Mode audit: the Vacant Belt's winner was "A first champion").
   */
  title?: { name: string; from: string | null; first: boolean };
  house: House;
  /** Paid over capacity, 0–1. */
  fill: number;
  reaction: Reaction;
}

/**
 * The shot's reveal key (the 0.58.0 review): its night and bout, and the outcome it shows, so a rebuild that settles the
 * same bout another way plays its own shot rather than the still of the old one.
 */
export const ringRevealKey = (m: Pick<RingMoment, 'key' | 'winner' | 'bout'>): string =>
  `ring:${m.key}:${m.winner ?? '-'}:${m.bout.finish}${m.bout.broken ? ':broken' : ''}`;

/** A bout's two wrestlers' IDs in billing order, if the report kept them. */
const idsOf = (m: Bout): readonly [string, string] | null => m.ids ?? null;
/**
 * The bout's winner by wrestler ID: as the result recorded it (from 0.58.0), else from its billed names in an older
 * report (null: no winner, or the IDs weren't kept, or two billed the same).
 */
export function winnerIdOf(m: Bout): string | null {
  if (m.winnerId !== undefined) return m.winner === null ? null : m.winnerId;
  const ids = idsOf(m);
  if (!ids || m.winner === null) return null;
  if (m.winner === m.a && m.winner !== m.b) return ids[0];
  if (m.winner === m.b && m.winner !== m.a) return ids[1];
  return null;
}

/** A reign as the lineage dates it, for a report saved before it carried its title changes. */
export interface ReignFact { holder: string; won: number; day: string; from: string | null; townId?: string }

/**
 * The title change on the week's big night, if there was one, matched to its bout: by match ID from the week's title
 * change, or for an older report by the reign the lineage dates to the night. Either way the bout must have been won
 * decisively (clean or dirty) by the new holder, by wrestler ID, and he must not be the man he took it from.
 */
export function titleBout(r: Pick<WeekReport, 'week' | 'champ' | 'titleChanges'>, night: NightLine, reigns: readonly ReignFact[] = []): { bout: Bout; change: Pick<TitleChange, 'to' | 'from' | 'title'> } | null {
  const decisive = (m: Bout) => m.finish === 'clean' || m.finish === 'dirty';
  for (const c of r.titleChanges ?? []) {
    if (c.day !== night.day || c.to === c.from) continue;
    const m = night.matches.find((x) => x.id === c.matchId);
    if (m && decisive(m) && winnerIdOf(m) === c.to) return { bout: m, change: c };
  }
  if (r.titleChanges !== undefined || r.champ?.kind !== 'new') return null;
  for (const x of reigns) {
    if (x.won !== r.week || x.day !== night.day || x.holder === x.from || (x.townId && night.townId && x.townId !== night.townId)) continue;
    const ms = night.matches.filter((m) => decisive(m) && winnerIdOf(m) === x.holder && (x.from === null || idsOf(m)?.includes(x.from)));
    if (ms.length === 1) return { bout: ms[0]!, change: { to: x.holder, from: x.from, title: r.champ.title } };
  }
  return null;
}

/** The week's big night: the first night that wasn't a loop show. */
export const bigNightOf = (r: WeekReport): NightLine | null => r.nights.find((n) => n.kind !== 'loop') ?? null;

/** The finish a bout's result supports drawing (never a move that was only tried or booked: `fall` is the deciding one). */
export function finishKind(m: Bout): Exclude<MomentKind, 'belt'> {
  if (m.broken || m.winner === null || (m.finish !== 'clean' && m.finish !== 'dirty')) return 'called_off';
  const move = m.finish === 'clean' && m.fall ? moveDef(m.fall) : undefined;
  if (!move) return 'decisive';
  if (move.id === 'knee_drop') return 'knee';
  if (move.id === 'slam_and_press') return 'slam';
  if (move.kind === 'hold') return move.id === 'sleeper' ? 'stoppage' : 'tap';
  return 'decisive';
}
/** The house's reaction to a finish. */
export function reactionTo(kind: MomentKind, m: Bout): Reaction {
  if (kind === 'belt') return m.finish === 'dirty' ? 'mixed' : 'full';
  if (kind === 'called_off' || m.finish === 'dirty') return 'burst';
  return m.blowoff ? 'full' : 'cheer';
}

/**
 * The ring shot for a week's results, or null when the week has nothing it may show. One shot a featured night, on the
 * big night only: the bout the title changed hands in, else the main event (a substitute's, as it was wrestled).
 */
export function ringMoment(r: WeekReport, reigns: readonly ReignFact[] = []): RingMoment | null {
  const night = bigNightOf(r);
  if (!night) return null;
  const fill = night.capacity > 0 ? Math.max(0, Math.min(1, night.attendance / night.capacity)) : 0;
  const house = venueState(night.attendance, night.capacity);
  const t = titleBout(r, night, reigns);
  if (t) {
    const ids = idsOf(t.bout)!;
    return {
      key: `${r.week}:${night.day}:${t.bout.id ?? t.bout.slot}`, kind: 'belt', why: 'title', bout: t.bout, night, ids, winner: t.change.to, loser: ids[0] === t.change.to ? ids[1] : ids[0],
      title: { name: t.change.title, from: t.change.from, first: t.change.from === null && !reigns.some((x) => x.won < r.week) }, house, fill, reaction: reactionTo('belt', t.bout),
    };
  }
  const main = night.matches.at(-1);
  const ids = main ? idsOf(main) : null;
  if (!main || !ids) return null;
  const kind = finishKind(main);
  const winner = kind === 'called_off' ? null : winnerIdOf(main);
  if (kind !== 'called_off' && !winner) return null;
  return {
    key: `${r.week}:${night.day}:${main.id ?? main.slot}`, kind, why: 'main', bout: main, night, ids, winner, loser: winner ? (ids[0] === winner ? ids[1] : ids[0]) : null,
    // the deciding fall, only ever recorded on a clean win (a move that was only tried isn't kept)
    ...(main.fall && kind !== 'called_off' ? { fall: main.fall } : {}),
    house, fill, reaction: reactionTo(kind, main),
  };
}
