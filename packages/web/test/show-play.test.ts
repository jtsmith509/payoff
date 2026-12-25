import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { FlashPlan } from '../src/flash-plan';
import { COVER, FINISH_MS, FIRST_WAIT_MS, GAP_MS, HELD_MS, NOTE_MS, OPEN_MS, RESULT_MS, THIN_GAIN, WIDE_MS, type ShowPlan } from '../src/show-plan';
import type { MatchLine } from '../src/report';
import { RESPONSE_MS, soundTakes } from '../src/show-cues';
import type { Mixer } from '../src/show-sound';
import { CROWN_MS, playShow, SAY_MS, type PlayOpts } from '../src/show-play';

interface Ev { key?: string; target?: El; preventDefault(): void }
/** A minimal stand-in for the DOM the player builds: elements keep their children, attributes and listeners. */
class El {
  children: El[] = [];
  attrs: Record<string, string> = {};
  listeners: Record<string, Array<(e: Ev) => void>> = {};
  style: Record<string, string> = {};
  dataset: Record<string, string> = {};
  text = '';
  open = false;
  width = 0;
  height = 0;
  focused = false;
  constructor(public tag: string, public doc: Doc) {}
  get id() { return this.attrs.id ?? ''; }
  set id(v: string) { this.attrs.id = v; this.doc.byId.set(v, this); }
  set textContent(v: string) { this.text = v; }
  get textContent() { return this.text; }
  setAttribute(k: string, v: string) { this.attrs[k] = v; if (k === 'id') this.doc.byId.set(v, this); }
  getAttribute(k: string) { return this.attrs[k] ?? null; }
  removeAttribute(k: string) { delete this.attrs[k]; }
  hasAttribute(k: string) { return k in this.attrs; }
  append(...kids: Array<El | string>) { for (const k of kids) if (typeof k !== 'string') { this.children.push(k); k.parent = this; } }
  appendChild(k: El) { this.children.push(k); k.parent = this; return k; }
  addEventListener(t: string, fn: (e: Ev) => void) { (this.listeners[t] ??= []).push(fn); }
  fire(t: string, e: Partial<Ev> = {}): void {
    const ev: Ev = { preventDefault() {}, target: this, ...e };
    (this.listeners[t] ?? []).forEach((f) => f(ev));
    if (this.parent && t !== 'click') this.parent.fire(t, ev);
  }
  parent: El | null = null;
  showModal() { this.open = true; }
  close() { this.open = false; this.fire('close'); }
  remove() { this.removed = true; }
  removed = false;
  focus() { this.focused = true; }
  classList = { add() {}, remove() {}, toggle() {} };
  calls: string[] = [];
  getContext() {
    const calls = this.calls;
    return new Proxy({}, { get: (_t, p: string) => (p === 'globalAlpha' ? 1 : (...a: unknown[]) => { calls.push(p); void a; }), set: () => true });
  }
}
class Doc {
  byId = new Map<string, El>();
  createElement(tag: string) { return new El(tag, this); }
}
const setup = () => {
  const doc = new Doc();
  const root = new El('div', doc);
  (root as unknown as { ownerDocument: Doc }).ownerDocument = doc;
  return { doc, root };
};

const layer = (file: string) => ({ file, src: { x: 0, y: 0, w: 10, h: 10 }, at: [0, 0] as [number, number] });
const okPlan = (file: string, burst = false): FlashPlan => ({ ok: true, plan: { id: 'strike', steps: [{ op: 'layer', layer: layer(file) }] }, burst: burst ? layer(`${file}-burst`) : null, files: [file], heads: [], hit: 0.25 } as FlashPlan);
const bout = (index: number, frames: number, o: Partial<ShowPlan['bouts'][0]> = {}): ShowPlan['bouts'][0] => ({
  ending: { pin: false, reaction: 'pop' as const },
  index, ids: [`a${index}`, `b${index}`] as [string, string], title: index === 1 ? 'Main event' : `Bout ${index + 1} of 2`,
  frames: Array.from({ length: frames }, (_, i) => ({ frame: 'strike' as const, a: `a${index}`, b: `b${index}`, ms: WIDE_MS, sound: `snd-${index}-${i}` })),
  finish: false, result: `Result ${index}`, slip: null, ...o,
});
const plan: ShowPlan = { bouts: [bout(0, 2), bout(1, 2)] };

const mixer = () => {
  const m = { ready: vi.fn((_ids: readonly string[]) => Promise.resolve()), play: vi.fn(), bed: vi.fn(), mute: vi.fn(), stop: vi.fn(),
    length: vi.fn((_ids: readonly string[]) => 0), say: vi.fn(), band: vi.fn(), bandLeft: vi.fn(() => 0) };
  return m as typeof m & Mixer;
};
const opts = (o: Partial<PlayOpts> = {}) => {
  const m = mixer();
  const ends: Array<{ skipped: boolean; finishShown: boolean }> = [];
  const base: PlayOpts = {
    plan, nightLine: 'Friday, Dunmore', frame: (b, f) => okPlan(`f${b}-${f}`, true), finish: null,
    images: (files) => new Map(files.map((f) => [f, {} as CanvasImageSource])),
    mixer: m, bed: 'house-strong', soundOn: true, onSound: vi.fn(), onEnd: (r) => ends.push(r), name: (id) => id.toUpperCase(),
  };
  return { o: { ...base, ...o }, m, ends };
};
const id = (doc: Doc, k: string) => doc.byId.get(k)!;

beforeEach(() => vi.useFakeTimers());
afterEach(() => vi.useRealTimers());

