/**
 * Money (brief §3.8). Amounts are computed in floating-point dollars and converted
 * to integer cents at each settlement event. The ledger holds only cents.
 */

declare const centsBrand: unique symbol;
/** An integer number of cents. Only produced by the helpers here. */
export type Cents = number & { readonly [centsBrand]: true };

/**
 * Tolerance absorbed before rounding so binary artifacts such as 1.005 × 100 =
 * 100.49999999999999 round as the decimal value intends.
 */
const ROUNDING_EPSILON = 1e-7;

/**
 * Convert a float dollar amount to cents: round half away from zero
 * (after absorbing float error of up to 1e-7 cents). [designer decision D6, override O14]
 */
export function toCents(dollars: number): Cents {
  if (!Number.isFinite(dollars)) throw new Error(`toCents: amount is not finite: ${dollars}`);
  const c = dollars * 100;
  const mag = Math.floor(Math.abs(c) + 0.5 + ROUNDING_EPSILON);
  const out = c < 0 ? -mag : mag;
  if (!Number.isSafeInteger(out)) throw new Error(`toCents: amount out of safe range: ${dollars}`);
  return (out === 0 ? 0 : out) as Cents; // normalize −0
}

export function cents(n: number): Cents {
  if (!Number.isSafeInteger(n)) throw new Error(`cents: not a safe integer: ${n}`);
  return (n === 0 ? 0 : n) as Cents;
}

/** Sum of cents. Every partial sum must stay a safe integer, so no cent is ever lost to float rounding. */
export function addCents(...xs: readonly Cents[]): Cents {
  let s = 0;
  for (const x of xs) {
    s += x;
    if (!Number.isSafeInteger(s)) throw new Error('addCents: running sum left the safe-integer range');
  }
  return cents(s);
}

export function subCents(a: Cents, b: Cents): Cents {
  return cents(a - b);
}

/** "$1,234.56" / "-$0.05" for reports. */
export function formatCents(c: Cents): string {
  const neg = c < 0;
  const abs = Math.abs(c);
  const dollars = Math.floor(abs / 100).toLocaleString('en-US');
  const rem = String(abs % 100).padStart(2, '0');
  return `${neg ? '-' : ''}$${dollars}.${rem}`;
}

/**
 * Payout weights are compared at a fixed decimal scale: each weight is
 * quantized to an integer number of millionths before the split, so equal
 * fractional remainders are detected exactly (no float subtraction error).
 * [implementation decision I17]
 */
export const PAYOUT_WEIGHT_SCALE = 1_000_000;

/**
 * Split a non-negative integer pool of cents by non-negative weights with the
 * largest-remainder method, so the parts always sum exactly to the pool.
 *
 * Weights are quantized to integers W_i = round(w_i × PAYOUT_WEIGHT_SCALE).
 * Each part gets floor(pool × W_i / ΣW) and its remainder (pool × W_i) mod ΣW,
 * both computed exactly in integer arithmetic. Leftover cents go one each to the
 * largest remainders; exact ties go to the earlier index, so callers pass
 * recipients in stable order (sorted by ID). A positive weight below
 * 0.5 / PAYOUT_WEIGHT_SCALE quantizes to 0 and receives nothing.
 */
export function splitLargestRemainder(pool: Cents, weights: readonly number[]): Cents[] {
  if (!Number.isSafeInteger(pool) || pool < 0) throw new Error(`splitLargestRemainder: pool must be a non-negative integer of cents, got ${pool}`);
  const W: bigint[] = [];
  let total = 0n;
  for (const w of weights) {
    if (!Number.isFinite(w) || w < 0) throw new Error(`splitLargestRemainder: weights must be finite and ≥ 0, got ${w}`);
    const q = Math.round(w * PAYOUT_WEIGHT_SCALE);
    if (!Number.isSafeInteger(q)) throw new Error(`splitLargestRemainder: weight ${w} too large for the fixed scale`);
    const b = BigInt(q);
    W.push(b);
    total += b;
  }
  if (total === 0n) {
    if (pool !== 0) throw new Error('splitLargestRemainder: non-zero pool with no recipients or all-zero weights');
    return weights.map(() => cents(0));
  }
  const P = BigInt(pool);
  const parts: bigint[] = [];
  const rema: bigint[] = [];
  let assigned = 0n;
  for (const w of W) {
    const num = P * w;
    const q = num / total;
    parts.push(q);
    rema.push(num % total);
    assigned += q;
  }
  let leftover = Number(P - assigned);
  if (leftover < 0 || leftover > weights.length) throw new Error(`splitLargestRemainder: internal leftover ${leftover} out of bounds`);
  const order = W.map((_, i) => i).sort((a, b) => {
    const ra = rema[a]!, rb = rema[b]!;
    return ra > rb ? -1 : ra < rb ? 1 : a - b;
  });
  for (let k = 0; leftover > 0; k++, leftover--) {
    const idx = order[k]!;
    parts[idx] = parts[idx]! + 1n;
  }
  return parts.map((p) => cents(Number(p)));
}
