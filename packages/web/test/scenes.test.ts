/**
 * The painted scenes on the page (BACKLOG 76): reading the packed block, and the game's words set on the blank signs,
 * shrunk to fit and never spilling, escaped, one letter per tile where a marquee needs it.
 */
import { describe, expect, it } from 'vitest';
import { letterTiles, railLine, readSceneData, sceneText, type SceneTextBox } from '../src/scenes';

const doc = (text: string | null) => ({ getElementById: (id: string) => (id === 'scene-data' && text !== null ? { textContent: text } : null) });
const box = (b: [number, number, number, number]): SceneTextBox => ({ box: b, ink: '#142338', ground: '#F3EBDD' });
const texts = (svg: string) => [...svg.matchAll(/<text\b([^>]*)>([^<]*)<\/text>/g)].map((m) => ({ attrs: m[1]!, body: m[2]! }));
const num = (attrs: string, name: string) => Number(new RegExp(`\\b${name}="([-\\d.]+)"`).exec(attrs)?.[1]);

describe('readSceneData', () => {
  it('is empty when the block is missing, broken or another version', () => {
    expect(readSceneData(null).size).toBe(0);
    expect(readSceneData(doc(null)).size).toBe(0);
    expect(readSceneData(doc('not json')).size).toBe(0);
    expect(readSceneData(doc('{"version":2}')).size).toBe(0);
    expect(readSceneData(doc('{"version":1,"scenes":"no"}')).size).toBe(0);
  });
  it('roots file paths for the game hosts and pinned pages while keeping local and inline images intact', () => {
    const scene = { id: 'road', base: 'scenes/road.12345678.webp', variants: { snow: 'scenes/snow.12345678.webp' },
      layers: { car: { href: 'scenes/car.12345678.webp', bounds: [1, 2, 3, 4] } } };
    const title = { id: 'title', base: 'data:image/webp;base64,AAA=', variants: {}, layers: {} };
    const page = doc(JSON.stringify({ version: 1, scenes: [scene, title] }));
    for (const loc of [{ hostname: 'beta.payoffwrestling.com' }, { hostname: 'test', pathname: '/b/012abcd/' }]) {
      const map = readSceneData(page, loc);
      expect(map.get('road')?.base).toBe('/scenes/road.12345678.webp');
      expect(map.get('road')?.variants.snow).toBe('/scenes/snow.12345678.webp');
      expect(map.get('road')?.layers.car?.href).toBe('/scenes/car.12345678.webp');
      expect(map.get('title')).toEqual(title);
    }
    expect(readSceneData(page, { hostname: '', pathname: '/dir/payoff.html' }).get('road')).toEqual(scene);
  });

  it('maps each scene by its id', () => {
    const scene = { id: 'road', units: [200, 48], base: 'data:a', variants: {}, layers: {}, text: {} };
    const map = readSceneData(doc(JSON.stringify({ version: 1, scenes: [scene] })));
    expect([...map.keys()]).toEqual(['road']);
    expect(map.get('road')!.base).toBe('data:a');
  });
});

describe('sceneText', () => {
  it('sets a short line in capitals at its box height, no squeeze', () => {
    const svg = sceneText(box([0, 0, 62, 5]), 'Main event');
    expect(svg).toContain('font-size="3.90"');
    expect(svg).toContain('>MAIN EVENT</text>');
    expect(svg).toContain('class="scene-words"');
    expect(svg).toContain('fill="#142338"');
    expect(svg).not.toContain('textLength');
  });
  it('squeezes a long line to 92% of the box', () => {
    const svg = sceneText(box([0, 0, 62, 5]), 'Professor Rocco Harlan vs The Phantom Terror');
    expect(svg).toContain('textLength="57.04"');
    expect(svg).toContain('lengthAdjust="spacingAndGlyphs"');
  });
  it('stacks two lines inside the box, the second below the first', () => {
    const [a, b, ...rest] = texts(sceneText(box([125.25, 10, 58, 11.5]), ['Wednesday', 'Cedar Falls']));
    expect(rest).toEqual([]);
    expect([a!.body, b!.body]).toEqual(['WEDNESDAY', 'CEDAR FALLS']);
    const ya = num(a!.attrs, 'y'), yb = num(b!.attrs, 'y'), size = num(a!.attrs, 'font-size');
    expect(yb).toBeGreaterThan(ya);
    expect(ya - size / 2).toBeGreaterThanOrEqual(10);
    expect(yb + size / 2).toBeLessThanOrEqual(21.5);
    expect(num(a!.attrs, 'x')).toBeCloseTo(154.25, 2);
  });
  it('stacks a tall, narrow sign one letter a row', () => {
    const t = texts(sceneText({ ...box([101.5, 8, 8, 25]), vertical: true }, 'Arena'));
    expect(t.map((x) => x.body)).toEqual(['A', 'R', 'E', 'N', 'A']);
    for (const x of t) expect(x.attrs).toContain('font-size="4.25"');
  });
  it('escapes what it sets', () => {
    expect(sceneText(box([0, 0, 62, 5]), 'O\'Brien & <Co>')).toContain('>O\'BRIEN &amp; &lt;CO&gt;</text>');
  });
});

