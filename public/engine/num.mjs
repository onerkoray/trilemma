// Log-space numerics. Everything that can span hundreds of orders of magnitude
// is carried as log10 where appropriate. Linear results still have finite precision.

export const LN10 = Math.log(10);

/** x / (1 + x) given log10(x), stable for any magnitude. */
export function ratioFromLog10(log10x) {
  if (log10x === -Infinity) return 0;
  if (log10x === Infinity) return 1;
  if (log10x >= 0) return 1 / (1 + 10 ** -log10x);
  const x = 10 ** log10x;
  return x / (1 + x);
}

/** 1 - x/(1+x) = 1/(1+x) given log10(x). Kept separate so tiny complements survive. */
export function complementFromLog10(log10x) {
  if (log10x === -Infinity) return 1;
  if (log10x === Infinity) return 0;
  if (log10x <= 0) return 1 / (1 + 10 ** log10x);
  const y = 10 ** -log10x;
  return y / (1 + y);
}

/** log10(sum 10^v) over an iterable of log10 values. */
export function log10SumExp(values) {
  let max = -Infinity;
  for (const v of values) if (v > max) max = v;
  if (max === -Infinity) return -Infinity;
  if (max === Infinity) return Infinity;
  let s = 0;
  for (const v of values) s += 10 ** (v - max);
  return max + Math.log10(s);
}

/** log10(1 + 10^a) */
export function log10OnePlus(a) {
  if (a > 300) return a;
  if (a < -300) return 0;
  return Math.max(a, 0) + Math.log1p(10 ** -Math.abs(a)) / LN10;
}

export function clamp(v, lo, hi) {
  return Math.min(Math.max(v, lo), hi);
}

export function finite(v, name) {
  const n = v;
  if (!Number.isFinite(n)) throw new RangeError(`${name} must be a finite number`);
  return n;
}
