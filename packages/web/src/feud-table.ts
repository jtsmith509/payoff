/**
 * The feud table (D209), pure: who started each feud, the Ended filter's pairs, Start a feud's candidates, a row's fold
 * (the next weeks' results and the payoff), the off-script flag and the Feud column's labels.
 */
import { cooling, FEUD_COOL_WEEKS, pairKey, type FeudEndReason, type HeatPathWeek, type Relationship, type WeekCards } from '@payoff/engine';
import { scriptActive, withoutPayoff, type FeudScript } from './plans';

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
export function foldLines(x: { script?: FeudScript; week: number; ahead: number; name(id: string): string; end: number | null; /** A week as the page says it (default: its number). */ wk?(w: number): string }): string[] {
  const out: string[] = [];
  const wk = x.wk ?? String;
  const s = x.script;
  if (s) {
    for (let w = x.week; w < x.week + x.ahead && (x.end === null || w < x.end); w++) {
      const beat = s.beats[String(w)];
      if (!beat) continue;
      const winner = x.name(beat.winner);
      const loser = x.name(beat.winner === s.who[0] ? s.who[1] : s.who[0]);
      out.push(`Wk ${wk(w)} ${beat.finish === 'draw' ? `${winner} and ${loser} draw` : `${winner} wins ${beat.finish === 'dq' ? 'by DQ' : beat.finish}`}`);
    }
  }
  if (x.end !== null && x.end >= x.week) out.push(`Wk ${wk(x.end)} payoff`);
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

/** The owner's feud calls this week (D209): feuds he declares and drops, merged into the week's cards. `by` marks a drop as the office's own, made for a headliner (I498). */
export interface FeudDesk { week: number; declare: Array<{ a: string; b: string }>; drop: Array<{ a: string; b: string; by?: 'booker' }> }

const isPair = (x: unknown): x is { a: string; b: string } => !!x && typeof x === 'object' && typeof (x as { a?: unknown }).a === 'string' && typeof (x as { b?: unknown }).b === 'string';
export function validFeudDesk(x: unknown): x is FeudDesk {
  if (!x || typeof x !== 'object') return false;
  const d = x as { week?: unknown; declare?: unknown; drop?: unknown };
  return typeof d.week === 'number' && Array.isArray(d.declare) && d.declare.every(isPair) && Array.isArray(d.drop) && d.drop.every(isPair);
}

/**
 * The feuds a played week started (Version 229 review): pairs running after it that weren't before, as declarations. The
 * cards rebuilt from a week's bouts carry no feud calls, so a plan check after the run reads its starts from here.
 */
export function startedThisWeek(before: readonly Relationship[], after: readonly Relationship[]): Array<{ a: string; b: string; by: 'owner' | 'booker' }> {
  const was = new Set(before.filter((r) => r.program).map((r) => pairKey(r.a, r.b)));
  return after.filter((r) => r.program && !was.has(pairKey(r.a, r.b))).map((r) => ({ a: r.a, b: r.b, by: r.program!.by === 'booker' ? 'booker' as const : 'owner' as const }));
}
/**
 * The week's cards with every booker declaration whose pair they don't book against each other taken out (D209): the
 * booker declares only a pair he books, so when the owner rebuilds or edits a card that split them, his call goes with
 * the bout. The owner's declarations stand; they needn't be booked this week.
 */
export function bookedDeclarations(cards: WeekCards): WeekCards {
  const declare = cards.feuds?.declare;
  if (!declare?.length) return cards;
  const booked = new Set([cards.loop, cards.big].flatMap((cd) => (cd ? cd.matches : [])).map((x) => pairKey(x.wrestlers[0], x.wrestlers[1])));
  const kept = declare.filter((d) => d.by !== 'booker' || booked.has(pairKey(d.a, d.b)));
  if (kept.length === declare.length) return cards;
  const { feuds: _f, ...bare } = cards;
  const drop = cards.feuds?.drop;
  return kept.length || drop?.length ? { ...bare, feuds: { ...(kept.length ? { declare: kept } : {}), ...(drop?.length ? { drop } : {}) } } : bare;
}
/**
 * The cards with the owner's feud calls for the week (D209): his declarations and drops join the booker's, and a booker
 * declaration that names one of the owner's wrestlers, or a pair he drops, gives way (one feud each), and a booker drop of a
 * pair the owner declares gives way too (he's taking that feud over).
 */
export function feudDeskCards(cards: WeekCards, desk: FeudDesk | undefined, week: number): WeekCards {
  if (!desk || desk.week !== week || (!desk.declare.length && !desk.drop.length)) return cards;
  const mine = new Set(desk.declare.flatMap((d) => [d.a, d.b]));
  const dropped = new Set(desk.drop.map((d) => pairKey(d.a, d.b)));
  const taken = new Set(desk.declare.map((d) => pairKey(d.a, d.b)));
  const declare = [
    ...(cards.feuds?.declare ?? []).filter((d) => !mine.has(d.a) && !mine.has(d.b) && !dropped.has(pairKey(d.a, d.b))),
    ...desk.declare.map((d) => ({ a: d.a, b: d.b, by: 'owner' as const })),
  ];
  const drop = [
    ...(cards.feuds?.drop ?? []).filter((d) => !dropped.has(pairKey(d.a, d.b)) && !taken.has(pairKey(d.a, d.b))),
    ...desk.drop.map((d) => ({ a: d.a, b: d.b, by: d.by ?? 'owner' as const })),
  ];
  // A feud the office ends for the headliner isn't also paid off on the same cards (I498).
  const over = desk.drop.filter((d) => d.by === 'booker');
  return { ...(over.length ? withoutPayoff(cards, over) : cards), feuds: { ...(declare.length ? { declare } : {}), ...(drop.length ? { drop } : {}) } };
}

/** A feud that keeps one of a pair from starting theirs (one feud each, D209): who, and the pair of that feud. */
export interface FeudBlocker { who: string; a: string; b: string }
/**
 * What keeps a pair's feud from starting (D209: one feud each): each of the two already in another running feud that
 * isn't dropped this week. Empty when nothing stands in the way. The engine refuses the declaration otherwise.
 * `headliner`: the pair is pinned for the Classic, and the office ends a feud of its own for it (I498), so only the owner's count.
 */
export function feudBlockers(rels: readonly Relationship[], drops: ReadonlyArray<{ a: string; b: string }>, a: string, b: string, headliner = false): FeudBlocker[] {
  const own = pairKey(a, b), dropped = new Set(drops.map((d) => pairKey(d.a, d.b)));
  const out: FeudBlocker[] = [];
  for (const who of [a, b]) {
    const r = rels.find((x) => x.program && (x.a === who || x.b === who) && pairKey(x.a, x.b) !== own && !dropped.has(pairKey(x.a, x.b)));
    if (headliner && r?.program?.by !== 'owner') continue;
    if (r) out.push({ who, a: who, b: r.a === who ? r.b : r.a });
  }
  return out;
}
/**
 * A pinned headliner's start this week (I498): the office feuds to end so it can, once each, or null when it can't start:
 * a feud of the owner's stands in the way, or the office has booked the payoff of its own this week (`paid`), which the
 * pair waits for unless this is the last week it can start.
 */
export function headlinerStart(s: FeudScript, rels: readonly Relationship[], drops: ReadonlyArray<{ a: string; b: string }>, paid: ReadonlyArray<{ a: string; b: string }>, week: number, minWeeks: number): { ends: Array<{ a: string; b: string }> } | null {
  const [a, b] = s.who;
  if (feudBlockers(rels, drops, a, b, true).length) return null;
  const inWay = feudBlockers(rels, drops, a, b), paying = new Set(paid.map((x) => pairKey(x.a, x.b)));
  if (week < s.end - minWeeks && inWay.some((x) => paying.has(pairKey(x.a, x.b)))) return null;
  return { ends: [...new Map(inWay.map((x) => [pairKey(x.a, x.b), { a: x.a, b: x.b }])).values()] };
}
/**
 * The owner's storylines due to start by `week` that can't (D209): active, started, not yet running, and blocked by
 * another feud of one of the pair. The page says so on the row and Play ahead stops for it.
 */
export function blockedStarts(scripts: readonly FeudScript[], rels: readonly Relationship[], drops: ReadonlyArray<{ a: string; b: string }>, week: number, minWeeks: number): Array<{ a: string; b: string; headliner?: true; blockers: FeudBlocker[]; lastStart: number }> {
  const running = new Set(rels.filter((r) => r.program).map((r) => pairKey(r.a, r.b)));
  return scripts.flatMap((s) => {
    const [a, b] = s.who;
    if (!scriptActive(s) || s.start > week || s.end < week || running.has(pairKey(a, b))) return [];
    const blockers = feudBlockers(rels, drops, a, b, s.headliner === true);
    // The last week it can start and still be built long enough to end at its show.
    return blockers.length ? [{ a, b, ...(s.headliner ? { headliner: true as const } : {}), blockers, lastStart: s.end - minWeeks }] : [];
  });
}

/** A block in words (D209): who's still feuding with whom, and the one-click end's label. */
export function blockedWords(blockers: readonly FeudBlocker[], nameOf: (id: string) => string): { why: string; act: string } {
  const [x, y] = blockers;
  if (!x) return { why: '', act: '' };
  const why = `${nameOf(x.who)} is still feuding with ${nameOf(x.b)}${y ? `, and ${nameOf(y.who)} with ${nameOf(y.b)}` : ''}`;
  return { why, act: y ? 'End both feuds' : `End ${nameOf(x.a)} vs ${nameOf(x.b)}` };
}

/** What the Feuds screen shows (audit pass 2): the table, or with nothing running, a start, the reason there's none, or the ended feuds. */
export type FeudsEmpty = 'table' | 'none-start' | 'none-blocked' | 'ended-only';
export function feudsEmpty(x: { running: number; ended: number; candidates: number }): FeudsEmpty {
  if (x.running > 0) return 'table';
  if (x.ended > 0) return 'ended-only';
  return x.candidates > 0 ? 'none-start' : 'none-blocked';
}
/** One date per feud. A qualified feud is ready even if the next big show is weeks away. */
export function statusWords(status: 'now' | 'december' | 'late' | 'hold' | 'blocked', next: number | null, end: number, date: (wk: number) => string, byEnd: string): [string, string] {
  const dated = next !== null && next <= end;
  switch (status) {
    case 'now': return [dated ? `Ready now · Next show ${date(next)}` : 'Ready now', 'ready'];
    case 'december': return [dated ? `First eligible ${date(next)}` : `Eligible ${byEnd}`, 'fresh-ok'];
    case 'late': return [`Not eligible ${byEnd}`, 'stale'];
    case 'hold': return ['On hold', 'peaking'];
    case 'blocked': return ["Can't start yet", 'stale'];
  }
}

/** A feud may be eligible at an earlier show yet already stale at the Classic. Read both facts at the Classic. */
export function classicField<T extends { status: string; path: readonly Pick<HeatPathWeek, 'week' | 'canEnd' | 'staleIn'>[] }>(rows: readonly T[], end: number) {
  const eligible: T[] = [], fresh: T[] = [], stale: T[] = [];
  for (const r of rows) {
    const show = r.path.find((p) => p.week === end);
    if (r.status === 'hold' || !show?.canEnd) continue;
    eligible.push(r);
    (show.staleIn ? stale : fresh).push(r);
  }
  return { eligible, fresh, stale };
}

/** A free pair can still start in the last week that leaves the minimum completed weeks before the show. */
export function classicNotice(x: { now: number; end: number; minWeeks: number; canStart: boolean; fresh: number }, week: (wk: number) => string): string | null {
  if (x.fresh) return null;
  const none = 'No eligible feud will be fresh in December.';
  const last = x.end - x.minWeeks;
  if (x.now > last) return `${none} Too late to start a new feud for the Classic.`;
  return x.canStart ? `${none} Start one by ${week(last)}.` : none;
}

/** The payoff week itself cannot complete a missing week of the build. */
export function needsEveryWeek(x: { start: number; end: number; built: number; minWeeks: number }): boolean {
  return x.built < x.minWeeks && x.minWeeks - x.built === x.end - x.start;
}
