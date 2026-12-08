/**
 * A plan of the Office's set into this week's draft (the 0.58.0 review). A plan's button sets a few of the Office's
 * decisions (Saturday's price, a town for one of his dates, the loss asked for, an answer to the letters); each one it
 * set is remembered with what was there before. Switching to another plan withdraws the moves the owner left as the
 * plan set them and keeps the ones the owner changed since; a move the owner changed is what makes the plan "edited".
 *
 * Moves are addressed by dotted paths into the draft: `sat`, `satOffice`, `price`, `visitor.towns.26`, `visitor.loss`,
 * `bids.accept`, `bids.counter`, `bids.market`. Pure: drafts in, drafts out.
 */

export interface PlanMove { readonly path: string; readonly value: unknown; readonly before: unknown }
/** The plan last set into the draft and the moves it made. */
export interface PlanApplied { readonly plan: string; readonly moves: readonly PlanMove[] }
export type Drafted = { fromPlan?: PlanApplied };

const isObj = (x: unknown): x is Record<string, unknown> => typeof x === 'object' && x !== null && !Array.isArray(x);
/** Equal as the draft stores them (absent and undefined are the same). */
export const same = (a: unknown, b: unknown): boolean => JSON.stringify(a ?? null) === JSON.stringify(b ?? null);

export function getPath(o: unknown, path: string): unknown {
  let x: unknown = o;
  for (const k of path.split('.')) { if (!isObj(x)) return undefined; x = x[k]; }
  return x;
}

/** A copy of `o` with `path` set to `v` (undefined removes it; an object left empty below the top is removed too). */
export function putPath<T>(o: T, path: string, v: unknown): T {
  const [k, ...rest] = path.split('.');
  const base: Record<string, unknown> = isObj(o) ? { ...o } : {};
  if (!rest.length) {
    if (v === undefined) delete base[k!]; else base[k!] = v;
    return base as T;
  }
  const inner = putPath(base[k!], rest.join('.'), v) as Record<string, unknown>;
  if (Object.keys(inner).length) base[k!] = inner; else delete base[k!];
  return base as T;
}

/** The draft with the moves of the plan last set withdrawn where the owner left them as the plan set them. */
export function withdrawPlan<T extends Drafted>(o: T): T {
  let out = o;
  for (const m of o.fromPlan?.moves ?? []) if (same(getPath(out, m.path), m.value)) out = putPath(out, m.path, m.before);
  const { fromPlan: _f, ...rest } = out;
  return rest as T;
}

/**
 * The draft with plan `plan` set: the last plan's untouched moves withdrawn, then each of `moves` (path → value) set,
 * remembering what was there.
 */
export function applyPlan<T extends Drafted>(o: T, plan: string, moves: Readonly<Record<string, unknown>>): T {
  let out = withdrawPlan(o);
  const made: PlanMove[] = [];
  for (const [path, value] of Object.entries(moves)) {
    made.push({ path, value, before: getPath(out, path) });
    out = putPath(out, path, value);
  }
  return { ...out, fromPlan: { plan, moves: made } };
}

/** The paths of the plan's moves the owner has changed since it set them (empty: the draft is as the plan set it). */
export function planEdits(o: Drafted, plan: string): string[] {
  const f = o.fromPlan;
  if (!f || f.plan !== plan) return [];
  return f.moves.filter((m) => !same(getPath(o, m.path), m.value)).map((m) => m.path);
}

/** Whether `plan` is the plan last set into the draft. */
export const planSet = (o: Drafted, plan: string): boolean => o.fromPlan?.plan === plan;

/**
 * The top-level fields that differ between two drafts, with their new values (undefined for one removed): a patch an
 * `Object.assign` setter can apply.
 */
export function topPatch<T extends object>(from: T, to: T): Partial<T> {
  const keys = new Set([...Object.keys(from), ...Object.keys(to)]);
  const out: Record<string, unknown> = {};
  for (const k of keys) if (!same((from as Record<string, unknown>)[k], (to as Record<string, unknown>)[k])) out[k] = (to as Record<string, unknown>)[k];
  return out as Partial<T>;
}
