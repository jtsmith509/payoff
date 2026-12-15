/// <reference lib="dom" />
/**
 * The match show's player (the match-show plan, Task 5): a `<dialog>` that walks `showTimeline` over the results. It
 * draws each frame's painting on one 720 x 432 canvas, flashes the burst and plays the frame's sound at its hit, ends a
 * bout on its result line, and ends the whole show on its own or when skipped. It never waits on anything unbounded: a
 * frame whose images are not loaded is skipped, the mixer's `ready` is only listened to, and a first bout with nothing
 * drawable by `FIRST_WAIT_MS` ends the show. Elements are built through `root.ownerDocument`, so a minimal fake works.
 */
import type { FlashPlan } from './flash-plan';
import { drawPainting } from './finish-draw';
import { FINISH_MS, FIRST_WAIT_MS, GAP_MS, HIT_MS, OPEN_MS, RESULT_MS, showTimeline, type Beat, type ShowPlan } from './show-plan';
import type { Mixer } from './show-sound';

export interface PlayOpts {
  plan: ShowPlan; nightLine: string;
  frame: (bout: number, frame: number) => FlashPlan;
  finish: ((ctx: CanvasRenderingContext2D, which: 'moment' | 'result') => boolean) | null;
  images: (files: readonly string[]) => Map<string, CanvasImageSource> | null;
  mixer: Mixer; bed: string | null; soundOn: boolean; onSound: (on: boolean) => void;
  onEnd: (r: { skipped: boolean; finishShown: boolean }) => void;
  /** The fighter's display name for an id; the id itself when absent. */
  name?: (id: string) => string;
  now?: () => number; schedule?: (fn: () => void, ms: number) => unknown; cancel?: (h: unknown) => void;
}

const POLL_MS = 100;
const DEFAULT_HIT = 0.25;

