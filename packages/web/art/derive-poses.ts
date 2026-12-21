/** Rebuild the first three pose sequences with pnpm exec tsx art/derive-poses.ts from packages/web.
 * The full-size layers register on the same 5:3 canvas. Each downloaded strip holds three successive drawings.
 */
import { createHash } from 'node:crypto';
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';
import { FINISH_SIZE } from './raster';

const root = join(dirname(fileURLToPath(import.meta.url)), 'poses');
const out = join(root, 'derived');
const [width, height] = FINISH_SIZE;
mkdirSync(out, { recursive: true });
async function pack(name: string, sources: string[]) {
  const panels = await Promise.all(sources.map(async (s, i) => {
    const src = sharp(join(root, s + '.webp'));
    const size = await src.metadata();
    if (size.width !== 1920 || size.height !== 1152) throw Error('Wrong master size for ' + s);
    return { input: await src.resize(width, height).png().toBuffer(), left: 0, top: i * height };
  }));
  return writeStrip(name, panels);
}
async function writeStrip(name: string, panels: { input: Buffer; left: number; top: number }[]) {
  const data = await sharp({ create: { width, height: height * panels.length, channels: 4, background: '#00000000' } })
    .composite(panels).webp({ quality: 88, alphaQuality: 95 }).toBuffer();
  const file = 'pose-' + name + '.' + createHash('sha256').update(data).digest('hex').slice(0, 8) + '.webp';
  writeFileSync(join(out, file), data);
  return file;
}
const strip = (name: string, layer: string) => pack(name + '-' + layer, [1, 2, 3].map(n => name + '-' + n + '-' + layer));
const pair = (name: string) => Promise.all(['body', 'a', 'b'].map(l => strip(name, l)));
const single = (name: string) => Promise.all(['body', 'a'].map(l => strip(name, l)));
// Registered garment outlines at playing size. Trace each position separately so a deep shadow
// on a chest or an arm crossing the strap cannot take the colour of a wrestler's trunks.
const cuts = {
  forearm: {
    a: ['M79 374 C144 356 187 391 241 381 L266 447 H167 Q110 413 72 441 H42Z',
      'M45 368 C100 369 166 404 216 397 L237 456 H135 Q65 410 25 435 H0Z',
      'M45 349 C92 346 160 383 203 362 L230 415 Q214 418 193 441 H115 Q57 393 9 439 H0Z'],
    b: ['M427 379 C454 364 532 360 570 378 L602 450 H589 Q532 401 486 439 H402Z',
      'M264 384 C300 375 416 386 446 404 L474 449 H235 Q263 406 320 442 H227Z',
      'M415 329 C453 313 532 334 551 364 L568 427 Q520 385 460 433 H442 Q423 388 366 399Z'],
  },
  armbar: {
    a: ['M22 246 Q54 282 96 304 L98 347 Q73 278 4 329 L4 286Z M104 241 Q213 251 250 147 L276 119 Q248 231 186 289 L167 303 L133 281Z',
      'M23 244 Q59 278 86 305 L99 353 Q71 274 4 329 L4 287Z M100 240 Q205 259 251 155 L277 131 Q242 242 191 282 L157 304 L122 280Z',
      'M23 232 Q60 279 85 293 L99 351 Q73 260 4 319 L4 279Z M101 232 Q207 248 253 157 L284 123 Q245 245 194 277 L158 300 L122 274Z'],
    b: ['M98 361 Q122 329 253 355 Q199 364 212 434 H155 Q149 355 98 361',
      'M96 361 Q123 331 254 356 Q200 367 212 434 H154 Q151 355 96 361',
      'M94 358 Q137 323 250 351 Q198 366 212 434 H152 Q150 353 94 358'],
  },
};

// Preserve the folds underneath a translucent grey swatch. At play time the same tint as
// the other ring paintings goes over the cloth. The close decision crops omit the opponent.
async function kit(name: 'forearm' | 'armbar' | 'condor' | 'victory', side: 'a' | 'b') {
  const panels = await Promise.all([1, 2, 3].map(async n => {
    const layer = (part: string) => sharp(join(root, name + '-' + n + '-' + part + '.webp')).resize(width, height);
    const close = name === 'condor' || name === 'victory';
    const neckline = name === 'condor'
      ? ['M55 141 H135 L211 300 L238 163 H304', 'M55 173 H110 L181 278 L206 173 H302', 'M55 225 H116 L171 287 L194 222 H320'][n - 1]
      : 'M55 180 H320';
    const path = close ? neckline + ' V432 H55Z' : cuts[name][side][n - 1];
    const stencil = Buffer.from(`<svg width="${width}" height="${height}"><path fill="white" d="${path}"/></svg>`);
    const data = await layer('body').ensureAlpha().composite([
      { input: await layer('a').png().toBuffer() }, { input: stencil, blend: 'dest-in' },
    ]).raw().toBuffer();
    for (let i = 0; i < data.length; i += 4) {
      if (!data[i + 3]) continue;
      const r = data[i]!, g = data[i + 1]!, b = data[i + 2]!;
      // Pick the dark singlet but leave the cream piping, mask and skin untouched.
      const coverage = close ? Math.max(0, Math.min(1, (15 - r + b) / 10, (113 - r) / 10))
        : name === 'armbar' ? Math.max(0, Math.min(1, (34 - r + b) / 12)) : 1;
      const grey = Math.min(255, r + g + b);
      data[i] = data[i + 1] = data[i + 2] = grey;
      data[i + 3] = Math.round(data[i + 3]! * 0.65 * coverage);
    }
    const input = await sharp(data, { raw: { width, height, channels: 4 } }).png().toBuffer();
    return { input, left: 0, top: (n - 1) * height };
  }));
  return writeStrip(name + '-kit-' + side, panels);
}
const index = {
  gear: {
    forearm: [await kit('forearm', 'a'), await kit('forearm', 'b')],
    armbar: [await kit('armbar', 'a'), await kit('armbar', 'b')],
    condor: [await kit('condor', 'a')], victory: [await kit('victory', 'a')],
  },
  hall: await pack('hall', ['hall']), thin: await pack('thin', ['thin']),
  forearm: await pair('forearm'), armbar: [await pack('armbar-ref', Array(3).fill('armbar-ref')), ...await pair('armbar')],
  condor: await single('condor'), victory: await single('victory'),
};
writeFileSync(join(out, 'index.json'), JSON.stringify(index, null, 2) + '\n');