describe('playShow', () => {
  it.each(['plain', 'painting', 'cover', 'missing', 'lost result'])('rings once before the house answers a %s ruling', async kind => {
    const { root } = setup();
    const b = bout(0, 1, { finish: !['plain', 'cover'].includes(kind), ending: { pin: false, reaction: 'protest' } });
    if (kind === 'cover') b.frames[0]!.rulingAt = 200;
    const { o, m } = opts({ plan: { bouts: [b], thin: true }, finish: (_, phase) => kind === 'painting' || (kind === 'lost result' && phase === 'moment') });
    playShow(root as unknown as HTMLElement, o);
    const when = OPEN_MS + (kind === 'cover' ? 200 : WIDE_MS) + (kind === 'painting' ? FINISH_MS / 2 : kind === 'lost result' ? FINISH_MS : 0);
    await vi.advanceTimersByTimeAsync(when + 100);
    const left = RESULT_MS + (kind === 'painting' ? FINISH_MS / 2 : kind === 'cover' ? WIDE_MS - 200 : 0);
    expect(m.play).toHaveBeenCalledWith('bell-finish', 1, left);
    expect(m.play).not.toHaveBeenCalledWith('protest', THIN_GAIN);
    await vi.runAllTimersAsync();
    expect(m.play.mock.calls.filter(c => c[0] !== 'snd-0-0')).toEqual([['bell-open'], ['bell-finish', 1, left], ['protest', THIN_GAIN, left - 520]]);
  });
  it('fits the painted pin before the bell and never revives a muted response', async () => {
    const { root, doc } = setup();
    const b = bout(0, 1, { finish: true, ending: { pin: true, reaction: 'boos' } });
    const { o, m } = opts({ plan: { bouts: [b] }, finish: () => true });
    playShow(root as unknown as HTMLElement, o);
    await vi.advanceTimersByTimeAsync(OPEN_MS + WIDE_MS + FINISH_MS / 2 + 20);
    expect(m.play.mock.calls.map(c => c[0])).toEqual(['bell-open', 'snd-0-0', 'count-fast', 'bell-finish']);
    id(doc, 'ms-sound').fire('click');
    id(doc, 'ms-sound').fire('click');
    await vi.runAllTimersAsync();
    expect(m.play.mock.calls).toHaveLength(4);
  });
  it('cancels the current hit across a quick mute, then plays a later frame', async () => {
    const { doc, root } = setup();
    const { o, m } = opts();
    playShow(root as unknown as HTMLElement, o);
    await vi.advanceTimersByTimeAsync(OPEN_MS + 10);
    id(doc, 'ms-sound').fire('click');
    id(doc, 'ms-sound').fire('click');
    await vi.advanceTimersByTimeAsync(2 * WIDE_MS - 20);
    expect(m.play.mock.calls).toEqual([['bell-open'], ['snd-0-1']]);
  });
  it('steps to a quiet ruling and stops a count when leaving the page', async () => {
    const { doc, root } = setup();
    const view = new EventTarget();
    Object.assign(doc, { defaultView: view });
    const { o, m, ends } = opts();
    const player = playShow(root as unknown as HTMLElement, o);
    await vi.advanceTimersByTimeAsync(OPEN_MS + 500);
    player.next();
    expect(m.stop).toHaveBeenCalled();
    m.play.mockClear();
    await vi.advanceTimersByTimeAsync(1000);
    view.dispatchEvent(new Event('pagehide'));
    await vi.runAllTimersAsync();
    expect(m.play).not.toHaveBeenCalled();
    expect(ends).toEqual([{ skipped: true, finishShown: false }]);
  });
  it('keeps later ruling takes independent of earlier crowd pictures', () => {
    const a = bout(0, 1), b = bout(1, 1);
    const p = { bouts: [a, b], soundSeed: 72 };
    const before = soundTakes(p);
    a.frames[0]!.sound = 'pop';
    const after = soundTakes(p);
    expect(after.get(b)).toBe(before.get(b));
    expect(after.get(a.frames[0]!)).not.toBe(after.get(a));
    expect(before.get(a)).not.toBe(before.get(b));
  });
  it('rotates repeated takes on the same card and loads the exact sounds in advance', async () => {
    const hear = async () => {
      const { root } = setup();
      const b = bout(0, 3);
      b.frames.forEach(f => { f.sound = 'chop'; });
      const { o, m } = opts({ plan: { bouts: [b], soundSeed: 43 } });
      playShow(root as unknown as HTMLElement, o);
      await vi.runAllTimersAsync();
      const ids = m.play.mock.calls.map(c => c[0]);
      expect(m.ready.mock.calls.flat(2)).toEqual(expect.arrayContaining(ids));
      return ids.filter(id => id.startsWith('chop'));
    };
    const a = await hear();
    expect(new Set(a).size).toBe(3);
    expect(await hear()).toEqual(a);
  });
  it('opens the dialog with the night line and starts the bed, then shows the first bout', async () => {
    const { doc, root } = setup();
    const { o, m } = opts();
    playShow(root as unknown as HTMLElement, o);
    expect(id(doc, 'match-show').open).toBe(true);
    expect(id(doc, 'ms-night').text).toBe('Friday, Dunmore');
    expect(m.bed).toHaveBeenCalledWith('house-strong');
    // Space and Enter both pause from here, and the arrows step (I534).
    expect(id(doc, 'ms-pause').focused).toBe(true);
    await vi.advanceTimersByTimeAsync(OPEN_MS);
    expect(id(doc, 'ms-bout').text).toContain('Bout 1 of 2');
    expect(id(doc, 'ms-bout').text).toContain('A0');
    expect(id(doc, 'ms-live').text).toBe('Bout 1 of 2, A0 against B0');
  });

  it('calls the bed again once ready settles, never before the show is over', async () => {
    const { root } = setup();
    let settle!: () => void;
    const { o, m } = opts();
    m.ready.mockReturnValue(new Promise<void>((r) => { settle = r; }));
    playShow(root as unknown as HTMLElement, o);
    expect(m.bed).toHaveBeenCalledTimes(1);
    settle();
    await vi.advanceTimersByTimeAsync(0);
    expect(m.bed).toHaveBeenCalledTimes(2);
    expect(m.bed).toHaveBeenLastCalledWith('house-strong');
  });

  it('never stalls on a mixer that never becomes ready', async () => {
    const { doc, root } = setup();
    const { o, m, ends } = opts();
    m.ready.mockReturnValue(new Promise<void>(() => {}));
    playShow(root as unknown as HTMLElement, o);
    await vi.advanceTimersByTimeAsync(OPEN_MS + 10);
    expect(id(doc, 'ms-bout').text).toContain('Bout 1');
    await vi.advanceTimersByTimeAsync(60000);
    expect(ends).toEqual([{ skipped: false, finishShown: false }]);
  });

  it('next twice moves to bout 2, and the bed fades at the natural end', async () => {
    const { doc, root } = setup();
    const { o, m, ends } = opts();
    const p = playShow(root as unknown as HTMLElement, o);
    await vi.advanceTimersByTimeAsync(OPEN_MS);
    p.next();
    expect(id(doc, 'ms-result').text).toBe('Result 0');
    expect(id(doc, 'ms-live').text).toBe('Result 0');
    p.next();
    expect(id(doc, 'ms-bout').text).toContain('Main event');
    expect(id(doc, 'ms-result').text).toBe('');
    await vi.advanceTimersByTimeAsync(GAP_MS + 2 * WIDE_MS + RESULT_MS);
    expect(ends).toEqual([{ skipped: false, finishShown: false }]);
    expect(m.bed).toHaveBeenLastCalledWith(null);
    expect(id(doc, 'match-show').open).toBe(false);
  });

  it('keeps the impact sound on cue without shaking the canvas or painting a comic burst', async () => {
    const { doc, root } = setup();
    const { o, m } = opts();
    playShow(root as unknown as HTMLElement, o);
    await vi.advanceTimersByTimeAsync(OPEN_MS);
    expect(m.play.mock.calls).toEqual([['bell-open']]);
    await vi.advanceTimersByTimeAsync(WIDE_MS * 0.25);
    expect(m.play).toHaveBeenCalledWith('snd-0-0');
    expect(id(doc, 'ms-canvas').hasAttribute('data-hit')).toBe(false);
    expect(id(doc, 'ms-canvas').calls.filter(x => x === 'drawImage')).toHaveLength(1);
    await vi.advanceTimersByTimeAsync(120);
    expect(id(doc, 'ms-canvas').hasAttribute('data-hit')).toBe(false);
  });

  it('skip ends once, stops sound, and closes the dialog', async () => {
    const { doc, root } = setup();
    const { o, m, ends } = opts();
    const p = playShow(root as unknown as HTMLElement, o);
    await vi.advanceTimersByTimeAsync(OPEN_MS + 500);
    p.skip();
    p.skip();
    await vi.advanceTimersByTimeAsync(60000);
    expect(ends).toEqual([{ skipped: true, finishShown: false }]);
    expect(m.bed).toHaveBeenLastCalledWith(null);
    expect(m.stop).toHaveBeenCalled();
    expect(id(doc, 'match-show').open).toBe(false);
  });

  it('skips a frame whose images are missing', async () => {
    const { doc, root } = setup();
    const { o, ends } = opts({ images: (files) => (files.includes('f0-0') ? null : new Map(files.map((f) => [f, {} as CanvasImageSource]))) });
    const canvas = () => id(doc, 'ms-canvas') as unknown as El;
    playShow(root as unknown as HTMLElement, o);
    await vi.advanceTimersByTimeAsync(OPEN_MS);
    // frame 0 is skipped with no time spent, so frame 1 is already up: one image draw so far
    expect(canvas().calls.filter((c) => c === 'drawImage')).toHaveLength(1);
    await vi.advanceTimersByTimeAsync(WIDE_MS + RESULT_MS + GAP_MS + 2 * WIDE_MS + RESULT_MS);
    expect(ends).toEqual([{ skipped: false, finishShown: false }]);
  });

  it('holds a drawable insert for the opening ink but starts by the existing deadline', async () => {
    const { root } = setup();
    const { o, m } = opts({ waitingForInk: () => true });
    playShow(root as unknown as HTMLElement, o);
    await vi.advanceTimersByTimeAsync(FIRST_WAIT_MS - 1);
    expect(m.play).not.toHaveBeenCalledWith('bell-open');
    await vi.advanceTimersByTimeAsync(2);
    expect(m.play).toHaveBeenCalledWith('bell-open');
  });

  it('ends after FIRST_WAIT_MS when nothing is drawable', async () => {
    const { doc, root } = setup();
    const { o, ends } = opts({ images: () => null });
    playShow(root as unknown as HTMLElement, o);
    await vi.advanceTimersByTimeAsync(FIRST_WAIT_MS - 1);
    expect(ends).toEqual([]);
    await vi.advanceTimersByTimeAsync(2);
    expect(ends).toEqual([{ skipped: false, finishShown: false }]);
    expect(id(doc, 'match-show').open).toBe(false);
  });

  it('waits for the first bout when its files arrive within FIRST_WAIT_MS', async () => {
    const { root } = setup();
    let ready = false;
    const { o, ends } = opts({ images: (files) => (ready ? new Map(files.map((f) => [f, {} as CanvasImageSource])) : null) });
    playShow(root as unknown as HTMLElement, o);
    await vi.advanceTimersByTimeAsync(OPEN_MS + 200);
    ready = true;
    await vi.advanceTimersByTimeAsync(300);
    expect(ends).toEqual([]);
    await vi.advanceTimersByTimeAsync(60000);
    expect(ends).toEqual([{ skipped: false, finishShown: false }]);
  });

  it('next mid-bout puts up the bout\'s closing frame before its result, not the frame it was on (playtest 0.67.0)', async () => {
    const { doc, root } = setup();
    const frame = vi.fn((b: number, f: number) => okPlan(`f${b}-${f}`, true));
    const { o } = opts({ frame });
    const p = playShow(root as unknown as HTMLElement, o);
    await vi.advanceTimersByTimeAsync(OPEN_MS);
    frame.mockClear();
    p.next();
    expect(frame).toHaveBeenLastCalledWith(0, 1);
    expect(id(doc, 'ms-result').text).toBe('Result 0');
  });

  it('next mid-bout on a bout with a finish puts up the finish\'s result picture and counts it shown', async () => {
    const { doc, root } = setup();
    const finish = vi.fn((_c: unknown, _w: string) => true);
    const { o, ends } = opts({ plan: { bouts: [bout(0, 2, { finish: true })] }, finish });
    const p = playShow(root as unknown as HTMLElement, o);
    await vi.advanceTimersByTimeAsync(OPEN_MS);
    p.next();
    expect(finish.mock.calls.map((c) => c[1])).toEqual(['result']);
    expect(id(doc, 'ms-result').text).toBe('Result 0');
    await vi.advanceTimersByTimeAsync(RESULT_MS + 10);
    expect(ends).toEqual([{ skipped: false, finishShown: true }]);
  });

  it('prints the booker\'s line under the result, reads both, and holds them a second longer (I411)', async () => {
    const { doc, root } = setup();
    const { o, ends, m } = opts({ plan: { bouts: [bout(0, 1, { note: 'It fell flat.' })] } });
    playShow(root as unknown as HTMLElement, o);
    await vi.advanceTimersByTimeAsync(OPEN_MS + WIDE_MS);
    expect([id(doc, 'ms-result').text, id(doc, 'ms-note').text]).toEqual(['Result 0', 'It fell flat.']);
    expect(id(doc, 'ms-live').text).toBe('Result 0 It fell flat.');
    expect(m.play).toHaveBeenCalledWith('bell-finish', 1, RESULT_MS + NOTE_MS);
    await vi.advanceTimersByTimeAsync(RESULT_MS + NOTE_MS - 10);
    expect(ends).toEqual([]);
    await vi.advanceTimersByTimeAsync(20);
    expect(ends).toEqual([{ skipped: false, finishShown: false }]);
  });

  it('a result line stays up two and a half seconds, long enough to read on a phone', () => {
    expect(RESULT_MS).toBeGreaterThanOrEqual(2500);
  });

  it('a finish that draws sets finishShown at the natural end, with its landing sounds', async () => {
    const { root } = setup();
    const finish = vi.fn((_c: unknown, _w: string) => true);
    const withFinish: ShowPlan = { bouts: [bout(0, 1, { finish: true })] };
    const { o, m, ends } = opts({ plan: withFinish, finish });
    playShow(root as unknown as HTMLElement, o);
    await vi.advanceTimersByTimeAsync(OPEN_MS + WIDE_MS + FINISH_MS + RESULT_MS + 10);
    expect(finish.mock.calls.map((c) => c[1])).toEqual(['moment', 'result']);
    expect(m.play).toHaveBeenCalledWith('bell-finish', 1, 4100);
    expect(m.play).toHaveBeenCalledWith('pop', 1, 3580);
    expect(ends).toEqual([{ skipped: false, finishShown: true }]);
  });
  it('a thin house plays every crowd sound quietly: a plain frame\'s and the finish\'s pop (Small fixes 224)', async () => {
    const { root } = setup();
    const finish = vi.fn((_c: unknown, _w: string) => true);
    const b = bout(0, 1, { finish: true });
    const thin: ShowPlan = { bouts: [{ ...b, frames: [{ ...b.frames[0]!, sound: 'groan', quiet: true }] }], thin: true };
    const { o, m } = opts({ plan: thin, finish });
    playShow(root as unknown as HTMLElement, o);
    await vi.advanceTimersByTimeAsync(OPEN_MS + WIDE_MS + FINISH_MS + RESULT_MS + 10);
    expect(m.play).toHaveBeenCalledWith('groan', THIN_GAIN);
    expect(m.play).toHaveBeenCalledWith('pop', THIN_GAIN, 3580);
    expect(m.play).toHaveBeenCalledWith('bell-finish', 1, 4100);
    expect(m.play).not.toHaveBeenCalledWith('pop', 1, expect.anything());
  });

  it('a finish that cannot draw leaves finishShown false and costs no time', async () => {
    const { root } = setup();
    const withFinish: ShowPlan = { bouts: [bout(0, 1, { finish: true })] };
    const { o, ends } = opts({ plan: withFinish, finish: () => false });
    playShow(root as unknown as HTMLElement, o);
    await vi.advanceTimersByTimeAsync(OPEN_MS + WIDE_MS + RESULT_MS + 10);
    expect(ends).toEqual([{ skipped: false, finishShown: false }]);
  });

  it('a silent show waits for Sound on to load the house and cues, and a late load cannot restart it', async () => {
    const { doc, root } = setup();
    const { o, m } = opts({ soundOn: false });
    const show = playShow(root as unknown as HTMLElement, o);
    expect(m.ready).not.toHaveBeenCalled();
    expect(m.bed).not.toHaveBeenCalled();
    id(doc, 'ms-sound').fire('click');
    expect(m.ready.mock.calls.flatMap(([ids]) => ids)).toEqual(expect.arrayContaining(['house-strong', 'bell-open', 'bell-finish']));
    id(doc, 'ms-sound').fire('click');
    id(doc, 'ms-sound').fire('click');
    expect(m.ready.mock.calls.flatMap(([ids]) => ids).filter(k => k === 'bell-open')).toHaveLength(1);
    show.skip();
    m.bed.mockClear();
    await vi.advanceTimersByTimeAsync(1000);
    expect(m.bed).not.toHaveBeenCalled();
  });

  it('#ms-sound mutes the mixer and tells the page', async () => {
    const { doc, root } = setup();
    const { o, m } = opts();
    playShow(root as unknown as HTMLElement, o);
    id(doc, 'ms-sound').fire('click');
    expect(m.mute).toHaveBeenCalledWith(true);
    expect(o.onSound).toHaveBeenCalledWith(false);
    id(doc, 'ms-sound').fire('click');
    expect(m.mute).toHaveBeenLastCalledWith(false);
    expect(o.onSound).toHaveBeenLastCalledWith(true);
  });

  it('the buttons, the canvas and the keys reach next and skip', async () => {
    const { doc, root } = setup();
    const { o, ends } = opts();
    playShow(root as unknown as HTMLElement, o);
    await vi.advanceTimersByTimeAsync(OPEN_MS);
    id(doc, 'ms-canvas').fire('click');
    expect(id(doc, 'ms-result').text).toBe('Result 0');
    id(doc, 'match-show').fire('keydown', { key: 'ArrowRight', target: id(doc, 'match-show') });
    expect(id(doc, 'ms-bout').text).toContain('Main event');
    id(doc, 'match-show').fire('keydown', { key: 'Escape', target: id(doc, 'match-show') });
    expect(ends).toEqual([{ skipped: true, finishShown: false }]);
  });
  it('starts the bed on its own load even when a one-shot never loads', async () => {
    const { root } = setup();
    const { o, m } = opts();
    m.ready.mockImplementation((ids: readonly string[]) => (ids.length === 1 && ids[0] === 'house-strong' ? Promise.resolve() : new Promise<void>(() => {})));
    playShow(root as unknown as HTMLElement, o);
    expect(m.bed).toHaveBeenCalledTimes(1);
    await vi.advanceTimersByTimeAsync(0);
    expect(m.bed).toHaveBeenCalledTimes(2);
    expect(m.ready.mock.calls.some((c) => (c[0] as string[]).includes('snd-0-0'))).toBe(true);
  });

  it('a skip after the finish was shown still reports it shown', async () => {
    const { root } = setup();
    const withFinish: ShowPlan = { bouts: [bout(0, 1, { finish: true })] };
    const { o, ends } = opts({ plan: withFinish, finish: () => true });
    const p = playShow(root as unknown as HTMLElement, o);
    await vi.advanceTimersByTimeAsync(OPEN_MS + WIDE_MS + FINISH_MS / 2 + 10);
    p.skip();
    expect(ends).toEqual([{ skipped: true, finishShown: true }]);
  });

  it('a frame that throws is skipped and the show goes on', async () => {
    const { root } = setup();
    const { o, ends } = opts({ frame: (b, f) => { if (b === 0 && f === 0) throw new Error('bad'); return okPlan(`f${b}-${f}`); } });
    playShow(root as unknown as HTMLElement, o);
    await vi.advanceTimersByTimeAsync(60000);
    expect(ends).toEqual([{ skipped: false, finishShown: false }]);
  });

  it('a finish that throws is skipped and the show goes on', async () => {
    const { root } = setup();
    const withFinish: ShowPlan = { bouts: [bout(0, 1, { finish: true })] };
    const { o, ends } = opts({ plan: withFinish, finish: () => { throw new Error('bad'); } });
    playShow(root as unknown as HTMLElement, o);
    await vi.advanceTimersByTimeAsync(60000);
    expect(ends).toEqual([{ skipped: false, finishShown: false }]);
  });

  it('sets the mixer to match the sound setting at the open, on or off', () => {
    const a = opts();
    playShow(setup().root as unknown as HTMLElement, a.o);
    expect(a.m.mute).toHaveBeenCalledWith(false);
    const b = opts({ soundOn: false });
    playShow(setup().root as unknown as HTMLElement, b.o);
    expect(b.m.mute).toHaveBeenCalledWith(true);
  });

});

