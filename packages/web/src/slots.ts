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
import { promotionName } from './port-quinlan';
import { calendarWeek, WEEKS_PER_YEAR } from '@payoff/engine';
import { civilYear, CIVIL_START_YEAR } from './civil';
import { gameKey } from './load-list';
import { isPacked, packText, unpackText } from './packText';
import { PROMOTION, SANDBOX } from './scenarios';

/** The autosave: the run Continue resumes (the key every earlier version used). */
export const AUTO_KEY = 'payoff-road-to-december';
/** A prepared test position's autosave (D176): `payoff-test-<id>`, apart from the player's own game. */
export const TEST_PREFIX = 'payoff-test-';
/** A promotion's autosave (Promotion Mode): `payoff-promo-<id>`, one key for each eight-season career, beside the story autosave. */
export const PROMO_PREFIX = 'payoff-promo-';
/** The key of the game last played: what Continue resumes. */
export const LAST_KEY = 'payoff-last';
/** Where the player was before a detour to a standalone story (the way back to the promotion). */
export const RETURN_KEY = 'payoff-return';
/**
 * The room a new promotion needs (Task 5, Step 4): twice the Week 415 save as it is stored, packed (183,288 characters of
 * 2,491,009 plain), so 366,576, rounded up to the next 100,000. That is room for the autosave and one backup.
 */
export const PROMO_ROOM = 400_000;
/** How many rolling backups a promotion keeps: the usual three, since its packed Week 415 save is far under 1,500,000 characters. */
export const BACKUPS_PROMO = 3;
/** The autosave in use: the player's own story, a promotion's, or a test's while one is open. */
let autoKey = AUTO_KEY;
/**
 * Play a test position under its own autosave (`id`), or go back to the player's own (null). A test writes no rolling
 * backups: it can always be prepared again.
 */
export function useAutosave(id: string | null): void { autoKey = id === null ? AUTO_KEY : TEST_PREFIX + id; }
/** Play a promotion under its own autosave key. */
export function usePromotion(id: string): void { autoKey = PROMO_PREFIX + id; }
/** Back to the story autosave. */
export function useStory(): void { autoKey = AUTO_KEY; }
/** Use the autosave at `key` (the story's, or a promotion's), as the game last played names it. */
export function useKey(key: string): void { autoKey = key === AUTO_KEY || key.startsWith(PROMO_PREFIX) ? key : AUTO_KEY; }
/** The key of the autosave in use. */
export const autosaveKey = (): string => autoKey;
/** In a test position's autosave. */
export const inTest = (): boolean => autoKey.startsWith(TEST_PREFIX);
/** A promotion's autosave in use. */
export const inPromotion = (): boolean => autoKey.startsWith(PROMO_PREFIX);
/** The raw text of a test position's autosave, or null. */
export function readTest(id: string): string | null {
  try { return store()?.getItem(TEST_PREFIX + id) ?? null; } catch { return null; }
}
/** Forget a test position's autosave (Start over). */
export function clearTest(id: string): void {
  try { store()?.removeItem(TEST_PREFIX + id); } catch { /* nothing to remove */ }
}
/** The browser checks read a promotion's key through this: its save is packed (src/packText.ts). */
try { (window as unknown as { __payoffUnpack?: (s: string) => string }).__payoffUnpack = unpackText; } catch { /* no window */ }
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
  /**
   * A backup of a promotion's autosave names the promotion (its ID): a promotion's backups are counted apart from the
   * story's (BACKUPS_PROMO). A named save made in a promotion's key names it too, so a sandbox loaded from it goes back there.
   */
  promo?: string;
  /** The game it belongs to (`gameKey`), on a named slot written since the final fix wave: listing this career's saves reads it here, not from the save. */
  game?: string;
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

/**
 * A stored slot's description and save text; a slot from D132 K1 (the save alone) is described from the old index. The
 * text is opened only when `data()` is called, so listing slots or choosing a backup to drop never inflates a packed one.
 */
