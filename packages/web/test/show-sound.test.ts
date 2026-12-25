/** The match show's mixer (Task 4): the setting, the folder, and a mixer that never throws. */
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { browserSwitch } from '../src/browser-switch';
import { flashBase } from '../src/flash-index';
import { SHOW_GAIN, SHOW_SOUNDS, SOUND_SETTING_TEXT, firstForWeek, makeMixer, playDesk, sound, soundBase, SOUND_KEY } from '../src/show-sound';

describe('browser switches', () => {
  it('keeps a failed choice ahead of a stale value until writes recover', () => {
    let blocked = true, value = 'on';
    const sw = browserSwitch('payoff-sound', () => true, () => ({
      getItem: () => value, setItem: (_, next) => { if (blocked) throw new Error('full'); value = next; },
    }));
    sw.set(false);
    expect(sw.on()).toBe(false);
    expect(sw.temporary()).toBe(true);
    blocked = false;
    sw.set(true);
    expect(sw.temporary()).toBe(false);
    value = 'off';
    expect(sw.on()).toBe(false);
  });
  it('honours the system default until the player chooses, even with storage disabled', () => {
    let motion = false;
    const sw = browserSwitch('payoff-motion', () => motion, () => { throw new Error('blocked'); });
    expect(sw.on()).toBe(false);
    motion = true;
    expect(sw.on()).toBe(true);
    sw.set(false);
    expect(sw.on()).toBe(false);
  });
});

