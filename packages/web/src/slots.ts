/**
 * Save slots (D132 K1, I141): the autosave that Continue resumes, named slots the player makes with Save As, and a
 * rolling backup of the autosave at each new week. Each is a whole save as JSON in browser storage.
 *
 * A slot is one key: its description (id, kind, name, when) as one line of JSON, a newline, then the save. Data and
 * description are written in one step, so a slot is never stored without being listed or listed without being stored
 * (Codex, I141). Slots written by D132 K1 hold the save alone, described in the old index, and still read.
 *
 * Storage is small and synchronous: a save is ~150–300 KB. When a write doesn't fit, the oldest backups go first and the
 * write is tried again; a slot the player named is never dropped to make room.
 */

/** The autosave: the run Continue resumes (the key every earlier version used). */
export const AUTO_KEY = 'payoff-road-to-december';
/** A prepared test position's autosave (D176): `payoff-test-<id>`, apart from the player's own game. */
export const TEST_PREFIX = 'payoff-test-';
/** The autosave in use: the player's own, or a test's while one is open. */
let autoKey = AUTO_KEY;
/**
 * Play a test position under its own autosave (`id`), or go back to the player's own (null). A test writes no rolling
 * backups: it can always be prepared again.
 */
export function useAutosave(id: string | null): void { autoKey = id === null ? AUTO_KEY : TEST_PREFIX + id; }
/** The key of the autosave in use. */
export const autosaveKey = (): string => autoKey;
/** In a test position's autosave. */
const inTest = (): boolean => autoKey !== AUTO_KEY;
/** The raw text of a test position's autosave, or null. */
export function readTest(id: string): string | null {
  try { return store()?.getItem(TEST_PREFIX + id) ?? null; } catch { return null; }
}
/** Forget a test position's autosave (Start over). */
export function clearTest(id: string): void {
  try { store()?.removeItem(TEST_PREFIX + id); } catch { /* nothing to remove */ }
}
/** D132 K1's index of slot descriptions: read for slots it wrote, never written now. */
const LEGACY_INDEX = 'payoff-saves';
const PREFIX = 'payoff-save-';
/** How many rolling backups of the autosave to keep. */
export const BACKUPS = 3;

export interface SlotMeta {
  id: string;
  kind: 'slot' | 'backup';
  /** The player's name for a slot; "Backup" for a backup. */
  name: string;
  /** When it was written (ms since the epoch). */
  savedAt: number;
}

function store(): Storage | null {
  try { return window.localStorage; } catch { return null; }
}

function legacyMeta(id: string): SlotMeta | null {
  try {
    const idx = JSON.parse(store()?.getItem(LEGACY_INDEX) ?? '[]') as unknown;
    const m = Array.isArray(idx) ? idx.find((x) => x && typeof x === 'object' && (x as SlotMeta).id === id) as SlotMeta | undefined : undefined;
    return m && (m.kind === 'slot' || m.kind === 'backup') && typeof m.name === 'string' && typeof m.savedAt === 'number' ? { id, kind: m.kind, name: m.name, savedAt: m.savedAt } : null;
  } catch { return null; }
}

/** A stored slot's description and save text; a slot from D132 K1 (the save alone) is described from the old index. */
function decode(id: string, value: string): { meta: SlotMeta; data: string } {
  const nl = value.indexOf('\n');
  if (nl > 0) {
    try {
      const m = JSON.parse(value.slice(0, nl)) as SlotMeta;
      if (m && m.id === id && (m.kind === 'slot' || m.kind === 'backup') && typeof m.name === 'string' && typeof m.savedAt === 'number') return { meta: m, data: value.slice(nl + 1) };
    } catch { /* not a description line: read as a K1 slot */ }
  }
  const backup = id.startsWith('backup-');
  return { meta: legacyMeta(id) ?? { id, kind: backup ? 'backup' : 'slot', name: backup ? 'Backup' : 'Saved game', savedAt: 0 }, data: value };
}

/** Every stored slot and backup, newest first. */
export function listSlots(): SlotMeta[] {
  const st = store();
  if (!st) return [];
  const out: SlotMeta[] = [];
  for (let i = 0; i < st.length; i++) {
    const k = st.key(i);
    if (!k || !k.startsWith(PREFIX)) continue;
    const v = st.getItem(k);
    if (v !== null) out.push(decode(k.slice(PREFIX.length), v).meta);
  }
  return out.sort((a, b) => b.savedAt - a.savedAt);
}

/** The save text of a slot, or null. */
export function readSlot(id: string): string | null {
  const v = store()?.getItem(PREFIX + id);
  return v == null ? null : decode(id, v).data;
}
/** The raw text of the autosave, or null. */
export function readAuto(): string | null {
  try { return store()?.getItem(autoKey) ?? null; } catch { return null; }
}