describe('the Regulars in the player', () => {
  const idA = 'w-earl', idB = 'w-weasel';
  const falls: MatchLine = { slot: 'main', a: 'Earl Radford', b: 'The Weasel', winner: 'Earl Radford', winnerId: idA, finish: 'clean', minutes: 20, blowoff: false, critic: 3, official: 3, broken: false, ids: [idA, idB], stip: 'falls', falls: '2-1', firstFall: 'The Weasel' };
  // bout 0: a falls bout whose first fall carries the sequence (the Weasel, a face, wins the first fall by an unknown method)
  const covered = {
    ending: { pin: true, reaction: 'boos' as const },
    index: 0, ids: [idA, idB] as [string, string], title: 'Main event', finish: false, result: 'Earl Radford beat The Weasel',
    slip: { order: [idB, idA, idA], time: false },
    frames: [
      { frame: 'nearfall' as const, a: idB, b: idA, ms: HELD_MS, sound: null },
      { frame: 'crowd-hush' as const, a: idB, b: idA, ms: COVER.hushPin, sound: null, cues: [{ at: 0, sound: 'hush', quiet: true }], words: 'In a thin house, the two regulars lean in.' },
      { frame: 'crowd' as const, a: idB, b: idA, ms: COVER.reactPin, sound: null, cues: [{ at: COVER.bell, sound: 'bell-fall' }, { at: COVER.bell + RESPONSE_MS, sound: 'pop', quiet: true }, { at: COVER.pencil, sound: 'pencil-tick' }], words: 'In a thin house, the two regulars are on their feet.', mark: { fall: 1 as const, id: idB, at: COVER.pencil } },
      { frame: 'comeback' as const, a: idA, b: idB, ms: WIDE_MS, sound: null, cues: [{ at: 400, sound: 'pencil-tick' }, { at: 400, sound: 'bell-fall' }], mark: { fall: 2 as const, id: idA, at: 400 } },
      { frame: 'count' as const, a: idA, b: idB, ms: 1200, sound: null, cues: [{ at: 0, sound: 'count-fast' }, { at: 1020, sound: 'pencil-tick' }], mark: { fall: 3 as const, id: idA, at: 1020 } },
    ],
  };
  const two: ShowPlan = { bouts: [covered, { ...bout(1, 1), index: 1 }] };
  const slipOpts = (o: Partial<PlayOpts> = {}) => opts({ plan: two, matches: [falls], slipHead: { promotion: 'Port Quinlan Wrestling', edition: 'SATURDAY • 1952' }, ...o });
  const find = (e: El, pred: (x: El) => boolean): El | null => { if (pred(e)) return e; for (const k of e.children) { const r = find(k, pred); if (r) return r; } return null; };
  const cell = (doc: Doc, who: string, fall: string) => find(id(doc, 'ms-slip'), (x) => x.attrs['data-fall'] === fall && x.parent?.attrs['data-who'] === who)!;
  const t0 = OPEN_MS; // the first frame starts here
  const hushAt = t0 + HELD_MS, reactAt = hushAt + COVER.hushPin;

  it('plays each cue at its time with the thin level', async () => {
    const { root } = setup();
    const { o, m } = slipOpts();
    playShow(root as unknown as HTMLElement, o);
    await vi.advanceTimersByTimeAsync(hushAt + 1);
    expect(m.play).toHaveBeenCalledWith('hush', THIN_GAIN);
    expect(m.play).not.toHaveBeenCalledWith('count', 1);
    expect(m.play).not.toHaveBeenCalledWith('pop', expect.anything());
    await vi.advanceTimersByTimeAsync(COVER.hushPin + COVER.bell);
    expect(m.play).toHaveBeenCalledWith('bell-fall', 1);
    expect(m.play).not.toHaveBeenCalledWith('pop', THIN_GAIN);
    await vi.advanceTimersByTimeAsync(RESPONSE_MS);
    expect(m.play).toHaveBeenCalledWith('pop', THIN_GAIN);
    expect(m.play).not.toHaveBeenCalledWith('bell-finish', 1);
  });
  it('the canvas names the frame it shows', async () => {
    const { doc, root } = setup();
    const { o } = slipOpts();
    playShow(root as unknown as HTMLElement, o);
    await vi.advanceTimersByTimeAsync(t0 + 1);
    expect(id(doc, 'ms-canvas').attrs['data-frame']).toBe('nearfall');
    await vi.advanceTimersByTimeAsync(HELD_MS);
    expect(id(doc, 'ms-canvas').attrs['data-frame']).toBe('crowd-hush');
    await vi.advanceTimersByTimeAsync(COVER.hushPin);
    expect(id(doc, 'ms-canvas').attrs['data-frame']).toBe('crowd');
  });
  it('Next bout cancels the cover\'s later cues', async () => {
    const { root } = setup();
    const { o, m } = slipOpts();
    const show = playShow(root as unknown as HTMLElement, o);
    await vi.advanceTimersByTimeAsync(reactAt + 30);
    m.play.mockClear();
    show.next();
    await vi.advanceTimersByTimeAsync(RESULT_MS);
    const ids = m.play.mock.calls.map((c) => c[0]);
    for (const s of ['groan', 'pop', 'bell-finish', 'pencil-tick']) expect(ids).not.toContain(s);
  });
  it('a cue never plays with Sound turned off', async () => {
    const { doc, root } = setup();
    const { o, m } = slipOpts();
    playShow(root as unknown as HTMLElement, o);
    await vi.advanceTimersByTimeAsync(reactAt + 30);
    id(doc, 'ms-sound').fire('click');
    m.play.mockClear();
    await vi.advanceTimersByTimeAsync(COVER.reactPin);
    expect(m.play.mock.calls.map((c) => c[0])).toEqual([]);
  });
  it('announces a frame\'s words', async () => {
    const { doc, root } = setup();
    const { o } = slipOpts();
    playShow(root as unknown as HTMLElement, o);
    await vi.advanceTimersByTimeAsync(hushAt + 1);
    expect(id(doc, 'ms-live').text).toBe('In a thin house, the two regulars lean in.');
  });
  it('the slip marks a fall at its time and reads the standing', async () => {
    const { doc, root } = setup();
    const { o } = slipOpts();
    playShow(root as unknown as HTMLElement, o);
    await vi.advanceTimersByTimeAsync(t0 + 1);
    expect(find(id(doc, 'ms-slip'), (x) => x.text === 'Best two falls in three')).toBeTruthy();
    expect(find(id(doc, 'ms-slip'), (x) => x.text === 'Port Quinlan Wrestling')).toBeTruthy();
    expect(id(doc, 'ms-slip-standing').text).toBe('No falls yet');
    expect(cell(doc, idB, '1').text).toBe('');
    await vi.advanceTimersByTimeAsync(reactAt + COVER.pencil - t0);
    expect(cell(doc, idB, '1').text).toBe('✓');
    expect(id(doc, 'ms-slip-standing').text).toBe('The Weasel leads');
    expect(id(doc, 'ms-slip-live').text).toBe('First fall: The Weasel.');
    await vi.advanceTimersByTimeAsync(COVER.reactPin - COVER.pencil + 400);
    expect(cell(doc, idA, '2').text).toBe('✓');
    expect(id(doc, 'ms-slip-standing').text).toBe('One fall apiece');
  });
  it('Next bout puts every fall on the slip and the final line, with no pencil sound', async () => {
    const { doc, root } = setup();
    const { o, m } = slipOpts();
    const show = playShow(root as unknown as HTMLElement, o);
    await vi.advanceTimersByTimeAsync(hushAt + 5);
    m.play.mockClear();
    show.next();
    expect(cell(doc, idB, '1').text).toBe('✓');
    expect(cell(doc, idA, '2').text).toBe('✓');
    expect(cell(doc, idA, '3').text).toBe('✓');
    expect(id(doc, 'ms-slip-standing').text).toBe('Earl Radford wins, two falls to one');
    expect(m.play.mock.calls.map((c) => c[0])).not.toContain('pencil-tick');
    expect(id(doc, 'ms-slip').removed).toBe(false);
  });
  // the deciding fall by DQ or a painted finish: the planner leaves its last frame unmarked, so the result marks it
  const dq: ShowPlan = { bouts: [{ ...covered, frames: [...covered.frames.slice(0, 4), { frame: 'count' as const, a: idA, b: idB, ms: 1200, sound: null }] }, two.bouts[1]!] };
  const resultAt = t0 + HELD_MS + COVER.hushPin + COVER.reactPin + WIDE_MS + 1200;
  it('a deciding fall the frames left unmarked ticks at the result (Small fixes 224)', async () => {
    const { doc, root } = setup();
    const { o, m } = slipOpts({ plan: dq });
    playShow(root as unknown as HTMLElement, o);
    await vi.advanceTimersByTimeAsync(resultAt - 20);
    expect(cell(doc, idA, '3').text).toBe('');
    m.play.mockClear();
    await vi.advanceTimersByTimeAsync(40);
    expect(cell(doc, idA, '3').text).toBe('✓');
    expect(m.play.mock.calls.map((c) => c[0])).toEqual(['bell-finish', 'pencil-tick']);
  });
  it('the result ticks nothing when the frames marked every fall, and nothing with Sound off (Small fixes 224)', async () => {
    const a = setup();
    const one = slipOpts();
    playShow(a.root as unknown as HTMLElement, one.o);
    await vi.advanceTimersByTimeAsync(resultAt - 20);
    one.m.play.mockClear();
    await vi.advanceTimersByTimeAsync(40);
    expect(one.m.play.mock.calls.map((c) => c[0])).not.toContain('pencil-tick');
    const b = setup();
    const off = slipOpts({ plan: dq, soundOn: false });
    playShow(b.root as unknown as HTMLElement, off.o);
    await vi.advanceTimersByTimeAsync(resultAt + 20);
    expect(off.m.play.mock.calls.map((c) => c[0])).not.toContain('pencil-tick');
  });
  it('Next bout on that bout marks the deciding fall quietly (Small fixes 224)', async () => {
    const { doc, root } = setup();
    const { o, m } = slipOpts({ plan: dq });
    const show = playShow(root as unknown as HTMLElement, o);
    await vi.advanceTimersByTimeAsync(resultAt - 600);
    m.play.mockClear();
    show.next();
    await vi.advanceTimersByTimeAsync(5);
    expect(cell(doc, idA, '3').text).toBe('✓');
    expect(m.play.mock.calls.map((c) => c[0])).not.toContain('pencil-tick');
  });
  it('loads the pencil for a falls bout with an order even when no frame carries a mark (Small fixes 224)', () => {
    const { root } = setup();
    const bare: ShowPlan = { bouts: [{ ...covered, frames: covered.frames.map(({ mark: _m, cues: _c, ...f }) => f) }] };
    const { o, m } = slipOpts({ plan: bare });
    playShow(root as unknown as HTMLElement, o);
    expect(m.ready.mock.calls.flatMap((c) => [...c[0]])).toContain('pencil-tick');
  });
  it('the slip leaves at the next bout\'s bell', async () => {
    const { doc, root } = setup();
    const { o } = slipOpts();
    const show = playShow(root as unknown as HTMLElement, o);
    await vi.advanceTimersByTimeAsync(t0 + 1);
    const slip = id(doc, 'ms-slip');
    show.next();
    expect(slip.removed).toBe(false);
    show.next();
    expect(slip.removed).toBe(true);
  });
  it('a falls bout without its order shows the standing line only, and the result at the end', async () => {
    const { doc, root } = setup();
    const noOrder: ShowPlan = { bouts: [{ ...covered, slip: { order: null, time: false }, frames: covered.frames.map(({ mark: _m, ...f }) => f) }, two.bouts[1]!] };
    const { o } = slipOpts({ plan: noOrder, matches: [{ ...falls, firstFall: undefined }] });
    const show = playShow(root as unknown as HTMLElement, o);
    await vi.advanceTimersByTimeAsync(t0 + 1);
    expect(id(doc, 'ms-slip-standing').text).toBe('No falls yet');
    show.next();
    expect(id(doc, 'ms-slip-standing').text).toBe('Earl Radford wins, two falls to one');
    expect(find(id(doc, 'ms-slip'), (x) => x.text === '✓')).toBeNull();
  });
  it('a time slip writes Time in the third column at the result', async () => {
    const { doc, root } = setup();
    const draw = { ...falls, winner: null, winnerId: undefined, falls: '1-1' as const };
    const p: ShowPlan = { bouts: [{ ...covered, slip: { order: [idB, idA], time: true }, frames: covered.frames.slice(0, 4) }, two.bouts[1]!] };
    const { o } = slipOpts({ plan: p, matches: [draw] });
    const show = playShow(root as unknown as HTMLElement, o);
    await vi.advanceTimersByTimeAsync(t0 + 1);
    show.next();
    expect(find(id(doc, 'ms-slip'), (x) => x.text === 'Time')).toBeTruthy();
    expect(id(doc, 'ms-slip-standing').text).toBe('Time: one fall apiece');
  });
});


