/** Rebuild the pose sequences with pnpm exec tsx art/derive-poses.ts from packages/web.
 * The full-size layers register on the same 5:3 canvas. Each downloaded strip holds three successive drawings.
 */
import { createHash } from 'node:crypto';
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';
import { builds, views, scenes, wrestler, official } from './poses/bodies';
import { FINISH_SIZE } from './raster';

const root = join(dirname(fileURLToPath(import.meta.url)), 'poses');
const out = join(root, 'derived');
const [width, height] = FINISH_SIZE;
mkdirSync(out, { recursive: true });
async function pack(name: string, sources: string[]) {
  const panels = await Promise.all(sources.map(async (s, i) => {
    const src = sharp(join(root, s + '.webp'));
    const size = await src.metadata();
    if (size.width !== 1920 || size.height !== 1152) throw Error('Wrong master size for ' + s);
    return { input: await src.resize(width, height).png().toBuffer(), left: 0, top: i * height };
  }));
  return writeStrip(name, panels);
}
async function writeStrip(name: string, panels: { input: Buffer; left: number; top: number }[], w = width, rows = panels.length, encoding: sharp.WebpOptions = { quality: 88, alphaQuality: 95 }) {
  const data = await sharp({ create: { width: w, height: height * rows, channels: 4, background: '#00000000' } })
    .composite(panels).webp(encoding).toBuffer();
  const file = 'pose-' + name + '.' + createHash('sha256').update(data).digest('hex').slice(0, 8) + '.webp';
  writeFileSync(join(out, file), data);
  return file;
}
// A separate stencil for each garment on each of the three finish drawings.
const inkCuts = {
  'belt-1': {
    a: ['M120 213L226 211L224 256L129 263Z', 'M122 199H221V264H122Z', 'M111 168H212V264H111Z'],
    b: ['M499 315H611V380H499Z', 'M504 312H613V379H504Z', 'M504 314H615V382H504Z'],
  },
  'belt-2': {
    a: ['M112 164H225V256H112Z', 'M118 191H226V272H118Z', 'M117 189H230V273H117Z'],
    b: ['M509 312H620V382H509Z', 'M492 310H611V379H492Z', 'M511 316H621V383H511Z'],
  },
  'called_off-1': {
    a: ['M70 182H194V278H70Z', 'M82 181H198V273H82Z', 'M105 174H201V269H105Z'],
    b: ['M529 155H670V247H529Z', 'M507 172H624V269H507Z', 'M503 154H633V252H503Z'],
  },
  'called_off-2': {
    a: ['M104 175H201V263H104Z', 'M102 176H199V260H102Z', 'M105 181H207V270H105Z'],
    b: ['M500 153H623V246H500Z', 'M501 158H633V258H501Z', 'M493 163H623V256H493Z'],
  },
  'stoppage-1': {
    a: ['M99 82L143 96L198 113L206 221L150 238L94 210Z', 'M89 94L132 91L179 110L154 227L70 216Z', 'M98 97L178 94L194 217L153 236L91 214Z'],
    b: ['M556 220H665V401H523Z', 'M565 225H675V401H535Z', 'M561 224H674V401H528Z'],
  },
  'stoppage-2': {
    a: ['M93 90H183L214 212L153 236L82 213Z', 'M91 88H169L188 217L132 235L72 213Z', 'M90 79L193 105L181 236L85 227Z'],
    b: ['M558 220H665V401H516Z', 'M560 228H678V401H532Z', 'M548 222H677V401H530Z'],
  },
  'slam-1': {
    a: ['M244 232 L378 256 L331 324 L269 320Z', 'M145 203 L216 246 L172 320 L106 285Z', 'M81 188 L151 233 L103 300 L57 266Z'],
    b: ['M338 139 L379 139 Q411 168 384 219 L327 235 L299 209 Q369 199 338 139Z',
      'M472 196 L523 217 Q474 254 473 301 L398 283 L403 249 Q465 244 472 196Z',
      'M446 317 L488 296 L510 300 L493 377 L441 372 Q480 345 446 317Z'],
  },
  'knee-1': {
    a: ['M304 191 L335 159 Q383 199 386 67 L396 67 L387 168 L406 170 L435 100 L442 104 L420 160 L387 231 L349 237Z',
      'M300 196 L326 168 Q376 230 391 74 L402 75 L376 195 L398 203 L446 124 L455 126 L420 197 L421 216 L367 264 L333 249Z',
      'M242 223 L271 167 L342 147 Q284 185 343 226 L335 278 L315 274Z M419 125 Q466 158 394 241 L438 235 L486 207 L425 229 Q471 165 426 125Z'],
    b: ['M321 308 H382 L407 389 H344Z', 'M319 291 H382 L408 374 H346Z', 'M318 301 H380 L403 368 H360Z'],
  },
  'decisive-1': {
    a: ['M147 178 L182 105 L195 103 L198 156 L226 155 L242 128 L248 143 L216 177 L229 201 L175 232 L141 193Z',
      'M159 135 L168 85 L223 87 L246 121 L230 147 L245 195 L197 222 L155 187Z',
      'M151 142 L171 95 L224 104 L243 135 L226 166 L241 208 L194 233 L143 201Z'],
    b: ['M396 343 L417 321 L535 315 L568 353 L512 393 L424 396Z',
      'M397 344 L417 323 L530 314 L563 349 L513 392 L426 393Z',
      'M395 349 L422 327 L526 321 L567 357 L513 401 L425 401Z'],
  },
  'tap-2': {
    a: ['M137 180 Q229 166 211 99 L220 104 L238 218 L182 251 L127 226Z',
      'M137 181 Q230 150 197 94 L208 97 L246 223 L183 254 L124 227Z',
      'M139 179 Q239 152 212 89 L218 91 L251 176 L238 189 L247 222 L185 252 L133 222Z'],
    b: ['M410 348 L494 338 L489 363 L439 404 L409 386Z',
      'M410 349 L498 339 L489 364 L435 404 L407 387Z',
      'M412 350 L496 338 L490 364 L435 404 L408 390Z'],
  },
};
type Finish = keyof typeof inkCuts;
const master = (name: string) => name in inkCuts ? 'ink/' + name : name;
const strip = (name: string, layer: string) => pack(name + '-' + layer, [1, 2, 3].map(n => master(name) + '-' + n + '-' + layer));
const pair = (name: string) => Promise.all(['body', 'a', 'b'].map(l => strip(name, l)));
const single = (name: string) => Promise.all(['body', 'a'].map(l => strip(name, l)));
// Registered garment outlines at playing size. Trace each position separately so a deep shadow
// on a chest or an arm crossing the strap cannot take the colour of a wrestler's trunks.
const cuts = {
  forearm: {
    a: ['M79 374 C144 356 187 391 241 381 L266 447 H167 Q110 413 72 441 H42Z',
      'M45 368 C100 369 166 404 216 397 L237 456 H135 Q65 410 25 435 H0Z',
      'M45 349 C92 346 160 383 203 362 L230 415 Q214 418 193 441 H115 Q57 393 9 439 H0Z'],
    b: ['M427 379 C454 364 532 360 570 378 L602 450 H589 Q532 401 486 439 H402Z',
      'M264 384 C300 375 416 386 446 404 L474 449 H235 Q263 406 320 442 H227Z',
      'M415 329 C453 313 532 334 551 364 L568 427 Q520 385 460 433 H442 Q423 388 366 399Z'],
  },
  armbar: {
    a: ['M22 246 Q54 282 96 304 L98 347 Q73 278 4 329 L4 286Z M104 241 Q213 251 250 147 L276 119 Q248 231 186 289 L167 303 L133 281Z',
      'M23 244 Q59 278 86 305 L99 353 Q71 274 4 329 L4 287Z M100 240 Q205 259 251 155 L277 131 Q242 242 191 282 L157 304 L122 280Z',
      'M23 232 Q60 279 85 293 L99 351 Q73 260 4 319 L4 279Z M101 232 Q207 248 253 157 L284 123 Q245 245 194 277 L158 300 L122 274Z'],
    b: ['M98 361 Q122 329 253 355 Q199 364 212 434 H155 Q149 355 98 361',
      'M96 361 Q123 331 254 356 Q200 367 212 434 H154 Q151 355 96 361',
      'M94 358 Q137 323 250 351 Q198 366 212 434 H152 Q150 353 94 358'],
  },
};