describe('sound preference', () => {
  const soundOn = (storage: Pick<Storage, 'getItem'>) =>
    browserSwitch(SOUND_KEY, () => true, () => ({ setItem: vi.fn(), ...storage })).on();
  const setSound = (on: boolean, storage: Pick<Storage, 'setItem'> | null) =>
    browserSwitch(SOUND_KEY, () => true, () => storage && { getItem: () => null, ...storage }).set(on);
  it('defaults to on, and reads off and on', () => {
    expect(sound.on()).toBe(true);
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
  it('ships distinct ring and house takes with a reproducible source for each', () => {
    const dir = join(__dirname, '../art/sounds');
    const manifest = JSON.parse(readFileSync(join(dir, 'manifest.json'), 'utf8')) as { sounds: { id: string; version: string; file: string; master: string }[] };
    const families = ['pop', 'boos', 'groan', 'chop', 'bump'];
    const ids = [...families.flatMap(id => [id + '-2', id + '-3']), 'effort', 'effort-2', 'rope', 'rope-2', 'count-fast', 'protest', 'protest-2', 'murmur'];
    const files = new Set<string>();
    for (const id of ids) {
      const file = `b/${id}.mp3`, master = `b/${id}.wav`;
      expect(manifest.sounds.find(s => s.id === id && s.version === 'B'), id).toMatchObject({ file, master });
      expect(existsSync(join(dir, master))).toBe(true);
      files.add(readFileSync(join(dir, file)).toString('base64'));
    }
    expect(files.size).toBe(ids.length);
  });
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
  it('fades the long cheer to silence by the next bout and cuts it earlier on skip', async () => {
    const ramp = vi.fn(), stop = vi.fn();
    const ctx = {
      currentTime: 10, state: 'running', destination: {},
      createGain: () => ({ gain: { value: 1, setValueAtTime() {}, linearRampToValueAtTime: ramp }, connect() {} }),
      createBufferSource: () => ({ connect() {}, start() {}, stop }), decodeAudioData: async () => ({ duration: 4 }),
    } as unknown as AudioContext;
    vi.stubGlobal('fetch', async () => ({ ok: true, arrayBuffer: async () => new ArrayBuffer(4) }));
    try {
      const m = makeMixer('/', ctx);
      await m.ready(['pop']);
      m.play('pop', .5, 1980);
      expect(ramp).toHaveBeenCalledWith(0, 11.98);
      expect(stop).toHaveBeenCalledWith(11.98);
      m.stop();
      expect(stop).toHaveBeenLastCalledWith();
    } finally { vi.unstubAllGlobals(); }
  });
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
  it('logs only decoded, unmuted sounds that start', async () => {
    const log: unknown[] = [];
    vi.stubGlobal('__soundLog', log);
    vi.stubGlobal('fetch', async () => ({ ok: true, arrayBuffer: async () => new ArrayBuffer(4) }));
    try {
      makeMixer('sounds/', null).play('pop');
      const m = makeMixer('sounds/', fakeCtx([]));
      m.play('pop');
      await m.ready(['pop', 'count-2']);
      m.mute(true); m.play('pop'); m.mute(false);
      m.play('pop', 0.5); m.play('count-2');
      m.bed('house-light');
      expect(log).toEqual([{ id: 'pop', gain: 0.5 }, { id: 'count-2', gain: 1 }]);
    } finally { vi.unstubAllGlobals(); }
  });
  it('fades the active crowd under a fresh bell, while a skip stops immediately', async () => {
    const crowd = vi.fn(), bell = vi.fn(), ramp = vi.fn();
    const ctx = {
      currentTime: 10, state: 'running', destination: {},
      createGain: () => ({ gain: { value: 1, setValueAtTime() {}, linearRampToValueAtTime: ramp }, connect() {} }),
      createBufferSource: vi.fn().mockReturnValueOnce({ connect() {}, start() {}, stop: crowd })
        .mockReturnValueOnce({ connect() {}, start() {}, stop: bell }),
      decodeAudioData: async () => ({ duration: 4 }),
    } as unknown as AudioContext;
    vi.stubGlobal('fetch', async () => ({ ok: true, arrayBuffer: async () => new ArrayBuffer(4) }));
    try {
      const m = makeMixer('/', ctx);
      await m.ready(['pop', 'bell-finish']);
      m.play('pop');
      m.stop(600);
      m.play('bell-finish');
      expect(ramp).toHaveBeenCalledWith(0, 10.6);
      expect(crowd.mock.calls).toEqual([[10.6]]);
      expect(bell).not.toHaveBeenCalled();
      m.stop();
      expect(bell.mock.calls).toEqual([[]]);
    } finally { vi.unstubAllGlobals(); }
  });
});


describe('playDesk', () => {
  it('stops one-shots and loops and rejects a late desk load across a mute or stop', async () => {
    const stop = vi.fn(), start = vi.fn();
    const ctx = {
      state: 'running', destination: {}, createGain: () => ({ gain: { value: 1 }, connect() {} }),
      createBufferSource: () => ({ connect() {}, start, stop }), decodeAudioData: async () => ({}),
    } as unknown as AudioContext;
    vi.stubGlobal('fetch', async () => ({ ok: true, arrayBuffer: async () => new ArrayBuffer(4) }));
    try {
      const mix = makeMixer('/', ctx);
      await mix.ready(['count', 'house-light']);
      mix.bed('house-light'); mix.play('count');
      const pending = playDesk(mix, 'wire-desk');
      mix.mute(true); mix.mute(false);
      await pending;
      expect(start).toHaveBeenCalledTimes(2);
      expect(stop).toHaveBeenCalledTimes(2);
      mix.play('count');
      const next = playDesk(mix, 'turnstile');
      mix.stop();
      await next;
      expect(start).toHaveBeenCalledTimes(3);
      expect(stop).toHaveBeenCalledTimes(3);
      await playDesk(mix, 'turnstile');
      expect(start).toHaveBeenCalledTimes(4);
    } finally { vi.unstubAllGlobals(); }
  });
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
      expect(gains[0]!.gain.value).toBe(SHOW_GAIN);
    } finally { vi.unstubAllGlobals(); }
  });
});

