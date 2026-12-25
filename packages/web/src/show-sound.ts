/// <reference lib="dom" />
/**
 * The match show's sound (the match-show plan, Task 4): the setting, the folder the mp3s ship in, and a small Web Audio
 * mixer. The mixer never throws: no AudioContext, a failed fetch or a failed decode leaves that sound silent.
 */
import { browserSwitch } from './browser-switch';
import { flashBase } from './flash-index';

/** The one sound setting, kept in this browser like `payoff-motion`: `'on'` (the default) or `'off'`. */
export const SOUND_KEY = 'payoff-sound';
export const sound = browserSwitch(SOUND_KEY, () => true);

/** The one switch for the match show, the desk and the station (I535): its name says so, with no second line under it. */
export const SOUND_SETTING_TEXT = 'Sound: shows, the desk and Channel 6';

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

async function soundBytes(base: string, id: string): Promise<ArrayBuffer | null> {
  try {
    const res = await fetch(`${base}${id}.mp3`);
    return res.ok ? await res.arrayBuffer() : null;
  } catch { return null; }
}

/** Fetch during the press screen, before a gesture permits Web Audio. The mixer decodes each file once. */
export function preloadSounds(base: string, ids: readonly string[]) {
  return new Map(ids.map(id => [id, soundBytes(base, id)]));
}

export interface Mixer {
  /** Changes each time the current scene is silenced, even if sound comes straight back on. */
  readonly generation?: number;
  ready(ids: readonly string[], files?: ReturnType<typeof preloadSounds>): Promise<void>;
  /** A one-shot at the shots' level times gain. Fade an overlong tail by the next bout. */
  play(id: string, gain?: number, limitMs?: number): void;
  bed(id: string | null): void;
  mute(on: boolean): void;
  /** Fade only the current sounds, or cut them immediately on a skip. The band plays on: only `band` or Sound off ends it. */
  stop(fadeMs?: number): void;
  /** How long these take one after another, in ms: 0 when any of them can't play now. */
  length(ids: readonly string[]): number;
  /** The announcer: one call. The house and the band drop under him for `underMs`. */
  say(id: string, underMs: number): void;
  /** The band: one piece, once. Null fades out what it's playing. */
  band(id: string | null, fadeMs?: number): void;
  /** What's left of the band's piece, in ms. */
  bandLeft(): number;
}

const BED_GAIN = 0.25, FADE_S = 0.5;
export const SHOW_GAIN = 0.63; // room for the referee, the ring and the house together
/** The announcer over the house, the band under its title, and the share of their level both keep while he speaks. */
const SAY_GAIN = 0.8, BAND_GAIN = 0.5, UNDER = 0.4;
/** Every file the announcer, the band and the crowd recordings add (backlog 170), as art/derive-show-sounds.ts cuts them. */
export const SHOW_SOUNDS = ['say-ladies', 'say-one-fall', 'say-falls', 'say-main', 'say-winner', 'say-dq', 'say-draw', 'say-new', 'say-still',
  'say-llt', 'say-cage', 'say-nodq', 'say-classic', 'say-title', 'say-port-quinlan', 'say-millbrook', 'say-fairview', 'say-cedar-falls', 'say-lone-pine',
  'band', 'classic', 'champion', 'cheer', 'boo', 'gasp', 'hall', 'roar'] as const;

