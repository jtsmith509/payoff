import { describe, expect, it, vi } from 'vitest';
import { loadPinnedConstants } from '@payoff/constants';
import { DEFAULT_HOOKS, tick } from '@payoff/engine';
import { NEW_GAME, PROMOTION, openingEconomy } from '../src/scenarios';
import { nextTrack, officeMusic, type Round } from '../src/office-music';

describe('the office between shows', () => {
  for (const n of [1, 2, 3, 6, 12]) it('keeps the round and the gap across reloads with ' + n + ' tunes', () => {
    const files = Array.from({ length: n }, (_, i) => String(i));
    const last = new Map<string, number>();
    let round: Round | undefined, previous: string[] = [];
    let draw = 1;
    for (let i = 0; i < 500; i++) {
      if (round && i % 7 === 0) round = JSON.parse(JSON.stringify(round));
      round = nextTrack(files, round, () => ((draw = draw * 16807 % 2147483647) / 2147483647));
      expect(round.index).toBe(i % n);
      if (round.index === 0) {
        expect([...round.order].sort()).toEqual([...files].sort());
        if (n > 2) expect(round.order).not.toEqual(previous);
        previous = [...round.order];
      }
      const song = round.order[round.index]!;
      expect(i - (last.get(song) ?? -Infinity) - 1).toBeGreaterThanOrEqual(Math.floor(n / 2));
      last.set(song, i);
    }
  });
  it('starts a clean round after an addition or damaged history', () => {
    const files = ['a', 'b', 'c'];
    for (const old of [{ order: ['a', 'b'], index: 0 }, { order: ['a', 'a', 'c'], index: 1 }, { order: files, index: -9 }]) {
      const first = nextTrack(files, old, () => 0);
      expect(first.index).toBe(0);
      expect([...first.order].sort()).toEqual(files);
    }
  });
  it('starts on for a new player and offers the off button once (D244)', async () => {
    const audio = {
      currentTime: 0, decodeAudioData: async () => ({}),
      createGain: () => ({ connect() {}, gain: { setValueAtTime() {}, linearRampToValueAtTime() {} } }),
      createBufferSource: () => ({ connect() {}, start() { played++; }, stop() {} }),
    } as unknown as AudioContext;
    let played = 0, press = () => {};
    const settle = () => new Promise(resolve => setImmediate(resolve));
    vi.stubGlobal('document', { querySelector: () => ({ content: 'a.mp3 b.mp3 c.mp3' }), addEventListener: (event: string, f: () => void) => { if (event === 'click') press = f; } });
    vi.stubGlobal('location', { protocol: 'https:' });
    vi.stubGlobal('fetch', async () => ({ ok: true, arrayBuffer: async () => new ArrayBuffer(0) }));
    // Each visit is a page load that hears three tunes, with a show between them.
    const visit = async (storage: Map<string, string>, choose?: boolean) => {
      vi.stubGlobal('localStorage', { getItem: (k: string) => storage.get(k) ?? null, setItem: (k: string, v: string) => storage.set(k, v) });
      let notes = 0;
      played = 0;
      const music = officeMusic(() => audio, () => { notes++; })!;
      const on = music.on();
      if (choose !== undefined) music.set(choose);
      for (let show = 0; show < 3; show++) {
        press();
        await settle();
        music.hold(true);
        music.hold(false);
        await settle();
      }
      return { on, notes, plays: played > 0 };
    };
    try {
      const mine = new Map<string, string>();
      expect(await visit(mine)).toEqual({ on: true, notes: 1, plays: true });
      expect(await visit(mine)).toEqual({ on: true, notes: 0, plays: true });
      expect(await visit(mine, false)).toEqual({ on: true, notes: 0, plays: false });
      expect(await visit(mine)).toEqual({ on: false, notes: 0, plays: false });
      // Using the switch first is an answer too, so the note never follows it.
      const theirs = new Map<string, string>();
      expect(await visit(theirs, false)).toEqual({ on: true, notes: 0, plays: false });
      expect(await visit(theirs, true)).toEqual({ on: false, notes: 0, plays: true });
    } finally { vi.unstubAllGlobals(); }
  });
  it('leaves the career byte for byte the same through the first year', async () => {
    const c = loadPinnedConstants();
    const start = () => PROMOTION.start(301, c, undefined, { ...NEW_GAME, career: [], tvOffers: true, economy: openingEconomy(PROMOTION.id, false) ?? undefined,
      style: { featureStyle: 'balanced', rosterStyle: 'mixed' }, premises: true, presence: true, townMemory: true, styleFit: true, settledMemory: true }).world;
    // Drive the real switch, player, fetch, storage and show transitions. The audio
    // sink counts starts. The browser checks below the unit suite cover real decoding.
    const storage = new Map<string, string>();
    let played = 0;
    const audio = {
      currentTime: 0, decodeAudioData: async () => ({}),
      createGain: () => ({ connect() {}, gain: { setValueAtTime() {}, linearRampToValueAtTime() {} } }),
      createBufferSource: () => ({ connect() {}, start() { played++; }, stop() {} }),
    } as unknown as AudioContext;
    vi.stubGlobal('document', { querySelector: () => ({ content: 'a.mp3 b.mp3 c.mp3' }), addEventListener() {} });
    vi.stubGlobal('location', { protocol: 'https:' });
    vi.stubGlobal('localStorage', { getItem: (k: string) => storage.get(k), setItem: (k: string, v: string) => storage.set(k, v) });
    vi.stubGlobal('fetch', async () => ({ ok: true, arrayBuffer: async () => new ArrayBuffer(0) }));
    try {
      const music = officeMusic(() => audio)!;
      const play = async (on: boolean) => {
        music.set(on);
        await new Promise(resolve => setImmediate(resolve));
        let world = start();
        const log: string[] = [];
        for (let i = 0; i < 52; i++) {
          const out = tick(world, { constants: c, hooks: DEFAULT_HOOKS });
          world = out.world;
          log.push(JSON.stringify(out.events));
          if (out.summary.nights.some(n => n.day === 'Sat')) {
            music.hold(true);
            music.hold(false);
            await new Promise(resolve => setImmediate(resolve));
          }
        }
        expect(world.week).toBe(52);
        return JSON.stringify([world, log]);
      };
      const off = await play(false);
      expect(played).toBe(0);
      const on = await play(true);
      expect(played).toBeGreaterThan(1);
      expect(on === off).toBe(true);
    } finally { vi.unstubAllGlobals(); }
  }, 90000);
});
