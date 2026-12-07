/**
 * The night's moment in the ring (D200): which bout of a big night the ring shot shows, and what it may show of it,
 * read only from the settled result. Pure, so it can be tested on its own; it never touches the simulation.
 *
 * A belt raise needs a holder change found by wrestler ID: the week's title change for that bout and night, or, for a
 * report saved without it, the reign the lineage dates to that night and town. A defense, a disqualification that keeps
 * the belt, a vacancy and a cancelled show raise nothing.
 */
import { venueState } from './art';
import type { NightLine, TitleChange, WeekReport } from './report';

export type Bout = NightLine['matches'][number];
/** What the shot shows. Slice 1: the belt raise. */
export type MomentKind = 'belt';
/** How the house reacts, from the finish: a clean crowning gets everything the house has; a dirty one splits it. */
export type Reaction = 'full' | 'mixed';
export type House = 'light' | 'strong' | 'sellout';

export interface RingMoment {
  /** Stable across redraws and reloads: the week, the night and the bout. */
  key: string;
  kind: MomentKind;
  /** The bout's result line, as the report has it. */
  bout: Bout;
  night: NightLine;
  /** The winner and the loser by wrestler ID. */
  winner: string;
  loser: string | null;
  /** The belt's name, and the man he took it from (null: he won it vacant). */
  title: { name: string; from: string | null };
  house: House;
  /** Paid over capacity, 0–1. */
  fill: number;
  reaction: Reaction;
}

/** A bout's two wrestlers' IDs in billing order, if the report kept them. */
const idsOf = (m: Bout): readonly [string, string] | null => m.ids ?? null;
/** The bout's winner by wrestler ID, from its billed names (null: no winner, or the IDs weren't kept). */
export function winnerIdOf(m: Bout): string | null {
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
export function titleBout(r: WeekReport, night: NightLine, reigns: readonly ReignFact[] = []): { bout: Bout; change: Pick<TitleChange, 'to' | 'from' | 'title'> } | null {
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

/**
 * The ring shot for a week's results, or null when the week has nothing it may show. One shot a featured night, on the
 * big night only.
 */
export function ringMoment(r: WeekReport, reigns: readonly ReignFact[] = []): RingMoment | null {
  const night = bigNightOf(r);
  if (!night) return null;
  const t = titleBout(r, night, reigns);
  if (!t) return null;
  const ids = idsOf(t.bout)!;
  const loser = ids[0] === t.change.to ? ids[1] : ids[0];
  const fill = night.capacity > 0 ? Math.max(0, Math.min(1, night.attendance / night.capacity)) : 0;
  return {
    key: `${r.week}:${night.day}:${t.bout.id ?? t.bout.slot}`, kind: 'belt', bout: t.bout, night, winner: t.change.to, loser,
    title: { name: t.change.title, from: t.change.from }, house: venueState(night.attendance, night.capacity), fill,
    reaction: t.bout.finish === 'dirty' ? 'mixed' : 'full',
  };
}
