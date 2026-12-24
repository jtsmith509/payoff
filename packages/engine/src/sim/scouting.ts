import { EstimateBook, estimateKey, estimateValue, type EstimateEntry, type EstimateRecord } from '../core/belief';
import type { RngSource } from '../core/rng';

interface Positions {
  keys: Map<string, number>;
  targets: Map<string, number[]>;
}

// Indices, never values. When only observation counts change, the next
// week's sorted snapshot can use exactly the same positions.
const positions = new WeakMap<readonly EstimateEntry[], Positions>();
function index(entries: readonly EstimateEntry[]): Positions {
  const keys = new Map<string, number>(), targets = new Map<string, number[]>();
  for (let i = 0; i < entries.length; i++) {
    const { key } = entries[i]!;
    keys.set(key, i);
    const target = key.slice(key.indexOf('|') + 1, key.lastIndexOf('|'));
    const group = targets.get(target);
    if (group) group.push(i);
    else targets.set(target, [i]);
  }
  return { keys, targets };
}

/** The existing book stays in key order. Let the ordinary book draw and
 * count this week's new estimates, including any relearned after expiry. */
export class WeeklyScouting {
  private readonly at: Positions;
  private readonly entries: (EstimateEntry | undefined)[];
  private readonly fresh: EstimateBook;
  private removed = false;

  constructor(initial: readonly EstimateEntry[], rng: RngSource) {
    const cached = positions.get(initial);
    this.at = cached ?? index(initial);
    // A JSON load has no frozen records to share. Leave the caller's copy alone.
    this.entries = cached ? [...initial] : initial.map(r =>
      Object.isFrozen(r) ? r : Object.freeze({ key: r.key, e: r.e, nObs: r.nObs }));
    this.fresh = new EstimateBook([], rng);
  }

  private existing(observer: string, target: string, attribute: string) {
    const i = this.at.keys.get(estimateKey(observer, target, attribute));
    return i === undefined ? undefined : this.entries[i];
  }

  record(observer: string, target: string, attribute: string): EstimateRecord {
    return this.existing(observer, target, attribute) ?? this.fresh.record(observer, target, attribute);
  }

  estimate(observer: string, target: string, attribute: string, value: number, skill: number): number {
    return estimateValue(value, this.record(observer, target, attribute), skill);
  }

  peek(observer: string, target: string, attribute: string, value: number, skill: number): number | null {
    const r = this.existing(observer, target, attribute);
    return r ? estimateValue(value, r, skill) : this.fresh.peek(observer, target, attribute, value, skill);
  }

  observe(appearances: Readonly<Record<string, number>>): void {
    for (const [id, count] of Object.entries(appearances)) {
      if (!count) continue;
      for (const i of this.at.targets.get(id) ?? []) {
        const r = this.entries[i];
        if (r) this.entries[i] = Object.freeze({ key: r.key, e: r.e, nObs: r.nObs + count });
      }
    }
    this.fresh.observe(appearances);
  }

  forget(gone: ReadonlySet<string>): void {
    if (!gone.size) return;
    for (const [target, indices] of this.at.targets) {
      const amp = target.indexOf('&');
      if (amp < 0 ? gone.has(target) : gone.has(target.slice(0, amp)) || gone.has(target.slice(amp + 1))) {
        for (const i of indices) this.entries[i] = undefined;
        this.removed = true;
      }
    }
    this.fresh.forget(gone);
  }

  snapshot(): readonly EstimateEntry[] {
    const added = this.fresh.snapshot();
    const out = this.removed ? this.entries.filter(r => r !== undefined) : this.entries as EstimateEntry[];
    if (added.length) {
      out.push(...added);
      out.sort((a, b) => a.key < b.key ? -1 : a.key > b.key ? 1 : 0);
    }
    positions.set(out, this.removed || added.length ? index(out) : this.at);
    return Object.freeze(out);
  }
}