function decode(id: string, value: string): { meta: SlotMeta; data: () => string; inferred?: boolean } {
  const nl = value.indexOf('\n');
  if (nl > 0) {
    try {
      const m = JSON.parse(value.slice(0, nl)) as SlotMeta;
      if (m && m.id === id && (m.kind === 'slot' || m.kind === 'backup') && typeof m.name === 'string' && typeof m.savedAt === 'number') return { meta: typeof m.promo === 'string' ? m : (({ promo: _p, ...rest }) => rest)(m), data: () => safeUnpack(value.slice(nl + 1)) };
    } catch { /* not a description line: read as a K1 slot */ }
  }
  const backup = id.startsWith('backup-'), legacy = legacyMeta(id);
  // A guessed kind helps list an unknown save but never authorises a quota eviction.
  return { meta: legacy ?? { id, kind: backup ? 'backup' : 'slot', name: backup ? 'Backup' : 'Saved game', savedAt: 0 }, data: () => value, inferred: !legacy };
}

/** Read each description once, without inflating a packed body. */
function* storedSlots(st: Storage) {
  const count = st.length;
  for (let i = 0; i < count; i++) {
    const key = st.key(i);
    if (!key?.startsWith(PREFIX)) continue;
    const value = st.getItem(key);
    if (value === null) continue;
    const { meta, inferred } = decode(key.slice(PREFIX.length), value);
    yield { key, value, meta, inferred };
  }
}

/** Every stored slot and backup, newest first. */
export function listSlots(): SlotMeta[] {
  const st = store();
  if (!st) return [];
  return Array.from(storedSlots(st), (s) => s.meta).sort((a, b) => b.savedAt - a.savedAt);
}

/** The save text of a slot, or null. */
export function readSlot(id: string): string | null {
  const v = store()?.getItem(PREFIX + id);
  return v == null ? null : decode(id, v).data();
}
/** Read the body and any local write time from one value. A denied read never means an empty destination. */
export function readAutoSnapshot(): { key: string; text: string | null; savedAt: number | null } | { error: 'blocked' } {
  const key = autoKey, st = store();
  if (!st) return { error: 'blocked' };
  try {
    const text = st.getItem(key);
    if (text === null || !key.startsWith(PROMO_PREFIX)) return { key, text, savedAt: null };
    const entry = decodePromo(key.slice(PROMO_PREFIX.length), text);
    return { key, text: entry.data(), savedAt: entry.meta.savedAt || null };
  } catch { return { error: 'blocked' }; }
}
/** The raw text of the autosave (a promotion's without its description line), or null. */
export function readAuto(): string | null {
  const snapshot = readAutoSnapshot();
  return 'text' in snapshot ? snapshot.text : null;
}
/** The story autosave's text, whichever autosave is in use. */
export function readStory(): string | null {
  try { return store()?.getItem(AUTO_KEY) ?? null; } catch { return null; }
}
/** A stored autosave value as the save text it holds: the storage event's new value, read the way readAuto reads. */
export function autoData(key: string, value: string | null): string | null {
  return value !== null && key.startsWith(PROMO_PREFIX) ? decodePromo(key.slice(PROMO_PREFIX.length), value).data() : value;
}

/** Retry only a confirmed quota failure, at most once per originally eligible backup (Review 36). */
function writeKey(key: string, value: string, keep: ReadonlySet<string>): boolean {
  const st = store();
  if (!st) return false;
  const write = () => {
    try { st.setItem(key, value); return true; }
    catch (error) {
      if ((error as { name?: string } | null)?.name === 'QuotaExceededError') return false;
      throw error;
    }
  };
  try {
    const original = st.getItem(key);
    if (write()) return true;
    const backups = Array.from(storedSlots(st))
      .filter(({ meta, inferred }) => !inferred && meta.kind === 'backup' && !keep.has(meta.id))
      .sort((a, b) => b.meta.savedAt - a.meta.savedAt);
    for (const backup of backups.reverse()) {
      // Another tab may have replaced either copy since the list was read.
      if (st.getItem(key) !== original || st.getItem(backup.key) !== backup.value) return false;
      st.removeItem(backup.key);
      if (st.getItem(backup.key) !== null || st.getItem(key) !== original) return false;
      if (write()) return true;
    }
  } catch { return false; }
  return false;
}

