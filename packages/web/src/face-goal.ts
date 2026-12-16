/**
 * The Television Bids' face ending (Version 226): one wrestler at the goal's recognition mark (45%) in enough towns besides
 * home. The Polish Audit saw "known" (the 25% tier) beside a goal that counts 45%; these say the mark and the shortfall.
 */

/** A recognition as a percent, never rounded up to the mark from under it ("under 45%"). */
export function markPct(v: number, bar: number): string {
  const pct = Math.round(v * 100), mark = Math.round(bar * 100);
  return v < bar && pct >= mark ? `under ${mark}%` : `${pct}%`;
}

type Rec = Readonly<Record<string, Readonly<Record<string, number>>>>;
export type FaceProgress = { id: string | null; towns: string[]; closest: { town: string; v: number } | null };

/** The wrestler nearest the goal, as the engine's bestKnown picks: most away towns at the mark, then the higher away sum, then ID order;
 * with no town at the mark, the wrestler with the single highest away town. */
export function faceProgress(rec: Rec, away: readonly string[], bar: number): FaceProgress {
  let best: { id: string; towns: string[]; sum: number } | null = null;
  for (const id of Object.keys(rec).sort()) {
    const r = rec[id]!;
    const towns = away.filter((t) => (r[t] ?? 0) >= bar);
    const sum = away.reduce((a, t) => a + (r[t] ?? 0), 0);
    if (!best || towns.length > best.towns.length || (towns.length === best.towns.length && sum > best.sum)) best = { id, towns, sum };
  }
  if (!best) return { id: null, towns: [], closest: null };
  if (!best.towns.length) {
    // No one at the mark: the closest is the single highest away town of any wrestler, not the away-sum leader's best.
    let top: { id: string; town: string; v: number } | null = null;
    for (const id of Object.keys(rec).sort()) for (const t of away) { const v = rec[id]![t] ?? 0; if (v > 0 && (!top || v > top.v)) top = { id, town: t, v }; }
    return top ? { id: top.id, towns: [], closest: { town: top.town, v: top.v } } : { id: best.id, towns: [], closest: null };
  }
  const r = rec[best.id]!;
  const under = away.filter((t) => (r[t] ?? 0) < bar && (r[t] ?? 0) > 0).sort((a, b) => (r[b] ?? 0) - (r[a] ?? 0));
  return { id: best.id, towns: best.towns, closest: under.length ? { town: under[0]!, v: r[under[0]!]! } : null };
}

const list = (xs: readonly string[]) => (xs.length < 2 ? xs.join('') : `${xs.slice(0, -1).join(', ')} and ${xs.at(-1)}`);

/** The face goal in one line: who, how many towns of how many, and the closest town short of the mark (unsaid on Hard, `numbers` false). */
export function faceLine(p: FaceProgress, need: number, bar: number, name: (id: string) => string, town: (id: string) => string, numbers = true): string {
  const mark = Math.round(bar * 100);
  if (!p.id || !p.towns.length) {
    const lead = `No wrestler reached ${mark}% in an away town.`;
    return p.id && p.closest && numbers ? `${lead} ${name(p.id)} comes closest at ${markPct(p.closest.v, bar)}, in ${town(p.closest.town)}.` : lead;
  }
  const head = `${name(p.id)} · ${Math.min(p.towns.length, need)} of ${need} towns`;
  if (p.towns.length >= need) return `${head}: ${list(p.towns.map(town))}.`;
  return p.closest && numbers ? `${head}. ${town(p.closest.town)} is closest at ${markPct(p.closest.v, bar)}.` : `${head}.`;
}
