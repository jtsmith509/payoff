/**
 * The opening sequence on the page (BACKLOG 113, `docs/superpowers/specs/2026-12-21-opening-sequence-design.md`): an
 * overlay on `document.body`, outside the app root so `render()` never touches it, over a title made inert underneath.
 * Your ticket on the packed title painting ("Press any key" is on the stub, which tears off), then the montage (`intro.ts`), then the real title. It never waits: a
 * painting that hasn't arrived holds the one before. The first sound can join its beat as soon as it decodes.
 */
import { INTRO_BEATS, introInput, introMoveFor, introStart, pressLabel, shownAt, SKIP_GUARD_MS, type IntroIndex } from './intro';
import { ticketMain, ticketStub } from './logo';
import { preloadSounds, soundBase, type Mixer } from './show-sound';

export interface IntroOptions {
  /** The packed title painting, a data URL: the press screen and the hall. */
  painting: string;
  /** Read once the page has parsed: the index is embedded after the page's script. */
  index: () => IntroIndex | null;
  /** The folder the indexed paintings are served from. */
  base: string;
  mixer: () => Mixer;
  soundOn: () => boolean;
  motion: () => boolean;
  touch: boolean;
  /** What the overlay covers: inert until the opening ends. */
  titleRoot: HTMLElement;
  onDone: () => void;
}

const SOUNDS = [...new Set([...INTRO_BEATS.flatMap((b) => b.sounds), 'bell-finish'])];
const LEAVE_MS = 300;
const ROAR_FADE_MS = 600;
/** The stub comes off and falls (page.html, `tk-tear`) over the first beat, which has already begun underneath. */
const TEAR_MS = 900;

function el<K extends keyof HTMLElementTagNameMap>(tag: K, attrs: Record<string, string>, ...kids: (Node | string)[]): HTMLElementTagNameMap[K] {
  const node = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) node.setAttribute(k, v);
  node.append(...kids);
  return node;
}

