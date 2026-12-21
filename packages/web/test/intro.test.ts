/**
 * The opening sequence's rules (BACKLOG 113, the opening-sequence plan Task 1): the beats, when it plays, what a key or
 * tap does, which painting shows while the files arrive, and where the files live.
 */
import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { INTRO_BEATS, INTRO_TOTAL_MS, introBase, introDue, introInput, introMoveFor, introStart, pressLabel, readIntroIndex, shownAt } from '../src/intro';

const IDS = ['armory', 'hall', 'bell', 'lockup', 'chest', 'clap', 'slam', 'count', 'gasp', 'pop'];
const beat = (id: string) => INTRO_BEATS.find((b) => b.id === id)!;
const allReady = (n = IDS.length) => new Map(Array.from({ length: n }, (_, i) => [i, true] as [number, boolean]));

describe('INTRO_BEATS', () => {
  it('is the ten montage beats in order, 16.4 s in all, none under 1.1 s', () => {
    expect(INTRO_BEATS.map((b) => b.id)).toEqual(IDS);
    expect(INTRO_TOTAL_MS).toBe(16400);
    expect(INTRO_BEATS.reduce((n, b) => n + b.holdMs, 0)).toBe(16400);
    for (const b of INTRO_BEATS) expect(b.holdMs).toBeGreaterThanOrEqual(1100);
  });
  it("carries each beat's sounds and move from the design", () => {
    expect(Object.fromEntries(INTRO_BEATS.map((b) => [b.id, b.sounds]))).toEqual({
      armory: ['murmur'], hall: ['hush'], bell: ['bell-open'], lockup: ['murmur'], chest: ['chop'], clap: ['murmur'], slam: ['bump'], count: ['count'], gasp: ['hush'], pop: ['pop', 'house-sellout'],
    });
    expect(Object.fromEntries(INTRO_BEATS.map((b) => [b.id, b.move]))).toEqual({
      armory: 'fade-in', hall: 'lights', bell: 'cut', lockup: 'cut', chest: 'push', clap: 'cut', slam: 'push', count: 'cut', gasp: 'cut', pop: 'push',
    });
  });
  it('draws the hall from the packed title painting and every other beat from its own file', () => {
    expect(beat('hall').file).toBeNull();
    expect(beat('hall').pos).toBe('15% 62%');
    for (const b of INTRO_BEATS.filter((x) => x.id !== 'hall')) expect(b.file).toBe(b.id);
  });
  it('frames the chest contact and the top of the lift on phones without moving the desktop shots', () => {
    expect(beat('chest').phonePos).toBe('77% 35%');
    expect(beat('slam').phonePos).toBe('50% 0%');
    expect(beat('chest').pos).toBeUndefined();
    expect(beat('slam').pos).toBeUndefined();
  });
  it('names only sounds the game ships', () => {
    const dir = join(__dirname, '../art/sounds/b');
    for (const id of [...new Set(INTRO_BEATS.flatMap((b) => b.sounds)), 'bell-finish']) expect(existsSync(join(dir, `${id}.mp3`)), id).toBe(true);
  });
});

describe('introDue', () => {
  it('plays once, on a page that opens on the title, unless switched off', () => {
    expect(introDue({ firstScreen: 'title', off: false, played: false })).toBe(true);
    for (const firstScreen of ['play', 'settings', 'load', 'owner']) expect(introDue({ firstScreen, off: false, played: false })).toBe(false);
    expect(introDue({ firstScreen: 'title', off: true, played: false })).toBe(false);
    expect(introDue({ firstScreen: 'title', off: false, played: true })).toBe(false);
  });
  it('never plays in the lite copy opened from disk, which has no opening paintings or sounds beside it', () => {
    expect(introDue({ firstScreen: 'title', off: false, played: false, fromDisk: true })).toBe(false);
    expect(introDue({ firstScreen: 'title', off: false, played: false, fromDisk: false })).toBe(true);
  });
});