/**
 * Write a slot, its description with it. `keep` names backups that mustn't be dropped to make room. `pack`: store the
 * save packed (a promotion's, `packsSlot`), as its autosave is; every reader gives plain text back, and Export stays JSON.
 */
export function writeSlot(meta: SlotMeta, data: string, keep: ReadonlySet<string> = new Set(), pack = false): boolean {
  return writeKey(PREFIX + meta.id, `${JSON.stringify(meta)}\n${pack ? packText(data) : data}`, new Set([...keep, meta.id]));
}
/** Reserve the finished paper before touching the story autosave. Neither write may evict even a rolling
 * backup. If the second write fails, roll back only the exact copy made here. */
export function storeClassicTry(meta: SlotMeta, original: string, next: string): boolean {
  const st = store();
  if (!st || inTest() || inPromotion()) return false;
  const key = PREFIX + meta.id;
  let copy: string | undefined;
  try {
    if (st.getItem(autoKey) !== original || st.getItem(key) !== null) return false;
    copy = JSON.stringify(meta) + '\n' + packText(original);
    st.setItem(key, copy);
    if (readSlot(meta.id) === original && st.getItem(autoKey) === original) {
      st.setItem(autoKey, next);
      return true;
    }
  } catch { /* quota or a blocked write */ }
  try {
    if (copy && st.getItem(key) === copy) st.removeItem(key);
  } catch { /* leaving the extra copy is safe */ }
  return false;
}
/**
 * Whether a named slot of this save is stored packed: a promotion's (its record, or the scenario) or a sandbox's, which plays
 * in a promotion's key. Late in a career the plain text is ~2.5M characters, half a browser's quota (Promotion Mode, F4).
 */
export const packsSlot = (s: { promo?: unknown; scenario?: { id?: unknown } } | null | undefined): boolean =>
  !!s && (!!s.promo || s.scenario?.id === PROMOTION.id || s.scenario?.id === SANDBOX.id);
/**
 * What a save does with the text it would write (Codex R8; Promotion Mode F3): stop when the autosave no longer holds what
 * this tab last wrote (another tab saved), skip when the text is what it last wrote, else write.
 */
export function saveStep(stored: string | null, lastWritten: string | null, data: string): 'other-tab' | 'unchanged' | 'write' {
  if (stored !== lastWritten) return 'other-tab';
  return data === lastWritten ? 'unchanged' : 'write';
}
/**
 * Write the autosave, dropping the oldest backups not in `keep` if it doesn't fit. A promotion's key holds its
 * description line first (`meta` over what it held, else a plain one), written in the same step as the save.
 */
export function writeAuto(data: string, keep: ReadonlySet<string> = new Set(), meta?: PromoMeta): boolean {
  if (!autoKey.startsWith(PROMO_PREFIX)) return writeKey(autoKey, data, keep);
  const id = autoKey.slice(PROMO_PREFIX.length);
  const st = store();
  if (!st) return false;
  let was: PromoMeta | null = null;
  try { const v = st.getItem(autoKey); if (v !== null) was = decodePromo(id, v).meta; } catch { return false; }
  const m: PromoMeta = { ...(was ?? plainMeta(id)), ...(meta ?? {}), id };
  return writeKey(autoKey, `${JSON.stringify(m)}\n${packText(data)}`, keep);
}

// ---- promotions (Promotion Mode, Task 5) -------------------------------------------------------------------------