const outlines = { ...cuts, ...inkCuts };
// Preserve the folds underneath a translucent grey swatch. At play time the same tint as
// the other ring paintings goes over the cloth. The close decision crops omit the opponent.
async function kit(name: keyof typeof cuts | Finish | 'condor' | 'victory', side: 'a' | 'b') {
  const panels = await Promise.all([1, 2, 3].map(async n => {
    const layer = (part: string) => sharp(join(root, master(name) + '-' + n + '-' + part + '.webp')).resize(width, height);
    const close = name === 'condor' || name === 'victory';
    const neckline = name === 'condor'
      ? ['M55 141 H135 L211 300 L238 163 H304', 'M55 173 H110 L181 278 L206 173 H302', 'M55 225 H116 L171 287 L194 222 H320'][n - 1]
      : 'M55 180 H320';
    const path = close ? neckline + ' V432 H55Z' : outlines[name][side][n - 1];
    const ink = name in inkCuts;
    const brick = side === (name === 'slam-1' || name.startsWith('belt-') || name.startsWith('called_off-') ? 'a' : 'b');
    const stencil = Buffer.from(`<svg width="${width}" height="${height}"><path fill="white" d="${path}"/></svg>`);
    const data = await layer('body').ensureAlpha().composite([
      { input: await layer('a').png().toBuffer() }, { input: stencil, blend: 'dest-in' },
    ]).raw().toBuffer();
    for (let i = 0; i < data.length; i += 4) {
      if (!data[i + 3]) continue;
      const r = data[i]!, g = data[i + 1]!, b = data[i + 2]!;
      // Pick the dark singlet but leave the cream piping, mask and skin untouched.
      // Screen the red and navy inks separately within each outline. Leave some of the
      // printed colour under the game swatch, including the folds in the darkest cloth.
      const coverage = ink ? Math.max(0, Math.min(1, brick ? (r - 1.45 * g) / 21 : (b - r - 3) / 12, (149 - g) / 40))
        : close ? Math.max(0, Math.min(1, (15 - r + b) / 10, (113 - r) / 10))
        : name === 'armbar' ? Math.max(0, Math.min(1, (34 - r + b) / 12)) : 1;
      const grey = Math.min(255, r + g + b);
      data[i] = data[i + 1] = data[i + 2] = grey;
      data[i + 3] = Math.round(data[i + 3]! * (ink ? 0.5 : 0.65) * coverage);
    }
    const input = await sharp(data, { raw: { width, height, channels: 4 } }).png().toBuffer();
    return { input, left: 0, top: (n - 1) * height };
  }));
  return writeStrip(name + '-kit-' + side, panels);
}
const clothing = (name: Finish) => Promise.all([kit(name, 'a'), kit(name, 'b')]);
// Each wrestler occupies half of the stage. Columns are skin, trunks and fixed
// ink. Rows are successive drawings. Keep anchors with the drawings they fit.
async function bodies() {
  const index: Record<string, unknown> = {};
  const rows = [0, 1, 2];
  const shared = new Map<string, unknown>();
  for (const view of views) {
    const cast: Record<string, unknown> = {};
    const scene = scenes[view];
    for (const side of ['a', 'b'] as const) for (const build of builds) {
      // The same giant takes a knee in the title change and the decision.
      // Give the browser one URL for each of the two drawings.
      if (build === 'giant' && side === 'b' && (view === 'belt-1' || view === 'belt-2')) {
        const decision = index[view === 'belt-1' ? 'decisive-1' : 'decisive-2'] as Record<string, unknown>;
        cast.bgiant = decision.bgiant;
        continue;
      }
      // The same opponent watches both the decision and the new champion.
      const woman = build === 'strong' || build === 'lean';
      const key = scene[side].name + '-' + side + '-' + build;
      if (woman && shared.has(key)) {
        cast[side + build] = shared.get(key);
        continue;
      }
      const frames = await Promise.all(rows.map(n => wrestler(scene[side], build, n, side)));
      const parts = frames.flatMap(({ panels }, n) => panels.map(({ input, left, top }, i) =>
        ({ input, left: left + i * width / 2, top: top + n * height })));
      const file = await writeStrip('cast-' + view + '-' + side + '-' + build, parts, 3 * width / 2, 3, woman ? { quality: 66, alphaQuality: 64, effort: 6 } : undefined);
      cast[side + build] = { file, anchors: frames.map(f => f.anchor) };
      if (woman) shared.set(key, cast[side + build]);
    }
    const ref = await writeStrip('cast-' + view + '-ref',
      await Promise.all(rows.map(async n => ({ input: await official(scene, n), top: n * height, left: 0 }))));
    index[view] = { ref, ...cast };
  }
  return index;
}
writeFileSync(join(out, 'bodies.json'), JSON.stringify(await bodies(), null, 2) + '\n');
if (process.argv.includes('--bodies')) process.exit(0);

