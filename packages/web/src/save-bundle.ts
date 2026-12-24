/**
 * Several saves in one file (BACKLOG 179, I503). Load Game's Export writes the saves that are ticked, and Import reads
 * them back. Each save is the same JSON its own Export gives; a damaged one goes in as the text it is, so nothing is lost
 * by keeping it. Pure: main.ts reads and writes the saves.
 */

export interface BundleSave { name: string; text: string }
/** A save read from such a file: `save` is null when it can't be read. */
export interface BundledSave { name: string; save: Record<string, unknown> | null }

const record = (x: unknown): Record<string, unknown> | null => (x && typeof x === 'object' && !Array.isArray(x) ? x as Record<string, unknown> : null);

export function bundleText(saves: readonly BundleSave[]): string {
  // The saves are put in as written, not parsed and written again: a long career runs to millions of characters.
  const entry = (s: BundleSave) => {
    let whole = false;
    try { whole = !!record(JSON.parse(s.text)); } catch { /* damaged: kept as text */ }
    return `{"name":${JSON.stringify(s.name)},${whole ? `"save":${s.text}` : `"text":${JSON.stringify(s.text)}`}}`;
  };
  return `{"payoffSaves":1,"saves":[${saves.map(entry).join(',')}]}`;
}

/** The saves in a file of several, or null when it isn't one. */
export function readBundle(parsed: unknown): BundledSave[] | null {
  const file = record(parsed);
  if (!file || typeof file.payoffSaves !== 'number' || !Array.isArray(file.saves)) return null;
  return file.saves.map((x: unknown, i) => {
    const e = record(x), name = typeof e?.name === 'string' ? e.name.trim().slice(0, 60) : '';
    return { name: name || `Save ${i + 1}`, save: record(e?.save) };
  });
}

/** "payoff-3-saves-2026-12-24.json", by the player's own calendar. */
export function bundleName(n: number, now: number): string {
  const d = new Date(now), two = (x: number) => String(x).padStart(2, '0');
  return `payoff-${n}-saves-${d.getFullYear()}-${two(d.getMonth() + 1)}-${two(d.getDate())}.json`;
}

/** What came in, and by name what didn't and why (`why` null: it came in). */
export function importNotice(saves: ReadonlyArray<{ name: string; why: string | null }>): string {
  if (!saves.length) return 'That file has no saves in it.';
  const out = saves.filter((s) => s.why !== null), n = saves.length - out.length;
  if (!out.length) return n === 1 ? `Imported “${saves[0]!.name}”.` : `Imported ${n} saves.`;
  const head = n ? `Imported ${n} of ${saves.length} saves.` : saves.length === 1 ? '' : `None of the ${saves.length} saves could be imported.`;
  return [head, ...out.slice(0, 3).map((s) => `“${s.name}” can't be imported: ${s.why}.`), out.length > 3 ? `${out.length - 3} more couldn't be, either.` : ''].filter(Boolean).join(' ');
}
