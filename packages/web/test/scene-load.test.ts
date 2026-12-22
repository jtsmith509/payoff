import { afterEach, describe, expect, it, vi } from 'vitest';
import { arenaInsideSvg, marqueeSwapSvg, roadSceneSvg, sceneOf, setSceneSource, titleArtSvg } from '../src/art';
import { sceneLoader } from '../src/scene-load';
import { fakeSource } from './scene-fixture';

const road = { ...fakeSource('road')!, base: 'scenes/road.12345678.webp', variants: { snow: 'scenes/snow.11111111.webp' },
  layers: { car: { ...fakeSource('road')!.layers.car!, href: 'scenes/car.22222222.webp' } } };
const draw = (snow = false) => roadSceneSvg({ key: 'trip', day: 'Mon', town: 'Fairview', label: 'Mon in Fairview', snow });

function visit() {
  const frames: (() => void)[] = [];
  const images: FakeImage[] = [];
  class FakeImage {
    src = '';
    naturalWidth = 600;
    onload!: () => void;
    onerror!: () => void;
    constructor() { images.push(this); }
  }
  vi.stubGlobal('Image', FakeImage);
  vi.stubGlobal('requestAnimationFrame', (run: () => void) => frames.push(run));
  const repaint = vi.fn();
  const { ready } = sceneLoader(repaint);
  setSceneSource(id => id === 'road' ? road : fakeSource(id), ready);
  return { images, frames, repaint, ready };
}

afterEach(() => {
  vi.unstubAllGlobals();
  setSceneSource(null);
});

describe('scene files', () => {
  it('keeps the index and both title paintings available without a request', () => {
    const { images } = visit();
    expect(sceneOf('road')).toEqual(road);
    for (const shape of ['strip', 'tall'] as const) expect(titleArtSvg(shape)).toContain('href="data:base"');
    expect(images).toHaveLength(0);
  });

  it('loads the selected painting and layers once, showing only the ground until all are ready in one frame', () => {
    const { images, frames, repaint } = visit();
    expect(draw(true)).toContain('aria-label="Mon in Fairview"');
    expect(draw(true)).toContain('data-ground');
    expect(draw(true)).not.toMatch(/<image|<path/);
    expect(images.map(i => i.src).sort()).toEqual([road.layers.car.href, road.variants.snow]);
    images[0]!.onload();
    expect(draw(true)).toContain('data-ground');
    expect(draw(true)).not.toMatch(/<image|<path/);
    images[1]!.onload();
    expect(frames).toHaveLength(1);
    expect(repaint).not.toHaveBeenCalled();
    frames.shift()!();
    expect(repaint).toHaveBeenCalledOnce();
    expect(draw(true)).toContain(road.variants.snow);
    expect(draw(true)).toContain(road.layers.car.href);
    expect(images).toHaveLength(2);
  });

  it('letters the first stop before the road arrives and leaves the drive-in layers to the week turn', () => {
    const { images } = visit();
    const home = (layout: 'open' | 'pair') => roadSceneSvg({ home: layout, key: 'trip', day: 'Monday', town: 'Fairview', label: 'Monday in Fairview' });
    expect(home('open')).toContain('MONDAY · FAIRVIEW');
    expect(home('open')).not.toContain('<image');
    images[0]!.onload();
    for (const layout of ['open', 'pair'] as const) {
      expect(home(layout)).toContain(road.base);
      expect(home(layout)).toContain('MONDAY · FAIRVIEW');
    }
    expect(images.map(i => i.src)).toEqual([road.base]);
  });

  it('uses only the layers actually shown in the house and the marquee', () => {
    setSceneSource(fakeSource, url => !['data:belt', 'data:sro', 'data:arm'].includes(url));
    const house = { key: 'night', attendance: 2200, capacity: 4000, label: 'House' };
    expect(arenaInsideSvg(house)).toContain(' painted');
    expect(arenaInsideSvg({ ...house, belt: true })).not.toContain('<image');
    expect(arenaInsideSvg({ ...house, attendance: 4000 })).not.toContain('<image');
    const bill = { key: 'bill', label: 'Bill', top: 'PQW', left: { was: 'Hale' }, right: { was: 'Kruger' } };
    expect(marqueeSwapSvg(bill)).toContain(' painted');
    expect(marqueeSwapSvg({ ...bill, right: { ...bill.right, now: 'Mercer' } })).not.toContain('<image');
  });

  it('keeps a failed variant flat without blocking the ordinary scene, and never retries unreadable files', () => {
    const { images, ready } = visit();
    draw(true);
    draw();
    images.find(i => i.src === road.variants.snow)!.onerror();
    images.find(i => i.src === road.base)!.onload();
    images.find(i => i.src === road.layers.car.href)!.onload();
    expect(draw(true)).not.toContain('<image');
    expect(draw()).toContain(road.base);
    const bad = 'scenes/bad.00000000.webp';
    expect(ready(bad)).toBeFalsy();
    images.at(-1)!.naturalWidth = 0;
    images.at(-1)!.onload();
    expect(ready(bad)).toBeFalsy();
    expect(images).toHaveLength(4);
  });
});