/** What Load Game lists for a promotion: read from the first line of its key, so a list never opens a whole save. */
export interface PromoMeta {
  id: string; name: string; year: number; week: number; savedAt: number; scenarioId: string;
  /** Where this separate career began. Local description only, retained through later writes. */
  recovery?: { year: number; week: number; at: number };
}
const plainMeta = (id: string): PromoMeta => ({ id, name: 'Promotion', year: 0, week: 0, savedAt: 0, scenarioId: '' });
const validPromoMeta = (m: unknown, id: string): m is PromoMeta => {
  const x = m as PromoMeta | null;
  return !!x && typeof x === 'object' && x.id === id && typeof x.name === 'string' && Number.isFinite(x.year) && Number.isFinite(x.week) && Number.isFinite(x.savedAt) && typeof x.scenarioId === 'string';
};
const copyKey = /^copy-[a-f0-9]{32}$/;
/** The description is optional. A damaged origin must not make the save itself unreadable. */
function promoDescription(m: PromoMeta): PromoMeta {
  const { recovery: r, ...rest } = m;
  const meta: PromoMeta = { ...rest, name: promotionName(m.name) };
  if (copyKey.test(m.id) && r && Number.isSafeInteger(r.week) && r.week >= 1 && r.week <= WEEKS_PER_YEAR
    && Number.isSafeInteger(r.year) && r.year >= CIVIL_START_YEAR && r.year <= 9999
    && Number.isSafeInteger(r.at) && r.at > 0 && Number.isFinite(new Date(r.at).getTime())) {
    meta.recovery = { year: r.year, week: r.week, at: r.at };
  }
  return meta;
}
/** A promotion key's description and save text; a value with no description line is the save alone, described plainly. */
function decodePromo(id: string, value: string): { meta: PromoMeta; data: () => string } {
  // The body is opened only when `data()` is called: a list reads the description line and nothing else.
  const nl = value.indexOf('\n');
  if (nl > 0) {
    try { const m = JSON.parse(value.slice(0, nl)) as unknown; if (validPromoMeta(m, id)) return { meta: promoDescription(m), data: () => safeUnpack(value.slice(nl + 1)) }; } catch { /* not a description line */ }
  }
  return { meta: plainMeta(id), data: () => safeUnpack(value) };
}
/** A stored save text as plain JSON: packed text unpacked, anything else (or damaged packed text) as it is, to fail where it is parsed. */
function safeUnpack(v: string): string { try { return unpackText(v); } catch { return v; } }
/** A new promotion's ID. */
export const newPromotionId = (): string => `p-${Date.now().toString(36)}-${Math.floor(Math.random() * 1e6).toString(36)}`;
/** Every promotion, newest first. */
export function listPromotions(): PromoMeta[] {
  const st = store();
  if (!st) return [];
  const out: PromoMeta[] = [];
  try {
    for (let i = 0; i < st.length; i++) {
      const k = st.key(i);
      if (!k || !k.startsWith(PROMO_PREFIX)) continue;
      const v = st.getItem(k);
      if (v !== null) out.push(decodePromo(k.slice(PROMO_PREFIX.length), v).meta);
    }
  } catch { /* what was read so far */ }
  return out.sort((a, b) => b.savedAt - a.savedAt);
}
/** A promotion's save text, without its description line, or null. */
export function readPromotion(id: string): string | null {
  try { const v = store()?.getItem(PROMO_PREFIX + id); return v == null ? null : decodePromo(id, v).data(); } catch { return null; }
}
/** Both kinds of recovered career use their own packed key and backup rotation. The story itself stays a story. */
export const copyId = (run: string): string => 'copy-' + run;

