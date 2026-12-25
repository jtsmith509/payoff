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
  /** A browser with one audio player, a press and three tunes on the site. */
  function desk({ volumeFixed = false, missing = [] as string[], refuse = 0 } = {}) {
    const players: Player[] = [], listeners: Record<string, () => void> = {}, asked: string[] = [];
    class Player {
      src = ''; currentTime = 0; paused = true; ended = false; plays = 0; heard: (() => void)[] = []; #volume = 1;
      constructor() { players.push(this); }
      get volume() { return this.#volume; }
      set volume(v: number) { if (!volumeFixed) this.#volume = v; }
      load() { /* unlocks the player in Safari */ }
      play() {
        if (refuse-- > 0) return Promise.reject(Object.assign(Error(), { name: 'NotAllowedError' }));
        this.paused = this.ended = false; this.plays++;
        return Promise.resolve();
      }
      pause() { this.paused = true; }
      addEventListener(event: string, f: () => void) { if (event === 'ended') this.heard.push(f); }
      finish() { this.paused = this.ended = true; this.heard.forEach(f => f()); }
    }
    vi.stubGlobal('window', globalThis);
    vi.stubGlobal('Audio', Player);
    vi.stubGlobal('URL', { createObjectURL: () => 'blob:' + asked.at(-1), revokeObjectURL() {} });
    const page = { hidden: false, querySelector: () => ({ content: 'a.mp3 b.mp3 c.mp3' }), addEventListener: (event: string, f: () => void) => { listeners[event] = f; } };
    vi.stubGlobal('document', page);
    vi.stubGlobal('location', { protocol: 'https:' });
    vi.stubGlobal('fetch', async (file: string) => { asked.push(file); return { ok: !missing.includes(file), blob: async () => ({}) }; });
    const storage = new Map<string, string>();
    const keep = (m: Map<string, string>) => vi.stubGlobal('localStorage', { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => m.set(k, v) });
    keep(storage);
    const settle = () => new Promise(resolve => setImmediate(resolve));
    return { players, asked, keep, settle, press: () => listeners.click!(), hide: (on: boolean) => { page.hidden = on; listeners.visibilitychange!(); } };
  }
  const clock = () => vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout', 'setInterval', 'clearInterval', 'Date'] });
  const done = () => { vi.useRealTimers(); vi.unstubAllGlobals(); };

  it('starts on for a new player and offers the off button once (D244)', async () => {
    const d = desk();
    // Each visit is a page load that hears three tunes, with a show between them.
    const visit = async (storage: Map<string, string>, choose?: boolean) => {
      d.keep(storage);
      d.players.length = 0;
      let notes = 0;
      const music = officeMusic(() => null, () => { notes++; })!;
      const on = music.on();
      if (choose !== undefined) music.set(choose);
      for (let show = 0; show < 3; show++) {
        d.press();
        await d.settle();
        music.hold(true);
        music.hold(false);
        await d.settle();
      }
      return { on, notes, plays: !!d.players[0]?.plays };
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
    } finally { done(); }
  });
  it('follows each tune with the next within a few seconds, with nothing pressed', async () => {
    clock();
    try {
      const d = desk({ missing: [] });
      officeMusic(() => null);
      d.press();
      await d.settle();
      const player = d.players[0]!;
      for (let tune = 1; tune < 7; tune++) {
        expect(player.plays).toBe(tune);
        player.finish();
        await d.settle();
        vi.advanceTimersByTime(1000);
        await d.settle();
        expect(player.plays, 'a breath between tunes').toBe(tune);
        vi.advanceTimersByTime(3000);
        await d.settle();
      }
      expect(player.plays).toBe(7);
      expect(d.players.length, 'one player throughout, which Safari has already let play').toBe(1);
      for (let i = 1; i < d.asked.length; i++) expect(d.asked[i]).not.toBe(d.asked[i - 1]);
    } finally { done(); }
  });
  it('skips a tune that will not load', async () => {
    clock();
    try {
      const d = desk({ missing: ['/music/a.mp3', '/music/b.mp3'] });
      officeMusic(() => null);
      d.press();
      for (let i = 0; i < 3; i++) { await d.settle(); vi.advanceTimersByTime(10); }
      await d.settle();
      expect(d.players[0]!.src).toBe('blob:/music/c.mp3');
      expect(d.players[0]!.plays).toBe(1);
    } finally { done(); }
  });
  it('waits for the next press when the browser refuses to start by itself', async () => {
    try {
      const d = desk({ refuse: 1 });
      officeMusic(() => null);
      d.press();
      await d.settle();
      expect(d.players[0]!.plays).toBe(0);
      d.press();
      await d.settle();
      expect(d.players[0]!.plays).toBe(1);
      expect(d.asked.length, 'the tune it already had').toBe(1);
    } finally { done(); }
  });
  it('lets the radio speak between two tunes, and never twice in three', async () => {
    clock();
    try {
      const d = desk(), said: string[] = [];
      let n = 0;
      officeMusic(() => null, () => {}, () => { const id = `line-${++n}`; return { url: `sounds/${id}.mp3`, start: () => { said.push('on ' + id); }, end: () => { said.push('off ' + id); } }; });
      d.press();
      await d.settle();
      const player = d.players[0]!, played = [d.asked[0]!];
      for (let k = 0; k < 11; k++) {
        player.finish();
        await d.settle();
        vi.advanceTimersByTime(3100);
        await d.settle();
        played.push(d.asked.at(-1)!);
      }
      expect(played.map((x) => (x.startsWith('sounds/') ? 'R' : 't')).join('')).toBe('ttRtttRtttRt');
      expect(said).toEqual(['on line-1', 'off line-1', 'on line-2', 'off line-2', 'on line-3', 'off line-3']);
      expect(d.players.length, 'the same player, which Safari has already let play').toBe(1);
      const tunes = played.filter((x) => !x.startsWith('sounds/'));
      for (let i = 1; i < tunes.length; i++) expect(tunes[i]).not.toBe(tunes[i - 1]);
    } finally { done(); }
  });
  it('goes on with the music when the radio has nothing to say, can’t load, or a show takes the sound', async () => {
    clock();
    try {
      const d = desk({ missing: ['sounds/lost.mp3'] }), said: string[] = [];
      let next: string | null = null;
      const music = officeMusic(() => null, () => {}, () => (next ? { url: `sounds/${next}.mp3`, start: () => { said.push('on'); }, end: () => { said.push('off'); } } : null))!;
      d.press();
      await d.settle();
      const player = d.players[0]!, on = async () => { player.finish(); await d.settle(); for (let i = 0; i < 3; i++) { vi.advanceTimersByTime(1600); await d.settle(); } };
      await on(); await on();
      expect(d.asked.every((x) => x.startsWith('/music/'))).toBe(true);
      expect(player.plays).toBe(3);
      next = 'lost';
      await on();
      expect(d.asked.at(-2)).toBe('sounds/lost.mp3');
      expect(d.asked.at(-1)).toMatch(/^\/music\//);
      expect([player.plays, said]).toEqual([4, []]);
      next = 'line';
      await on(); await on(); await on();
      expect(said).toEqual(['on']);
      // A show takes the radio off with the music. The words go with it, and a tune comes back.
      music.hold(true);
      vi.advanceTimersByTime(2100);
      expect(said).toEqual(['on', 'off']);
      next = null;
      music.hold(false);
      await d.settle();
      vi.advanceTimersByTime(1600);
      await d.settle();
      expect(d.asked.at(-1)).toMatch(/^\/music\//);
    } finally { done(); }
  });
  it('steps back while the station speaks, and comes up again', async () => {
    clock();
    try {
      const d = desk();
      const music = officeMusic(() => null)!;
      music.under(500);
      d.press();
      await d.settle();
      const player = d.players[0]!;
      expect(player.volume).toBe(.4);
      music.under(3000);
      expect(player.volume).toBeCloseTo(.1);
      vi.advanceTimersByTime(3100);
      expect(player.volume).toBe(.4);
      // A show's fade isn't undone by it.
      music.under(3000);
      music.hold(true);
      vi.advanceTimersByTime(3100);
      expect(player.paused).toBe(true);
    } finally { done(); }
  });
  it('fades for a show over two seconds, and keeps its place while the page is hidden', async () => {
    clock();
    try {
      const d = desk();
      const music = officeMusic(() => null)!;
      d.press();
      await d.settle();
      const player = d.players[0]!;
      expect(player.volume).toBe(.4);
      player.currentTime = 30;
      d.hide(true);
      expect(player.paused).toBe(true);
      d.hide(false);
      await d.settle();
      expect([player.paused, player.currentTime, d.asked.length]).toEqual([false, 30, 1]);
      music.hold(true);
      vi.advanceTimersByTime(1000);
      expect(player.volume).toBeGreaterThan(.1);
      expect(player.volume).toBeLessThan(.3);
      expect(player.paused).toBe(false);
      vi.advanceTimersByTime(1100);
      expect(player.paused).toBe(true);
      music.hold(false);
      await d.settle();
      expect([player.paused, player.volume, d.asked.length]).toEqual([false, .4, 2]);
    } finally { done(); }
  });
  it('sets the level through the mixer where the browser fixes the player at full volume, as an iPhone does', async () => {
    try {
      const d = desk({ volumeFixed: true });
      const gain = { value: 1 }, wired: unknown[] = [];
      const ctx = { destination: 'out', createGain: () => ({ gain, connect: (x: unknown) => wired.push(x) }), createMediaElementSource: (x: unknown) => { wired.push(x); return { connect() {} }; } };
      const music = officeMusic(() => ctx as unknown as AudioContext)!;
      d.press();
      await d.settle();
      expect(wired).toContain(d.players[0]);
      expect(wired).toContain('out');
      expect(gain.value).toBe(.4);
      music.adjust(7);
      expect(gain.value).toBe(.7);
    } finally { done(); }
  });
  it('leaves the career byte for byte the same through the first year', async () => {
    const c = loadPinnedConstants();
    const start = () => PROMOTION.start(301, c, undefined, { ...NEW_GAME, career: [], tvOffers: true, economy: openingEconomy(PROMOTION.id, false) ?? undefined,
      style: { featureStyle: 'balanced', rosterStyle: 'mixed' }, premises: true, presence: true, townMemory: true, styleFit: true, settledMemory: true }).world;
    // Drive the real switch, line-up, fetch, storage and show transitions. The stand-in
    // player counts starts. The browser checks below the unit suite cover real decoding.
    const d = desk();
    const played = () => d.players[0]?.plays ?? 0;
    try {
      const music = officeMusic(() => null)!;
      const play = async (on: boolean) => {
        music.set(on);
        await d.settle();
        let world = start();
        const log: string[] = [];
        for (let i = 0; i < 52; i++) {
          const out = tick(world, { constants: c, hooks: DEFAULT_HOOKS });
          world = out.world;
          log.push(JSON.stringify(out.events));
          if (out.summary.nights.some(n => n.day === 'Sat')) {
            music.hold(true);
            music.hold(false);
            await d.settle();
          }
        }
        expect(world.week).toBe(52);
        return JSON.stringify([world, log]);
      };
      const off = await play(false);
      expect(played()).toBe(0);
      const on = await play(true);
      expect(played()).toBeGreaterThan(1);
      expect(on === off).toBe(true);
    } finally { done(); }
  }, 90000);
});