describe('letterTiles', () => {
  it('sets one letter a tile, equal tiles, flush to the end', () => {
    const t = texts(letterTiles(box([0, 0, 59.25, 8.75]), 'Kruger', 'end', () => 'mq-new'));
    expect(t.map((x) => x.body)).toEqual(['K', 'R', 'U', 'G', 'E', 'R']);
    const xs = t.map((x) => num(x.attrs, 'x'));
    for (let k = 1; k < xs.length; k++) expect(xs[k]! - xs[k - 1]!).toBeCloseTo(5.425, 1);
    expect(xs[5]).toBeCloseTo(59.25 - 5.425 / 2, 1);
    t.forEach((x, k) => { expect(x.attrs).toContain('class="scene-words mq-new"'); expect(x.attrs).toContain(`--i:${k}`); });
  });
  it('numbers the letters on from a given slot, and sizes the tiles by the slot count', () => {
    const t = texts(letterTiles(box([0, 0, 59.25, 8.75]), 'Hale', 'start', () => 'mq-new', { from: 6, count: 6 }));
    expect(t.map((x) => /--i:(\d+)/.exec(x.attrs)![1])).toEqual(['6', '7', '8', '9']);
    expect(num(t[0]!.attrs, 'x')).toBeCloseTo(5.425 / 2, 1);
  });
  it('shrinks the tiles to fit a long name', () => {
    const t = texts(letterTiles(box([0, 0, 59.25, 8.75]), 'Professor Harlan', 'middle'));
    const xs = t.map((x) => num(x.attrs, 'x'));
    expect(xs[0]! - (xs[1]! - xs[0]!) / 2).toBeGreaterThanOrEqual(-0.01);
    expect(xs.at(-1)! + (xs[1]! - xs[0]!) / 2).toBeLessThanOrEqual(59.26);
    expect(t[0]!.attrs).toContain('class="scene-words"');
  });
});

describe('railLine', () => {
  const nums = (attrs: string, name: string) => new RegExp(`\\b${name}="([^"]*)"`).exec(attrs)![1]!.split(' ').map(Number);
  const panel = box([47.75, 39, 62, 5]);
  it('hangs one line as one piece of text, each letter in its own place', () => {
    const [t, ...more] = texts(railLine(panel, 'Kruger vs Hale'));
    expect(more).toEqual([]);
    expect(t!.body).toBe('KRUGER VS HALE');
    for (const name of ['x', 'y', 'rotate']) expect(nums(t!.attrs, name)).toHaveLength(14);
    const xs = nums(t!.attrs, 'x');
    for (let k = 1; k < xs.length; k++) expect(xs[k]).toBeGreaterThan(xs[k - 1]!);
    expect((xs[0]! + xs.at(-1)!) / 2).toBeCloseTo(47.75 + 31, 0);
  });
  it('spaces letters by their width, so an I takes less room than a W', () => {
    const [t] = texts(railLine(panel, 'IIWW'));
    const xs = nums(t!.attrs, 'x');
    expect(xs[1]! - xs[0]!).toBeLessThan(0.55 * (xs[3]! - xs[2]!));
  });
  it('hangs them a little unevenly, the same way on every redraw', () => {
    const line = railLine(panel, 'PQW WRESTLING'), [t] = texts(line);
    expect(railLine(panel, 'PQW WRESTLING')).toBe(line);
    const tilt = nums(t!.attrs, 'rotate'), ys = nums(t!.attrs, 'y');
    expect(new Set(tilt).size).toBeGreaterThan(6);
    for (const a of tilt) expect(Math.abs(a)).toBeLessThanOrEqual(1.6);
    expect(Math.max(...ys) - Math.min(...ys)).toBeGreaterThan(0.02);
    expect(Math.max(...ys) - Math.min(...ys)).toBeLessThan(0.4);
  });
  it('shrinks a long bill to stay on the glass', () => {
    const long = 'THUNDERBOLT VS THE MASKED STRANGLER OF PORT QUINLAN', [t] = texts(railLine(panel, long));
    const xs = nums(t!.attrs, 'x'), size = num(t!.attrs, 'font-size');
    expect(xs[0]! - size / 2).toBeGreaterThanOrEqual(47.75);
    expect(xs.at(-1)! + size / 2).toBeLessThanOrEqual(47.75 + 62);
  });
  it('escapes what it hangs', () => { expect(railLine(panel, 'A & <B>')).toContain('>A &amp; &lt;B&gt;</text>'); });
});

describe('the words\' face', () => {
  // Safari and Firefox needn't resolve var() inside an SVG presentation attribute; the signs name the face outright,
  // as the rest of the drawn art does, so no browser falls back to the wider body face and spills a sign.
  const box: SceneTextBox = { box: [0, 0, 60, 10], ink: '#1a1a1a', ground: '#f3ebdd' };
  it('names Big Shoulders Display literally on signs and tiles', () => {
    for (const svg of [sceneText(box, 'LAMPLIGHT'), letterTiles(box, 'HALE', 'middle'), railLine(box, 'HALE')]) {
      expect(svg).toContain('font-family="Big Shoulders Display, Arial Narrow, sans-serif"');
      expect(svg).not.toContain('var(');
    }
  });
});