it('keeps a missed foul separate from the decision on mute, stepping past a missing picture', async () => {
  const { doc, root } = setup();
  const caption = 'A0 chokes B0 on the rope. Keene looks away.';
  const { o } = opts({ soundOn: false, plan: { bouts: [bout(0, 2, { caption })] },
    images: (files) => files.includes('f0-1') ? null : new Map(files.map((f) => [f, {} as CanvasImageSource])) });
  const player = playShow(root as unknown as HTMLElement, o);
  await vi.advanceTimersByTimeAsync(OPEN_MS + 1);
  player.next();
  expect(id(doc, 'ms-bout').text).toContain(caption);
  expect(id(doc, 'ms-result').text).toBe('Result 0');
  expect(id(doc, 'ms-live').text).toBe(caption + ' Result 0');
});

it('waits until the decision to show the clean signal and paints it even in the opener', async () => {
  const { doc, root } = setup();
  const caption = 'Keene raises A0’s hand.';
  const decision = vi.fn(() => true);
  const { o } = opts({ decision, plan: { bouts: [bout(0, 2, { caption, captionAtBell: true })] } });
  playShow(root as unknown as HTMLElement, o);
  await vi.advanceTimersByTimeAsync(OPEN_MS + WIDE_MS + 1);
  expect(id(doc, 'ms-bout').text).not.toContain(caption);
  expect(decision).not.toHaveBeenCalled();
  await vi.advanceTimersByTimeAsync(WIDE_MS);
  expect(decision).toHaveBeenCalledTimes(1);
  expect(id(doc, 'ms-bout').text).toBe(caption);
  expect(id(doc, 'ms-result').text).toBe('Result 0');
});

