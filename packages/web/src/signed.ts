/**
 * A change with its sign, at `dp` places (Version 226): rounded first, so a change that rounds to zero reads "0.00" with no
 * sign (the Polish Audit saw "2.24 (−0.00)"); otherwise "+" or the minus sign (U+2212).
 */
export function signedFixed(x: number, dp: number): string {
  const r = Number(x.toFixed(dp));
  if (r === 0) return (0).toFixed(dp);
  return `${r < 0 ? '−' : '+'}${Math.abs(r).toFixed(dp)}`;
}