/** Create one new key. Never change Continue, retry with eviction, or replace a source that moved during preview. */
export function createRecovery(meta: PromoMeta, data: string, source: { key: string; current: string | null; backup: string; text: string }):
  'created' | 'stale' | 'changed' | 'full' | 'blocked' {
  const st = store();
  if (!st || inTest() || !copyKey.test(meta.id)) return 'blocked';
  const target = PROMO_PREFIX + meta.id;
  try {
    const value = JSON.stringify(meta) + '\n' + packText(data);
    if (readSlot(source.backup) !== source.text) return 'changed';
    if (autoKey !== source.key || autoData(source.key, st.getItem(source.key)) !== source.current) return 'stale';
    if (st.getItem(target) !== null) return 'blocked';
    st.setItem(target, value);
    return 'created';
  } catch (e) { return (e as { name?: string } | null)?.name === 'QuotaExceededError' ? 'full' : 'blocked'; }
}

/** Write a promotion, its description with it. Backups go first when it doesn't fit; a promotion is never dropped. */
export function writePromotion(meta: PromoMeta, data: string): boolean {
  return writeKey(PROMO_PREFIX + meta.id, `${JSON.stringify(meta)}\n${packText(data)}`, new Set());
}
export function deletePromotion(id: string): void {
  try { store()?.removeItem(PROMO_PREFIX + id); } catch { /* nothing to remove */ }
  // Its backups go with it (they are tagged with its ID, and nothing would trim them again); other games' stay.
  for (const m of listSlots()) if (m.kind === 'backup' && m.promo === id) deleteSlot(m.id);
}
/** Name the game last played (a storage key), for Continue. */
export function setLast(key: string): void {
  try { store()?.setItem(LAST_KEY, key); } catch { /* a convenience: Continue falls back to the newest */ }
}
export function lastKey(): string | null {
  try { return store()?.getItem(LAST_KEY) ?? null; } catch { return null; }
}
export interface ReturnPoint { id: string; name: string; week: number }
export function setReturn(p: ReturnPoint): void {
  try { store()?.setItem(RETURN_KEY, JSON.stringify(p)); } catch { /* the promotion is still in Load Game */ }
}
export function readReturn(): ReturnPoint | null {
  try {
    const v = JSON.parse(store()?.getItem(RETURN_KEY) ?? 'null') as ReturnPoint | null;
    return v && typeof v === 'object' && typeof v.id === 'string' && typeof v.name === 'string' && Number.isFinite(v.week) ? { id: v.id, name: promotionName(v.name), week: v.week } : null;
  } catch { return null; }
}
export function clearReturn(): void {
  try { store()?.removeItem(RETURN_KEY); } catch { /* nothing to remove */ }
}
/** Whether `chars` more characters fit: a probe of that size is written and removed. It is 16-bit text (as a packed save is), which WebKit charges two bytes a character. Blocked storage has no room. */
export function roomFor(chars: number): boolean {
  const probe = 'payoff-room-probe';
  let st: Storage | null;
  try { st = store(); } catch { return false; }
  if (!st) return false;
  try { st.setItem(probe, '\u0100'.repeat(Math.max(0, chars))); return true; } catch { return false; } finally { try { st.removeItem(probe); } catch { /* nothing to remove */ } }
}
/**
 * A sandbox autosave in the story's key moves beside the promotions (Promotion Mode: a year from scratch is no longer a
 * New Game choice, but its saves keep playing on their own rules). The promotion key is written first; the old key is
 * removed only once that write landed, so a full store leaves the autosave where it was. Returns the new ID, or null.
 */
