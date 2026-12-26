/** pnpm art:halls. The five halls cut out of the circuit's paintings, small, for the Office's crowds (I519). */
import { createHash } from 'node:crypto';
import { copyFileSync, mkdirSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';
import halls from './halls/manifest.json';

const here = join(dirname(fileURLToPath(import.meta.url)), 'halls');
const out = join(here, 'derived');
mkdirSync(out, { recursive: true });
const index: Record<string, string> = {};
for (const [id, name] of Object.entries(halls)) {
  // Twice the largest size it's drawn at, trimmed to the building.
  const data = await sharp(join(here, name + '.webp')).trim().resize({ height: 132, width: 220, fit: 'inside' }).webp({ quality: 82, alphaQuality: 90 }).toBuffer();
  const file = `${name}.${createHash('sha256').update(data).digest('hex').slice(0, 8)}.webp`;
  writeFileSync(join(out, file), data);
  index[id] = file;
}
writeFileSync(join(out, 'index.json'), JSON.stringify(index, null, 2) + '\n');
// Only the farewell uses the wallpaper. Keep it out of the Office's hall index.
const wall = 'wallpaper.4d192c20.webp';
copyFileSync(join(here, '../../../../design/farewell/img/wallpaper.webp'), join(out, wall));
const live = new Set([...Object.values(index), wall]);
for (const file of readdirSync(out)) if (file.endsWith('.webp') && !live.has(file)) rmSync(join(out, file));
