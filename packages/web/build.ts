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
// A standalone copy for opening the build locally: the publisher adds the document skeleton and viewport; this does the same.
writeFileSync(join(here, 'dist/payoff-preview.html'), `<!doctype html>\n<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover"></head><body>\n${page}\n</body></html>\n`);
console.log(`wrote dist/payoff.html (${Math.round(page.length / 1024)} KB) and dist/payoff-preview.html`);
