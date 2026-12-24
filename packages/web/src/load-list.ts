/**
 * Load Game's list (D229, BACKLOG 94): saves grouped by the game they belong to, the current game first, and when each
 * was last played. Pure: main.ts reads the saves and draws the screen.
 */

export interface LoadEntry {
  id: string;
  kind: 'auto' | 'slot' | 'backup';
  /** When the slot was written (ms since the epoch); null for the autosave, 0 for a slot from before saves were dated. */
  savedAt: number | null;
  /** The game it belongs to (`gameKey`), or null when that can't be told. */
  game: string | null;
  /** How the game is named when it heads its own group: its scenario and promotion. */
  gameName: string;
}
export interface LoadGroup {
  kind: 'current' | 'earlier' | 'other';
  title: string;
  ids: string[];
}

/** The game a save belongs to: its run record's ID (`run.id`, D162), which every save of one game shares. Null if it has none. */
export function gameKey(raw: unknown): string | null {
  if (!raw || typeof raw !== 'object') return null;
  const rec = (raw as { run?: unknown }).run;
  const id = rec && typeof rec === 'object' ? (rec as { id?: unknown }).id : undefined;
  return typeof id === 'string' && id ? id : null;
}

const newest = (a: LoadEntry, b: LoadEntry) => (b.savedAt ?? Infinity) - (a.savedAt ?? Infinity);

/**
 * The autosave as the current game; that game's other saves, newest first; then each other game, the game with the
 * newest save first; saves whose game can't be told last, under Other saves. Empty groups are left out.
 */
export function groupSaves(entries: readonly LoadEntry[]): LoadGroup[] {
  const auto = entries.find((x) => x.kind === 'auto');
  const out: LoadGroup[] = [];
  let rest = entries.filter((x) => x !== auto);
  if (auto) {
    out.push({ kind: 'current', title: 'Current game', ids: [auto.id] });
    const mine = auto.game === null ? [] : rest.filter((x) => x.game === auto.game).sort(newest);
    if (mine.length) out.push({ kind: 'earlier', title: 'Earlier saves of this game', ids: mine.map((x) => x.id) });
    rest = rest.filter((x) => !mine.includes(x));
  }
  const games = new Map<string, LoadEntry[]>();
  for (const x of [...rest].sort(newest)) if (x.game !== null) games.set(x.game, [...(games.get(x.game) ?? []), x]);
  for (const [head, ...more] of games.values()) if (head) out.push({ kind: 'other', title: head.gameName, ids: [head, ...more].map((x) => x.id) });
  const unknown = rest.filter((x) => x.game === null).sort(newest);
  if (unknown.length) out.push({ kind: 'other', title: 'Other saves', ids: unknown.map((x) => x.id) });
  return out;
}

const dayStart = (t: number) => { const d = new Date(t); d.setHours(0, 0, 0, 0); return d.getTime(); };

/** When a save was last played: Current (the autosave), today's time, Yesterday, a weekday this week, else the date. */
export function playedWhen(savedAt: number | null, now: number): string {
  if (savedAt === null) return 'Current';
  if (savedAt <= 0) return 'Unknown';
  const days = Math.round((dayStart(now) - dayStart(savedAt)) / 86_400_000);
  const d = new Date(savedAt);
  if (days <= 0) return `Today, ${d.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' })}`;
  if (days === 1) return 'Yesterday';
  if (days < 7) return d.toLocaleDateString('en-US', { weekday: 'long' });
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', ...(d.getFullYear() !== new Date(now).getFullYear() ? { year: 'numeric' } : {}) });
}

/** What a row stands for (I503). `headed`: the heading above it names the game. `mode`: said only of an unusual promotion. */
export interface RowFacts {
  kind: LoadEntry['kind'] | 'promo';
  name: string;
  promotion: string;
  scenario: string;
  when: string | null;
  stage: string | null;
  begun?: string | null;
  headed?: boolean;
  mode?: string | null;
}
/** A row's two lines: its name once, then what the name and the heading leave out (I503). */
export function rowWords(r: RowFacts): { name: string; line: string } {
  const when = r.when ?? 'Week unknown';
  // The autosave is the game you're in, so it goes by that game's name.
  return { name: r.kind === 'auto' ? r.promotion : r.name, line: [
    r.kind === 'promo' ? r.mode : r.kind === 'auto' ? r.scenario : r.headed ? null : `${r.promotion} · ${r.scenario}`,
    r.name.includes(when) ? null : when, r.stage, r.begun ? `begun ${r.begun}` : null,
  ].filter(Boolean).join(' · ') };
}

/**
 * What Delete takes of the saves ticked (I503). The autosave and the game being played stay. A promotion's backups go
 * with it, so those that aren't ticked are counted and said.
 */
export function deletePlan(rows: ReadonlyArray<{ id: string; kind: RowFacts['kind']; promo?: string | undefined }>, ticked: ReadonlySet<string>, playing: string | null): { go: string[]; stay: string[]; backups: number } {
  const mine = rows.filter((r) => ticked.has(r.id)), stays = (r: { id: string; kind: string }) => r.kind === 'auto' || r.id === playing;
  const go = mine.filter((r) => !stays(r)).map((r) => r.id), gone = new Set(go);
  return { go, stay: mine.filter(stays).map((r) => r.id), backups: rows.filter((r) => r.kind === 'backup' && r.promo !== undefined && gone.has(`promo-${r.promo}`) && !gone.has(r.id)).length };
}
