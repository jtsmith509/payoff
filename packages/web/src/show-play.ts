/// <reference lib="dom" />
/**
 * The match show's player (the match-show plan, Task 5): a `<dialog>` that walks `showTimeline` over the results. It
 * draws each frame's painting on one 720 x 432 canvas, plays the frame's sound at its hit, ends a
 * bout on its result line, and ends the whole show on its own or when skipped. It never waits on anything unbounded: a
 * frame whose images are not loaded is skipped, the mixer's `ready` is only listened to, and a first bout with nothing
 * drawable by `FIRST_WAIT_MS` ends the show. Elements are built through `root.ownerDocument`, so a minimal fake works.
 */
import { slipStanding } from './fall-slip';
import type { FlashPlan } from './flash-plan';
import { poseFiles } from './ringside-poses';
import { drawPainting, type ScheduleCel } from './finish-draw';
import type { MatchLine } from './report';
import { FINISH_MS, FIRST_WAIT_MS, GAP_MS, OPEN_MS, THIN_GAIN, resultMs, showTimeline, type Beat, type ShowBout, type ShowPlan, type SlipMark } from './show-plan';
import type { Mixer } from './show-sound';
import { RESPONSE_MS, soundTakes, type Opening } from './show-cues';

export interface PlayOpts {
  plan: ShowPlan; nightLine: string;
  speed?: 1 | 2; onSpeed?: (speed: 1 | 2) => void;
  waitingForInk?: () => boolean;
  frame: (bout: number, frame: number) => FlashPlan;
  finish: ((ctx: CanvasRenderingContext2D, which: 'moment' | 'result', later?: ScheduleCel) => boolean) | null;
  /** A clean undercard decision, painted in the result's own time. */
  decision?: (ctx: CanvasRenderingContext2D, index: number, later?: ScheduleCel) => boolean;
  images: (files: readonly string[]) => Map<string, CanvasImageSource> | null;
  /** Before the first bell (backlog 170): the band, the welcome, the night's title and its hall. With Sound off, only the picture, for a second. */
  opening?: Opening & { title: string; hall?: () => Element | null };
  /** The house under the main event, when it's louder than the rest of the night's. */
  mainBed?: string | null;
  mixer: Mixer; bed: string | null; soundOn: boolean; onSound: (on: boolean) => void;
  onEnd: (r: { skipped: boolean; finishShown: boolean }) => void;
  /** The fighter's display name for an id; the id itself when absent. */
  name?: (id: string) => string;
  /** The falls slip's heading: the promotion's name and the night's edition line (The Regulars). */
  slipHead?: { promotion: string; edition: string };
  /** The night's bouts, by `ShowBout.index`: the slip reads its names and its standing from them. No slip without them. */
  matches?: readonly MatchLine[];
  now?: () => number; schedule?: (fn: () => void, ms: number) => unknown; cancel?: (h: unknown) => void;
}

const POLL_MS = 100;
const DEFAULT_HIT = 0.25;
/** The opening's files have this long to arrive before the show goes on without them. */
const OPENING_WAIT_MS = 1500;
/** The announcer gives the verdict this long after the bell, over the end of the cheer. */
export const SAY_MS = 1000;
const BREATH_MS = 120;
/** A new champion holds the belt up this long, once the announcer is done, before the show moves on. */
export const CROWN_MS = 3600;

/** Fetched ahead when the card is locked, so the band is ready when the lights go down. */
export const openingFiles = (o: Opening): string[] => [o.music, ...o.says.map(s => s.id)];

