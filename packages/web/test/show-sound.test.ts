/** The match show's mixer (Task 4): the setting, the folder, and a mixer that never throws. */
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it, vi } from 'vitest';
import { flashBase } from '../src/flash-index';
import { SOUND_SETTING_TEXT, firstForWeek, makeMixer, playDesk, setSound, soundBase, soundOn } from '../src/show-sound';

describe('soundOn / setSound', () => {
  it('defaults to on, and reads off and on', () => {
    expect(soundOn()).toBe(true);
    expect(soundOn({ getItem: () => null })).toBe(true);
    expect(soundOn({ getItem: () => 'off' })).toBe(false);
    expect(soundOn({ getItem: () => 'on' })).toBe(true);
    expect(soundOn({ getItem: () => { throw new Error('blocked'); } })).toBe(true);
  });
  it('writes on and off, and survives a blocked store', () => {
    const set = vi.fn();
    setSound(true, { setItem: set });
    setSound(false, { setItem: set });
    expect(set.mock.calls).toEqual([['payoff-sound', 'on'], ['payoff-sound', 'off']]);
    expect(() => setSound(false, { setItem: () => { throw new Error('blocked'); } })).not.toThrow();
    expect(() => setSound(false, null)).not.toThrow();
  });
});

describe('soundBase', () => {
  it('follows the same host and path rule as the flashes', () => {
    for (const loc of [{ hostname: 'payoffwrestling.com' }, { hostname: 'www.payoffwrestling.com' }, { hostname: 'x.workers.dev', pathname: '/b/abc/' }, { hostname: 'localhost', pathname: '/' }, { hostname: 'example.org' }]) {
      expect(soundBase(loc)).toBe(flashBase(loc).replace('flashes/', 'sounds/'));
    }
    expect(soundBase({ hostname: 'payoffwrestling.com' })).toBe('/sounds/');
    expect(soundBase({ hostname: 'example.org', pathname: '/x' })).toBe('sounds/');
  });
});

describe('makeMixer', () => {
  it('with no AudioContext is silent and never throws', async () => {
    const m = makeMixer('sounds/', null);
    await expect(m.ready(['bump', 'pop'])).resolves.toBeUndefined();
    expect(() => { m.play('bump'); m.bed('house-light'); m.bed(null); m.mute(true); m.mute(false); m.stop(); }).not.toThrow();
  });
  it('with a decode that rejects, ready resolves and play does nothing', async () => {
    const created: string[] = [];
    const node = () => ({ gain: { value: 1, setValueAtTime() {}, linearRampToValueAtTime() {}, cancelScheduledValues() {} }, connect() {}, disconnect() {} });
    const ctx = {
      currentTime: 0, destination: {}, state: 'running', resume: async () => {},
      createGain: node,
      createBufferSource: () => { created.push('src'); return { buffer: null, loop: false, connect() {}, start() {}, stop() {} }; },
      decodeAudioData: () => Promise.reject(new Error('bad data')),
    } as unknown as AudioContext;
    vi.stubGlobal('fetch', async () => ({ ok: true, arrayBuffer: async () => new ArrayBuffer(4) }));
    try {
      const m = makeMixer('sounds/', ctx);
      await expect(m.ready(['bump'])).resolves.toBeUndefined();
      m.play('bump'); m.bed('house-light'); m.bed(null); m.mute(true); m.stop();
      expect(created).toEqual([]);
    } finally { vi.unstubAllGlobals(); }
  });
  it('with a failed fetch, ready resolves and play does nothing', async () => {
    const ctx = { currentTime: 0, destination: {}, createGain: () => ({ gain: { value: 1, setValueAtTime() {}, linearRampToValueAtTime() {}, cancelScheduledValues() {} }, connect() {} }), createBufferSource: () => { throw new Error('no'); } } as unknown as AudioContext;
    vi.stubGlobal('fetch', async () => { throw new Error('offline'); });
    try {
      const m = makeMixer('sounds/', ctx);
      await expect(m.ready(['pop'])).resolves.toBeUndefined();
      expect(() => m.play('pop')).not.toThrow();
    } finally { vi.unstubAllGlobals(); }
  });
  it('plays a decoded sound once and loops the bed', async () => {
    const started: { loop: boolean }[] = [];
    const node = () => ({ gain: { value: 1, setValueAtTime() {}, linearRampToValueAtTime() {}, cancelScheduledValues() {} }, connect() {}, disconnect() {} });
    const ctx = {
      currentTime: 0, destination: {}, state: 'running', resume: async () => {}, createGain: node,
      createBufferSource: () => { const s = { buffer: null as unknown, loop: false, connect() {}, start() { started.push(s); }, stop() {} }; return s; },
      decodeAudioData: async () => ({}),
    } as unknown as AudioContext;
    vi.stubGlobal('fetch', async () => ({ ok: true, arrayBuffer: async () => new ArrayBuffer(4) }));
    try {
      const m = makeMixer('sounds/', ctx);
      await m.ready(['bump', 'house-light']);
      m.play('bump'); m.bed('house-light');
      expect(started.map((s) => s.loop)).toEqual([false, true]);
    } finally { vi.unstubAllGlobals(); }
  });
});