describe('registered drawings in the player', () => {
  const frame = () => {
    const fp = okPlan('original');
    if (!fp.ok) throw Error(fp.reason);
    return { ...fp, plan: { ...fp.plan, pose: { scene: 'strike' as const, house: 'stands', layers: ['bodies', 'faces'] } } };
  };
  it('changes pose on the chop and cancels the recoil on skip', async () => {
    const { doc, root } = setup();
    const { o, m } = opts({ frame });
    const show = playShow(root as unknown as HTMLElement, o);
    const draws = () => id(doc, 'ms-canvas').calls.filter(x => x === 'drawImage').length;
    await vi.advanceTimersByTimeAsync(OPEN_MS + WIDE_MS / 4 - 1);
    expect(draws()).toBe(3);
    await vi.advanceTimersByTimeAsync(1);
    expect(m.play).toHaveBeenCalledWith('snd-0-0');
    expect(draws()).toBe(6);
    show.skip();
    await vi.advanceTimersByTimeAsync(WIDE_MS);
    expect(draws()).toBe(6);
  });
  it('keeps the original picture for the whole beat if even one view is late', async () => {
    const { doc, root } = setup();
    let late = true;
    const { o } = opts({ frame, images: files => late && files.includes('faces') ? null : new Map(files.map(f => [f, {} as CanvasImageSource])) });
    const show = playShow(root as unknown as HTMLElement, o);
    await vi.advanceTimersByTimeAsync(OPEN_MS + 1);
    late = false;
    await vi.advanceTimersByTimeAsync(WIDE_MS - 2);
    expect(id(doc, 'ms-canvas').calls.filter(x => x === 'drawImage')).toHaveLength(1);
    await vi.advanceTimersByTimeAsync(WIDE_MS);
    expect(id(doc, 'ms-canvas').calls.filter(x => x === 'drawImage')).toHaveLength(10);
    show.skip();
  });
});