/** Drop the oldest backup that isn't in `keep`; false if there is none to drop. */
function evictOldestBackup(keep: ReadonlySet<string>): boolean {
  const oldest = listSlots().filter((m) => m.kind === 'backup' && !keep.has(m.id)).at(-1);
  if (!oldest) return false;
  deleteSlot(oldest.id);
  return true;
}
/** Write one key; when it doesn't fit, drop the oldest backups not in `keep`, one at a time, and try again. */
function writeKey(key: string, value: string, keep: ReadonlySet<string>): boolean {
  const st = store();
  if (!st) return false;
  for (;;) {
    try { st.setItem(key, value); return true; } catch { if (!evictOldestBackup(keep)) return false; }
  }
}

/** Write a slot, its description with it. `keep` names backups that mustn't be dropped to make room. */
export function writeSlot(meta: SlotMeta, data: string, keep: ReadonlySet<string> = new Set()): boolean {
  return writeKey(PREFIX + meta.id, `${JSON.stringify(meta)}\n${data}`, new Set([...keep, meta.id]));
}
/** Write the autosave, dropping the oldest backups not in `keep` if it doesn't fit. */
export function writeAuto(data: string, keep: ReadonlySet<string> = new Set()): boolean {
  return writeKey(autoKey, data, keep);
}

export function deleteSlot(id: string): void {
  try { store()?.removeItem(PREFIX + id); } catch { /* nothing to remove */ }
}

/** A new slot ID. */
export const newSlotId = (kind: SlotMeta['kind']): string => `${kind}-${Date.now().toString(36)}-${Math.floor(Math.random() * 1e6).toString(36)}`;

/**
 * Keep `raw` (the autosave as it stood) as the newest backup, then drop all but the newest BACKUPS. Backups in `keep`
 * (held this session) are neither dropped to make room nor trimmed (Codex R8). Returns the backup's ID, or null if it
 * couldn't be stored: a caller about to replace or clear the autosave must stop then (Codex, I141).
 */
export function backUp(raw: string, keep: ReadonlySet<string> = new Set()): string | null {
  // A test position keeps no backups: it is prepared again on request (D176). The ID names nothing stored.
  if (inTest()) return 'test-no-backup';
  const id = newSlotId('backup');
  if (!writeSlot({ id, kind: 'backup', name: 'Backup', savedAt: Date.now() }, raw, keep)) return null;
  for (const old of listSlots().filter((m) => m.kind === 'backup' && m.id !== id && !keep.has(m.id)).slice(BACKUPS - 1)) deleteSlot(old.id);
  return id;
}
/** Remove the autosave, but only if it still holds `expected` (another tab may have saved since). */
export function clearAuto(expected: string): boolean {
  try {
    const st = store();
    if (!st || st.getItem(autoKey) !== expected) return false;
    st.removeItem(autoKey);
    return true;
  } catch { return false; }
}

/** A file name safe on any system: letters, digits and dashes, at most 80 characters, then `.json`. */
export function safeFileName(base: string): string {
  const s = base.toLowerCase().normalize('NFKD').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 80).replace(/-+$/, '');
  return `${s || 'payoff-save'}.json`;
}

interface Downloads { save(r: { filename: string; data: string }): Promise<unknown> }
/**
 * The viewer's file-save service, where the page is published (a plain download link does nothing there). Asked for
 * once at startup. `hosted` says a viewer is around the page at all; without one (a local file) the link is used.
 */
const host = (() => { try { return (window as unknown as { claude?: { use?: (name: string) => Promise<unknown> } }).claude; } catch { return undefined; } })();
const hosted = typeof host?.use === 'function';
const downloads: Promise<Downloads | null> = hosted
  ? host!.use!('downloads').then((d) => (d as Downloads | null) ?? null, () => null)
  : Promise.resolve(null);

/** Export's outcome, for the page to say: saved, cancelled, or why it couldn't be offered. */
export type ExportResult = { ok: true } | { ok: false; cancelled: boolean; message: string };

/**
 * Offer a save as a file. Where the page is published, it waits for the viewer's file-save service (which can take a
 * moment to answer) and never falls back to a link the viewer blocks (Codex, I141). In a local browser, a plain link.
 */
export async function exportSave(data: string, filename: string): Promise<ExportResult> {
  if (hosted) {
    const d = await downloads;
    if (!d) return { ok: false, cancelled: false, message: 'This view can\'t save files. Open the game in a browser on a computer to export it.' };
    try { await d.save({ filename, data }); return { ok: true }; } catch (e) {
      const code = (e as { code?: string } | null)?.code;
      if (code === 'declined') return { ok: false, cancelled: true, message: 'Export cancelled.' };
      if (code === 'rate_limited') return { ok: false, cancelled: false, message: 'Another save is waiting for your answer. Try again in a moment.' };
      if (code === 'rejected_extension' || code === 'extension_not_enabled') return { ok: false, cancelled: false, message: 'This view won\'t save a .json file.' };
      if (code === 'host_unavailable') return { ok: false, cancelled: false, message: 'This app can\'t save files. Open the game in a browser to export it.' };
      return { ok: false, cancelled: false, message: 'This view can\'t save files right now. Try again, or open the game in a browser on a computer.' };
    }
  }
  const url = URL.createObjectURL(new Blob([data], { type: 'application/json' }));
  const a = document.createElement('a');
  a.href = url; a.download = filename;
  document.body.append(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  return { ok: true };
}
