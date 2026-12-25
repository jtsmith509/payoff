/**
 * The match show's flash copies (the match-show plan, Task 1): from the masters in `flashes/manifest.json`, trimmed,
 * packed, content-hashed WebP files at 720 × 432 and an index of where every layer sits, written to `flashes/derived/`
 * (the same method as the finishes, `derive-finishes.ts`). One file per frame's shared layers (base, thin house, react,
 * burst, ropes, referee), one per frame-figure-build, one per insert part and its women's version. Each head strip
 * holds two independent views of one portrait, registered at the same chin and crown, and has a straining twin of the same
 * size and marks (`heads-strain/`, I536). Committed, so the build needs no image library.
 *
 *   pnpm art:flashes
 */
import { mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { isSkin } from '../src/finish-draw';
import { refereeSkin, type RefereeMarks } from './referee-skin';
import { evenGrey, facePixels, mainTone } from './skin-tone';
import { FINISH_SCALE, FINISH_SIZE, packBuilds, rasterTools, scaled, type Build, type ManifestBuild, type Pt } from './raster';

interface ManifestHead { file: string; portrait: string; chin: Pt; crown: Pt }
interface ManifestPart { ink: string; skin?: string; trunks?: string; w?: { ink: string; skin?: string; trunks?: string } }
interface ManifestFlash {
  id: string; kind: 'wide' | 'insert'; hit: number; sound: string; base: string; thin?: string; react?: string; burst?: string; ropes?: string;
  order?: string[];
  figures?: { a: { builds: Partial<Record<Build, ManifestBuild>> }; b: { builds: Partial<Record<Build, ManifestBuild>> }; ref: { ink: string } & RefereeMarks };
  parts?: { a?: ManifestPart; b?: ManifestPart };
}

/** Writes every copy and the index; removes anything in `derived/` the index doesn't list. */
export async function deriveFlashes(root: string): Promise<{ files: number; bytes: number }> {
  const manifest = JSON.parse(readFileSync(join(root, 'manifest.json'), 'utf8')) as { flashes: ManifestFlash[]; heads: ManifestHead[] };
  const out = join(root, 'derived');
  mkdirSync(out, { recursive: true });
  for (const f of readdirSync(out)) rmSync(join(out, f));
  const tools = await rasterTools(root, out);
  const { load, pack, sizes } = tools;

  /** An insert part's ink, skin and trunks as one pack. */
  const part = async (name: string, p: { ink: string; skin?: string; trunks?: string }) => {
    const names = (['ink', 'skin', 'trunks'] as const).filter((k) => p[k]);
    const parts = await Promise.all(names.map((k) => load(p[k]!, true)));
    evenGrey(parts.filter((_, i) => names[i] === 'skin').map((x) => x.pixels));
    const layers = await pack(name, parts);
    return Object.fromEntries(names.map((k, i) => [k, layers[i]]));
  };

  const frames: Record<string, unknown> = {};
  for (const f of manifest.flashes) {
    // The frame's shared layers in one pack: the base and thin house whole, the rest trimmed.
    const shared = [
      ['base', f.base, false], ['thin', f.thin, false], ['react', f.react, true], ['burst', f.burst, true], ['ropes', f.ropes, true], ['ref', f.figures?.ref.ink, true],
    ] as const;
    const present = shared.filter((s): s is readonly [typeof s[0], string, boolean] => s[1] !== undefined);
    const layers = await pack(f.id, await Promise.all(present.map(([k, file, trim]) => load(file, trim, k === 'ref' ? (master) => refereeSkin(master, f.figures!.ref) : undefined))));
    const common = Object.fromEntries(present.map(([k], i) => [k, layers[i]]));
    const figures = f.figures ? { a: await packBuilds(tools, `${f.id}-a`, f.figures.a.builds), b: await packBuilds(tools, `${f.id}-b`, f.figures.b.builds) } : undefined;
    const parts: Record<string, unknown> = {};
    for (const side of ['a', 'b'] as const) {
      const p = f.parts?.[side];
      if (p) parts[side] = { ...(await part(`${f.id}-${side}`, p)), ...(p.w ? { w: await part(`${f.id}-${side}-w`, p.w) } : {}) };
    }
    frames[f.id] = {
      id: f.id, kind: f.kind, hit: f.hit, sound: f.sound, ...common, ...(f.order ? { order: f.order } : {}),
      ...(figures ? { figures } : {}), ...(Object.keys(parts).length ? { parts } : {}),
    };
  }

  // One master per portrait. The two equal cells use local coordinates, just like a single cut-out.
  const { default: sharp } = await import('sharp');
  const heads: Record<string, unknown> = {};
  const views = async (file: string) => {
    const strip = sharp(join(root, file));
    const { width, height } = await strip.metadata();
    if (width % 2) throw new Error(`Unequal views in ${file}`);
    const w = Math.round(width / 2 * FINISH_SCALE), h = Math.round(height * FINISH_SCALE);
    return Promise.all([0, width / 2].map(async left => {
      const data = await strip.clone().extract({ left, top: 0, width: width / 2, height })
        .resize(w, h, { fit: 'fill' }).ensureAlpha().raw().toBuffer();
      return { pixels: { data, w, h }, at: [0, 0] as Pt };
    }));
  };
  for (const h of manifest.heads) {
    const key = h.portrait.replace(/^.*\//, '').replace(/\.webp$/, '');
    const parts = await views(h.file);
    const [a, b] = await pack(`ink-${key}`, parts);
    const [strain, twin] = await pack(`ink-${key}-strain`, await views(h.file.replace(/^heads\//, 'heads-strain/')));
    // One set of marks serves both, so the page swaps only the file.
    if (JSON.stringify([strain!.src, twin!.src]) !== JSON.stringify([a!.src, b!.src])) throw new Error(`${key} strains at another size`);
    // The tone its skin is painted in, so the game can bring it to the wrestler's own colour. A mask that hides the skin has none.
    const chin = scaled(h.chin), crown = scaled(h.crown);
    const tone = mainTone(parts.flatMap((p) => facePixels(p.pixels.data, p.pixels.w, chin, crown, isSkin)));
    heads[key] = { file: a!.file, strain: strain!.file, src: { a: a!.src, b: b!.src }, chin, crown, ...(tone ? { tone: `#${tone.map((v) => v.toString(16).padStart(2, '0')).join('')}` } : {}) };
  }

  writeFileSync(join(out, 'index.json'), `${JSON.stringify({ version: 1, size: FINISH_SIZE, frames, heads }, null, 1)}\n`);
  return { files: sizes.size, bytes: [...sizes.values()].reduce((a, b) => a + b, 0) };
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  const root = join(dirname(fileURLToPath(import.meta.url)), 'flashes');
  const r = await deriveFlashes(root);
  console.log(`derived ${r.files} files, ${r.bytes} bytes (${(r.bytes / 1048576).toFixed(2)} MiB) into ${join(root, 'derived')}`);
}