/** The browser checks' hook: record only one-shots whose source actually started. */
function logSound(id: string, gain: number): void {
  try {
    const log = (globalThis as { __soundLog?: unknown }).__soundLog;
    if (Array.isArray(log)) log.push({ id, gain });
  } catch { /* never in the way */ }
}
const SILENT: Mixer = { ready: async () => {}, play() {}, bed() {}, mute() {}, stop() {}, length: () => 0, say() {}, band() {}, bandLeft: () => 0 };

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
  function output(level: number): GainNode | null {
    try {
      const node = audio.createGain();
      node.gain.value = level;
      node.connect(audio.destination);
      return node;
    } catch { return null; }
  }
  let shots = output(SHOW_GAIN), direct = output(1);
  let bedNow: { id: string; src: AudioBufferSourceNode; gain: GainNode } | null = null;
  let bandNow: { src: AudioBufferSourceNode; gain: GainNode; end: number } | null = null;
  /** Hold a level down for a while, then bring it back. */
  function under(node: GainNode | null | undefined, level: number, ms: number): void {
    if (!node) return;
    try {
      const t = audio.currentTime, back = t + ms / 1000;
      node.gain.cancelScheduledValues(t);
      node.gain.setValueAtTime(level, t);
      node.gain.linearRampToValueAtTime(level * UNDER, t + 0.15);
      node.gain.setValueAtTime(level * UNDER, back);
      node.gain.linearRampToValueAtTime(level, back + 0.15);
    } catch { /* it stays at its level */ }
  }
  function endBand(fadeMs: number): void {
    const b = bandNow;
    bandNow = null;
    if (!b) return;
    try {
      const t = audio.currentTime;
      if (fadeMs <= 0) { b.src.stop(); return; }
      b.gain.gain.cancelScheduledValues(t);
      b.gain.gain.setValueAtTime(b.gain.gain.value, t);
      b.gain.gain.linearRampToValueAtTime(0, t + fadeMs / 1000);
      b.src.stop(t + fadeMs / 1000);
    } catch { /* already finished */ }
  }
  function stop(fadeMs = 0) {
    generation++;
    const now = audio.currentTime, end = now + fadeMs / 1000;
    if (fadeMs > 0) {
      // Existing sources stay connected to the fading outputs. The bell gets fresh ones at full level.
      for (const node of [shots, direct]) {
        if (!node) continue;
        try {
          node.gain.setValueAtTime(node.gain.value, now);
          node.gain.linearRampToValueAtTime(0, end);
        } catch { /* the scheduled stop still silences it */ }
      }
      shots = output(SHOW_GAIN);
      direct = output(1);
    }
    for (const src of active) {
      try { if (fadeMs > 0) src.stop(end); else src.stop(); } catch { /* already finished */ }
    }
    if (!fadeMs) {
      active.clear();
      // A call cut short leaves nothing turned down behind it.
      try { shots?.gain.cancelScheduledValues(now); shots?.gain.setValueAtTime(SHOW_GAIN, now); } catch { /* it comes back on its own */ }
    }
    bedNow = null;
  }

  function load(id: string, file?: Promise<ArrayBuffer | null>): Promise<void> {
    let p = loading.get(id);
    if (!p) {
      p = (async () => {
        try {
          const bytes = await (file ?? soundBytes(base, id));
          if (bytes) buffers.set(id, await audio.decodeAudioData(bytes));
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
    async ready(ids, files) { try { await Promise.all(ids.map(id => load(id, files?.get(id)))); } catch { /* silent */ } },
    play(id, gain = 1, limitMs) {
      try {
        const buf = buffers.get(id);
        if (!buf || !shots || muted) return;
        resume();
        const src = audio.createBufferSource();
        src.buffer = buf;
        const until = limitMs !== undefined && buf.duration * 1000 > limitMs ? audio.currentTime + limitMs / 1000 : null;
        if (id === 'turnstile' || id === 'wire-desk') src.connect(direct ?? audio.destination);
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
        logSound(id, gain);
        if (until !== null) src.stop(until);
      } catch { /* silent */ }
    },
    bed(id) {
      try {
        if (bedNow && bedNow.id === id) return;
        if (bedNow) { fadeOut(bedNow); bedNow = null; }
        const buf = id ? buffers.get(id) : undefined;
        if (!id || !buf || !direct || muted) return;
        resume();
        const gain = audio.createGain();
        gain.gain.value = BED_GAIN * SHOW_GAIN;
        gain.connect(direct);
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
      if (on) { stop(); endBand(0); }
    },
    stop,
    length(ids) {
      if (muted) return 0;
      let ms = 0;
      for (const id of ids) {
        const buf = buffers.get(id);
        if (!buf) return 0;
        ms += buf.duration * 1000;
      }
      return Math.round(ms);
    },
    say(id, underMs) {
      try {
        const buf = buffers.get(id);
        if (!buf || muted) return;
        resume();
        under(shots, SHOW_GAIN, underMs);
        under(bandNow?.gain, BAND_GAIN, underMs);
        const level = audio.createGain();
        level.gain.value = SAY_GAIN;
        level.connect(audio.destination);
        const src = audio.createBufferSource();
        src.buffer = buf;
        src.connect(level);
        start(src);
        logSound(id, SAY_GAIN);
      } catch { /* silent */ }
    },
    band(id, fadeMs = 900) {
      try {
        endBand(fadeMs);
        const buf = id ? buffers.get(id) : undefined;
        if (!id || !buf || muted) return;
        resume();
        const gain = audio.createGain();
        gain.gain.value = BAND_GAIN;
        gain.connect(audio.destination);
        const src = audio.createBufferSource();
        src.buffer = buf;
        src.connect(gain);
        src.start();
        bandNow = { src, gain, end: audio.currentTime + buf.duration };
        logSound(id, BAND_GAIN);
      } catch { /* silent */ }
    },
    bandLeft() {
      return bandNow ? Math.max(0, Math.round((bandNow.end - audio.currentTime) * 1000)) : 0;
    },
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
