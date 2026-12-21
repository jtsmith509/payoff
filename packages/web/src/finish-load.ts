/// <reference lib="dom" />
/**
 * The painted finish's files, loaded beside the page (the painted-finishes plan, Task 5). Each file loads once per visit
 * through an <img>: a real host answers a missing hashed file with the HTML page and a 200 (the Worker's single-page
 * fallback), which an <img> can't decode, so it errors and counts as missing. A file that failed stays failed until
 * the results are next opened (`retryFailed`, a new visit) or the page is reloaded.
 */

/** How long a picture in view waits for its art before it plays the pixel shot. */
export const WAIT_MS = 4000;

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
