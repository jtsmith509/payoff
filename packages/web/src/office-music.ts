/// <reference lib="dom" />
import { browserSwitch } from './browser-switch';

// On for a new player, and one press turns it off (D244).
const DEFAULT_ON = true;
/** The silence between two tunes. */
const BREATH = 3000;
const ROUND = 'payoff-music-round', VOLUME = 'payoff-music-volume', TOLD = 'payoff-music-told';
export interface Round { order: string[]; index: number }

/** Independent of the territory. Keep the two halves apart across the boundary,
 * then each name has at least floor(n / 2) other names before it returns. */
export function nextTrack(files: readonly string[], last?: Round, draw = Math.random): Round {
  const n = files.length;
  const valid = last && Array.isArray(last.order) && last.order.length === n && new Set(last.order).size === n
    && last.order.every(x => files.includes(x)) && Number.isInteger(last.index) && last.index >= 0 && last.index < n;
  if (valid && last.index + 1 < n) return { order: last.order, index: last.index + 1 };
  const order = valid ? [...last.order] : [...files];
  const shuffle = (from: number, end: number) => {
    for (let i = end - 1; i > from; i--) {
      const j = from + Math.floor(draw() * (i - from + 1));
      [order[i], order[j]] = [order[j]!, order[i]!];
    }
  };
  if (!valid) shuffle(0, n);
  else {
    const split = Math.floor(n / 2);
    shuffle(0, split);
    shuffle(split, n);
    if (n > 2 && order.every((x, i) => x === last.order[i])) [order[n - 2], order[n - 1]] = [order[n - 1]!, order[n - 2]!];
  }
  return { order, index: 0 };
}

function read(key: string) {
  try { return JSON.parse(localStorage.getItem(key) ?? 'null'); } catch { return null; }
}
function write(key: string, value: unknown) {
  try { localStorage.setItem(key, JSON.stringify(value)); } catch { /* this tab only */ }
}

/** Only the hosted page carries the list. The tunes play through the browser's own audio player, which reads well ahead
 * and so keeps going while the page is busy drawing. One player serves every tune: once a press has started it, Safari
 * lets it go on to the next by itself. An iPhone fixes a player's volume, so there the page's mixer sets the level.
 * `first` runs once in a browser, as the first tune starts, unless the player has already used the switch. */
export function officeMusic(context: () => AudioContext | null, first: () => void = () => {}) {
  const files = document.querySelector<HTMLMetaElement>('meta[name="office-music"]')?.content.split(' ').filter(x => /^[a-z0-9-]+\.mp3$/.test(x));
  if (!files?.length || location.protocol === 'file:') return null;
  const library = files;
  const setting = browserSwitch('payoff-music', () => DEFAULT_ON);
  const saved = read(VOLUME);
  let volume = Number.isInteger(saved) && saved >= 0 && saved <= 10 ? Number(saved) : 4;
  let round: Round | undefined = read(ROUND) ?? undefined, pending: Round | undefined;
  function advance() {
    if (!pending) return;
    round = pending;
    write(ROUND, round);
    pending = undefined;
  }
  let audio: HTMLAudioElement | null = null, gain: GainNode | null = null;
  let loaded = false, url = '';
  let request: AbortController | undefined, timer = 0, fading = 0, failures = 0;
  let held = false, quiet = 0, pressed = false;
  let told = !!read(TOLD);
  const tell = () => { told = true; write(TOLD, true); };
  const level = () => volume / 10;
  const loud = (x: number) => { if (gain) gain.gain.value = x; else if (audio) audio.volume = x; };
  const eligible = () => pressed && !held && !document.hidden && setting.on();

  function unload() {
    clearInterval(fading);
    fading = 0;
    audio?.pause();
    loaded = false;
    quiet = 0;
  }

  /** Pause keeps the tune and its place. Otherwise the tune is over, at once or after a two-second fade. */
  function stop(fade: boolean, pause = false) {
    request?.abort();
    request = undefined;
    clearTimeout(timer);
    if (pause && !fading) audio?.pause();
    else if (fade && loaded && audio && !audio.paused) {
      clearInterval(fading);
      const from = Date.now();
      fading = window.setInterval(() => {
        const left = 1 - (Date.now() - from) / 2000;
        if (left > 0) loud(level() * left);
        else unload();
      }, 50);
    } else unload();
  }

  async function play() {
    if (!eligible() || !audio || request || (loaded && !audio.paused) || failures >= library.length) return;
    const controller = request = new AbortController();
    try {
      if (!loaded) {
        const next = pending ??= nextTrack(library, round);
        const response = await fetch('/music/' + next.order[next.index], { signal: controller.signal });
        if (!response.ok) throw Error();
        // Safari's player asks a server for part of a file, which ours doesn't serve. It reads a local copy happily.
        const tune = await response.blob();
        if (controller.signal.aborted) return;
        if (url) URL.revokeObjectURL(url);
        audio.src = url = URL.createObjectURL(tune);
        loaded = true;
      }
      if (!eligible()) return;
      const delay = quiet - Date.now();
      if (delay > 0) { clearTimeout(timer); timer = window.setTimeout(play, delay); return; }
      loud(level());
      await audio.play();
      if (controller.signal.aborted) return;
      advance();
      failures = 0;
      if (!told) { tell(); first(); }
    } catch (e) {
      // Not allowed yet: the tune stays loaded for the next press.
      if (controller.signal.aborted || (e as Error).name === 'NotAllowedError') return;
      advance();
      // A missing file skips that file, never the breath between tunes.
      const until = quiet;
      unload();
      quiet = until;
      if (++failures < library.length) timer = window.setTimeout(play, 0);
    } finally {
      if (request === controller) request = undefined;
    }
  }
  function player() {
    try {
      const session = (navigator as Navigator & { audioSession?: { type: string } }).audioSession;
      if (session) session.type = 'ambient';
    } catch { /* older browsers */ }
    const el = new Audio();
    el.addEventListener('ended', () => {
      loaded = false;
      quiet = Date.now() + BREATH;
      void play();
    });
    el.load();
    el.volume = .5;
    const ctx = el.volume === .5 ? null : context();
    if (ctx) {
      gain = ctx.createGain();
      gain.connect(ctx.destination);
      ctx.createMediaElementSource(el).connect(gain);
    }
    return el;
  }
  function wake() {
    pressed = true;
    if (!setting.on()) return;
    try {
      audio ??= player();
      if (gain) context();
      void play();
    } catch { /* no audio available */ }
  }
  for (const event of ['pointerdown', 'keydown', 'click']) document.addEventListener(event, wake, true);
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) stop(false, true);
    else if (eligible()) wake();
  });
  return {
    ...setting,
    set(on: boolean) {
      if (!told) tell();
      setting.set(on);
      failures = 0;
      if (on) wake();
      else stop(false);
    },
    volume: () => volume,
    adjust(n: number) {
      volume = n;
      write(VOLUME, n);
      if (!fading) loud(level());
    },
    hold(on: boolean) {
      held = on;
      if (on) stop(true);
      else {
        if (fading) unload();
        if (eligible()) void play();
      }
    },
  };
}