export function mountIntro(o: IntroOptions): void {
  const motion = o.motion();
  const press = el('button', { type: 'button', id: 'intro-press', 'aria-label': 'Press any key to start' },
    el('span', { class: 'tk', 'aria-hidden': 'true' }));
  const ticket = press.firstElementChild as HTMLElement;
  ticket.innerHTML = `${ticketMain()}<span class="tk-stub">${ticketStub()}<span class="intro-line">${pressLabel(o.touch)}</span></span>`;
  press.style.setProperty('--intro-art', `url("${o.painting}")`);
  const stage = el('div', { class: 'intro-stage', 'aria-hidden': 'true' });
  const skip = el('button', { type: 'button', id: 'intro-skip', 'aria-label': 'Skip opening' }, o.touch ? 'Tap · skip' : 'Any key · skip');
  skip.hidden = true;
  const live = el('p', { class: 'visually-hidden', 'aria-live': 'polite' });
  const root = el('div', { id: 'intro-overlay', role: 'dialog', 'aria-modal': 'true', 'aria-label': 'Opening', tabindex: '-1', 'data-phase': 'press', 'data-motion': motion ? 'on' : 'off' },
    stage, press, skip, live);
  document.body.append(root);
  o.titleRoot.inert = true;
  press.focus();

  // The paintings and sounds start arriving now; nothing waits for them.
  const ready = new Set<string>(), urls = new Map<string, string>();
  const preload = (): void => {
    const index = o.index();
    for (const beat of INTRO_BEATS) {
      const file = beat.file === null ? undefined : index?.files[beat.id];
      if (!file) continue;
      const url = o.base + file;
      urls.set(beat.id, url);
      try {
        const img = new Image();
        img.src = url;
        img.decode().then(() => { ready.add(beat.id); }, () => { /* that beat holds the one before */ });
      } catch { /* no images */ }
    }
  };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', preload, { once: true });
  else preload();
  const files = o.soundOn() ? preloadSounds(soundBase(location), SOUNDS) : undefined;
  let mixer: Mixer | null = null;

  let phase: 'press' | 'playing' | 'done' = 'press';
  let t0 = 0, start = 0, shown: string | null = null;
  const timers: ReturnType<typeof setTimeout>[] = [];
  const readyAt = new Map<number, boolean>();

  function showBeat(i: number): void {
    const beat = INTRO_BEATS[i];
    if (!beat || phase !== 'playing') return;
    readyAt.set(i, beat.file === null || ready.has(beat.id));
    const id = shownAt(i, readyAt, start);
    const art = id ? INTRO_BEATS.find((b) => b.id === id) : undefined;
    if (art && id !== shown) {
      shown = id;
      const move = introMoveFor(beat, motion);
      // The shot before stays underneath, for the cross-fade; anything older goes.
      const last = [...stage.querySelectorAll('img')].pop();
      for (const child of [...stage.children]) if (child !== last) child.remove();
      const img = el('img', { class: `intro-shot ${move}`, alt: '', 'data-beat': art.id, src: art.file === null ? o.painting : urls.get(art.id) ?? '' });
      if (art.pos) img.style.objectPosition = art.pos;
      if (art.phonePos) img.style.setProperty('--phone-pos', art.phonePos);
      img.style.setProperty('--hold', `${beat.holdMs}ms`);
      stage.append(img);
      if (move === 'lights') stage.append(el('div', { class: 'intro-dark lights' }));
      if (move === 'crossfade') requestAnimationFrame(() => requestAnimationFrame(() => img.classList.add('in')));
    }
    const m = mixer;
    if (!m) return;
    const play = (): void => {
      if (o.soundOn()) for (const id of beat.sounds) m.play(id);
    };
    if (i === start) {
      // Decoding starts with the gesture. Let just this beat's sound catch up, never past a skip or the next cut.
      void m.ready(beat.sounds).then(() => {
        if (phase === 'playing' && performance.now() - t0 < beat.holdMs) play();
      });
    } else play();
  }

  function begin(): void {
    phase = 'playing';
    t0 = performance.now();
    root.dataset.phase = 'playing';
    if (motion) {
      press.classList.add('torn');
      press.setAttribute('aria-hidden', 'true');
      press.tabIndex = -1;
      timers.push(setTimeout(() => { press.hidden = true; }, TEAR_MS));
    } else press.hidden = true;
    skip.hidden = false;
    skip.focus();
    live.textContent = o.touch ? 'Opening. Tap to skip.' : 'Opening. Press any key to skip.';
    if (o.soundOn()) {
      try { mixer = o.mixer(); } catch { /* play silently */ }
      void mixer?.ready(SOUNDS, files);
    }
    start = introStart(ready);
    let at = 0;
    for (let i = start; i < INTRO_BEATS.length; i++) {
      if (i === start) showBeat(i);
      else { const n = i; timers.push(setTimeout(() => showBeat(n), at)); }
      at += INTRO_BEATS[i]!.holdMs;
    }
    timers.push(setTimeout(() => finish(true), at));
  }

  function finish(full: boolean): void {
    if (phase === 'done') return;
    phase = 'done';
    root.dataset.phase = 'done';
    for (const t of timers) clearTimeout(t);
    timers.length = 0;
    if (mixer) {
      if (full && o.soundOn()) {
        mixer.stop(ROAR_FADE_MS);
        mixer.play('bell-finish');
      } else mixer.stop();
    }
    // A double press or tap to skip is one gesture: its second half lands on nothing (`onKey` takes keys while done).
    const swallow = (e: Event): void => { e.preventDefault(); e.stopPropagation(); };
    document.addEventListener('click', swallow, true);
    setTimeout(() => {
      document.removeEventListener('keydown', onKey, true);
      document.removeEventListener('click', swallow, true);
    }, SKIP_GUARD_MS);
    document.removeEventListener('visibilitychange', onHidden);
    // The key that skipped lets go on the title: its release mustn't press the button that now has focus.
    setTimeout(() => document.removeEventListener('keyup', onKeyUp, true), 1000);
    o.titleRoot.inert = false;
    o.titleRoot.querySelector<HTMLElement>('nav.menu button')?.focus();
    if (motion) {
      root.classList.add('leaving');
      setTimeout(() => root.remove(), LEAVE_MS);
    } else root.remove();
    o.onDone();
  }

  /** Whether the opening takes this key at all: not a shortcut, a modifier alone, or Tab. */
  const owns = (e: KeyboardEvent): boolean => introInput({ phase: 'press', sinceStartMs: 0, key: e.key, chord: e.ctrlKey || e.metaKey || e.altKey }) !== 'ignore';
  function onKey(e: KeyboardEvent): void {
    if (!owns(e)) return;
    e.preventDefault();
    e.stopPropagation();
    const act = introInput({ phase, sinceStartMs: performance.now() - t0, key: e.key, repeat: e.repeat });
    if (act === 'start') begin();
    else if (act === 'skip') finish(false);
  }
  function onKeyUp(e: KeyboardEvent): void {
    if (!owns(e)) return;
    e.preventDefault(); // a button's Space presses on release
    e.stopPropagation();
    if (phase === 'done') document.removeEventListener('keyup', onKeyUp, true);
  }
  function onHidden(): void {
    if (document.hidden && phase === 'playing') finish(false);
  }
  document.addEventListener('keydown', onKey, true);
  document.addEventListener('keyup', onKeyUp, true);
  document.addEventListener('visibilitychange', onHidden);
  root.addEventListener('click', (e) => {
    const act = introInput({ phase, sinceStartMs: performance.now() - t0 });
    if (act === 'ignore') return;
    e.preventDefault();
    if (act === 'start') begin();
    else finish(false);
  });
}