describe('the Regulars\' sounds', () => {
  it('the five Regulars sounds are in the shipped set', () => {
    const dir = join(__dirname, '../art/sounds');
    const manifest = JSON.parse(readFileSync(join(dir, 'manifest.json'), 'utf8')) as { sounds: { id: string; version: string; file: string; master: string }[] };
    for (const id of ['count-1', 'count-2', 'pencil-tick', 'turnstile', 'wire-desk']) {
      expect([id, existsSync(join(dir, 'b', `${id}.mp3`)), existsSync(join(dir, 'b', `${id}.wav`))]).toEqual([id, true, true]);
      expect(manifest.sounds.find((s) => s.id === id && s.version === 'B'), id).toMatchObject({ file: `b/${id}.mp3`, master: `b/${id}.wav` });
    }
  });
});

describe('the mixer\'s level and the test log', () => {
  const fakeCtx = (gains: { value: number }[]) => {
    const node = () => { const g = { gain: { value: 1, setValueAtTime() {}, linearRampToValueAtTime() {}, cancelScheduledValues() {} }, connect() {}, disconnect() {} }; gains.push(g.gain); return g; };
    return {
      currentTime: 0, destination: {}, state: 'running', resume: async () => {}, createGain: node,
      createBufferSource: () => ({ buffer: null as unknown, loop: false, connect() {}, start() {}, stop() {} }),
      decodeAudioData: async () => ({}),
    } as unknown as AudioContext;
  };
  it('play(id, gain) multiplies the shots\' gain', async () => {
    const gains: { value: number }[] = [];
    vi.stubGlobal('fetch', async () => ({ ok: true, arrayBuffer: async () => new ArrayBuffer(4) }));
    try {
      const m = makeMixer('sounds/', fakeCtx(gains));
      await m.ready(['pop']);
      const before = gains.length;
      m.play('pop', 0.5);
      expect(gains.slice(before).map((g) => g.value)).toEqual([0.5]);
      m.play('pop');
      expect(gains.length).toBe(before + 1);
    } finally { vi.unstubAllGlobals(); }
  });
  it('the sound log records when the test array exists', () => {
    const g = globalThis as { __soundLog?: unknown };
    try {
      const m = makeMixer('sounds/', null);
      expect(() => m.play('pop')).not.toThrow();
      g.__soundLog = [];
      m.play('pop', 0.5); m.play('count-2');
      m.bed('house-light');
      expect(g.__soundLog).toEqual([{ id: 'pop', gain: 0.5 }, { id: 'count-2', gain: 1 }]);
    } finally { delete g.__soundLog; }
  });
});


describe('playDesk', () => {
  it('plays a desk sound on a mixer a muted show left muted (the Regulars, final review)', async () => {
    const gains: { gain: { value: number } }[] = [];
    const started: unknown[] = [];
    const ctx = {
      currentTime: 0, destination: {}, state: 'running', resume: async () => {},
      createGain: () => { const g = { gain: { value: 1, setValueAtTime() {}, linearRampToValueAtTime() {}, cancelScheduledValues() {} }, connect() {}, disconnect() {} }; gains.push(g); return g; },
      createBufferSource: () => ({ buffer: null, loop: false, connect() {}, start() { started.push(this.buffer); }, stop() {} }),
      decodeAudioData: async () => ({ duration: 1 }),
    } as unknown as AudioContext;
    vi.stubGlobal('fetch', async () => ({ ok: true, arrayBuffer: async () => new ArrayBuffer(4) }));
    try {
      const m = makeMixer('sounds/', ctx);
      m.mute(true);
      await playDesk(m, 'turnstile');
      expect(started).toHaveLength(1);
      expect(gains[0]!.gain.value).toBe(1);
    } finally { vi.unstubAllGlobals(); }
  });
});

describe('the Sound setting (Small fixes 224)', () => {
  it('names the desk\'s own sounds as well as the match show\'s', () => {
    expect(SOUND_SETTING_TEXT).toMatch(/match show/);
    expect(SOUND_SETTING_TEXT).toMatch(/turnstile/);
    expect(SOUND_SETTING_TEXT).toMatch(/wire desk/);
  });
});

describe('firstForWeek (Small fixes 224)', () => {
  it('is true once per game and week: a second game in the same page life gets its own weeks', () => {
    const seen = new Set<string>();
    expect(firstForWeek(seen, 'run-a', 3)).toBe(true);
    expect(firstForWeek(seen, 'run-a', 3)).toBe(false);
    expect(firstForWeek(seen, 'run-a', 4)).toBe(true);
    expect(firstForWeek(seen, 'run-b', 3)).toBe(true);
    expect(firstForWeek(seen, 'run-b', 3)).toBe(false);
  });
});
