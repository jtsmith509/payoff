/**
 * `pnpm beta:pin` (BETA-PLAN, pinning): hold a long-running test on the build it started on. Archives the beta page
 * just built (`pnpm build:web`) as `beta/builds/<build>.html`, which every later build serves at `/b/<build>/`; then
 * name the build in the test's assignment (`"build": "<build>"`). Only a clean checkout's beta build is archived, so the
 * archive is exactly the commit its stamp names. Archive only builds an open test uses.
 */
import { execSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const fail = (why: string): never => { console.error(`beta:pin: ${why}`); process.exit(1); };
const file = join(here, 'dist/site/index.html');
if (!existsSync(file)) fail('no build to archive: run pnpm build:web first');
const page = readFileSync(file, 'utf8');
const site = /<meta name="payoff-site" content="([^"]+)">/.exec(page)?.[1];
const build = /<meta name="payoff-build" content="([^"]+)">/.exec(page)?.[1];
if (site !== 'beta') fail(`dist/site is the ${site ?? 'unknown'} site: build the beta with pnpm build:web`);
if (!build || !/^[0-9a-f]{7}$/.test(build)) fail(`this build names no commit (${build ?? 'none'})`);
const git = (cmd: string) => execSync(`git ${cmd}`, { cwd: here, stdio: ['ignore', 'pipe', 'ignore'] }).toString().trim();
if (git('rev-parse --short=7 HEAD') !== build) fail(`dist/site is build ${build}, but the checkout is at ${git('rev-parse --short=7 HEAD')}: rebuild first`);
if (git('status --porcelain --untracked-files=no -- :/packages')) fail('the checkout has changes under packages/: the archive would not match its commit');
const out = join(here, '../../beta/builds');
mkdirSync(out, { recursive: true });
writeFileSync(join(out, `${build}.html`), page);
console.log(`archived build ${build} as beta/builds/${build}.html, served at /b/${build}/ from the next deploy. Name it in the test's assignment: "build": "${build}"`);
