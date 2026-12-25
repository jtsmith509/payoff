/** The art's two repairs (I512) on drawings small enough to read: arms bent apart, and paint in the wrong layer put right. */
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import sharp from 'sharp';
import { describe, expect, it } from 'vitest';
import { apart, cleanBody, inside, lineAt, patches, slideAt } from '../art/body-layers';
import type { Pixels } from '../art/raster';

type RGBA = [number, number, number, number];
const NONE: RGBA = [0, 0, 0, 0], LINE: RGBA = [20, 28, 50, 255], FLESH: RGBA = [205, 155, 100, 255], CREAM: RGBA = [244, 232, 207, 255];
const SKIN: RGBA = [208, 208, 208, 255], CLOTH: RGBA = [200, 200, 200, 255], THIN: RGBA = [250, 250, 250, 115];
/** One letter a pixel. */
const draw = (rows: string[], key: Record<string, RGBA>): Pixels =>
  ({ data: Buffer.from(rows.flatMap((r) => [...r].flatMap((c) => key[c] ?? NONE))), w: rows[0]!.length, h: rows.length });
const at = (p: Pixels, x: number, y: number) => [...p.data.subarray((y * p.w + x) * 4, (y * p.w + x) * 4 + 4)];
const alphas = (p: Pixels) => Array.from({ length: p.h }, (_, y) => Array.from({ length: p.w }, (_, x) => (at(p, x, y)[3]! > 128 ? '#' : '.')).join(''));
const blank = (n: number, m: number) => Array.from({ length: m }, () => '.'.repeat(n));

describe('arms bent apart', () => {
  it('slides nothing before the arm starts, and eases into a straight rise', () => {
    expect(slideAt(5, [10, 30, 8])).toBe(0);
    expect(slideAt(30, [10, 30, 8])).toBeCloseTo(8);
    expect(slideAt(20, [10, 30, 8])).toBeLessThan(4);
    expect(slideAt(20, [30, 10, 8])).toBeCloseTo(slideAt(20, [10, 30, 8]));
    expect(slideAt(20)).toBe(0);
  });
  it('reads a split line level past its ends', () => {
    expect([0, 10, 15, 20, 40].map((x) => lineAt([[20, 8], [10, 4]], x))).toEqual([4, 4, 6, 8, 8]);
  });
  it('raises the near arm over the far one and leaves the shoulder alone', () => {
    const arm = draw(['........', '........', '........', 'ffffffff', 'nnnnnnnn', '........'], { f: [90, 90, 90, 255], n: [200, 200, 200, 255] });
    const out = apart(arm, { line: [[0, 4], [7, 4]], near: [2, 6, 2] });
    for (let y = 0; y < 6; y++) for (let x = 0; x < 3; x++) expect(at(out, x, y)).toEqual(at(arm, x, y));
    expect(at(out, 6, 2)).toEqual([200, 200, 200, 255]);
    expect(at(out, 6, 4)[3]).toBe(0);
    expect(at(out, 6, 3)).toEqual([90, 90, 90, 255]);
    expect(at(arm, 6, 2)[3]).toBe(0);
  });
  it('keeps the part of a layer inside a shape', () => {
    const all = draw(['####', '####', '####', '####'], { '#': SKIN });
    expect(alphas(inside(all, [[1, 1], [3, 1], [3, 3], [1, 3]]))).toEqual(['....', '.##.', '.##.', '....']);
  });
});

