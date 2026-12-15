// Research Note 02. The sampling tail and the two likelihoods answer distinct questions.
import { runs, sources } from "../data/bell-v1.mjs";
import { num } from "./worlds.mjs";
export const bellDefault = {
  run: "delft-1",
  ppm: 0,
  visibility: 0.8,
  simLocal: 0,
  baseLocal: 0,
  prior: 0.5,
};
export const localCap = (t) => 0.75 + t * (1 - t);
export const quantumRate = (v) => 0.5 + (v * Math.SQRT2) / 4;

// Weights relative to the mode. No factorials or 1 - CDF cancellation.
// Intended for the finite range of this corpus (N <= 10000).
export function tail(n, w, p, weights = null) {
  if (!Number.isInteger(n) || !Number.isInteger(w) || w < 0 || n < w || n > 10000)
    throw new RangeError("Invalid game counts");
  num(p, 0, 1);
  if (!w || p === 1) return 1;
  if (!p) return 0;
  const m = Math.min(n, Math.floor((n + 1) * p));
  if (weights) weights[m] = 1;
  let total = 1,
    upper = m >= w ? 1 : 0,
    z = 1;
  for (let k = m; k < n; k++) {
    z *= ((n - k) * p) / ((k + 1) * (1 - p));
    if (weights) weights[k + 1] = z;
    total += z;
    if (k + 1 >= w) upper += z;
    if (!z) break;
  }
  z = 1;
  for (let k = m; k > 0; k--) {
    z *= (k * (1 - p)) / ((n - k + 1) * p);
    if (weights) weights[k - 1] = z;
    total += z;
    if (k - 1 >= w) upper += z;
    if (!z) break;
  }
  return upper / total;
}

export function score(run) {
  let wins = 0,
    n = 0;
  const blocks = run.blocks.map(({ state, sign, pairs }) => {
    const cells = pairs.map(([trials, equal], i) => {
      const same = sign[i] === "+",
        w = same ? equal : trials - equal;
      n += trials;
      wins += w;
      return {
        input: i.toString(2).padStart(2, "0"),
        trials,
        equal,
        require: same ? "same" : "different",
        wins: w,
      };
    });
    return { state, cells, S: cells.reduce((s, x) => s + (2 * x.wins) / x.trials - 1, 0) };
  });
  return { n, wins, blocks, gameScore: 8 * (wins / n) - 4 };
}

// The first integer bias budget for which the upper tail is at least 5%.
// A crossing at zero means even the fair-setting tail reaches that level.
function crossing(n, w) {
  let lo = -1,
    hi = 50000;
  if (tail(n, w, localCap(hi / 1e6)) < 0.05) return null;
  while (hi - lo > 1) {
    const t = Math.floor((lo + hi) / 2);
    if (tail(n, w, localCap(t / 1e6)) >= 0.05) hi = t;
    else lo = t;
  }
  return hi;
}
export function reference(run) {
  const d = score(run);
  return {
    ...d,
    id: run.id,
    crossingPpm: crossing(d.n, d.wins),
    reported: run.reported,
    ppm: Math.round(1e6 * run.tau),
    referenceTail: tail(d.n, d.wins, localCap(run.tau)),
    idealTail: tail(d.n, d.wins, 0.75),
  };
}

// A selector chooses a predictor ONCE per run. All trials are iid only within
// each illustrative likelihood, never assumed iid to justify the null bound.
function logadd(a, b) {
  const hi = Math.max(a, b);
  return hi + Math.log1p(Math.exp(Math.min(a, b) - hi));
}
function mix(a, lr) {
  if (a === 0) return 0;
  if (a === 1) return lr;
  return logadd(Math.log(a) + lr, Math.log1p(-a));
}
function posterior(prior, logBF) {
  const x = Math.log(prior) - Math.log1p(-prior) + logBF;
  return { value: logBF === 0 ? prior : Math.exp(-logadd(0, -x)), log10Odds: x / Math.LN10 };
}
export function likelihoods(n, w, { prior, visibility, simLocal, baseLocal }) {
  num(prior, 0.001, 0.999);
  num(visibility, 0.72, 1);
  num(simLocal, 0, 1);
  num(baseLocal, 0, 1);
  const q = quantumRate(visibility);
  const lr = w * Math.log(0.75 / q) + (n - w) * Math.log(0.25 / (1 - q));
  const bf = mix(simLocal, lr) - mix(baseLocal, lr);
  return {
    q,
    localVsQuantumLog10: lr / Math.LN10,
    log10BF: bf / Math.LN10,
    posterior: posterior(prior, bf),
    range: [posterior(prior, -Math.abs(lr)), posterior(prior, Math.abs(lr))],
  };
}

export function bell(s) {
  const run = runs.find((r) => r.id === s.run);
  if (!run) throw new RangeError("Unknown experiment");
  num(s.ppm, 0, 50000);
  if (!Number.isInteger(s.ppm)) throw new RangeError("Use integer ppm");
  const ref = reference(run);
  const cap = localCap(s.ppm / 1e6);
  return {
    dataset: "bell-v1",
    doi: sources[run.source].doi,
    reference: ref,
    cap,
    tail: tail(ref.n, ref.wins, cap),
    comparison: likelihoods(ref.n, ref.wins, s),
  };
}
