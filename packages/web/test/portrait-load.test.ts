import { afterEach, describe, expect, it, vi } from 'vitest';
import { inkPortraitSvg, paintedBust, portraitSvg, setPaintedSource } from '../src/art';
import { portraitBase, portraitLoader } from '../src/portrait-load';

const face = { key: 'weasel', head: 'weasel.head.1234abcd.webp', bust: 'weasel.bust.5678abcd.webp' };

function visit() {
  const frames: (() => void)[] = [];
  const images: FakeImage[] = [];
  class FakeImage {
    src = '';
    naturalWidth = 144;
    onload!: () => void;
    onerror!: () => void;
    constructor() { images.push(this); }
  }
  vi.stubGlobal('Image', FakeImage);
  vi.stubGlobal('requestAnimationFrame', (draw: () => void) => frames.push(draw));
  const repaint = vi.fn();
  const load = portraitLoader('portraits/', repaint);
  return { load, images, frames, repaint };
}

afterEach(() => {
  vi.unstubAllGlobals();
  setPaintedSource(null);
});

describe('portrait files', () => {
  it('starts at the site root on the game hosts and on pinned builds, beside the page elsewhere', () => {
    for (const hostname of ['payoffwrestling.com', 'beta.payoffwrestling.com', 'www.payoffwrestling.com']) {
      expect(portraitBase({ hostname })).toBe('/portraits/');
    }
    expect(portraitBase({ hostname: 'preview.workers.dev', pathname: '/b/012abcd/' })).toBe('/portraits/');
    for (const hostname of ['', 'localhost', 'notpayoffwrestling.com', 'preview.workers.dev']) {
      expect(portraitBase({ hostname, pathname: '/folder/payoff.html' })).toBe('portraits/');
    }
  });

  it('shares each pending and loaded file and repaints once for a frame of arrivals', () => {
    const { load, images, frames, repaint } = visit();
    expect(load(null, 'head')).toBeNull();
    expect(load(face, 'head')).toEqual({ pending: true });
    expect(load({ ...face }, 'head')).toEqual({ pending: true });
    expect(load(face, 'bust')).toEqual({ pending: true });
    expect(images.map(i => i.src)).toEqual(['portraits/' + face.head, 'portraits/' + face.bust]);
    images[0]!.onload();
    expect(load(face, 'head')).toMatchObject({ key: 'weasel', head: 'portraits/' + face.head });
    expect(load(face, 'bust')).toEqual({ pending: true, preview: 'portraits/' + face.head });
    images[1]!.onload();
    expect(load(face, 'bust')).toMatchObject({ bust: 'portraits/' + face.bust });
    expect(images).toHaveLength(2);
    expect(repaint).not.toHaveBeenCalled();
    expect(frames).toHaveLength(1);
    frames.shift()!();
    expect(repaint).toHaveBeenCalledOnce();
  });

  it('leaves an undecodable HTML response and a zero-width image flat until the next visit', () => {
    const { load, images } = visit();
    load(face, 'head');
    load(face, 'bust');
    images[0]!.onerror();
    images[1]!.naturalWidth = 0;
    images[1]!.onload();
    expect(load(face, 'head')).toBeNull();
    expect(load(face, 'bust')).toBeNull();
    expect(images).toHaveLength(2);
  });

  it('keeps a large face, an ink print and the TV guest waiting for the bust even with the head loaded', () => {
    const { load, images } = visit();
    setPaintedSource((_id, part) => load(face, part));
    expect(portraitSvg('C0004', 48)).toContain('data-wait-face');
    expect(portraitSvg('C0004', 48)).not.toMatch(/<path|<image/);
    images[0]!.onload();
    expect(portraitSvg('C0004', 48)).toContain('portraits/' + face.head);
    expect(portraitSvg('C0004', 128)).toContain('portraits/' + face.head);
    expect(inkPortraitSvg('C0004', 88, {}, '#000000', '#ffffff')).toContain('portraits/' + face.head);
    expect(paintedBust('C0004')).toEqual({ pending: true, preview: 'portraits/' + face.head });
    images[1]!.onload();
    expect(portraitSvg('C0004', 128)).toContain('portraits/' + face.bust);
    expect(inkPortraitSvg('C0004', 88, {}, '#000000', '#ffffff')).toContain('portraits/' + face.bust);
    expect(paintedBust('C0004')).toBe('portraits/' + face.bust);
  });
});
