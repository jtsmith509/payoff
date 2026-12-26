/** pnpm art:halls. The five halls cut out of the circuit's paintings, small, for the Office's crowds (I519). */
import { createHash } from 'node:crypto';
import { copyFileSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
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
// The approved route (I527). Keep the map plates' transparent margins for registration
// with the road. The interior paintings have different crops from the booking sheets.
const route: Record<string, string> = {};
for (const name of ['air', 'car', ...Object.values(halls).flatMap(t => ['m-' + t, 'h-' + t])]) {
  const data = readFileSync(join(here, '../../../../design/next-pages/img', name + '.webp'));
  const file = name + '.' + createHash('sha256').update(data).digest('hex').slice(0, 8) + '.webp';
  writeFileSync(join(out, file), data);
  route[name] = file;
}
// The hall on Home before a big show and on Load Game (I542): the matches' own drawn house and ropes, with nobody in the
// ring. One full, one for a town that last drew a thin house.
for (const [name, house] of [['night', 'nearfall'], ['night-thin', 'nearfall-thin']] as const) {
  const flash = (file: string) => join(here, '../flashes', file + '.webp');
  const whole = await sharp(flash(house)).composite([{ input: flash('nearfall-ropes') }]).flatten().png().toBuffer();
  const data = await sharp(whole).resize({ width: 1680 }).webp({ quality: 76 }).toBuffer();
  const file = name + '.' + createHash('sha256').update(data).digest('hex').slice(0, 8) + '.webp';
  writeFileSync(join(out, file), data);
  route[name] = file;
}
writeFileSync(join(out, 'route.json'), JSON.stringify(route, null, 2) + '\n');
// Only the farewell uses the wallpaper. Keep it out of the Office's hall index.
const wall = 'wallpaper.4d192c20.webp';
copyFileSync(join(here, '../../../../design/farewell/img/wallpaper.webp'), join(out, wall));
const live = new Set([...Object.values(index), ...Object.values(route), wall]);
for (const file of readdirSync(out)) if (file.endsWith('.webp') && !live.has(file)) rmSync(join(out, file));
