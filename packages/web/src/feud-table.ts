/**
 * The feud table (D209), pure: who started each feud, the Ended filter's pairs, Start a feud's candidates, a row's fold
 * (the next weeks' results and the payoff), the off-script flag and the Feud column's labels.
 */
import { cooling, FEUD_COOL_WEEKS, type FeudEndReason, type Relationship } from '@payoff/engine';
import type { FeudScript } from './plans';

/** Who started a feud: the owner, the booker, the pair's heat, or (the old rule) a program. */
export type FeudOrigin = 'owner' | 'booker' | 'grown' | 'program';
/** The table's filters. */
export type FeudFilter = 'now' | 'december' | 'stale' | 'booked' | 'ended';

export function feudOrigin(program: NonNullable<Relationship['program']>): FeudOrigin {
  if (program.how === 'grown') return 'grown';
  if (program.how === 'declared') return program.by ?? 'booker';
  return 'program';
}

/** Feuds ended within the cooling weeks (and not running again), newest first. */
export function endedPairs(rels: readonly Relationship[], week: number): Array<{ a: string; b: string; week: number; reason: FeudEndReason }> {
  return rels
    .filter((r) => r.feudEnd && !r.program && r.feudEnd.week >= week - FEUD_COOL_WEEKS)
    .map((r) => ({ a: r.a, b: r.b, week: r.feudEnd!.week, reason: r.feudEnd!.reason }))
    .sort((x, y) => y.week - x.week || `${x.a}|${x.b}`.localeCompare(`${y.a}|${y.b}`));
}

export interface StartCandidatesInput {
  roster: ReadonlyArray<{ id: string; division: string; available: boolean }>;
  rels: readonly Relationship[];
  week: number;
  legal(a: string, b: string): boolean;
}

/**
 * Pairs that could start a feud: legal, both available, same division, neither already feuding. A pair cooling down
 * after its last feud is listed (the owner may declare it), marked `cooling`.
 */
export function startCandidates(x: StartCandidatesInput): Array<{ a: string; b: string; cooling?: true }> {
  const feuding = new Set(x.rels.filter((r) => r.program).flatMap((r) => [r.a, r.b]));
  const byKey = new Map(x.rels.map((r) => [`${r.a}&${r.b}`, r]));
  const free = x.roster.filter((w) => w.available && !feuding.has(w.id)).sort((p, q) => p.id.localeCompare(q.id));
  const out: Array<{ a: string; b: string; cooling?: true }> = [];
  for (let i = 0; i < free.length; i++) {
    for (let j = i + 1; j < free.length; j++) {
      const [p, q] = [free[i]!, free[j]!];
      if (p.division !== q.division || !x.legal(p.id, q.id)) continue;
      const r = byKey.get(`${p.id}&${q.id}`);
      out.push(r && cooling(r, x.week) ? { a: p.id, b: q.id, cooling: true } : { a: p.id, b: q.id });
    }
  }
  return out;
}

/** A row's fold: the next `ahead` weeks of its script ("Wk 28 Kane wins dirty"), then the payoff week ("Wk 30 payoff"). */
export function foldLines(x: { script?: FeudScript; week: number; ahead: number; name(id: string): string; end: number | null }): string[] {
  const out: string[] = [];
  const s = x.script;
  if (s) {
    for (let w = x.week; w < x.week + x.ahead && (x.end === null || w < x.end); w++) {
      const beat = s.beats[String(w)];
      if (!beat) continue;
      const winner = x.name(beat.winner);
      const loser = x.name(beat.winner === s.who[0] ? s.who[1] : s.who[0]);
      out.push(`Wk ${w} ${beat.finish === 'draw' ? `${winner} and ${loser} draw` : `${winner} wins ${beat.finish === 'dq' ? 'by DQ' : beat.finish}`}`);
    }
  }
  if (x.end !== null && x.end >= x.week) out.push(`Wk ${x.end} payoff`);
  return out;
}

/** The week a row's storyline went off script: this week when the cards stray from it, or the week a missed script slipped. */
export function offScriptWeek(script: FeudScript, week: number, stray: boolean): number | null {
  if (script.state === 'missed') return script.settled?.week ?? null;
  if (script.state === 'completed') return null;
  return stray ? week : null;
}

/** The Feud column's labels for a pair. */
export function labelsOf(key: string, tags: { hottest?: string; paper?: string; eligible: ReadonlySet<string> }): string[] {
  const out: string[] = [];
  if (tags.hottest === key) out.push('Hottest feud');
  if (tags.paper === key) out.push('Best match on paper');
  if (tags.eligible.has(key)) out.push('Eligible for a payoff');
  return out;
}