export function playShow(root: HTMLElement, o: PlayOpts): { next(): void; skip(): void } {
  const doc = root.ownerDocument;
  const now = o.now ?? (() => Date.now());
  const schedule = o.schedule ?? ((fn, ms) => setTimeout(fn, ms));
  const cancel = o.cancel ?? ((hd) => clearTimeout(hd as ReturnType<typeof setTimeout>));
  const nameOf = o.name ?? ((x: string) => x);
  const total = o.plan.bouts.length;

  const el = <K extends keyof HTMLElementTagNameMap>(tag: K, attrs: Record<string, string> = {}, text?: string): HTMLElementTagNameMap[K] => {
    const e = doc.createElement(tag);
    for (const [k, v] of Object.entries(attrs)) e.setAttribute(k, v);
    if (text !== undefined) e.textContent = text;
    return e;
  };

  const dlg = el('dialog', { id: 'match-show', class: 'match-show', 'aria-label': 'The big night played out' });
  const night = el('p', { id: 'ms-night', class: 'ms-night' }, o.nightLine);
  const boutLine = el('p', { id: 'ms-bout', class: 'ms-bout' });
  const canvas = el('canvas', { id: 'ms-canvas', class: 'ms-canvas' });
  canvas.width = 720; canvas.height = 432;
  const result = el('p', { id: 'ms-result', class: 'ms-result' });
  const live = el('p', { id: 'ms-live', class: 'ms-live', 'aria-live': 'polite' });
  const next = el('button', { id: 'ms-next', type: 'button', class: 'primary' }, 'Next bout');
  const skipBtn = el('button', { id: 'ms-skip', type: 'button' }, 'Show results now');
  let sound = o.soundOn;
  const soundBtn = el('button', { id: 'ms-sound', type: 'button', class: 'link', 'aria-pressed': String(sound) }, `Sound: ${sound ? 'on' : 'off'}`);
  const bar = el('div', { class: 'ms-bar' });
  bar.append(next, skipBtn, soundBtn);
  dlg.append(night, boutLine, canvas, result, bar, live);
  root.append(dlg);

  const ctx = canvas.getContext('2d') as CanvasRenderingContext2D | null;
  const beats: Beat[] = showTimeline(o.plan, FINISH_MS);
  let timers: unknown[] = [];
  let ended = false;
  let pos = 0;
  let finishShown = false;
  const openedAt = now();

  const later = (fn: () => void, ms: number): void => { timers.push(schedule(fn, ms)); };
  const clearTimers = (): void => { timers.forEach((t) => cancel(t)); timers = []; };

  const end = (skipped: boolean): void => {
    if (ended) return;
    ended = true;
    clearTimers();
    canvas.removeAttribute('data-hit');
    o.mixer.bed(null);
    if (skipped) o.mixer.stop();
    try { dlg.close(); } catch { /* already closed */ }
    dlg.remove();
    o.onEnd({ skipped, finishShown });
  };

  /** What `frame` needs to be drawn right now, or null. */
  const drawable = (bout: number, frame: number): { fp: Extract<FlashPlan, { ok: true }>; images: Map<string, CanvasImageSource> } | null => {
    try {
      const fp = o.frame(bout, frame);
      if (!fp.ok) return null;
      const images = o.images([...fp.files, ...fp.heads]);
      return images ? { fp, images } : null;
    } catch { return null; }
  };

  const paper = (): void => { ctx?.clearRect(0, 0, 720, 432); };

  const drawFrame = (bout: number, frame: number): number => {
    const f = o.plan.bouts[bout]!.frames[frame]!;
    const d = ctx ? drawable(bout, frame) : null;
    if (!d || !ctx) return 0;
    try { paper(); drawPainting(ctx, d.fp.plan, d.images, { react: 1 }); } catch { return 0; }
    const at = Math.max(0, Math.min(1, d.fp.hit ?? DEFAULT_HIT)) * f.ms;
    later(() => {
      const burst = d.fp.burst;
      if (burst) { try { drawPainting(ctx, { id: d.fp.plan.id, steps: [{ op: 'layer', layer: burst }] }, d.images, { react: 1 }); } catch { /* the flash is only a flourish */ } }
      if (f.sound) o.mixer.play(f.sound);
      canvas.setAttribute('data-hit', '');
      later(() => canvas.removeAttribute('data-hit'), HIT_MS);
    }, at);
    return f.ms;
  };

  const tryFinish = (fin: NonNullable<PlayOpts['finish']>, c: CanvasRenderingContext2D, which: 'moment' | 'result'): boolean => {
    try { return fin(c, which); } catch { return false; }
  };

  const run = (i: number): void => {
    if (ended) return;
    pos = i;
    const b = beats[i];
    if (!b) { end(false); return; }
    const go = (ms: number): void => { if (ms <= 0) run(i + 1); else later(() => run(i + 1), ms); };
    switch (b.kind) {
      case 'open': go(OPEN_MS); return;
      case 'bout': {
        const bt = o.plan.bouts[b.bout]!;
        const [x, y] = [nameOf(bt.ids[0]), nameOf(bt.ids[1])];
        boutLine.textContent = `${bt.title} · ${x} vs. ${y}`;
        result.textContent = '';
        live.textContent = `Bout ${b.bout + 1} of ${total}, ${x} against ${y}`;
        canvas.removeAttribute('data-hit');
        paper();
        if (b.bout === 0) {
          // the first bout has until FIRST_WAIT_MS after the open to show anything at all
          const anyNow = () => bt.frames.some((_, f) => drawable(0, f) !== null);
          const wait = (): void => {
            if (ended) return;
            if (anyNow()) { run(i + 1); return; }
            const left = openedAt + FIRST_WAIT_MS - now();
            if (left <= 0) { end(false); return; }
            later(wait, Math.min(POLL_MS, left));
          };
          wait();
          return;
        }
        go(GAP_MS);
        return;
      }
      case 'frame': go(drawFrame(b.bout, b.frame)); return;
      case 'finish': {
        const fin = o.finish;
        paper();
        if (!ctx || !fin || !tryFinish(fin, ctx, 'moment')) { go(0); return; }
        later(() => {
          if (ended) return;
          const shown = tryFinish(fin, ctx, 'result');
          if (shown) { finishShown = true; o.mixer.play('bell-finish'); o.mixer.play('pop'); }
        }, FINISH_MS / 2);
        go(FINISH_MS);
        return;
      }
      case 'result': {
        const bt = o.plan.bouts[b.bout]!;
        result.textContent = bt.result;
        live.textContent = bt.result;
        go(RESULT_MS);
        return;
      }
      case 'end': end(false); return;
    }
  };

  /**
   * Next bout mid-bout ends it on its closing picture, quietly: the finish's result when it has one that draws, else its
   * last frame that draws, so the result line never sits under a picture from the middle of the bout (playtest 0.67.0).
   */
  const closing = (bout: number): void => {
    if (!ctx) return;
    const bt = o.plan.bouts[bout]!;
    if (bt.finish && o.finish && tryFinish(o.finish, ctx, 'result')) { finishShown = true; return; }
    for (let f = bt.frames.length - 1; f >= 0; f--) {
      const d = drawable(bout, f);
      if (!d) continue;
      try { paper(); drawPainting(ctx, d.fp.plan, d.images, { react: 1 }); return; } catch { /* try the frame before */ }
    }
  };

  const advance = (): void => {
    if (ended) return;
    const cur = beats[pos];
    if (!cur) return;
    let target: number;
    if (cur.kind === 'result') target = pos + 1;
    else if (cur.kind === 'open') target = pos + 1;
    else if (cur.kind === 'end') return;
    else target = beats.findIndex((x) => x.kind === 'result' && x.bout === cur.bout);
    if (target < 0) return;
    clearTimers();
    canvas.removeAttribute('data-hit');
    if (cur.kind === 'bout' || cur.kind === 'frame' || cur.kind === 'finish') closing(cur.bout);
    run(target);
  };

  const skip = (): void => end(true);

  next.addEventListener('click', advance);
  skipBtn.addEventListener('click', skip);
  canvas.addEventListener('click', advance);
  soundBtn.addEventListener('click', () => {
    sound = !sound;
    o.mixer.mute(!sound);
    soundBtn.setAttribute('aria-pressed', String(sound));
    soundBtn.textContent = `Sound: ${sound ? 'on' : 'off'}`;
    o.onSound(sound);
  });
  dlg.addEventListener('keydown', (e) => {
    const k = (e as KeyboardEvent).key;
    const onButton = ((e.target as HTMLElement | null)?.tagName ?? '').toLowerCase() === 'button';
    if (k === 'Escape') { e.preventDefault(); skip(); } else if (k === 'ArrowRight' || (k === ' ' && !onButton)) { e.preventDefault(); advance(); }
  });
  // the dialog's own Escape arrives as `cancel`; it ends the show the same way
  dlg.addEventListener('cancel', (e) => { e.preventDefault(); skip(); });

  o.mixer.mute(!o.soundOn);
  if (typeof dlg.showModal === 'function') dlg.showModal(); else dlg.setAttribute('open', '');
  next.focus();

  // start the bed now (a no-op until its sound decodes), and again once the mixer says it is ready; `ready` is only
  // listened to, so a fetch that hangs leaves the show silent but running
  if (o.bed) o.mixer.bed(o.bed);
  // the bed loads on its own, so a one-shot that hangs never keeps the house silent
  if (o.bed) void o.mixer.ready([o.bed]).then(() => { if (!ended && o.bed) o.mixer.bed(o.bed); }, () => {});
  const ids = new Set<string>(['bell-finish', 'pop']);
  o.plan.bouts.forEach((bt) => bt.frames.forEach((f) => { if (f.sound) ids.add(f.sound); }));
  void o.mixer.ready([...ids]).catch(() => {});

  run(0);
  return { next: advance, skip };
}
