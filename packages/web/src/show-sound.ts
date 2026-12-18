/// <reference lib="dom" />
/**
 * The match show's sound (the match-show plan, Task 4): the setting, the folder the mp3s ship in, and a small Web Audio
 * mixer. The mixer never throws: no AudioContext, a failed fetch or a failed decode leaves that sound silent.
 */
import { flashBase } from './flash-index';

/** The one sound setting, kept in this browser like `payoff-motion`: `'on'` (the default) or `'off'`. */
export const SOUND_KEY = 'payoff-sound';
export function soundOn(store: Pick<Storage, 'getItem'> | null = typeof localStorage === 'undefined' ? null : localStorage): boolean {
  try { return store?.getItem(SOUND_KEY) !== 'off'; } catch { return true; }
}
export function setSound(on: boolean, store: Pick<Storage, 'setItem'> | null = typeof localStorage === 'undefined' ? null : localStorage): void {
  try { store?.setItem(SOUND_KEY, on ? 'on' : 'off'); } catch { /* this session only */ }
}

/** The single switch for both the match show and the desk. */
export const SOUND_SETTING_TEXT = 'Sound';

/** A desk sound once a week's file, per game (Small fixes 224): true the first time this run and week are seen. */
export function firstForWeek(seen: Set<string>, run: string, week: number): boolean {
  const key = `${run}\u0000${week}`;
  if (seen.has(key)) return false;
  seen.add(key);
  return true;
}

/** The folder, by the flashes' rule: the site root on payoffwrestling.com and for a pinned `/b/<build>/` page, beside the page elsewhere. */
export function soundBase(loc: { hostname: string; pathname?: string }): string {
  return flashBase(loc).replace(/flashes\/$/, 'sounds/');
}

export interface Mixer {
  /** Changes each time the current scene is silenced, even if sound comes straight back on. */
  readonly generation?: number;
  ready(ids: readonly string[]): Promise<void>;
  /** A one-shot at the shots' level times gain. Fade an overlong tail by the next bout. */
  play(id: string, gain?: number, limitMs?: number): void;
  bed(id: string | null): void;
  mute(on: boolean): void;
  stop(): void;
}

const BED_GAIN = 0.25, FADE_S = 0.5;
export const SHOW_GAIN = 0.63; // room for the referee, the ring and the house together

/** The browser checks' hook: when the page's `__soundLog` is an array, every `play` records its id and gain there first. */
function logSound(id: string, gain: number): void {
  try {
    const log = (globalThis as { __soundLog?: unknown }).__soundLog;
    if (Array.isArray(log)) log.push({ id, gain });
  } catch { /* never in the way */ }
}
const SILENT: Mixer = { ready: async () => {}, play(id, gain = 1) { logSound(id, gain); }, bed() {}, mute() {}, stop() {} };

/** A mixer over `${base}${id}.mp3`; a null context gives a silent one. */
export function makeMixer(base: string, ctx: AudioContext | null): Mixer {
  if (!ctx) return SILENT;
  const audio = ctx;
  const buffers = new Map<string, AudioBuffer>();
  const loading = new Map<string, Promise<void>>();
  let muted = false;
  let generation = 0;
  const active = new Set<AudioBufferSourceNode>();
  function start(src: AudioBufferSourceNode) {
    src.onended = () => { active.delete(src); };
    src.start();
    active.add(src);
  }
  function stop() {
    generation++;
    for (const src of active) {
      try { src.stop(); } catch { /* already finished */ }
    }
    active.clear();
    bedNow = null;
  }
  let shots: GainNode | null = null, bedOut: GainNode | null = null;
  let bedNow: { id: string; src: AudioBufferSourceNode; gain: GainNode } | null = null;
  try {
    shots = audio.createGain();
    shots.gain.value = SHOW_GAIN;
    shots.connect(audio.destination);
  } catch { shots = null; }
  try { bedOut = audio.createGain(); bedOut.connect(audio.destination); } catch { bedOut = null; }

  function load(id: string): Promise<void> {
    let p = loading.get(id);
    if (!p) {
      p = (async () => {
        try {
          const res = await fetch(`${base}${id}.mp3`);
          if (!res.ok) return;
          buffers.set(id, await audio.decodeAudioData(await res.arrayBuffer()));
        } catch { /* that sound stays silent */ }
      })();
      loading.set(id, p);
    }
    return p;
  }
  function resume(): void { try { if (audio.state === 'suspended') void audio.resume().catch(() => {}); } catch { /* silent */ } }
  function fadeOut(b: NonNullable<typeof bedNow>): void {
    try {
      const t = audio.currentTime;
      b.gain.gain.cancelScheduledValues(t);
      b.gain.gain.setValueAtTime(b.gain.gain.value, t);
      b.gain.gain.linearRampToValueAtTime(0, t + FADE_S);
      b.src.stop(t + FADE_S);
    } catch { /* silent */ }
  }

  return {
    get generation() { return generation; },
    async ready(ids) { try { await Promise.all(ids.map(load)); } catch { /* silent */ } },
    play(id, gain = 1, limitMs) {
      logSound(id, gain);
      try {
        const buf = buffers.get(id);
        if (!buf || !shots || muted) return;
        resume();
        const src = audio.createBufferSource();
        src.buffer = buf;
        const until = limitMs !== undefined && buf.duration * 1000 > limitMs ? audio.currentTime + limitMs / 1000 : null;
        if (id === 'turnstile' || id === 'wire-desk') src.connect(audio.destination);
        else if (gain !== 1 || until !== null) {
          const level = audio.createGain();
          level.gain.value = gain;
          if (until !== null) {
            level.gain.setValueAtTime(gain, Math.max(audio.currentTime, until - .28));
            level.gain.linearRampToValueAtTime(0, until);
          }
          level.connect(shots);
          src.connect(level);
        } else src.connect(shots);
        start(src);
        if (until !== null) src.stop(until);
      } catch { /* silent */ }
    },
    bed(id) {
      try {
        if (bedNow && bedNow.id === id) return;
        if (bedNow) { fadeOut(bedNow); bedNow = null; }
        const buf = id ? buffers.get(id) : undefined;
        if (!id || !buf || !bedOut || muted) return;
        resume();
        const gain = audio.createGain();
        gain.gain.value = BED_GAIN * SHOW_GAIN;
        gain.connect(bedOut);
        const src = audio.createBufferSource();
        src.buffer = buf;
        src.loop = true;
        src.connect(gain);
        start(src);
        bedNow = { id, src, gain };
      } catch { /* silent */ }
    },
    mute(on) {
      muted = on;
      if (on) stop();
    },
    stop,
  };
}

/**
 * One of the desk's own sounds on the show's mixer (the Regulars): loads it, then plays it. The caller has checked the
 * Sound switch, so a mixer a muted show left muted is unmuted first. Never throws.
 */
export async function playDesk(m: Mixer, id: string): Promise<void> {
  try {
    m.mute(false);
    const generation = m.generation;
    await m.ready([id]);
    if (generation === m.generation) m.play(id);
  } catch { /* silent */ }
}
