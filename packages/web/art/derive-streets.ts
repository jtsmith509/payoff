/** pnpm art:streets. Like the opening sequence, only the hashed WebPs travel with the game.
 * The masters are 543 × 181 drawing units at four pixels per unit. Keep the whole panorama on phones.
 */
import { createHash } from 'node:crypto';
import { mkdirSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';
import streets from './streets/manifest.json';

const here = join(dirname(fileURLToPath(import.meta.url)), 'streets');
const out = join(here, 'derived');
mkdirSync(out, { recursive: true });
const index: Record<string, { file: string; alt: string }> = {};
for (const [id, { name, alt }] of Object.entries(streets)) {
  const source = sharp(join(here, name + '.webp'));
  const { width, height } = await source.metadata();
  if (width !== 2172 || height !== 724) throw new Error('Wrong street dimensions for ' + name);
  const data = await source.resize(1296).webp({ quality: 80 }).toBuffer();
  const file = `${name}.${createHash('sha256').update(data).digest('hex').slice(0, 8)}.webp`;
  writeFileSync(join(out, file), data);
  index[id] = { file, alt };
}
writeFileSync(join(out, 'index.json'), JSON.stringify(index, null, 2) + '\n');
const live = new Set(Object.values(index).map(entry => entry.file));
// The Millbrook ticket travels with its venue. The standalone file prints the same fields on plain stock.
const ticket = await sharp(join(here, '../../../../design/town-keepsakes/masters/millbrook-ticket.webp'))
  .resize(600).webp({ quality: 82 }).toBuffer();
const stub = 'millbrook-ticket.' + createHash('sha256').update(ticket).digest('hex').slice(0, 8) + '.webp';
writeFileSync(join(out, stub), ticket);
writeFileSync(join(out, 'ticket.json'), JSON.stringify(stub) + '\n');
live.add(stub);
for (const file of readdirSync(out)) {
  if (file.endsWith('.webp') && !live.has(file)) rmSync(join(out, file));
}