describe('the Sound setting (copy release 2)', () => {
  it('labels the one switch for the match show and the desk without listing cues', () => {
    expect(SOUND_SETTING_TEXT).toBe('Sound on show night');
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

describe('the announcer and the band', () => {
  /** A context that remembers every gain's moves and every source that started. */
  const studio = (seconds: Record<string, number>) => {
    const gains: { moves: [string, number, number][]; to: unknown }[] = [], sources: { id: string; out: unknown; stopped: number | null | undefined }[] = [];
    const clock = { now: 10 }, order: string[] = [];
    vi.stubGlobal('fetch', async (url: string) => { order.push(url.replace(/^.*\/|\.mp3$/g, '')); return { ok: true, arrayBuffer: async () => new ArrayBuffer(4) }; });
    const ctx = {
      get currentTime() { return clock.now; }, state: 'running', destination: 'out',
      createGain: () => {
        const moves: [string, number, number][] = [], g = { moves, to: null as unknown };
        gains.push(g);
        return { gain: { value: 1, setValueAtTime: (v: number, t: number) => moves.push(['set', v, t]), linearRampToValueAtTime: (v: number, t: number) => moves.push(['ramp', v, t]), cancelScheduledValues() {} }, connect(x: unknown) { g.to = x; } };
      },
      createBufferSource: () => { const s = { id: '', out: null as unknown, stopped: undefined as number | null | undefined }; return { set buffer(b: { id: string; duration: number }) { s.id = b.id; Object.assign(this, { held: b }); }, get buffer() { return (this as unknown as { held: { id: string; duration: number } }).held; }, connect(x: unknown) { s.out = x; }, start() { sources.push(s); }, stop(t?: number) { s.stopped = t ?? null; } }; },
      decodeAudioData: async () => { const id = order.shift()!; return { id, duration: seconds[id] ?? 1 }; },
    } as unknown as AudioContext;
    return { ctx, clock, gains, sources };
  };
  afterEach(() => vi.unstubAllGlobals());

  it('says how long a string of calls takes, and nothing when one is missing or the sound is off', async () => {
    const { ctx } = studio({ 'say-main': 3, 'say-cage': 2.5 }), m = makeMixer('/', ctx);
    expect(m.length(['say-main'])).toBe(0);
    await m.ready(['say-main']); await m.ready(['say-cage']);
    expect(m.length(['say-main', 'say-cage'])).toBe(5500);
    expect(m.length(['say-main', 'say-llt'])).toBe(0);
    expect(m.length([])).toBe(0);
    m.mute(true);
    expect(m.length(['say-main'])).toBe(0);
  });
  it('drops the house under a call, then brings it back', async () => {
    const { ctx, gains, sources } = studio({ 'say-winner': 2 }), m = makeMixer('/', ctx);
    await m.ready(['say-winner']);
    m.say('say-winner', 2000);
    expect(sources.map(x => x.id)).toEqual(['say-winner']);
    const shots = gains[0]!.moves;
    expect(shots.some(([k, v, t]) => k === 'ramp' && v < SHOW_GAIN && t < 10.3)).toBe(true);
    const last = shots.at(-1)!;
    expect(last[1]).toBe(SHOW_GAIN);
    expect(last[2]).toBeGreaterThanOrEqual(12);
  });
  it('plays the band once, through a new scene, and fades it when asked', async () => {
    const { ctx, clock, sources } = studio({ champion: 37 }), m = makeMixer('/', ctx);
    await m.ready(['champion']);
    m.band('champion');
    expect(m.bandLeft()).toBe(37000);
    clock.now = 17;
    m.stop();
    expect(sources[0]!.stopped).toBeUndefined();
    expect(m.bandLeft()).toBe(30000);
    m.band(null, 1000);
    expect(sources[0]!.stopped).toBe(18);
    expect(m.bandLeft()).toBe(0);
    m.band('champion');
    m.mute(true);
    expect(sources[1]!.stopped).toBeNull();
    expect(m.bandLeft()).toBe(0);
  });
  it('keeps every show sound on file, with its origin and its real length', () => {
    const dir = join(__dirname, '../art/sounds/show');
    const index = JSON.parse(readFileSync(join(dir, 'index.json'), 'utf8')) as { id: string; from: string; seconds: number; bytes: number }[];
    expect(new Set(index.map(x => x.id))).toEqual(new Set(SHOW_SOUNDS));
    for (const x of index) {
      expect(readFileSync(join(dir, x.id + '.mp3')).length, x.id).toBe(x.bytes);
      expect(existsSync(join(__dirname, '../../../design/show-sounds', x.from)), x.from).toBe(true);
    }
    // The band and the new champion's piece are the long ones. A call never holds a match up for long.
    for (const x of index.filter(y => y.id.startsWith('say-'))) expect(x.seconds, x.id).toBeLessThan(4.5);
    expect(index.reduce((n, x) => n + x.bytes, 0)).toBeLessThan(2_000_000);
  });
});
