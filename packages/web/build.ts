/**
 * Builds the playable owner prototype into one self-contained page body (D113): the engine, constants and UI bundled
 * by esbuild and inlined after the page's styles. The Artifact publisher wraps it in the document skeleton.
 *
 *   pnpm --filter @payoff/web build      → packages/web/dist/payoff.html
 */
import { build } from 'esbuild';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const out = await build({
  entryPoints: [join(here, 'src/main.ts')],
  bundle: true,
  format: 'iife',
  platform: 'browser',
  target: 'es2022',
  minify: true,
  write: false,
  legalComments: 'none',
});
const js = out.outputFiles[0]!.text.replace(/<\/script/gi, '<\\/script');
const shell = readFileSync(join(here, 'src/page.html'), 'utf8');
const page = shell.replace('<!-- SCRIPT -->', () => `<script>${js}</script>`);
mkdirSync(join(here, 'dist'), { recursive: true });
writeFileSync(join(here, 'dist/payoff.html'), page);
console.log(`wrote dist/payoff.html (${Math.round(page.length / 1024)} KB)`);
