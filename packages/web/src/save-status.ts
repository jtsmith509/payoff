/** Review 36. One tab's view of one autosave. No writes or clock reads here. */
import { saveStep } from './slots';

interface LocalCopy {
  /** Exact decoded text for the stale-tab guard, including on a legacy save. */
  readonly text: string;
  readonly savedAt?: number | null;
  /** Only for a direct resume: the same position after validation, before any edits. */
  readonly resumed?: string;
}

interface Position {
  readonly key: string;
  /** Latest plain saveText JSON for export, including live edits even when writing is blocked. */
  readonly current: string;
  readonly confirmed: (LocalCopy & { savedAt: number | null }) | null;
  readonly backupFailed: boolean;
}

type Failure = 'blocked' | 'full' | 'storage' | 'other-tab';
type Saving = Position & { state: 'saving' };
export type SaveStatus = Saving
  | (Position & { state: 'saved' | 'unchanged' | 'unsaved' })
  | (Position & { state: 'failed'; reason: Failure });

function timestamp(time?: number | null): number | null {
  return time != null && time > 0 && new Date(time).getTime() === time ? time : null;
}

/** Use the destination's confirmed copy here, never a named slot's date or the time it was opened. */
export function saveStatus(key: string, current: string, local?: LocalCopy): SaveStatus {
  const confirmed = local ? { ...local, savedAt: timestamp(local.savedAt) } : null;
  const saved = confirmed && (current === confirmed.text || current === confirmed.resumed);
  return { key, current, confirmed, backupFailed: false, state: saved ? 'saved' : 'unsaved' };
}

/** Supply a fresh read or the access error / storage event. Only 'saving' authorises a write. */
export function beginSave(previous: SaveStatus, current: string,
  read: { key: string; text: string | null } | { error: 'blocked' | 'other-tab' }): SaveStatus {
  const { key, confirmed, backupFailed } = previous;
  const position = { key, current, confirmed, backupFailed };
  if (previous.state === 'failed' && previous.reason === 'other-tab') return { ...position, state: 'failed', reason: 'other-tab' };
  if ('error' in read) return { ...position, state: 'failed', reason: read.error };
  if (read.key !== key) return { ...position, state: 'failed', reason: 'storage' };
  const next = saveStep(read.text, confirmed?.text ?? null, current);
  if (next === 'other-tab') return { ...position, state: 'failed', reason: 'other-tab' };
  if (next === 'unchanged' || current === confirmed?.resumed) return { ...position, state: 'unchanged' };
  return { ...position, state: 'saving' };
}

/** The main write and the optional weekly backup have separate outcomes. */
export function finishSave(pending: Saving, result: { savedAt: number } | { error: Failure },
  backup?: 'saved' | 'failed'): SaveStatus {
  const backupFailed = backup === undefined ? pending.backupFailed : backup === 'failed';
  if ('error' in result) return { ...pending, state: 'failed', reason: result.error, backupFailed };
  const confirmed = { text: pending.current, savedAt: timestamp(result.savedAt) };
  return { ...pending, state: 'saved', confirmed, backupFailed };
}
