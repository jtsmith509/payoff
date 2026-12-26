/**
 * Builds the playable owner prototype into one self-contained page body (D113): the engine, constants and UI bundled
 * by esbuild and inlined after the page's styles, and the three typefaces inlined as fonts (I146), so the page makes no
 * request to a font service and works offline. The Artifact publisher wraps it in the document skeleton.
 *
 *   pnpm --filter @payoff/web build      → packages/web/dist/payoff.html
 */
import { packText } from './src/packText';
import { loadingTicket, ticketTab } from './src/logo';
import { build, transformSync } from 'esbuild';
import { copyFileSync, existsSync, statSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { execSync } from 'node:child_process';
import { deflateRawSync, gzipSync } from 'node:zlib';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { packTables } from './art/page-tables';
import { checkIntroBudget, checkPageBudget, checkPortraitBudget, checkSceneBudget, packFinishIndex, packPortraits, packScenes } from './art/pack';

const here = dirname(fileURLToPath(import.meta.url));
/** The commit this build is made from (D176): Workers Builds names it; locally, git does. Shown on the title and sent with reports. */
const BUILD_SHA = ((): string => {
  const ci = process.env.WORKERS_CI_COMMIT_SHA;
  if (ci) return ci.slice(0, 7);
  try { return execSync('git rev-parse --short=7 HEAD', { cwd: here, stdio: ['ignore', 'pipe', 'ignore'] }).toString().trim() || 'local'; } catch { return 'local'; }
})();
// The longest lists travel squeezed beside the script (I505): the script holds a stand-in for each file.
const tables = await packTables();
const out = await build({
  plugins: [{ name: 'page-tables', setup: (b) => { b.onLoad({ filter: /\.ts$/ }, ({ path }) => tables.standIns.has(path) ? { contents: tables.standIns.get(path)!, resolveDir: join(here, 'src') }
    : tables.names.has(path) ? { contents: tables.names.get(path)!, loader: 'ts' as const, resolveDir: dirname(path) } : undefined); } }],
  define: { __BUILD_SHA__: JSON.stringify(BUILD_SHA) },
  stdin: { contents: `import './packed-page'; import './main';`, resolveDir: join(here, 'src'), sourcefile: 'page.ts' },
  bundle: true,
  format: 'iife',
  platform: 'browser',
  target: 'es2022',
  minify: true,
  write: false,
  legalComments: 'none',
  jsx: 'automatic',
  jsxImportSource: 'preact',
});
const js = `${out.outputFiles[0]!.text}//# sourceURL=payoff.js\n`;
/**
 * The typefaces, from Fontsource's packages (SIL Open Font License 1.1; credited in the game and in LICENSE): the Latin
 * subset of each weight the page uses, inlined as WOFF2. Characters outside it fall back to the system's fonts.
 */
const FONTS: ReadonlyArray<{ pkg: string; family: string; weights: number[] }> = [
  { pkg: 'big-shoulders-display', family: 'Big Shoulders Display', weights: [700, 800] },
  { pkg: 'public-sans', family: 'Public Sans', weights: [400, 500, 600, 700] },
  // The mail on 1952 paper (Parking lot 73): a station's typewriter, the office's Courier, letterheads, the papers' type, two hands.
  { pkg: 'cutive-mono', family: 'Cutive Mono', weights: [400] },
  { pkg: 'courier-prime', family: 'Courier Prime', weights: [400, 700] },
  { pkg: 'jost', family: 'Jost', weights: [600, 800] },
  { pkg: 'old-standard-tt', family: 'Old Standard TT', weights: [400, 700] },
  { pkg: 'oswald', family: 'Oswald', weights: [500, 700] },
  { pkg: 'mrs-saint-delafield', family: 'Mrs Saint Delafield', weights: [400] },
  { pkg: 'reenie-beanie', family: 'Reenie Beanie', weights: [400] },
];
const fontDir = (pkg: string) => join(here, 'node_modules/@fontsource', pkg);
const fontFaces = FONTS.flatMap(({ pkg, family, weights }) => {
  const range = (JSON.parse(readFileSync(join(fontDir(pkg), 'unicode.json'), 'utf8')) as Record<string, string>).latin!;
  return weights.map((w) => {
    const data = readFileSync(join(fontDir(pkg), 'files', `${pkg}-latin-${w}-normal.woff2`)).toString('base64');
    return `@font-face{font-family:'${family}';font-style:normal;font-weight:${w};font-display:swap;src:url(data:font/woff2;base64,${data}) format('woff2');unicode-range:${range}}`;
  });
}).join('\n');
const shell = readFileSync(join(here, 'src/page.html'), 'utf8');
if (!shell.includes('/* FONTS */')) throw new Error('page.html has no /* FONTS */ marker');
if (!shell.includes('/* UI */')) throw new Error('page.html has no /* UI */ marker');
const uiCss = readFileSync(join(here, 'src/ui/frame.css'), 'utf8');
// Keep every font's notice and declaration. Print byte-identical OFL terms once per group.
// A changed or unfamiliar licence stays complete even if it shares no text with another font.
const notices = new Map<string, string[]>();
for (const { pkg, family } of FONTS) {
  const text = readFileSync(join(fontDir(pkg), 'LICENSE'), 'utf8').trim();
  const start = text.indexOf('SIL OPEN FONT LICENSE Version 1.1');
  const terms = start < 0 ? text : text.slice(start);
  const group = notices.get(terms) ?? [];
  group.push(start < 0 ? family : `${family}\n\n${text.slice(0, start).trimEnd()}`);
  notices.set(terms, group);
}
const licences = [
  ...Array.from(notices, ([terms, group]) => [...group, terms].join('\n\n')),
  // Preact (MIT) is bundled into the script: its licence travels with the page too.
  `Preact\n\n${readFileSync(join(here, '../../third-party/preact/LICENSE'), 'utf8').trim()}`,
  // fflate (MIT) packs a promotion's save: its deflate and inflate are bundled into the script, so its licence travels too.
  `fflate\n\n${readFileSync(join(here, '../../third-party/fflate/LICENSE'), 'utf8').trim()}`,
].join('\n\n----\n\n').replace(/<\//g, '<\\/');
// The inline scene index includes the two title paintings for the first render (I397).
const scenes = packScenes(join(here, 'art/scenes/derived'));
// Keep fonts, colours and the loading message's base rules inline. The remaining
// sheet is losslessly compressed and restored in order before main starts.
const packPageData = (text: string) => deflateRawSync(text, { level: 9 }).toString('base64');
// Only the finish index goes inside the page. The hashed paintings ship beside it.
const finishes = packPageData(packFinishIndex(join(here, 'art/finishes/derived')));
// Portrait keys and traits stay inside the page (squeezed since I520). The heads and busts ship beside it (I393).
const portraits = packPortraits(join(here, 'art/portraits/derived'));
const preload = await script('preload-page.ts');
const styled = shell.replace('/* UI */', () => uiCss).replace(/<style>([\s\S]*?)<\/style>/, (_, css: string) => {
  const split = css.indexOf('/* ---- controls ---- */');
  if (split < 0) throw new Error('page.html has no controls section after the base styles');
  const minify = (src: string) => transformSync(src, { loader: 'css', minifyWhitespace: true }).code;
  const base = minify(css.slice(0, split)).trimEnd();
  const packed = packPageData(minify(css.slice(split)));
  return `<script type="text/plain" id="style-data">${packed}</script>\n`
    + `<script type="text/plain" id="finish-data">${finishes}</script>\n`
    + `<script type="text/plain" id="table-data">${packPageData(tables.text)}</script>\n`
    + `<script type="text/plain" id="portrait-data">${packPageData(portraits.json)}</script>\n`
    + `<script>${preload}</script>\n<style>${fontFaces}\n${base}</style>`;
});
// The game's own code is the page's largest part, and it squeezes to under half (I538): a few lines open it and run it in place.
const start = await script('start-page.ts');
const game = packPageData(js);
if (!styled.includes('<!-- LOADING -->')) throw new Error('page.html has no <!-- LOADING --> marker');
const page = styled.replace('<!-- LOADING -->', () => loadingTicket(game.length)).replace('<!-- SCRIPT -->', () => `<script type="application/json" id="scene-data">${scenes.json}</script>\n<script type="text/plain" id="game-data">${game}</script>\n<script>${start}</script>`)
  + `\n<script type="text/plain" id="font-licences">\n${licences}\n</script>\n`
  // Compress the flash index (repeated layer names and source rectangles). Only hashed WebPs ship beside it.
  + `<script type="text/plain" id="flash-data">${packText(readFileSync(join(here, 'art/flashes/derived/index.json'), 'utf8'))}</script>\n`
  // The opening sequence (BACKLOG 113): the same, an index inside the page and the hashed paintings beside it (intro/).
  + `<script type="application/json" id="intro-data">${JSON.stringify(JSON.parse(readFileSync(join(here, 'art/intro/derived/index.json'), 'utf8')))}</script>\n`;
// From disk the lite copy has no publisher or HTTP header to declare its encoding.
const lite = '<meta charset="utf-8">\n' + page;
checkPageBudget(lite);
mkdirSync(join(here, 'dist'), { recursive: true });
writeFileSync(join(here, 'dist/payoff.html'), lite);
// A standalone copy for opening the build locally: the publisher adds the document skeleton and viewport; this does the same.
writeFileSync(join(here, 'dist/payoff-preview.html'), `<!doctype html>\n<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover"></head><body>\n${page}\n</body></html>\n`);
/**
 * The hosted site (I147): `dist/site`, deployed by Cloudflare Pages. A full document (title, description, icon), and
 * `_headers` with a strict content policy (the page needs nothing but itself: inline script and styles, inlined fonts)
 * and no indexing while it's a private playtest. The browser checks run against this folder, headers included.
 */
// The mark (I526): the drawing itself for a browser tab, a small picture of it for browsers that can't draw one, and the square ticket for a phone's home screen.
const icon = `data:image/svg+xml,${encodeURIComponent(ticketTab())}`;
const siteDir = join(here, 'dist/site');
mkdirSync(siteDir, { recursive: true });
/** Where the site is served: the link preview's image needs an absolute address (I150); the game's own domain since I279. */
const SITE_URL = (process.env.PAYOFF_SITE_URL ?? (process.env.PAYOFF_SITE_MODE === 'demo' ? 'https://payoffwrestling.com' : 'https://beta.payoffwrestling.com')).replace(/\/+$/, '');
/**
 * Which site this is (D176): the invited beta (the default, the Worker "payoff", whose script answers /api) or the
 * public demo. The page reads it from the document, so the claude.ai page and local copies never call out.
 */
const SITE_MODE = process.env.PAYOFF_SITE_MODE === 'demo' ? 'demo' : 'beta';
const DESCRIPTION = 'Run a 1950s wrestling territory to its December tentpole. Every feud. Every card. Every crowd.';
// The link-preview image (scripts/og-image.cjs renders one per site from the title screen; the demo's doesn't say Beta).
copyFileSync(join(here, SITE_MODE === 'demo' ? 'public/og-demo.png' : 'public/og.png'), join(siteDir, 'og.png'));
for (const file of ['icon-32.png', 'apple-touch-icon.png']) copyFileSync(join(here, 'public', file), join(siteDir, file));
async function script(name: string, define: Record<string, string> = {}): Promise<string> {
  const result = await build({
    entryPoints: [join(here, 'src', name)], define, bundle: true, platform: 'browser', format: 'iife',
    target: 'es2022', minify: true, write: false, legalComments: 'none',
  });
  return result.outputFiles[0]!.text;
}
// Only the site has an office library. No catalogue request, music in the single file,
// or music files in the service worker's artwork list.
const library = join(here, 'art/music/derived');
const index = join(library, 'index.json');
const tracks: { file: string; bytes: number }[] = existsSync(index) ? JSON.parse(readFileSync(index, 'utf8')) : [];
const musicDir = join(siteDir, 'music');
rmSync(musicDir, { recursive: true, force: true });
if (tracks.length) mkdirSync(musicDir);
for (const { file, bytes } of tracks) {
  if (!/^[a-f0-9]{16}\.mp3$/.test(file) || statSync(join(library, file)).size !== bytes || bytes > 2500000) throw Error('Invalid office music index');
  copyFileSync(join(library, file), join(musicDir, file));
}
const catalogue = tracks.length ? '<meta name="office-music" content="' + tracks.map(t => t.file).join(' ') + '">' : '';
// The worker and its registration belong only to the two hosted sites.
const registration = await script('register-offline.ts');
const hosted = `<!doctype html>
<html lang="en"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
${catalogue}<meta name="description" content="${DESCRIPTION}">
<meta name="payoff-site" content="${SITE_MODE}">
<meta name="payoff-build" content="${BUILD_SHA}">
<meta property="og:type" content="website">
<meta property="og:site_name" content="Payoff">
<meta property="og:title" content="Payoff · a wrestling promotion sim">
<meta property="og:description" content="${DESCRIPTION}">
<meta property="og:url" content="${SITE_URL}/">
<meta property="og:image" content="${SITE_URL}/og.png">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta property="og:image:alt" content="Payoff: a painted empty arena, the ring lit under the truss, beside the wordmark and the line Every feud. Every card. Every crowd.">
<meta name="twitter:card" content="summary_large_image">
<meta name="theme-color" content="#f3f1ec" media="(prefers-color-scheme: light)">
<meta name="theme-color" content="#121419" media="(prefers-color-scheme: dark)">
<link rel="icon" type="image/png" sizes="32x32" href="/icon-32.png">
<link rel="icon" type="image/svg+xml" sizes="any" href="${icon}">
<link rel="apple-touch-icon" href="/apple-touch-icon.png">
<script>${registration}</script>
</head><body>
${page}
</body></html>
`;
checkPageBudget(hosted);
writeFileSync(join(siteDir, 'index.html'), hosted);
/**
 * Builds held for long-running tests (BETA-PLAN, pinning): each `beta/builds/<build>.html`, archived by `pnpm beta:pin`,
 * is served at `/b/<build>/` on the beta. The demo carries none.
 */
const pinnedDir = join(here, '../../beta/builds');
const pinned = SITE_MODE === 'beta' && existsSync(pinnedDir) ? readdirSync(pinnedDir).filter((f) => /^[0-9a-f]{7}\.html$/.test(f)) : [];
rmSync(join(siteDir, 'b'), { recursive: true, force: true });
for (const f of pinned) {
  const dir = join(siteDir, 'b', f.slice(0, 7));
  mkdirSync(dir, { recursive: true });
  copyFileSync(join(pinnedDir, f), join(dir, 'index.html'));
}
writeFileSync(join(siteDir, '_headers'), `/*
  Content-Security-Policy: default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; font-src data:; img-src data: 'self' blob:; media-src 'self' blob:; connect-src 'self'; worker-src 'self'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'
  X-Content-Type-Options: nosniff
  Referrer-Policy: no-referrer
  Permissions-Policy: camera=(), microphone=(), geolocation=(), interest-cohort=()
  X-Robots-Tag: noindex, nofollow

/sw.js
  Cache-Control: no-cache

/streets/*
  Cache-Control: public, max-age=31536000, immutable

/halls/*
  Cache-Control: public, max-age=31536000, immutable

/desk/*
  Cache-Control: public, max-age=31536000, immutable

/scenes/*
  Cache-Control: public, max-age=31536000, immutable

/portraits/*
  Cache-Control: public, max-age=31536000, immutable

/finishes/*
  Cache-Control: public, max-age=31536000, immutable

/flashes/*
  Cache-Control: public, max-age=31536000, immutable

/sounds/*
  Cache-Control: public, max-age=31536000, immutable

/intro/*
  Cache-Control: public, max-age=31536000, immutable
`);
// Ship the same files beside both copies (the opening's paintings among them). Clear last build's hashes first.
const folders: string[] = [];
function ship(name: string, files: { src: string; name: string }[]): number {
  folders.push(name);
  const bytes = files.reduce((n, f) => n + statSync(f.src).size, 0);
  for (const dir of [join(siteDir, name), join(here, 'dist', name)]) {
    rmSync(dir, { recursive: true, force: true });
    mkdirSync(dir, { recursive: true });
    for (const f of files) copyFileSync(f.src, join(dir, f.name));
  }
  console.log(`${name}: ${files.length} files, ${bytes} bytes`);
  return bytes;
}
checkPortraitBudget(ship('portraits', portraits.files));
checkSceneBudget(ship('scenes', scenes.files));
for (const [name, dir, ext] of [['finishes', 'art/finishes/derived', '.webp'], ['flashes', 'art/flashes/derived', '.webp'], ['sounds', 'art/sounds/b art/sounds/show art/sounds/air', '.mp3'], ['intro', 'art/intro/derived', '.webp'], ['streets', 'art/streets/derived', '.webp'], ['halls', 'art/halls/derived', '.webp'], ['desk', 'art/desk/derived', '.webp']] as const) {
  const bytes = ship(name, dir.split(' ').map(d => join(here, d)).flatMap(src => readdirSync(src).filter(f => f.endsWith(ext)).map(f => ({ src: join(src, f), name: f }))));
  if (name === 'intro') checkIntroBudget(bytes);
}
// The optional matching cels share the finish cache. Only the packed copies ship.
for (const file of readdirSync(join(here, 'art/poses/derived')).filter(f => f.endsWith('.webp'))) {
  for (const dir of [siteDir, join(here, 'dist')]) copyFileSync(join(here, 'art/poses/derived', file), join(dir, 'finishes', file));
}
// Read back the shipped names after the extra finish cels have been copied. No precaching of the list.
const art = folders.flatMap(dir => readdirSync(join(siteDir, dir)).map(file => `/${dir}/${file}`));
const worker = await script('sw.ts', {
  __PAGE_CACHE__: JSON.stringify(`payoff-page-${BUILD_SHA}`),
  __ART_LIST__: JSON.stringify(gzipSync(art.sort().join('\n'), { level: 9 }).toString('base64')),
});
writeFileSync(join(siteDir, 'sw.js'), worker);
console.log(`sw.js: ${Buffer.byteLength(worker)} bytes, ${art.length} art files`);
console.log(`wrote dist/payoff.html (${Buffer.byteLength(lite)} bytes), dist/payoff-preview.html and dist/site/${pinned.length ? ` with ${pinned.length} pinned build${pinned.length === 1 ? '' : 's'}` : ''}`);