export function migrateSandboxAutosave(now: number): string | null {
  try {
    const st = store();
    const raw = st?.getItem(AUTO_KEY);
    if (!st || !raw) return null;
    const g = JSON.parse(raw) as { scenario?: { id?: unknown }; verdict?: unknown; world?: { week?: unknown; promotion?: { name?: unknown } } } | null;
    if (!g || typeof g !== 'object' || g.scenario?.id !== SANDBOX.id) return null;
    const id = newPromotionId();
    const week = Number.isInteger(g.world?.week) ? g.world!.week as number : 0;
    const name = typeof g.world?.promotion?.name === 'string' && g.world.promotion.name ? promotionName(g.world.promotion.name) : 'Sandbox promotion';
    // Described as its own key's next save describes it (main.ts `promoMeta`): the calendar year and the week of that year.
    const c = calendarWeek(g.verdict ? Math.max(1, week) : week + 1);
    // Written straight, with no backups dropped to make room: a migration that doesn't fit changes nothing, at any boot.
    const meta: PromoMeta = { id, name, year: civilYear(c.year), week: c.weekOfYear, savedAt: now, scenarioId: SANDBOX.id };
    try { st.setItem(PROMO_PREFIX + id, `${JSON.stringify(meta)}\n${packText(raw)}`); } catch { return null; }
    st.removeItem(AUTO_KEY);
    setLast(PROMO_PREFIX + id);
    return id;
  } catch { return null; }
}

/**
 * The autosave key a save loaded from a slot, a backup or a file plays under: a promotion's own; a sandbox's (it lives beside
 * the promotions since Promotion Mode) the promotion its backup or named save came from (`from`), else the promotion open
 * now when it is the same game, else a new promotion, so a sandbox is never played in the story's key and moved again as a
 * duplicate at the next boot (F9); anything else the story's.
 */
export function loadKeyFor(s: { promo?: { id: string }; scenario: { id: string }; world: { career?: unknown }; run?: unknown }, o: { from?: string; current?: { key: string; game: string | null }; newId: () => string }): string {
  if (s.promo) return PROMO_PREFIX + s.promo.id;
  // A backup or named save of an independent story belongs to that story's key, not the original autosave.
  const run = gameKey(s);
  if (run && /^[a-f0-9]{32}$/.test(run) && (o.from === copyId(run) || o.current?.key === PROMO_PREFIX + copyId(run))) return PROMO_PREFIX + copyId(run);
  if (s.scenario.id !== SANDBOX.id || s.world.career !== undefined) return AUTO_KEY;
  if (o.from && /^[A-Za-z0-9_-]+$/.test(o.from)) return PROMO_PREFIX + o.from;
  if (o.current && o.current.key.startsWith(PROMO_PREFIX) && run !== null && o.current.game === run) return o.current.key;
  return PROMO_PREFIX + o.newId();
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
  // A promotion's backups are its own, and only the newest BACKUPS_PROMO are kept.
  const promo = inPromotion() ? autoKey.slice(PROMO_PREFIX.length) : undefined;
  if (!writeKey(PREFIX + id, `${JSON.stringify({ id, kind: 'backup', name: 'Backup', savedAt: Date.now(), ...(promo ? { promo } : {}) } satisfies SlotMeta)}\n${promo ? storedPacked(raw) : raw}`, new Set([...keep, id]))) return null;
  // The copy is already stored. If listing is denied, keep its ID and leave trimming to the next backup.
  let slots: SlotMeta[];
  try { slots = listSlots(); } catch { return id; }
  for (const old of slots.filter((m) => m.kind === 'backup' && m.id !== id && !keep.has(m.id) && m.promo === promo).slice((promo ? BACKUPS_PROMO : BACKUPS) - 1)) deleteSlot(old.id);
  return id;
}
/**
 * `raw` packed for a promotion's backup: the body its autosave already stores when that body holds `raw` (the read just
 * before is the pack cache's, so this neither inflates nor deflates), else packed afresh (F3).
 */
function storedPacked(raw: string): string {
  try {
    const v = store()?.getItem(autoKey);
    if (v != null) { const body = v.slice(v.indexOf('\n') + 1); if (isPacked(body) && unpackText(body) === raw) return body; }
  } catch { /* packed afresh */ }
  return packText(raw);
}
/** Remove the autosave, but only if it still holds `expected` (another tab may have saved since). */
export function clearAuto(expected: string): boolean {
  try {
    const st = store();
    if (!st || readAuto() !== expected) return false;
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
