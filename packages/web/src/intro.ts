/**
 * The opening sequence (BACKLOG 113, `docs/superpowers/specs/2026-12-21-opening-sequence-design.md`): "Press any key"
 * on the title painting, then "Cut A · Saturday night", about 16 seconds of the game's paintings and ringside sounds,
 * ending on the title screen. Pure: the beats, when it plays, what an input does, which painting shows while the files
 * arrive, and where those files live. `intro-view.ts` draws it.
 */
import { flashBase } from './flash-index';

export type IntroMove = 'fade-in' | 'lights' | 'push' | 'cut';
export interface IntroBeat {
  id: string;
  name: string;
  holdMs: number;
  /** The beat's file in the embedded index, by ID; null for the title painting the page already packs. */
  file: string | null;
  sounds: readonly string[];
  move: IntroMove;
  /** The painting's `object-position`, when it isn't centred. */
  pos?: string;
  /** On phones, anchor the crop and push to the action. */
  phonePos?: string;
}

const b = (id: string, name: string, holdMs: number, sounds: readonly string[], move: IntroMove, art?: Partial<Pick<IntroBeat, 'file' | 'pos' | 'phonePos'>>): IntroBeat =>
  ({ id, name, holdMs, file: id, sounds, move, ...art });

/** The montage, in order. The title that follows isn't a beat: the view rings `bell-finish` as it reveals it. */
export const INTRO_BEATS: readonly IntroBeat[] = [
  b('armory', 'The armory', 3200, ['murmur'], 'fade-in'),
  b('hall', 'The hall', 2600, ['hush'], 'lights', { file: null, pos: '15% 62%' }),
  b('bell', 'The bell', 1300, ['bell-open'], 'cut'),
  b('lockup', 'Lock-up', 1200, ['murmur'], 'cut'),
  b('chest', 'Strike', 1300, ['chop'], 'push', { phonePos: '77% 35%' }),
  b('clap', 'Front row', 1100, ['murmur'], 'cut'),
  b('slam', 'The slam', 1300, ['bump'], 'push', { phonePos: '50% 0%' }),
  b('count', 'The count', 1500, ['count'], 'cut'),
  b('gasp', 'Near fall', 1100, ['hush'], 'cut'),
  b('pop', 'The pop', 1800, ['pop', 'house-sellout'], 'push'),
];
export const INTRO_TOTAL_MS = 16400;

/**
 * Once per page load, on a page that opens on the title, unless the `payoff-intro` key turns it off. Never in the lite
 * copy opened from disk (`fromDisk`): its paintings and sounds live beside the hosted page, not inside it.
 */
export const introDue = (o: { firstScreen: string; off: boolean; played: boolean; fromDisk?: boolean }): boolean =>
  o.firstScreen === 'title' && !o.off && !o.played && !o.fromDisk;

/** Inputs that never start or skip: modifiers alone, and Tab, which moves focus as usual. */
const INERT_KEYS = new Set(['Shift', 'Control', 'Alt', 'Meta', 'Tab', 'CapsLock', 'Fn', 'OS']);
/** A skip this soon after the start is the same double press or tap that started it. */
export const SKIP_GUARD_MS = 400;

/**
 * What a key (`key` set) or a click or tap (`key` absent) does. `chord`: Ctrl, Meta or Alt was held, a browser's shortcut,
 * left alone like the function keys.
 */
export function introInput(o: { phase: 'press' | 'playing' | 'done'; sinceStartMs: number; key?: string; repeat?: boolean; chord?: boolean }): 'start' | 'skip' | 'ignore' {
  if (o.phase === 'done' || o.repeat || o.chord) return 'ignore';
  if (o.key !== undefined && (INERT_KEYS.has(o.key) || /^F\d{1,2}$/.test(o.key))) return 'ignore';
  if (o.phase === 'press') return 'start';
  return o.sinceStartMs >= SKIP_GUARD_MS ? 'skip' : 'ignore';
}

/** The first beat: the armory if its painting has arrived, else the hall, which the page carries. */
export const introStart = (ready: ReadonlySet<string>): number => (ready.has('armory') ? 0 : 1);

/**
 * The beat whose painting shows during beat `index`: the latest one from `start` to `index` that had arrived when it
 * began (`readyAtBeatStart`). A painting that arrives late waits for its next beat; the hall is always there.
 */
export function shownAt(index: number, readyAtBeatStart: ReadonlyMap<number, boolean>, start: number): string | null {
  for (let i = index; i >= start; i--) {
    const beat = INTRO_BEATS[i];
    if (beat && (beat.file === null || readyAtBeatStart.get(i))) return beat.id;
  }
  return null;
}

/** With Motion off, every beat is a plain cross-fade. */
export const introMoveFor = (beat: IntroBeat, motion: boolean): IntroMove | 'crossfade' => (motion ? beat.move : 'crossfade');

export const pressLabel = (touch: boolean): string => (touch ? 'TAP TO START' : 'PRESS ANY KEY');

/** The derived paintings' index the build embeds as `#intro-data`: each beat's content-hashed file. */
export interface IntroIndex { version: 1; files: Record<string, string> }
export function readIntroIndex(doc: { getElementById(id: string): { textContent: string | null } | null } | null): IntroIndex | null {
  try {
    const text = doc?.getElementById('intro-data')?.textContent;
    if (!text) return null;
    const d = JSON.parse(text) as Partial<IntroIndex> | null;
    return d && d.version === 1 && d.files && typeof d.files === 'object' ? (d as IntroIndex) : null;
  } catch {
    return null;
  }
}

/** The folder beside the page, by the flashes' rule. */
export const introBase = (loc: { hostname: string; pathname?: string }): string => flashBase(loc).replace(/flashes\/$/, 'intro/');
