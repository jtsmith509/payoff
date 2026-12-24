/// <reference lib="dom" />
import { browserSwitch } from './browser-switch';

// On for a new player, and one press turns it off (D244).
const DEFAULT_ON = true;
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

/** Only the hosted page carries the list. Share the unlocked context, never the show's gain.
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
  let audio: AudioContext | null = null, gain: GainNode | null = null;
  let source: AudioBufferSourceNode | undefined, buffer: AudioBuffer | undefined;
  let fading: AudioBufferSourceNode | undefined;
  let request: AbortController | undefined, timer = 0, failures = 0;
  let held = false, offset = 0, started = 0, quiet = 0, pressed = false;
  let told = !!read(TOLD);
  const tell = () => { told = true; write(TOLD, true); };
  const level = () => volume / 10;
  const eligible = () => pressed && !held && !document.hidden && setting.on();

  function stop(fade: boolean, pause = false) {
    fading?.stop();
    fading = undefined;
    request?.abort();
    request = undefined;
    clearTimeout(timer);
    if (source && gain && audio) {
      const now = audio.currentTime;
      if (pause) offset += now - started;
      source.onended = null;
      if (fade) {
        fading = source;
        gain.gain.setValueAtTime(gain.gain.value, now);
        gain.gain.linearRampToValueAtTime(0, now + 2);
      }
      source.stop(now + (fade ? 2 : 0));
      source = undefined;
      gain = null;
    }
    if (!pause) { buffer = undefined; quiet = offset = 0; }
  }

  async function play() {
    if (!eligible() || !audio || source || request || failures >= library.length) return;
    const ctx = audio;
    const controller = request = new AbortController();
    try {
      if (!buffer) {
        const next = pending ??= nextTrack(library, round);
        const response = await fetch('/music/' + next.order[next.index], { signal: controller.signal });
        if (!response.ok) throw Error();
        const decoded = await ctx.decodeAudioData(await response.arrayBuffer());
        if (controller.signal.aborted) return;
        buffer = decoded;
      }
      if (!eligible()) return;
      const delay = quiet - Date.now();
      if (delay > 0) { clearTimeout(timer); timer = window.setTimeout(play, delay); return; }
      gain = ctx.createGain();
      gain.gain.value = level();
      gain.connect(ctx.destination);
      source = ctx.createBufferSource();
      source.buffer = buffer;
      source.connect(gain);
      source.onended = () => {
        source = buffer = undefined;
        gain = null;
        offset = 0;
        quiet = Date.now() + 45000 + Math.random() * 30000;
        void play();
      };
      started = ctx.currentTime;
      source.start(0, offset);
      advance();
      failures = 0;
      if (!told) { tell(); first(); }
    } catch {
      if (controller.signal.aborted) return;
      advance();
      // A missing file during prefetch skips that file, never the rest between tracks.
      const until = quiet;
      stop(false);
      quiet = until;
      if (++failures < library.length) timer = window.setTimeout(play, 0);
    } finally {
      if (request === controller) request = undefined;
    }
  }
  function wake() {
    pressed = true;
    if (!setting.on()) return;
    try {
      if (!audio) {
        try {
          const session = (navigator as Navigator & { audioSession?: { type: string } }).audioSession;
          if (session) session.type = 'ambient';
        } catch { /* older browsers */ }
      }
      audio = context();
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
      if (gain) gain.gain.value = level();
    },
    hold(on: boolean) {
      held = on;
      if (on) stop(true);
      else {
        fading?.stop();
        fading = undefined;
        if (eligible()) void play();
      }
    },
  };
}
