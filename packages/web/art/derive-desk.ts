/**
 * pnpm art:desk. The Inbox's painted desk (I540): Codex's pieces from `design/painted-desk/paint`, under hashed names. The
 * open letter is in `art/desk` without its crease, which ran through the words. The crease is a strip of its own there
 * (`fold`), laid where the letter stops and the reply begins.
 */
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = join(dirname(fileURLToPath(import.meta.url)), 'desk');
const painted = join(here, '../../../../design/painted-desk/paint'), out = join(here, 'derived');
mkdirSync(out, { recursive: true });
const index: Record<string, string> = {};
for (const file of [...new Set([...readdirSync(painted), ...readdirSync(here)])].filter((f) => f.endsWith('.webp')).sort()) {
  const data = readFileSync(existsSync(join(here, file)) ? join(here, file) : join(painted, file)), name = file.replace('.webp', '');
  index[name] = `${name}.${createHash('sha256').update(data).digest('hex').slice(0, 8)}.webp`;
  writeFileSync(join(out, index[name]), data);
}
writeFileSync(join(out, 'index.json'), JSON.stringify(index, null, 2) + '\n');
const live = new Set(Object.values(index));
for (const file of readdirSync(out)) if (file.endsWith('.webp') && !live.has(file)) rmSync(join(out, file));