describe('the transport', () => {
  it('keeps the rest of the frame, its hit and the ending after a minute on pause', async () => {
    const { doc, root } = setup();
    const { o, m, ends } = opts();
    playShow(root as unknown as HTMLElement, o);
    vi.advanceTimersByTime(OPEN_MS + 50);
    // On a button, Space is that button's own (I534): the browser presses it, and the show leaves the key alone.
    for (const b of ['ms-next', 'ms-skip', 'ms-sound', 'ms-prev', 'ms-main', 'ms-speed', 'ms-pause']) {
      const preventDefault = vi.fn();
      id(doc, b).fire('keydown', { key: ' ', target: id(doc, b), preventDefault });
      expect(preventDefault, b).not.toHaveBeenCalled();
      expect(id(doc, 'ms-pause').text, b).toBe('Pause');
    }
    id(doc, 'match-show').fire('keydown', { key: ' ' });
    expect(id(doc, 'ms-pause').text).toBe('Play');
    const calls = id(doc, 'ms-canvas').calls.length;
    await vi.advanceTimersByTimeAsync(60000);
    expect(id(doc, 'ms-canvas').calls).toHaveLength(calls);
    expect(m.play.mock.calls).toEqual([['bell-open']]);
    expect(m.bed).toHaveBeenLastCalledWith(null);
    id(doc, 'ms-pause').fire('click');
    vi.advanceTimersByTime(WIDE_MS * 2 - 51);
    expect(id(doc, 'ms-result').text).toBe('');
    vi.advanceTimersByTime(1);
    expect(id(doc, 'ms-result').text).toBe('Result 0');
    expect(m.play).toHaveBeenCalledWith('snd-0-0');
    await vi.runAllTimersAsync();
    expect(ends).toEqual([{ skipped: false, finishShown: false }]);
    expect(id(doc, 'ms-result').text).toBe('Result 1');
  });

  it('seeks while paused, drops abandoned timers and keeps the original Next behavior', async () => {
    const { doc, root } = setup();
    const { o, ends } = opts();
    playShow(root as unknown as HTMLElement, o);
    vi.advanceTimersByTime(OPEN_MS + 10);
    id(doc, 'ms-pause').fire('click');
    id(doc, 'ms-main').fire('click');
    expect(id(doc, 'ms-bout').text).toContain('Main event');
    id(doc, 'ms-main').fire('keydown', { key: 'ArrowLeft' });
    expect(id(doc, 'ms-bout').text).toContain('A0');
    id(doc, 'ms-next').fire('click');
    await vi.runAllTimersAsync();
    expect(id(doc, 'ms-result').text).toBe('Result 0');
    expect(ends).toHaveLength(0);
    id(doc, 'ms-pause').fire('click');
    await vi.runAllTimersAsync();
    expect(ends).toHaveLength(1);
  });

  it('retimes the remaining interval at double speed, with no late sound', async () => {
    const { doc, root } = setup();
    const onSpeed = vi.fn();
    const { o, m } = opts({ onSpeed });
    playShow(root as unknown as HTMLElement, o);
    vi.advanceTimersByTime(OPEN_MS + 100);
    id(doc, 'ms-speed').fire('click');
    expect(onSpeed).toHaveBeenCalledWith(2);
    vi.advanceTimersByTime(WIDE_MS - 51);
    expect(id(doc, 'ms-result').text).toBe('');
    vi.advanceTimersByTime(1);
    expect(id(doc, 'ms-result').text).toBe('Result 0');
    await vi.runAllTimersAsync();
    expect(m.play.mock.calls).toEqual([['bell-open']]);
    expect(m.bed.mock.calls.filter(c => c[0])).toHaveLength(1);
  });
});

