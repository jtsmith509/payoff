/**
 * The opening sequence's paintings (BACKLOG 113, the opening-sequence plan Task 2): from each beat's master, a WebP copy
 * at most 1600 px wide, named by a hash of its bytes, and an index the build embeds as `#intro-data`. The files ship
 * beside the page in `intro/`. The hall isn't here: it is the title painting the page already packs. Committed, so the
 * build needs no image library. A later art drop (the larger lock-up, front row and slam) changes only `MASTERS`.
 *
 *   pnpm art:intro
 */
import { createHash } from 'node:crypto';
import { mkdirSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const MAX_W = 1600;
const QUALITY = 74;

/** Each beat's master, from the repository root. */
export const MASTERS: Record<string, string> = {
  armory: 'docs/art/references/millbrook-armory.png',
  bell: 'packages/web/art/flashes/bell.webp',
  lockup: 'design/stroud-slade/Frames/01-lock-2.webp',
  chest: 'docs/art/references/stroud-slade-chest-strike.png',
  clap: 'design/stroud-slade/Frames/05a-clap-2.webp',
  slam: 'design/stroud-slade/Frames/09-slam-2.webp',
  count: 'packages/web/art/flashes/count.webp',
  gasp: 'packages/web/art/flashes/crowd-two.webp',
  pop: 'packages/web/art/flashes/crowd.webp',
};

/** Writes every copy and the index into `out`, replacing whatever was there. */
export async function deriveIntro(repo: string, out: string): Promise<Record<string, string>> {
  const { default: sharp } = await import('sharp');
  rmSync(out, { recursive: true, force: true });
  mkdirSync(out, { recursive: true });
  const files: Record<string, string> = {};
  for (const [id, master] of Object.entries(MASTERS)) {
    const data = await sharp(join(repo, master)).resize({ width: MAX_W, fit: 'inside', withoutEnlargement: true }).webp({ quality: QUALITY }).toBuffer();
    const file = `${id}-${createHash('sha256').update(data).digest('hex').slice(0, 8)}.webp`;
    writeFileSync(join(out, file), data);
    files[id] = file;
  }
  writeFileSync(join(out, 'index.json'), `${JSON.stringify({ version: 1, files }, null, 2)}\n`);
  return files;
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  const here = dirname(fileURLToPath(import.meta.url));
  const out = join(here, 'intro/derived');
  const files = await deriveIntro(join(here, '../../..'), out);
  const total = readdirSync(out).length - 1;
  console.log(`intro: ${total} paintings written to art/intro/derived (${Object.keys(files).join(', ')})`);
}
