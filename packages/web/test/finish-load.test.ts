import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { loadFinishImages, readyFinishImages, anyFailed, finishBase, loadImages, loadedImages, prefetch, retryFailed } from '../src/finish-load';

/**
 * A stand-in for the browser's Image: it loads (or errors, for a name with "missing" in it) a tick after `src` is set,
 * the way an <img> answers. A real host answers a missing hashed file with the HTML page and a 200, which an <img>
 * can't decode: it errors, as here.
 */
class FakeImage {
  static made: string[] = [];
  onload: (() => void) | null = null;
  onerror: (() => void) | null = null;
  naturalWidth = 0;
  decoding = '';
  #src = '';
  get src() { return this.#src; }
  set src(v: string) {
    this.#src = v;
    FakeImage.made.push(v);
    setTimeout(() => {
      if (v.includes('missing')) { this.onerror?.(); return; }
      this.naturalWidth = v.includes('zerowidth') ? 0 : 10;
      this.onload?.();
    }, 0);
  }
}
const g = globalThis as { Image?: unknown };
let was: unknown;
beforeEach(() => { was = g.Image; g.Image = FakeImage; FakeImage.made = []; });
afterEach(() => { g.Image = was; });

describe('finish-load', () => {
  it('finishBase: the site root on payoffwrestling.com hosts, relative elsewhere', () => {
    for (const h of ['payoffwrestling.com', 'beta.payoffwrestling.com', 'www.payoffwrestling.com']) expect(finishBase({ hostname: h })).toBe('/finishes/');
    for (const h of ['claude.ai', '127.0.0.1', 'payoff.jtsmith509.workers.dev', 'notpayoffwrestling.com', 'payoffwrestling.com.evil.io']) expect(finishBase({ hostname: h })).toBe('finishes/');
  });

  it('finishBase: a pinned /b/<build>/ page resolves against the site root on any host', () => {
    for (const h of ['claude.ai', 'payoff.jtsmith509.workers.dev', 'preview.example.pages.dev']) {
      expect(finishBase({ hostname: h, pathname: '/b/0a1b2c3/' })).toBe('/finishes/');
      expect(finishBase({ hostname: h, pathname: '/b/0a1b2c3/index.html' })).toBe('/finishes/');
      expect(finishBase({ hostname: h, pathname: '/payoff.html' })).toBe('finishes/');
      expect(finishBase({ hostname: h, pathname: '/bb/x' })).toBe('finishes/');
    }
  });

  it('a file that loads with no width is unreadable, and counts as failed', async () => {
    await expect(loadImages(['zerowidth.eeeeeeee.webp'], 'finishes/')).rejects.toThrow(/unreadable/);
    expect(anyFailed(['zerowidth.eeeeeeee.webp'], 'finishes/')).toBe(true);
  });

  it('a slow file stays pending until the browser settles it', async () => {
    const files = ['late.webp'];
    const images = loadImages(files, 'finishes/');
    expect(loadedImages(files, 'finishes/')).toBeNull();
    expect(anyFailed(files, 'finishes/')).toBe(false);
    expect(await images).toEqual(loadedImages(files, 'finishes/'));
  });

  it('loadImages: a map by file name, each file fetched from the base', async () => {
    const m = await loadImages(['a.11111111.webp', 'b.22222222.webp'], 'finishes/');
    expect([...m.keys()]).toEqual(['a.11111111.webp', 'b.22222222.webp']);
    expect(FakeImage.made).toEqual(['finishes/a.11111111.webp', 'finishes/b.22222222.webp']);
  });

  it('loadImages is memoized per file: a second call reuses the first load', async () => {
    const one = loadImages(['memo.33333333.webp'], '/finishes/');
    const two = loadImages(['memo.33333333.webp', 'other.44444444.webp'], '/finishes/');
    const [a, b] = await Promise.all([one, two]);
    expect(FakeImage.made.filter((s) => s.includes('memo.'))).toEqual(['/finishes/memo.33333333.webp']);
    expect(a.get('memo.33333333.webp')).toBe(b.get('memo.33333333.webp'));
  });

  it('loadImages rejects when any file fails (an <img> fed the host\'s HTML page errors)', async () => {
    await expect(loadImages(['ok.55555555.webp', 'missing.66666666.webp'], 'finishes/')).rejects.toThrow(/missing\.66666666\.webp/);
  });

  it('a failed file stays failed for the visit: no second fetch', async () => {
    await expect(loadImages(['missing.77777777.webp'], 'finishes/')).rejects.toThrow();
    await expect(loadImages(['missing.77777777.webp'], 'finishes/')).rejects.toThrow();
    expect(FakeImage.made.filter((s) => s.includes('missing.77777777'))).toHaveLength(1);
  });

  it('prefetch fills the same memo, and a failed prefetch rejects nothing', async () => {
    let unhandled = 0;
    const count = () => { unhandled++; };
    process.on('unhandledRejection', count);
    try {
      prefetch(['head-x.88888888.webp', 'missing.99999999.webp'], '/finishes/');
      await new Promise((r) => setTimeout(r, 5));
      await loadImages(['head-x.88888888.webp'], '/finishes/');
      expect(FakeImage.made.filter((s) => s.includes('head-x.'))).toHaveLength(1);
      expect(unhandled).toBe(0);
    } finally {
      process.off('unhandledRejection', count);
    }
  });

  it('loadedImages: the map at once when every file is in, null while any is pending or failed', async () => {
    expect(loadedImages(['now.aaaaaaaa.webp'], 'finishes/')).toBeNull();
    const p = loadImages(['now.aaaaaaaa.webp'], 'finishes/');
    expect(loadedImages(['now.aaaaaaaa.webp'], 'finishes/')).toBeNull();
    await p;
    expect(loadedImages(['now.aaaaaaaa.webp'], 'finishes/')?.get('now.aaaaaaaa.webp')).toBeInstanceOf(FakeImage);
    await expect(loadImages(['missing.bbbbbbbb.webp'], 'finishes/')).rejects.toThrow();
    expect(loadedImages(['now.aaaaaaaa.webp', 'missing.bbbbbbbb.webp'], 'finishes/')).toBeNull();
  });

  it('retryFailed (a new results visit): a failed file is asked for again, a loaded one is kept', async () => {
    await loadImages(['keep.cccccccc.webp'], 'finishes/');
    await expect(loadImages(['missing.dddddddd.webp'], 'finishes/')).rejects.toThrow();
    expect(anyFailed(['missing.dddddddd.webp'], 'finishes/')).toBe(true);
    retryFailed();
    expect(anyFailed(['missing.dddddddd.webp'], 'finishes/')).toBe(false);
    await expect(loadImages(['keep.cccccccc.webp', 'missing.dddddddd.webp'], 'finishes/')).rejects.toThrow();
    expect(FakeImage.made.filter((s) => s.includes('missing.dddddddd'))).toHaveLength(2);
    expect(FakeImage.made.filter((s) => s.includes('keep.cccccccc'))).toHaveLength(1);
  });
});

it('waits for ink and loads a substitute only for a file that actually failed', async () => {
  const p = { files: ['base10.webp'], strips: [{ file: 'left10.webp', fallback: 'unused10.webp' },
    { file: 'missing10.webp', fallback: 'right10.webp' }] };
  const loading = loadFinishImages(p, 'fin/', 'flash/');
  expect(readyFinishImages(p, 'fin/', 'flash/')).toBeNull();
  expect(FakeImage.made).not.toContain('fin/right10.webp');
  const images = await loading;
  expect([...images.keys()].sort()).toEqual(['base10.webp', 'left10.webp', 'right10.webp']);
  expect(FakeImage.made.sort()).toEqual(['fin/base10.webp', 'fin/right10.webp', 'flash/left10.webp', 'flash/missing10.webp']);
  expect(readyFinishImages(p, 'fin/', 'flash/')).toEqual(images);
});

it('can play a complete pair independently of strips, but needs the cage and all requested views', async () => {
  const p = { files: ['waiting.webp'], strips: [{ file: 'later.webp', fallback: 'portrait.webp' }] };
  const pose = { id: 'raise', steps: [], pose: { scene: 'raise' as const, house: 'hall.webp', layers: ['wrist.webp'],
    cage: { file: 'wire.webp', at: [0, 0] as [number, number], src: { x: 0, y: 0, w: 5, h: 5 } } } };
  await loadImages(['hall.webp', 'wrist.webp'], 'ring/');
  expect(readyFinishImages(p, 'ring/', 'flash/', [pose])).toBeNull();
  await loadImages(['wire.webp'], 'ring/');
  expect(readyFinishImages(p, 'ring/', 'flash/', [pose])?.size).toBe(3);
  expect(readyFinishImages(p, 'ring/', 'flash/', [pose, { id: 'other', steps: [] }])).toBeNull();
});

it('can play a complete cast with both ink strips while ordinary bodies are still missing', async () => {
  const p = { files: ['missing-body.webp'], strips: ['a', 'b'].map(key => ({ file: key + '.webp', fallback: 'cut-' + key })) };
  const bodies = p.strips.map(({ file }) => ({
    file: 'body-' + file, anchors: [], trunks: '#234',
    head: { file, src: { x: 0, y: 0, w: 5, h: 5 }, chin: [2, 4] as [number, number], crown: [2, 0] as [number, number], skin: '#b85' },
  }));
  const view = { id: 'belt-2', steps: [], pose: { scene: 'raise' as const, house: 'room', layers: ['referee'], bodies } };
  await loadImages(['room', 'referee', 'body-a.webp', 'body-b.webp'], 'ink/');
  await loadImages(['a.webp'], 'strips/');
  expect(readyFinishImages(p, 'ink/', 'strips/', [view])).toBeNull();
  await loadImages(['b.webp'], 'strips/');
  const ready = readyFinishImages(p, 'ink/', 'strips/', [view]);
  expect(ready?.size).toBe(6);
  await expect(loadFinishImages(p, 'ink/', 'strips/', [view])).resolves.toEqual(ready);
});

it('keeps the whole ordinary painting when a woman’s opponent arrives after the bell', async () => {
  const { planFinish } = await import('../src/finish-plan');
  const { poseFiles } = await import('../src/ringside-poses');
  const { readFileSync } = await import('node:fs');
  const { join } = await import('node:path');
  const art = (kind: string) => JSON.parse(readFileSync(join(__dirname, '../art', kind, 'derived/index.json'), 'utf8'));
  const plan = planFinish({
    kind: 'decisive', house: 'strong', cage: false,
    a: { id: 'a', build: 'lean', head: 'w-lean-30s-01', trunks: '#843a31' },
    b: { id: 'b', build: 'strong', head: 'w-strong-30s-02', trunks: '#224466' },
  }, art('finishes'), art('flashes').heads);
  if (!plan.ok) throw Error(plan.reason);
  const base = 'late/', heads = 'faces/', view = plan.result;
  const ordinary = await loadFinishImages(plan, base, heads);
  const last = view.pose!.bodies![1]!.file;
  await loadImages(poseFiles(view).filter(file => file !== last), base);
  const loading = loadImages([last], base);
  const atBell = readyFinishImages(plan, base, heads, [view]);
  expect(atBell).toEqual(ordinary);
  await loading;
  expect(atBell?.has(last)).toBe(false);
  expect(readyFinishImages(plan, base, heads, [view])?.has(last)).toBe(true);
});

it('holds the complete painting for a late giant and uses the finished drawing on the next visit', async () => {
  const strips = ['north', 'south'].map(key => ({ file: key + '.webp', fallback: key + '-head.webp' }));
  const plan = { files: ['painting.webp'], strips };
  const bodies = strips.map(({ file }, i) => ({
    file: i ? 'giant.webp' : 'light.webp', anchors: [], trunks: '#234',
    head: { file, src: { x: 0, y: 0, w: 5, h: 5 }, chin: [2, 4] as [number, number], crown: [2, 0] as [number, number], skin: '#b85' },
  }));
  const view = { id: 'decisive-2', steps: [], pose: { scene: 'raise' as const, house: 'hall', layers: ['signal'], bodies } };
  await loadFinishImages(plan, 'late/', 'faces/');
  await loadImages(['hall', 'signal', 'light.webp'], 'late/');
  const pending = loadImages(['giant.webp'], 'late/');
  const held = readyFinishImages(plan, 'late/', 'faces/', [view]);
  await pending;
  const next = readyFinishImages(plan, 'late/', 'faces/', [view]);
  expect([...held!.keys()].sort()).toEqual(['north.webp', 'painting.webp', 'south.webp']);
  expect([...next!.keys()].sort()).toEqual(['giant.webp', 'hall', 'light.webp', 'north.webp', 'signal', 'south.webp']);
});
