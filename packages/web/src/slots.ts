/**
 * Save slots (D132 K1): the autosave that Continue resumes, named slots the player makes with Save As, and a rolling
 * backup of the autosave at each new week. Each is a whole save as JSON in browser storage; an index keeps what the
 * Load Game screen lists. Storage is small and synchronous: a save is ~150–300 KB, so a few slots fit comfortably.
 */

/** The autosave: the run Continue resumes (the key every earlier version used). */
export const AUTO_KEY = 'payoff-road-to-december';
const INDEX_KEY = 'payoff-saves';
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

/** Every listed slot and backup, newest first; an entry whose data has gone is dropped from the list. */
export function listSlots(): SlotMeta[] {
  const st = store();
  if (!st) return [];
  let idx: SlotMeta[];
  try { idx = JSON.parse(st.getItem(INDEX_KEY) ?? '[]') as SlotMeta[]; } catch { idx = []; }
  if (!Array.isArray(idx)) idx = [];
  return idx.filter((m) => m && typeof m.id === 'string' && st.getItem(PREFIX + m.id) !== null).sort((a, b) => b.savedAt - a.savedAt);
}
function writeIndex(idx: readonly SlotMeta[]): void {
  store()?.setItem(INDEX_KEY, JSON.stringify(idx));
}

/** The raw text of a slot, or null. */
export function readSlot(id: string): string | null {
  return store()?.getItem(PREFIX + id) ?? null;
}
/** The raw text of the autosave, or null. */
export function readAuto(): string | null {
  return store()?.getItem(AUTO_KEY) ?? null;
}

/**
 * Write a slot. If the browser's storage is full, the oldest backups go first, then the write is tried again; a slot
 * the player named is never dropped to make room. Returns false if it still doesn't fit.
 */
export function writeSlot(meta: SlotMeta, data: string): boolean {
  const st = store();
  if (!st) return false;
  for (let attempt = 0; attempt <= BACKUPS + 1; attempt++) {
    try {
      st.setItem(PREFIX + meta.id, data);
      writeIndex([meta, ...listSlots().filter((m) => m.id !== meta.id)]);
      return true;
    } catch {
      const oldest = listSlots().filter((m) => m.kind === 'backup' && m.id !== meta.id).at(-1);
      if (!oldest) return false;
      deleteSlot(oldest.id);
    }
  }
  return false;
}

export function deleteSlot(id: string): void {
  const st = store();
  if (!st) return;
  st.removeItem(PREFIX + id);
  writeIndex(listSlots().filter((m) => m.id !== id));
}

/** A new slot ID. */
export const newSlotId = (kind: SlotMeta['kind']): string => `${kind}-${Date.now().toString(36)}-${Math.floor(Math.random() * 1e6).toString(36)}`;

/** Keep the autosave as it stood (before a new week overwrites it) as the newest backup, and drop all but the newest BACKUPS. */
export function backUp(rawAuto: string): void {
  writeSlot({ id: newSlotId('backup'), kind: 'backup', name: 'Backup', savedAt: Date.now() }, rawAuto);
  for (const old of listSlots().filter((m) => m.kind === 'backup').slice(BACKUPS)) deleteSlot(old.id);
}

/** Offer a save as a file to download. */
export function exportSave(data: string, filename: string): void {
  const url = URL.createObjectURL(new Blob([data], { type: 'application/json' }));
  const a = document.createElement('a');
  a.href = url; a.download = filename;
  document.body.append(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
