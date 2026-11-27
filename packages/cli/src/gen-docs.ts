/**
 * Generates docs/REGISTRY.md and packages/constants/constants.md.
 * `--check` exits non-zero if either committed file is stale (used by CI).
 */
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { constantsHash, loadPinnedConstants, renderConstantsMarkdown } from '@payoff/constants';
import { buildRegistry, renderRegistryMarkdown } from '@payoff/engine';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '../../..');
const check = process.argv.includes('--check');

const c = loadPinnedConstants();
const hash = constantsHash(c);
const registry = buildRegistry();
const problems = registry.checkConstantReferences(c);
if (problems.length) {
  console.error(problems.join('\n'));
  process.exit(1);
}

const outputs: Array<[string, string]> = [
  [resolve(root, 'docs/REGISTRY.md'), renderRegistryMarkdown(registry, c, hash)],
  [resolve(root, 'packages/constants/constants.md'), renderConstantsMarkdown(c, hash)],
];

let stale = 0;
for (const [path, text] of outputs) {
  if (check) {
    const current = existsSync(path) ? readFileSync(path, 'utf8') : '';
    if (current !== text) {
      console.error(`stale: ${path} (run \`pnpm gen:docs\`)`);
      stale++;
    } else {
      console.log(`up to date: ${path}`);
    }
  } else {
    writeFileSync(path, text);
    console.log(`wrote ${path}`);
  }
}
if (stale) process.exit(1);