it('a minute between the two finish pictures changes neither the decision nor its sound order', async () => {
  async function play(hold: boolean) {
    const { doc, root } = setup();
    const finish = vi.fn(() => true);
    const { o, m, ends } = opts({ finish, plan: { bouts: [bout(0, 1, { finish: true })] } });
    playShow(root as unknown as HTMLElement, o);
    await vi.advanceTimersByTimeAsync(OPEN_MS + WIDE_MS + 100);
    if (hold) {
      id(doc, 'ms-pause').fire('click');
      await vi.advanceTimersByTimeAsync(60000);
      expect(finish).toHaveBeenCalledTimes(1);
      expect(ends).toEqual([]);
      id(doc, 'ms-pause').fire('click');
    }
    await vi.runAllTimersAsync();
    return { ends, result: id(doc, 'ms-result').text, sounds: m.play.mock.calls, draws: finish.mock.calls.length };
  }
  const uninterrupted = await play(false);
  expect(uninterrupted.ends).toEqual([{ skipped: false, finishShown: true }]);
  expect(await play(true)).toEqual(uninterrupted);
});

describe('the announcer, the band and the hall', () => {
  /** A mixer whose calls each run two seconds and whose music runs ten. */
  const heard = (o: Partial<PlayOpts> = {}, missing: readonly string[] = []) => {
    const r = opts(o), log: string[] = [], t0 = Date.now(), at = () => Date.now() - t0;
    const has = (id: string) => !missing.includes(id);
    r.m.length.mockImplementation(ids => ids.every(has) ? ids.reduce((n, id) => n + (id.startsWith('say-') ? 2000 : 10000), 0) : 0);
    r.m.say.mockImplementation((id: string) => { log.push(`${at()} ${id}`); });
    r.m.band.mockImplementation((id: string | null) => { log.push(`${at()} band ${id}`); });
    r.m.play.mockImplementation((id: string) => { if (id.startsWith('bell')) log.push(`${at()} ${id}`); });
    return { ...r, log };
  };
  const opening = { music: 'band', says: [{ id: 'say-millbrook', at: 1900 }], ms: 5650, title: 'Millbrook Armory' };
  const called = (o: Partial<ShowPlan['bouts'][0]> = {}) => bout(0, 1, { calls: { before: ['say-one-fall'], after: ['say-winner'] }, ...o });

  it('plays the band under the night\'s title, welcomes the town, then calls the match before its bell', async () => {
    const { root, doc } = setup(), hall = new El('div', doc);
    const { o, log } = heard({ plan: { bouts: [called()] }, opening: { ...opening, hall: () => hall as unknown as Element } });
    playShow(root as unknown as HTMLElement, o);
    expect(id(doc, 'ms-bout').textContent).toBe('Millbrook Armory');
    expect(hall.removed).toBe(false);
    await vi.advanceTimersByTimeAsync(5700);
    expect(hall.removed).toBe(true);
    await vi.runAllTimersAsync();
    // The call ends at 7650 and the bell follows a breath later. The verdict comes a second after the last bell.
    expect(log).toEqual(['0 band band', '1900 say-millbrook', '5650 say-one-fall', '5650 band null', '7770 bell-open', `${7770 + WIDE_MS} bell-finish`, `${8770 + WIDE_MS} say-winner`]);
  });
  it('keeps the old second of quiet with Sound off, at double speed, or when the files are late', async () => {
    for (const change of [{ soundOn: false }, { speed: 2 as const }]) {
      const { root, doc } = setup(), { o, m } = heard({ plan: { bouts: [called()] }, opening, ...change });
      playShow(root as unknown as HTMLElement, o);
      const first = OPEN_MS / (change.speed ?? 1);
      await vi.advanceTimersByTimeAsync(first - 10);
      expect(id(doc, 'ms-canvas').getAttribute('data-frame')).toBeNull();
      await vi.advanceTimersByTimeAsync(20);
      expect(id(doc, 'ms-canvas').getAttribute('data-frame')).toBe('strike');
      await vi.runAllTimersAsync();
      expect(m.say).not.toHaveBeenCalled();
      expect(m.band.mock.calls.every(c => c[0] === null)).toBe(true);
    }
    const { root, doc } = setup(), { o, m } = heard({ plan: { bouts: [called()] }, opening }, ['band']);
    playShow(root as unknown as HTMLElement, o);
    await vi.advanceTimersByTimeAsync(1650);
    expect(id(doc, 'ms-canvas').getAttribute('data-frame')).toBe('strike');
    expect(m.say.mock.calls.map(c => c[0])).toEqual(['say-one-fall']);
    await vi.runAllTimersAsync();
  });
  it('waits for nobody when a call can\'t be heard', async () => {
    const { root, doc } = setup();
    const { o, ends } = heard({ plan: { bouts: [called()] } }, ['say-one-fall', 'say-winner']);
    playShow(root as unknown as HTMLElement, o);
    await vi.advanceTimersByTimeAsync(OPEN_MS + WIDE_MS + 10);
    expect(id(doc, 'ms-result').textContent).toBe('Result 0');
    await vi.advanceTimersByTimeAsync(RESULT_MS);
    expect(ends).toEqual([{ skipped: false, finishShown: false }]);
  });
  it('holds a result until the announcer is done, and a new champion until the band has had a moment', async () => {
    for (const [after, crowned, hold] of [[['say-draw', 'say-still'], undefined, SAY_MS + 2 * 2120], [['say-winner', 'say-new'], true, SAY_MS + 2 * 2120 + CROWN_MS]] as const) {
      const { root } = setup();
      const { o, ends, log, m } = heard({ plan: { bouts: [called({ calls: { before: [], after: [...after], ...(crowned ? { crowned } : {}) } })] } });
      playShow(root as unknown as HTMLElement, o);
      await vi.advanceTimersByTimeAsync(OPEN_MS + WIDE_MS + hold - 20);
      expect(ends).toEqual([]);
      await vi.advanceTimersByTimeAsync(40);
      expect(ends).toHaveLength(1);
      expect(log.filter(x => x.endsWith('band champion'))).toHaveLength(crowned ? 1 : 0);
      // The piece carries on over the results.
      if (crowned) { expect(m.band).toHaveBeenLastCalledWith('champion'); expect(m.stop).not.toHaveBeenCalled(); }
    }
  });
  it('lets Next bout cut the opening and a call short, and a skip silence the band', async () => {
    const { root, doc } = setup();
    const { o, m, log } = heard({ plan: { bouts: [called(), bout(1, 1, { calls: { before: ['say-main'], after: ['say-winner'] } })] }, opening });
    const player = playShow(root as unknown as HTMLElement, o);
    await vi.advanceTimersByTimeAsync(500);
    player.next();
    await vi.advanceTimersByTimeAsync(10);
    expect(id(doc, 'ms-canvas').getAttribute('data-frame')).toBe('strike');
    player.next();
    await vi.advanceTimersByTimeAsync(RESULT_MS + GAP_MS + 10);
    expect(log.filter(x => x.includes('say-')).map(x => x.split(' ')[1])).toEqual(['say-one-fall', 'say-main']);
    player.skip();
    expect(m.band).toHaveBeenLastCalledWith(null, 250);
    await vi.runAllTimersAsync();
    expect(m.say).toHaveBeenCalledTimes(2);
  });
  it('brings the bigger house up for the main event and loads only what the night needs', async () => {
    const { root } = setup();
    const { o, m } = heard({ plan: { bouts: [called(), bout(1, 1)] }, opening, bed: 'hall', mainBed: 'roar' });
    playShow(root as unknown as HTMLElement, o);
    const asked = m.ready.mock.calls.flatMap(c => [...c[0]]);
    for (const want of ['hall', 'roar', 'band', 'say-millbrook', 'say-one-fall', 'say-winner']) expect(asked).toContain(want);
    expect(asked).not.toContain('champion');
    await vi.runAllTimersAsync();
    expect(m.bed.mock.calls.map(c => c[0]).filter((x, i, all) => x !== all[i - 1])).toEqual(['hall', 'roar', null]);
  });
});