describe('introInput', () => {
  it('leaves browser shortcuts alone: a key with Ctrl, Meta or Alt held, and the function keys', () => {
    for (const phase of ['press', 'playing'] as const) {
      expect(introInput({ phase, sinceStartMs: 5000, key: 'r', chord: true })).toBe('ignore');
      for (const key of ['F5', 'F11', 'F12']) expect(introInput({ phase, sinceStartMs: 5000, key })).toBe('ignore');
    }
    expect(introInput({ phase: 'press', sinceStartMs: 0, key: 'F' })).toBe('start');
  });
  it('starts on any key, a click or a tap, but not on a modifier or Tab', () => {
    for (const key of ['Enter', 'a', ' ', 'Escape', undefined]) expect(introInput({ phase: 'press', sinceStartMs: 0, key })).toBe('start');
    for (const key of ['Shift', 'Control', 'Alt', 'Meta', 'Tab']) expect(introInput({ phase: 'press', sinceStartMs: 0, key })).toBe('ignore');
  });
  it('skips once the montage has run 400 ms, so a double press or tap starts it rather than ending it', () => {
    expect(introInput({ phase: 'playing', sinceStartMs: 399, key: 'x' })).toBe('ignore');
    expect(introInput({ phase: 'playing', sinceStartMs: 400, key: 'x' })).toBe('skip');
    expect(introInput({ phase: 'playing', sinceStartMs: 5000 })).toBe('skip');
    expect(introInput({ phase: 'playing', sinceStartMs: 5000, key: 'Shift' })).toBe('ignore');
  });
  it('ignores a held key and anything after the end', () => {
    expect(introInput({ phase: 'press', sinceStartMs: 0, key: 'a', repeat: true })).toBe('ignore');
    expect(introInput({ phase: 'playing', sinceStartMs: 5000, key: 'a', repeat: true })).toBe('ignore');
    expect(introInput({ phase: 'done', sinceStartMs: 5000, key: 'a' })).toBe('ignore');
  });
});

describe('introStart', () => {
  it('opens on the armory when it has arrived, else on the hall the page carries', () => {
    expect(introStart(new Set(['armory']))).toBe(0);
    expect(introStart(new Set())).toBe(1);
  });
});

describe('shownAt', () => {
  it("shows each beat's own painting when everything has arrived", () => {
    IDS.forEach((id, i) => expect(shownAt(i, allReady(), 0)).toBe(id));
  });
  it('holds the previous painting for a late one, and never brings it in partway through a hold', () => {
    const r = allReady();
    r.set(2, false); // the bell isn't there when its beat starts
    expect(shownAt(2, r, 0)).toBe('hall');
    expect(shownAt(3, r, 0)).toBe('lockup');
    expect(shownAt(1, r, 0)).toBe('hall');
  });
  it('counts the hall as always there and never reaches back before the start', () => {
    const r = allReady();
    r.set(1, false);
    expect(shownAt(1, r, 0)).toBe('hall');
    expect(shownAt(1, allReady(), 1)).toBe('hall');
    const none = new Map<number, boolean>([[1, true], [2, false]]);
    expect(shownAt(2, none, 1)).toBe('hall');
  });
});

describe('introMoveFor and pressLabel', () => {
  it('turns every move into a plain cross-fade with Motion off', () => {
    expect(introMoveFor(beat('chest'), true)).toBe('push');
    for (const b of INTRO_BEATS) expect(introMoveFor(b, false)).toBe('crossfade');
  });
  it('asks for a key, or a tap on a touch screen', () => {
    expect(pressLabel(false)).toBe('PRESS ANY KEY');
    expect(pressLabel(true)).toBe('TAP TO START');
  });
});

describe('readIntroIndex and introBase', () => {
  const doc = (text: string | null) => ({ getElementById: (id: string) => (id === 'intro-data' && text !== null ? { textContent: text } : null) });
  it('reads the embedded index, or null', () => {
    const idx = { version: 1, files: { armory: 'armory-0123abcd.webp' } };
    expect(readIntroIndex(doc(JSON.stringify(idx)))).toEqual(idx);
    expect(readIntroIndex(null)).toBeNull();
    expect(readIntroIndex(doc(null))).toBeNull();
    expect(readIntroIndex(doc('{nope'))).toBeNull();
    expect(readIntroIndex(doc('{"version":2,"files":{}}'))).toBeNull();
  });
  it("serves from the flashes' folder rule", () => {
    expect(introBase({ hostname: 'payoffwrestling.com' })).toBe('/intro/');
    expect(introBase({ hostname: 'x.workers.dev', pathname: '/b/abc1234/' })).toBe('/intro/');
    expect(introBase({ hostname: 'x.workers.dev', pathname: '/' })).toBe('intro/');
  });
});
