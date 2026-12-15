// Expected record masses on a countably infinite launch-time / age lattice.
import { num } from "./worlds.mjs";
import { log10OnePlus, LN10 } from "./num.mjs";

export const measureDefault = Object.freeze({
  growth: 2,
  logCopies: 1,
  delay: 5,
  logRate: -2,
  decay: 0.0001,
  cutoff: 128,
});
const log = Math.log10;
function ticks(x, max) {
  if (!Number.isInteger(x)) throw new RangeError("Expected an integer tick");
  return num(x, 0, max);
}
function shares(S, F) {
  const keys = ["ordinary", "simulation", "fluctuation"];
  const weights = [0, S, F];
  // Separate the largest term to keep the log share when a linear share rounds to one.
  const peak = Math.max(...weights);
  const iMax = weights.indexOf(peak);
  const residual = weights.reduce((r, w, i) => (i === iMax ? r : r + 10 ** (w - peak)), 0);
  const adjustment = Math.log1p(residual) / LN10;
  const out = {};
  const leaders = [];
  for (const [i, k] of keys.entries()) {
    const x = F === Infinity ? (i === 2 ? 0 : -Infinity) : weights[i] - peak - adjustment;
    out[k] = 10 ** x;
    out["log_" + k] = x === -Infinity ? null : x;
    if (weights[i] === peak || peak - weights[i] < 1e-12) leaders.push(k);
  }
  out.dominant = leaders.length === 1 ? leaders[0] : "tie";
  return out;
}
function asymptote(S, L, D) {
  const F = L === -Infinity ? -Infinity : D === 0 ? Infinity : L - log(D);
  return { ...shares(S, F), logRate50: D === 0 ? null : log(D) + log10OnePlus(S) };
}
export function measure(input) {
  if (
    !input ||
    typeof input !== "object" ||
    Object.keys(input).some((k) => !Object.hasOwn(measureDefault, k))
  )
    throw new RangeError("Unknown measure input");
  const g = num(input.growth, 1, 10),
    m = num(input.logCopies, -100, 100),
    d = ticks(input.delay, 2048),
    L = input.logRate === null ? -Infinity : num(input.logRate, -100, 100),
    p = num(input.decay, 0, 1),
    T = ticks(input.cutoff, 4096);
  const s = 1 - p,
    delayCost = d * log(g);
  const limit = { triangle: asymptote(m - delayCost, L, (g - 1 + p) / g), box: asymptote(m, L, p) };
  // Normalize all launch sums by g^t to avoid building an exponentially large cohort.
  const A = new Float64Array(T + 1),
    curve = [];
  let active = 0,
    total = 0,
    life = 0;
  for (let t = 0; t <= T; t++) {
    A[t] = 1 + (t ? A[t - 1] / g : 0);
    active = 1 + (s / g) * active;
    total = active + total / g;
    life = 1 + s * life;
    if (t % Math.ceil((T + 1) / 120) && t !== T && t !== d - 1 && t !== d) continue;
    const S = t < d ? -Infinity : m;
    curve.push({
      t,
      triangle: shares(t < d ? -Infinity : S - delayCost + log(A[t - d] / A[t]), L + log(total / A[t])),
      box: shares(S, L + log(life)),
    });
  }
  return { curve, limit };
}