describe('paint in the wrong layer', () => {
  it('finds each separate patch', () => {
    expect(patches(Uint8Array.from([1, 1, 0, 0, 0, 0, 0, 1, 0]), 3).map((p) => p.length)).toEqual([2, 1]);
  });

  const body = (flecks: string[]) => {
    const h = 24, w = 24, skin = Array.from({ length: h }, (_, y) => (y < 14 ? '#'.repeat(w) : '.'.repeat(w)));
    const cloth = Array.from({ length: h }, (_, y) => flecks[y] ?? (y >= 14 ? '#'.repeat(w) : '.'.repeat(w)));
    return { ink: draw(blank(w, h), {}), skin: draw(skin, { '#': SKIN }), trunks: draw(cloth, { '#': CLOTH }) };
  };
  it('gives a fleck of trunks colour on an arm back to the arm, and keeps the trunks', () => {
    const b = body(['', '', '', '', '.........##.............', '.........##.............'].map((r) => r || '.'.repeat(24)));
    expect(cleanBody(b.ink, b.skin, b.trunks).specks).toBe(4);
    expect(at(b.trunks, 9, 4)[3]).toBe(0);
    expect(at(b.skin, 9, 4)).toEqual(SKIN);
    expect(at(b.trunks, 12, 18)).toEqual(CLOTH);
  });
  it('keeps a small strap that is named, and drops a big stray that is', () => {
    const strap = Array.from({ length: 24 }, (_, y) => (y >= 4 && y < 8 ? '.........####...........' : ''.padEnd(24, '.'))).slice(0, 10);
    const kept = body(strap);
    expect(cleanBody(kept.ink, kept.skin, kept.trunks, { cloth: [[10.5, 5.5]] }).specks).toBe(0);
    expect(at(kept.trunks, 10, 5)).toEqual(CLOTH);
    const wide = body(Array.from({ length: 10 }, (_, y) => (y >= 2 && y < 9 ? '........#######.........' : ''.padEnd(24, '.'))));
    expect(cleanBody(wide.ink, wide.skin, wide.trunks).specks).toBe(0);
    const named = body(Array.from({ length: 10 }, (_, y) => (y >= 2 && y < 9 ? '........#######.........' : ''.padEnd(24, '.'))));
    expect(cleanBody(named.ink, named.skin, named.trunks, { stray: [[11.5, 5.5]] }).specks).toBeGreaterThan(40);
    expect(at(named.trunks, 11, 5)[3]).toBe(0);
  });
  it('turns a thread of trunks colour along the edge into outline', () => {
    const w = 20, rows = Array.from({ length: 20 }, (_, y) => (y < 4 ? '.'.repeat(w) : '#'.repeat(w)));
    const ink = draw(blank(w, 20), {}), skin = draw(rows, { '#': SKIN });
    const trunks = draw(Array.from({ length: 20 }, (_, y) => (y === 3 ? '#'.repeat(10).padEnd(w, '.') : y > 12 ? '#'.repeat(w) : '.'.repeat(w))), { '#': CLOTH });
    cleanBody(ink, skin, trunks);
    expect(at(trunks, 5, 3)[3]).toBe(0);
    expect(at(ink, 5, 3)).toEqual([20, 28, 50, 255]);
    expect(at(skin, 5, 3)[3]).toBe(0);
  });

  it("moves the painting's own flesh into the skin, and leaves laces, a belt's gold and the outline", () => {
    const rows = ['LSSSSSSL', 'LSSSSSSL', 'LSSSSSSL', 'LFFFFFFL', 'LFFFFFFL', 'LLLLLLLL', 'LLLCCLLL', 'LLLLLLLL'];
    const ink = draw(rows, { L: LINE, F: FLESH, C: CREAM }), skin = draw(rows, { S: SKIN });
    expect(cleanBody(ink, skin).flesh).toBeGreaterThanOrEqual(12);
    expect(at(skin, 3, 3)).toEqual([208, 208, 208, 255]);
    expect(at(skin, 3, 6)[3]).toBe(0);
    expect(at(skin, 0, 3)[3]).toBe(0);
  });
  it('takes flesh named beside the gold it runs into', () => {
    const rows = ['LGGGGGGGGL', 'LGGGGGGGGL', 'LGGGGGFFFF', 'LGGGGGFFFF', 'LLLLLLLLLL', 'LLLLLLLLLL'], key = { L: LINE, G: [214, 168, 66, 255] as RGBA, F: FLESH };
    const plain = { ink: draw(rows, key), skin: draw(blank(10, 6), {}) };
    expect(cleanBody(plain.ink, plain.skin).flesh).toBe(0);
    expect(cleanBody(plain.ink, plain.skin, undefined, { flesh: [[5.5, 1.5], [10, 1.5], [10, 4], [5.5, 4]] }).flesh).toBeGreaterThanOrEqual(8);
    expect(at(plain.skin, 7, 3)[3]).toBe(255);
    expect(at(plain.skin, 2, 1)[3]).toBe(0);
  });

  it("makes chalky shine a lighter grey of the skin, which takes the wrestler's colour", () => {
    const rows = ['SSSS', 'SHHS', 'SHHS', 'SSSS'];
    const ink = draw(rows, { H: CREAM }), skin = draw(rows, { S: SKIN, H: THIN });
    expect(cleanBody(ink, skin).shine).toBe(4);
    const [v, , , a] = at(skin, 1, 1);
    expect(a).toBe(255);
    expect(v).toBeGreaterThan(208);
  });
  it('closes a hairline between two pieces of skin and never touches a drawn line', () => {
    const rows = ['SSSS', 'SSSS', 'DDDD', 'SSSS', 'SSSS'], dim: RGBA = [105, 105, 105, 127];
    const gap = { ink: draw(rows, { D: [105, 78, 50, 128] }), skin: draw(rows, { S: SKIN, D: dim }) };
    cleanBody(gap.ink, gap.skin);
    expect(at(gap.skin, 1, 2)).toEqual(SKIN);
    const line = { ink: draw(rows, { D: LINE }), skin: draw(rows, { S: SKIN, D: dim }) };
    cleanBody(line.ink, line.skin);
    expect(at(line.skin, 1, 2)).toEqual(dim);
  });
});

