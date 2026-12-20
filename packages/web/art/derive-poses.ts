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
  const data = await sharp({ create: { width, height: height * panels.length, channels: 4, background: '#00000000' } })
    .composite(panels).webp({ quality: 88, alphaQuality: 95 }).toBuffer();
  const file = 'pose-' + name + '.' + createHash('sha256').update(data).digest('hex').slice(0, 8) + '.webp';
  writeFileSync(join(out, file), data);
  return file;
}
const strip = (name: string, layer: string) => pack(name + '-' + layer, [1, 2, 3].map(n => name + '-' + n + '-' + layer));
const pair = (name: string) => Promise.all(['body', 'a', 'b'].map(l => strip(name, l)));
const single = (name: string) => Promise.all(['body', 'a'].map(l => strip(name, l)));
const index = {
  hall: await pack('hall', ['hall']), thin: await pack('thin', ['thin']),
  forearm: await pair('forearm'), armbar: await pair('armbar'),
  condor: await single('condor'), victory: await single('victory'),
};
writeFileSync(join(out, 'index.json'), JSON.stringify(index, null, 2) + '\n');
