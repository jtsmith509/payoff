/// <reference lib="dom" />
import type { FinishFiles, PaintingPlan } from './finish-plan';
import { poseFiles } from './ringside-poses';

/**
 * The painted finish's files, loaded beside the page (the painted-finishes plan, Task 5). Each file loads once per visit
 * through an <img>: a real host answers a missing hashed file with the HTML page and a 200 (the Worker's single-page
 * fallback), which an <img> can't decode, so it errors and counts as missing. A file that failed stays failed until
 * the results are next opened (`retryFailed`, a new visit) or the page is reloaded.
 */

/**
 * The folder: the site root on payoffwrestling.com hosts and for a pinned `/b/<build>/` page on any host (a preview or
 * *.workers.dev serves those from the same root); relative to the page elsewhere (the published page).
 */
export function artBase(loc: { hostname: string; pathname?: string }, folder: string): string {
  return /(^|\.)payoffwrestling\.com$/i.test(loc.hostname) || /^\/b\//.test(loc.pathname ?? '') ? `/${folder}/` : `${folder}/`;
}

export function finishBase(loc: { hostname: string; pathname?: string }): string {
  return artBase(loc, 'finishes');
}

type Img = HTMLImageElement;
const loads = new Map<string, Promise<Img>>();
/** Settled loads: the image, or null for a failure. */
const settled = new Map<string, Img | null>();

function one(url: string): Promise<Img> {
  let p = loads.get(url);
  if (p) return p;
  p = new Promise<Img>((resolve, reject) => {
    const img = new Image();
    img.decoding = 'async';
    img.onload = () => (img.naturalWidth > 0 ? resolve(img) : reject(new Error(`finish file unreadable: ${url}`)));
    img.onerror = () => reject(new Error(`finish file failed: ${url}`));
    img.src = url;
  });
  // Handled here, so a failure nobody awaits (a prefetch) is never an unhandled rejection.
  p.then((img) => { settled.set(url, img); }, () => { settled.set(url, null); });
  loads.set(url, p);
  return p;
}

/** Every file, by name; rejects if any one fails. Memoized per file. */
export function loadImages(files: readonly string[], base: string): Promise<Map<string, Img>> {
  return Promise.all(files.map((f) => one(base + f).then((img) => [f, img] as const))).then((xs) => new Map(xs));
}

/** The files' images now, when every one has already loaded; null while any is pending, failed or never asked for. */
export function loadedImages(files: readonly string[], base: string): Map<string, Img> | null {
  const out = new Map<string, Img>();
  for (const f of files) {
    const img = settled.get(base + f);
    if (!img) return null;
    out.set(f, img);
  }
  return out;
}

/** Whether any of the files has already failed this visit. */
export function anyFailed(files: readonly string[], base: string): boolean {
  return files.some((f) => settled.get(base + f) === null);
}

/** Start loading files ahead of need, into the same memo; nothing to wait for and nothing thrown. */
export function prefetch(files: readonly string[], base: string): void {
  for (const f of files) one(base + f).catch(() => {});
}

/** A new results visit: files that failed are asked for again by whoever wants them next. Loaded and pending ones stay. */
export function retryFailed(): void {
  for (const [url, img] of settled) if (img === null) { settled.delete(url); loads.delete(url); }
}

// A named drawing stands alone. A reusable figure requires the actual ink
// strip on each side. Neither needs to wait for an older painted body.
function drawingFiles(views: readonly PaintingPlan[]) {
  if (!views.length || !views.every(v => v.pose)) return null;
  const files = views.flatMap(v => v.pose?.cage ? [...poseFiles(v), v.pose.cage.file] : poseFiles(v));
  const heads = views.flatMap(v => v.pose?.bodies?.map(b => b.head.file) ?? []);
  return { files, heads };
}

export function loadDrawing(views: readonly PaintingPlan[], base: string, flashes: string) {
  const drawing = drawingFiles(views);
  if (!drawing) return null;
  const figures = loadImages(drawing.files, base);
  if (!drawing.heads.length) return figures;
  return Promise.all([figures, loadImages(drawing.heads, flashes)]).then(([layers, heads]) => new Map([...layers, ...heads]));
}

export function loadFinishImages(plan: FinishFiles, base: string, flashes: string, views: readonly PaintingPlan[] = []): Promise<Map<string, Img>> {
  const drawing = loadDrawing(views, base, flashes);
  const ordinary = loadLayers(plan, base, flashes);
  return drawing ? Promise.any([drawing, ordinary]) : ordinary;
}

/** Body layers live in finishes. Only a failed strip calls for that wrestler's original head. */
async function loadLayers(plan: FinishFiles, base: string, flashes: string): Promise<Map<string, Img>> {
  const [images, faces] = await Promise.all([
    loadImages(plan.files, base),
    Promise.all(plan.strips.map(async ({ file, fallback }): Promise<[string, Img]> => {
      try { return [file, await one(flashes + file)]; }
      catch { return [fallback, await one(base + fallback)]; }
    })),
  ]);
  for (const [name, img] of faces) images.set(name, img);
  return images;
}

/** A pending strip skips this beat in the live show. Results can still draw it when it arrives. */
export function readyFinishImages(plan: FinishFiles, base: string, flashes: string, views: readonly PaintingPlan[] = []): Map<string, Img> | null {
  const drawing = drawingFiles(views);
  if (drawing) {
    const poses = loadedImages(drawing.files, base);
    const heads = loadedImages(drawing.heads, flashes);
    if (poses && heads) return new Map([...poses, ...heads]);
  }
  const images = loadedImages(plan.files, base);
  if (!images) return null;
  for (const { file, fallback } of plan.strips) {
    const ink = settled.get(flashes + file);
    const img = ink === null ? settled.get(base + fallback) : ink;
    if (!img) return null;
    images.set(ink ? file : fallback, img);
  }
  return images;
}