const index = {
  gear: {
    'belt-1': await clothing('belt-1'), 'belt-2': await clothing('belt-2'),
    'called_off-1': await clothing('called_off-1'), 'called_off-2': await clothing('called_off-2'),
    'stoppage-1': await clothing('stoppage-1'), 'stoppage-2': await clothing('stoppage-2'),
    'slam-1': await clothing('slam-1'), 'knee-1': await clothing('knee-1'),
    'decisive-1': await clothing('decisive-1'), 'tap-2': await clothing('tap-2'),
    forearm: [await kit('forearm', 'a'), await kit('forearm', 'b')],
    armbar: [await kit('armbar', 'a'), await kit('armbar', 'b')],
    condor: [await kit('condor', 'a')], victory: [await kit('victory', 'a')],
  },
  ink: { hall: await pack('ink-hall', ['ink/hall']), thin: await pack('ink-thin', ['ink/thin']) },
  'belt-1': await pair('belt-1'), 'belt-2': await pair('belt-2'),
  'called_off-1': await pair('called_off-1'), 'called_off-2': await pair('called_off-2'),
  'stoppage-1': await pair('stoppage-1'), 'stoppage-2': await pair('stoppage-2'),
  'slam-1': await pair('slam-1'), 'knee-1': await pair('knee-1'),
  'decisive-1': await pair('decisive-1'), 'tap-2': await pair('tap-2'),
  hall: await pack('hall', ['hall']), thin: await pack('thin', ['thin']),
  forearm: await pair('forearm'), armbar: [await pack('armbar-ref', Array(3).fill('armbar-ref')), ...await pair('armbar')],
  condor: await single('condor'), victory: await single('victory'),
};
writeFileSync(join(out, 'index.json'), JSON.stringify(index, null, 2) + '\n');