/** The pictures the game loads, read back: every figure's ink, skin and trunks where they lie on the 720 × 432 page. */
describe('the art the game loads', () => {
  interface Placed { file: string; src: { x: number; y: number; w: number; h: number }; at: [number, number] }
  type Fig = Record<'ink' | 'skin' | 'trunks' | 'front' | 'frontSkin' | 'over', Placed | undefined>;
  const read = async (dir: string, l: Placed) => {
    const { data } = await sharp(join(dir, l.file)).extract({ left: l.src.x, top: l.src.y, width: l.src.w, height: l.src.h }).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
    const full = Buffer.alloc(720 * 432 * 4);
    for (let y = 0; y < l.src.h; y++) data.copy(full, ((l.at[1] + y) * 720 + l.at[0]) * 4, y * l.src.w * 4, (y + 1) * l.src.w * 4);
    return full;
  };
  const lum = (p: Buffer, i: number) => 0.24 * p[i * 4]! + 0.66 * p[i * 4 + 1]! + 0.1 * p[i * 4 + 2]!;

  for (const [kind, key] of [['flashes', 'frames'], ['finishes', 'paintings']] as const) {
    it(`${kind}: no body wears the painting's own flesh, chalk for shine or specks of its trunks`, async () => {
      const dir = join(__dirname, '../art', kind, 'derived');
      expect(existsSync(dir)).toBe(true);
      const all = JSON.parse(readFileSync(join(dir, 'index.json'), 'utf8'))[key] as Record<string, { figures?: Record<'a' | 'b', Record<string, Fig>> }>;
      const wrong: string[] = [];
      for (const [id, f] of Object.entries(all)) for (const side of ['a', 'b'] as const) for (const [build, fig] of Object.entries(f.figures?.[side] ?? {})) {
        if (!fig.ink || !fig.skin) continue;
        const [ink, skin, trunks] = [await read(dir, fig.ink), await read(dir, fig.skin), fig.trunks ? await read(dir, fig.trunks) : Buffer.alloc(720 * 432 * 4)];
        let chalk = 0, flesh = 0;
        // Dots and threads of trunks colour, too thin to be cloth, with skin around them.
        const cloth = Uint8Array.from({ length: 720 * 432 }, (_, i) => (trunks[i * 4 + 3]! > 60 ? 1 : 0));
        const solid = (i: number) => [-721, -720, -719, -1, 0, 1, 719, 720, 721].every((d) => cloth[i + d]);
        const specks = patches(cloth, 720).filter((p) => !p.some(solid) && p.filter((i) => [-2, 2, -1440, 1440].some((d) => skin[(i + d) * 4 + 3]! > 100)).length > p.length / 2).reduce((n, p) => n + p.length, 0);
        for (let i = 0; i < 720 * 432; i++) {
          const [a, s, t] = [ink[i * 4 + 3]!, skin[i * 4 + 3]!, trunks[i * 4 + 3]!];
          if (a > 200 && s > 40 && s < 200 && t < 40 && lum(ink, i) > 170) chalk++;
          // The old flesh is far redder than cream laces, and gold is far yellower.
          const [r, g, b] = [ink[i * 4]!, ink[i * 4 + 1]!, ink[i * 4 + 2]!];
          if (a > 200 && s < 40 && t < 40 && r > 170 && r - b > 70 && r - b < 125 && g / r > 0.68 && g / r < 0.8) flesh++;
        }
        const limit = id.startsWith('belt') && side === 'a' ? 700 : 60;
        if (chalk > 40 || flesh > limit || specks > 60) wrong.push(`${id} ${side} ${build}: chalk ${chalk}, flesh ${flesh}, specks ${specks}`);
      }
      expect(wrong).toEqual([]);
    }, 60_000);
  }

  /** The moving bodies pack skin, trunks and fixed details side by side, three drawings down. */
  it('the moving bodies: no lit skin runs on into the details, which never take a colour, and nothing floats free', async () => {
    const dir = join(__dirname, '../art/poses/derived'), casts = JSON.parse(readFileSync(join(dir, 'bodies.json'), 'utf8')) as Record<string, Record<string, string | { file: string }>>;
    const files = new Set(Object.values(casts).flatMap((c) => Object.values(c).flatMap((b) => (typeof b === 'object' ? [b.file] : []))));
    expect(files.size).toBeGreaterThan(40);
    const wrong: string[] = [];
    await Promise.all([...files].map(async (file) => {
      const { data, info } = await sharp(join(dir, file)).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
      const at = (x: number, y: number, k: number) => data[(y * info.width + x) * 4 + k]!;
      let runs = 0, loose = 0;
      // Laces, soles and the title plate: the three drawings show the same boots, so none may have lost its laces to the leg.
      const lit = [0, 1, 2].map((n) => { let c = 0; for (let y = n * 432; y < n * 432 + 432; y++) for (let x = 720; x < 1080; x++) if (at(x, y, 3) > 200 && at(x, y, 0) > 180) c++; return c; });
      if (Math.min(...lit) < 0.72 * Math.max(...lit)) wrong.push(`${file}: light details ${lit.join(', ')}`);
      const flesh = (x: number, y: number) => { const [r, g, b] = [at(x + 720, y, 0), at(x + 720, y, 1), at(x + 720, y, 2)]; return at(x + 720, y, 3) > 200 && r > 190 && r - b > 55 && g > 0.62 * r; };
      const shows = (x: number, y: number) => x >= 0 && y >= 0 && y < 1296 && at(x, y, 3) > 200 && at(x, y, 0) > 150 && at(x + 720, y, 3) < 60;
      const near = [-1, 0, 1].flatMap((dy) => [-1, 0, 1].map((dx) => [dx, dy] as const));
      // Three pixels broad, so no lace; a step or two from skin that shows, so no gold.
      for (let y = 3; y < 1293; y++) for (let x = 3; x < 357; x++) if (flesh(x, y) && near.every(([dx, dy]) => flesh(x + dx, y + dy)) && near.some(([dx, dy]) => shows(x + 2 * dx, y + 2 * dy))) runs++;
      for (let n = 0; n < 3; n++) {
        const drawn = Uint8Array.from({ length: 360 * 432 }, (_, i) => ([0, 360, 720].some((c) => at((i % 360) + c, n * 432 + Math.floor(i / 360), 3) > 60) ? 1 : 0));
        loose += patches(drawn, 360).map((p) => p.length).sort((a, b) => b - a).slice(1).reduce((a, b) => a + b, 0);
      }
      if (runs > 3 || loose > 6) wrong.push(`${file}: ${runs} lit, ${loose} loose`);
    }));
    expect(wrong.sort()).toEqual([]);
  }, 60_000);

  it('lays one whole arm over the other in the lock-up, with nothing pasted back over it', () => {
    const { frames } = JSON.parse(readFileSync(join(__dirname, '../art/flashes/derived/index.json'), 'utf8')) as { frames: Record<string, { figures: Record<'a' | 'b', Record<string, Fig>> }> };
    for (const fig of Object.values(frames.lockup!.figures.a)) expect([fig.over, fig.front]).toEqual([undefined, undefined]);
    for (const fig of Object.values(frames.lockup!.figures.b)) { expect(fig.front).toBeDefined(); expect(fig.frontSkin).toBeDefined(); }
  });
});
