/** Numeric guards. A NaN or infinity anywhere in the simulation is a bug to surface, not patch (brief §9.7). */

export class NonFiniteError extends Error {
  constructor(label: string, value: number) {
    super(`${label} is not finite: ${value}`);
    this.name = 'NonFiniteError';
  }
}

export function assertFinite(value: number, label: string): number {
  if (!Number.isFinite(value)) throw new NonFiniteError(label, value);
  return value;
}

export function clamp(x: number, lo: number, hi: number): number {
  return x < lo ? lo : x > hi ? hi : x;
}

/** Equal within an absolute-or-relative tolerance. Non-finite values are equal only if identical (NaN never). */
export function approxEqual(a: number, b: number, tol = 1e-9): boolean {
  if (a === b) return true;
  // Infinities must match exactly and NaN never matches; tolerance applies only to finite values.
  if (!Number.isFinite(a) || !Number.isFinite(b)) return false;
  const diff = Math.abs(a - b);
  return diff <= tol || diff <= tol * Math.max(Math.abs(a), Math.abs(b));
}