export function playShow(root: HTMLElement, o: PlayOpts): { next(): void; skip(): void } {
  const doc = root.ownerDocument;
  const now = o.now ?? (() => Date.now());
  const schedule = o.schedule ?? ((fn, ms) => setTimeout(fn, ms));
  const cancel = o.cancel ?? ((hd) => clearTimeout(hd as ReturnType<typeof setTimeout>));
  const nameOf = o.name ?? ((x: string) => x);
  const total = o.plan.bouts.length;
  const takes = soundTakes(o.plan);

  const el = <K extends keyof HTMLElementTagNameMap>(tag: K, attrs: Record<string, string> = {}, text?: string): HTMLElementTagNameMap[K] => {
    const e = doc.createElement(tag);
    for (const [k, v] of Object.entries(attrs)) e.setAttribute(k, v);
    if (text !== undefined) e.textContent = text;
    return e;
  };

  const dlg = el('dialog', { id: 'match-show', class: 'match-show', tabindex: '-1', 'aria-label': 'The big night played out' });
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
  const pause = el('button', { id: 'ms-pause', type: 'button', 'aria-keyshortcuts': 'Space' }, 'Pause');
  const prev = el('button', { id: 'ms-prev', type: 'button', 'aria-keyshortcuts': 'ArrowLeft' }, 'Previous bout');
  const main = el('button', { id: 'ms-main', type: 'button' }, 'Main event');
  let speed = o.speed ?? 1;
  const pace = el('button', { id: 'ms-speed', type: 'button', title: 'Change speed. Silent at 2×.' });
  const markSpeed = () => {
    pace.textContent = `${speed}×`;
    pace.setAttribute('aria-label', speed === 2 ? 'Speed 2×, silent. Play at 1×' : 'Speed 1×. Play silently at 2×');
    pace.setAttribute('data-speed', String(speed));
  };
  markSpeed();
  bar.append(prev, pause, next, pace, main, skipBtn, soundBtn);
  dlg.append(night, boutLine, canvas, result, bar, live);
  // A show with a booker's line keeps its row for the whole show, so the buttons don't move when one comes up (I411).
  if (o.plan.bouts.some((b) => b.note)) dlg.setAttribute('data-notes', '');
  root.append(dlg);

  const ctx = canvas.getContext('2d') as CanvasRenderingContext2D | null;
  const beats: Beat[] = showTimeline(o.plan, FINISH_MS);
  // All callbacks share the same show clock, including the drawings within a frame.
  // Hold their due times fixed when the player pauses or changes speed.
  let paused = false, elapsed = 0, anchor = now();
  const clock = () => elapsed + (paused ? 0 : (now() - anchor) * speed);
  type Timer = { due: number; fn: () => void; handle?: unknown };
  const timers = new Set<Timer>();
  const arm = (t: Timer) => {
    if (!paused) t.handle = schedule(() => {
      if (timers.delete(t)) t.fn();
    }, Math.max(0, (t.due - clock()) / speed));
  };
  let ended = false;
  let pos = 0;
  let finishShown = false;
  const later = (fn: () => void, ms: number): void => {
    const t = { due: clock() + ms, fn };
    timers.add(t);
    arm(t);
  };

  // The falls slip (The Regulars): game paper over the picture's corner, from the bout's `bell` to the next bout's.
  let slip: { el: HTMLElement; bout: ShowBout; m: MatchLine; marked: Set<number>; cells: Map<string, HTMLElement>; standing: HTMLElement; say: HTMLElement } | null = null;
  const dropSlip = (): void => { if (slip) { slip.el.remove(); slip = null; } };
  const FALL_WORD = ['', 'First fall', 'Second fall', 'Deciding fall'];
  const openSlip = (bt: ShowBout): void => {
    dropSlip();
    const m = o.matches?.[bt.index];
    if (!bt.slip || !m) return;
    const wrap = el('div', { id: 'ms-slip', class: 'ms-slip', role: 'group', 'aria-label': `Falls: ${m.a} and ${m.b}` });
    const head = el('p', { class: 'ms-slip-head' });
    if (o.slipHead) head.append(el('span', { class: 'ms-slip-promo' }, o.slipHead.promotion), el('span', { class: 'ms-slip-ed' }, o.slipHead.edition));
    const label = el('p', { class: 'ms-slip-label' }, 'Best two falls in three');
    const table = el('table', { class: 'ms-slip-table' });
    const hrow = el('tr');
    hrow.append(el('th', { scope: 'col' }, ''), el('th', { scope: 'col' }, '1st'), el('th', { scope: 'col' }, '2nd'), el('th', { scope: 'col' }, '3rd'));
    const thead = el('thead'); thead.append(hrow);
    const tbody = el('tbody');
    const cells = new Map<string, HTMLElement>();
    bt.ids.forEach((who, k) => {
      const row = el('tr', { 'data-who': who });
      row.append(el('th', { scope: 'row' }, k === 0 ? m.a : m.b));
      for (const fall of ['1', '2', '3']) { const td = el('td', { 'data-fall': fall }, ''); cells.set(`${who}:${fall}`, td); row.append(td); }
      tbody.append(row);
    });
    table.append(thead, tbody);
    const standing = el('p', { id: 'ms-slip-standing', class: 'ms-slip-standing' }, bt.slip.order ? slipStanding(bt.slip.order, m, 0) : 'No falls yet');
    const say = el('p', { id: 'ms-slip-live', class: 'ms-slip-live', 'aria-live': 'polite' });
    wrap.append(head, label, table, standing, say);
    dlg.append(wrap);
    slip = { el: wrap, bout: bt, m, marked: new Set(), cells, standing, say };
  };
  const cellOf = (who: string, fall: number): HTMLElement | null => slip?.cells.get(`${who}:${fall}`) ?? null;
  const markFall = (mark: SlipMark, announce: boolean): void => {
    if (!slip || slip.marked.has(mark.fall)) return;
    const order = slip.bout.slip?.order;
    const cell = cellOf(mark.id, mark.fall);
    if (cell) { cell.textContent = '✓'; cell.setAttribute('data-mark', ''); }
    slip.marked.add(mark.fall);
    if (order) slip.standing.textContent = slipStanding(order, slip.m, slip.marked.size);
    if (announce) slip.say.textContent = `${FALL_WORD[mark.fall]}: ${mark.id === slip.bout.ids[1] ? slip.m.b : slip.m.a}.`;
  };
  /**
   * At the result (or Next bout): every fall the slip hasn't marked yet, "Time" on a draw, and the final line. Quiet
   * itself; returns how many falls it newly marked, so the result can tick for a fall no frame carried (a DQ, a finish).
   */
  const settleSlip = (bout: number): number => {
    if (!slip || slip.bout !== o.plan.bouts[bout]) return 0;
    const s = slip.bout.slip!, order = s.order;
    const had = slip.marked.size;
    if (order) order.forEach((id, k) => markFall({ fall: (k + 1) as 1 | 2 | 3, id, at: 0 }, false));
    if (s.time) { for (const who of slip.bout.ids) { const c = cellOf(who, 3); if (c) c.textContent = who === slip.bout.ids[0] ? 'Time' : ''; } }
    slip.standing.textContent = slipStanding(order, slip.m, order ? order.length : 0);
    return slip.marked.size - had;
  };
  /** A thin house plays the crowd's own sounds at THIN_GAIN; everything else at its level. */
  const playQuiet = (id: string, quiet: boolean | undefined): void => { if (quiet) o.mixer.play(id, THIN_GAIN); else o.mixer.play(id); };
  let generation = 0;
  let called = -1, opened = -1, ruled = -1;
  let bed = o.bed;
  /** On the show's clock: the verdict's last word, or the last of the belt. */
  let heldUntil = 0;
  const audible = (stamp: number) => !ended && sound && !paused && speed === 1 && stamp === generation;
  /** Calls one after another, from `from` ms on. How long until the last one ends, or 0 when they can't be heard: nothing waits for them then. */
  const speak = (ids: readonly string[], from = 0): number => {
    if (!ids.length || !audible(generation) || !o.mixer.length(ids)) return 0;
    const stamp = generation;
    let at = from;
    for (const id of ids) {
      const ms = o.mixer.length([id]);
      const say = () => { if (audible(stamp)) o.mixer.say(id, ms); };
      if (at > 0) later(say, at); else say();
      at += ms + BREATH_MS;
    }
    return at;
  };
  // A deciding cover, painted decision and written result can all describe the same finish.
  const rule = (bout: number, stamp: number, lead = 0) => {
    if (ruled === bout) return;
    ruled = bout;
    if (!audible(stamp)) return;
    const b = o.plan.bouts[bout]!, crowned = !!b.calls?.crowned;
    const said = speak(b.calls?.after ?? [], SAY_MS);
    if (crowned) later(() => { if (audible(stamp)) o.mixer.band('champion'); }, said || SAY_MS);
    const left = Math.max(lead + resultMs(b), said && said + (crowned ? CROWN_MS : 0));
    heldUntil = clock() + left;
    o.mixer.play('bell-finish', 1, left);
    const reaction = takes.get(o.plan.bouts[bout]!);
    if (reaction) later(() => {
      if (audible(stamp)) o.mixer.play(reaction, o.plan.thin ? THIN_GAIN : 1, left - RESPONSE_MS);
    }, RESPONSE_MS);
  };
  const clearTimers = (): void => { if (!paused) timers.forEach(t => cancel(t.handle)); timers.clear(); };

  const end = (skipped: boolean): void => {
    if (ended) return;
    ended = true;
    clearTimers();
    doc.defaultView?.removeEventListener('pagehide', skip);
    if (skipped) { o.mixer.stop(); o.mixer.band(null, 250); }
    o.mixer.bed(null);
    dropHall();
    dropSlip();
    try { dlg.close(); } catch { /* already closed */ }
    dlg.remove();
    o.onEnd({ skipped, finishShown });
  };

  /** The hall fills while the band plays, over the picture's place. The first picture takes it down. */
  let hall: Element | null = null;
  const dropHall = (): void => { hall?.remove(); hall = null; };

  /** What `frame` needs to be drawn right now, or null. */
  const drawable = (bout: number, frame: number): { fp: Extract<FlashPlan, { ok: true }>; images: Map<string, CanvasImageSource> } | null => {
    try {
      const fp = o.frame(bout, frame);
      if (!fp.ok) return null;
      const images = o.images([...fp.files, ...fp.heads]);
      if (!images) return null;
      const extra = fp.plan.pose && o.images(poseFiles(fp.plan));
      return { fp, images: extra ? new Map([...images, ...extra]) : images };
    } catch { return null; }
  };

  const paper = (): void => { ctx?.clearRect(0, 0, 720, 432); };

  const drawFrame = (bout: number, frame: number): number => {
    const f = o.plan.bouts[bout]!.frames[frame]!;
    const d = ctx ? drawable(bout, frame) : null;
    if (!d || !ctx) return 0;
    // The timekeeper waits for the call: the match's first picture holds until the announcer is done, then moves.
    const lead = called === bout ? 0 : speak(o.plan.bouts[bout]!.calls?.before ?? []);
    called = bout;
    const at = lead + Math.max(0, Math.min(1, d.fp.hit ?? DEFAULT_HIT)) * f.ms;
    try { paper(); drawPainting(ctx, d.fp.plan, d.images, { react: 1, later, hit: at }); } catch { return 0; }
    canvas.setAttribute('data-frame', f.frame);
    dropHall();
    const bt = o.plan.bouts[bout]!, stamp = generation;
    if (opened !== bout) {
      opened = bout;
      o.mixer.band(null, 1200);
      if (f.frame !== 'bell') {
        if (lead) later(() => { if (audible(stamp)) o.mixer.play('bell-open'); }, lead);
        else if (audible(stamp)) o.mixer.play('bell-open');
      }
    }
    if (bt.caption && !bt.captionAtBell && frame === bt.frames.length - 1) boutLine.textContent = bt.caption;
    if (f.words) live.textContent = f.words;
    // the plan's timed sounds; each fires once, never after Next bout, skip or the end (cleared), never with Sound off
    for (const c of f.cues ?? []) later(() => { if (audible(stamp)) o.mixer.play(takes.get(c)!, c.quiet ? THIN_GAIN : 1); }, lead + c.at);
    const ruling = f.rulingAt;
    if (ruling !== undefined) later(() => rule(bout, stamp, f.ms - ruling), lead + ruling);
    if (f.mark) { const mk = f.mark; later(() => markFall(mk, true), lead + mk.at); }
    later(() => {
      if (f.sound && audible(stamp)) playQuiet(takes.get(f)!, f.quiet);
    }, at);
    return lead + f.ms;
  };

  const tryFinish = (fin: NonNullable<PlayOpts['finish']>, c: CanvasRenderingContext2D, which: 'moment' | 'result', animate = false): boolean => {
    try { return fin(c, which, animate ? later : undefined); } catch { return false; }
  };

  const run = (i: number): void => {
    if (ended) return;
    pos = i;
    const b = beats[i];
    if (!b) { end(false); return; }
    const go = (ms: number): void => { if (ms <= 0) run(i + 1); else later(() => run(i + 1), ms); };
    switch (b.kind) {
      case 'open': {
        const op = o.opening;
        if (!op) { go(OPEN_MS); return; }
        boutLine.textContent = op.title;
        hall = op.hall?.() ?? null;
        if (hall) dlg.append(hall);
        const stamp = generation, ids = op.says.map(s => s.id);
        const start = (): void => {
          if (audible(stamp) && o.mixer.length([op.music, ...ids])) {
            o.mixer.band(op.music);
            for (const s of op.says) later(() => { if (audible(stamp)) o.mixer.say(s.id, o.mixer.length([s.id])); }, s.at);
            go(op.ms);
          } else if (audible(stamp) && clock() < OPENING_WAIT_MS) later(start, POLL_MS);
          else go(Math.max(0, OPEN_MS - clock()));
        };
        start();
        return;
      }
      case 'bout': {
        const bt = o.plan.bouts[b.bout]!;
        const [x, y] = [nameOf(bt.ids[0]), nameOf(bt.ids[1])];
        boutLine.textContent = `${bt.title} · ${x} vs. ${y}`;
        result.textContent = '';
        openSlip(bt);
        const house = b.bout === total - 1 && o.mainBed ? o.mainBed : o.bed;
        if (house !== bed) { bed = house; if (house && audible(generation) && o.mixer.length([house])) o.mixer.bed(house); }
        live.textContent = `Bout ${b.bout + 1} of ${total}, ${x} against ${y}`;

        paper();
        if (b.bout === 0) {
          // the first bout has until FIRST_WAIT_MS after the open to show anything at all
          const anyNow = () => bt.frames.some((_, f) => drawable(0, f) !== null);
          const wait = (): void => {
            if (ended) return;
            const left = FIRST_WAIT_MS - clock();
            // A ready insert must not spend the first wide shot's chance to get its ink.
            if ((left <= 0 || !o.waitingForInk?.()) && anyNow()) { run(i + 1); return; }
            if (left <= 0) { end(false); return; }
            later(wait, Math.min(POLL_MS, left));
          };
          wait();
          return;
        }
        go(paused ? 0 : GAP_MS);
        return;
      }
      case 'frame': go(drawFrame(b.bout, b.frame)); return;
      case 'finish': {
        const fin = o.finish;
        paper();
        if (!ctx || !fin || !tryFinish(fin, ctx, 'moment', true)) { go(0); return; }
        const stamp = generation;
        if (audible(generation) && o.plan.bouts[b.bout]!.ending.pin) o.mixer.play('count-fast');
        later(() => {
          if (ended) return;
          const shown = tryFinish(fin, ctx, 'result', true);
          if (shown) { finishShown = true; rule(b.bout, stamp, FINISH_MS / 2); }
        }, FINISH_MS / 2);
        go(FINISH_MS);
        return;
      }
      case 'result': {
        const bt = o.plan.bouts[b.bout]!;
        if (ctx && bt.captionAtBell && !bt.finish && o.decision) {
          try { o.decision(ctx, bt.index, ruled === b.bout ? undefined : later); } catch { /* the decision still reads without the picture */ }
        }
        if (bt.caption) boutLine.textContent = bt.caption;
        result.textContent = bt.result;
        if (bt.note) result.append(el('span', { id: 'ms-note', class: 'ms-note' }, bt.note));
        live.textContent = [bt.caption, bt.result, bt.note].filter(Boolean).join(' ');
        rule(b.bout, generation);
        // a deciding fall no frame marked (a DQ, a painted finish) gets its pencil here; Next bout settled quietly first
        if (settleSlip(b.bout) > 0 && audible(generation)) o.mixer.play('pencil-tick');
        go(Math.max(resultMs(bt), heldUntil - clock()));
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
    generation++;
    heldUntil = 0;
    o.mixer.stop();
    // A new champion's piece carries on into the results. Anything else the band is playing ends here.
    if (!(cur.kind === 'result' && beats[target]?.kind === 'end')) o.mixer.band(null, 400);
    if (audible(generation) && bed) o.mixer.bed(bed);

    if (cur.kind === 'bout' || cur.kind === 'frame' || cur.kind === 'finish') {
      ruled = cur.bout;
      closing(cur.bout); settleSlip(cur.bout);
    }
    run(target);
  };

  const skip = (): void => end(true);
  doc.defaultView?.addEventListener('pagehide', skip);

  // A silent show needs no audio files. Start loading on the first Sound on, once per
  // show. Only the house can start late. Never replay a cue from a missed beat.
  let requested = false;
  const startSound = (): void => {
    if (!audible(generation)) return;
    if (bed) o.mixer.bed(bed);
    if (requested) return;
    requested = true;
    // A missing cue must never hold up the house or the show.
    if (o.bed) void o.mixer.ready([o.bed]).then(() => { if (audible(generation) && bed) o.mixer.bed(bed); }, () => {});
    if (o.opening) void o.mixer.ready(openingFiles(o.opening)).catch(() => {});
    const ids = new Set<string>(['bell-open', 'bell-finish', ...takes.values()]);
    for (const bt of o.plan.bouts) for (const id of [...bt.calls?.before ?? [], ...bt.calls?.after ?? []]) ids.add(id);
    if (o.plan.bouts.some(bt => bt.calls?.crowned)) ids.add('champion');
    if (o.mainBed) ids.add(o.mainBed);
    if (o.plan.bouts.some(bt => bt.finish && bt.ending.pin)) ids.add('count-fast');
    if (o.plan.bouts.some((bt) => bt.slip?.order)) ids.add('pencil-tick');
    void o.mixer.ready([...ids]).catch(() => {});
  };

  const retime = (hold: boolean, rate: 1 | 2) => {
    if (ended) return;
    elapsed = clock();
    anchor = now();
    if (!paused) timers.forEach(t => cancel(t.handle));
    paused = hold;
    if (rate !== speed) {
      speed = rate;
      generation++; // Never revive a sound skipped during fast play.
      markSpeed();
      o.onSpeed?.(speed);
    }
    pause.textContent = paused ? 'Play' : 'Pause';
    if (audible(generation)) startSound();
    else { o.mixer.stop(); o.mixer.bed(null); o.mixer.band(null, 200); }
    timers.forEach(arm);
  };
  const toggle = () => retime(!paused, speed);
  const jump = (bout: number) => {
    const target = beats.findIndex(b => b.kind === 'bout' && b.bout === bout);
    if (ended || target < 0) return;
    clearTimers();
    generation++;
    called = opened = ruled = -1;
    heldUntil = 0;
    o.mixer.stop();
    o.mixer.band(null, 400);
    startSound();
    run(target);
  };
  const previous = () => {
    const cur = beats[pos];
    jump(cur && 'bout' in cur ? Math.max(0, cur.bout - 1) : 0);
  };
  pause.addEventListener('click', toggle);
  pace.addEventListener('click', () => retime(paused, speed === 1 ? 2 : 1));
  prev.addEventListener('click', previous);
  main.addEventListener('click', () => jump(total - 1));
  next.addEventListener('click', advance);
  skipBtn.addEventListener('click', skip);
  canvas.addEventListener('click', advance);
  soundBtn.addEventListener('click', () => {
    sound = !sound;
    generation++;
    o.mixer.mute(!sound);
    if (sound) startSound();
    soundBtn.setAttribute('aria-pressed', String(sound));
    soundBtn.textContent = `Sound: ${sound ? 'on' : 'off'}`;
    o.onSound(sound);
  });
  dlg.addEventListener('keydown', (e) => {
    const k = (e as KeyboardEvent).key;
    if (k === 'Escape') { e.preventDefault(); skip(); }
    else if (k === 'ArrowRight') { e.preventDefault(); advance(); }
    else if (k === 'ArrowLeft') { e.preventDefault(); previous(); }
    // Space presses the button it's on, as it does anywhere else; off the buttons it pauses (I534).
    else if (k === ' ' && ![next, skipBtn, soundBtn, pause, prev, main, pace].includes(e.target as HTMLButtonElement)) { e.preventDefault(); if (!e.repeat) toggle(); }
  });
  // the dialog's own Escape arrives as `cancel`; it ends the show the same way
  dlg.addEventListener('cancel', (e) => { e.preventDefault(); skip(); });

  o.mixer.mute(!o.soundOn);
  if (typeof dlg.showModal === 'function') dlg.showModal(); else dlg.setAttribute('open', '');
  pause.focus();

  if (sound) startSound();

  run(0);
  return { next: advance, skip };
}
