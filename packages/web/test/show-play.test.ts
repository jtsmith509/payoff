import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { FlashPlan } from '../src/flash-plan';
import { FINISH_MS, FIRST_WAIT_MS, GAP_MS, HIT_MS, OPEN_MS, RESULT_MS, WIDE_MS, type ShowPlan } from '../src/show-plan';
import type { Mixer } from '../src/show-sound';
import { playShow, type PlayOpts } from '../src/show-play';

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
const bout = (index: number, frames: number, o: Partial<ShowPlan['bouts'][0]> = {}) => ({
  index, ids: [`a${index}`, `b${index}`] as [string, string], title: index === 1 ? 'Main event' : `Bout ${index + 1} of 2`,
  frames: Array.from({ length: frames }, (_, i) => ({ frame: 'strike' as const, a: `a${index}`, b: `b${index}`, ms: WIDE_MS, sound: `snd-${index}-${i}` })),
  finish: false, result: `Result ${index}`, ...o,
});
const plan: ShowPlan = { bouts: [bout(0, 2), bout(1, 2)] };

const mixer = () => {
  const m = { ready: vi.fn((_ids: readonly string[]) => Promise.resolve()), play: vi.fn(), bed: vi.fn(), mute: vi.fn(), stop: vi.fn() };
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
  it('opens the dialog with the night line and starts the bed, then shows the first bout', async () => {
    const { doc, root } = setup();
    const { o, m } = opts();
    playShow(root as unknown as HTMLElement, o);
    expect(id(doc, 'match-show').open).toBe(true);
    expect(id(doc, 'ms-night').text).toBe('Friday, Dunmore');
    expect(m.bed).toHaveBeenCalledWith('house-strong');
    expect(id(doc, 'ms-next').focused).toBe(true);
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

  it('plays a frame at its hit: the burst flashes, the sound plays, the push-in lasts HIT_MS', async () => {
    const { doc, root } = setup();
    const { o, m } = opts();
    playShow(root as unknown as HTMLElement, o);
    await vi.advanceTimersByTimeAsync(OPEN_MS);
    expect(m.play).not.toHaveBeenCalled();
    await vi.advanceTimersByTimeAsync(WIDE_MS * 0.25);
    expect(m.play).toHaveBeenCalledWith('snd-0-0');
    expect(id(doc, 'ms-canvas').hasAttribute('data-hit')).toBe(true);
    await vi.advanceTimersByTimeAsync(HIT_MS);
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
    expect(m.play).toHaveBeenCalledWith('bell-finish');
    expect(m.play).toHaveBeenCalledWith('pop');
    expect(ends).toEqual([{ skipped: false, finishShown: true }]);
  });

  it('a finish that cannot draw leaves finishShown false and costs no time', async () => {
    const { root } = setup();
    const withFinish: ShowPlan = { bouts: [bout(0, 1, { finish: true })] };
    const { o, ends } = opts({ plan: withFinish, finish: () => false });
    playShow(root as unknown as HTMLElement, o);
    await vi.advanceTimersByTimeAsync(OPEN_MS + WIDE_MS + RESULT_MS + 10);
    expect(ends).toEqual([{ skipped: false, finishShown: false }]);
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
