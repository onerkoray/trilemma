// Propagating uncertainty about (f_P, f_I, N_I) — and the anthropic rule you use to
// turn a distribution over worlds into a credence.
//
// Each draw is one hypothesis h about the world, with equal prior weight.
// In world h the simulated:base observer ratio is x_h = f_P·f_I·N_I.
//
//   SSA (+ bland indifference), Bostrom's own rule:
//       P(sim) = E_h[ x_h / (1 + x_h) ]
//     You are a random sample from the observers of whichever world is actual.
//
//   SIA (self-indication), worlds weighted by how many observers like you they hold:
//       P(sim) = E_h[ x_h ] / E_h[ 1 + x_h ]
//     (assumes equal base populations across hypotheses). Heavy-tailed: large terms dominate only when weighted mass is sufficient.
//
// The SIA sum uses log space. Linear probabilities can still round.

import { createRng, uniform } from "./prng.mjs";
import { log10X } from "./bostrom.mjs";
import { classify } from "./horns.mjs";
import { ratioFromLog10, log10SumExp, log10OnePlus } from "./num.mjs";

/**
 * ranges: { log10fP: [lo, hi], log10fI: [lo, hi], log10NI: [lo, hi] }
 * Uniform in log10 = log-uniform in the quantity (the standard ignorance prior
 * over orders of magnitude). A range with lo === hi is a point.
 */
export function runUncertainty(
  ranges,
  { draws = 20_000, seed = "trilemma", epsilon = 0.01, keep = 400 } = {},
) {
  validateRanges(ranges);
  if (!Number.isInteger(draws) || draws < 1 || draws > 250000 || !Number.isInteger(keep) || keep < 0)
    throw new RangeError("Invalid sample size");
  const rng = createRng(seed);
  const lx = new Float64Array(draws);
  const cols = {
    log10fP: new Float64Array(draws),
    log10fI: new Float64Array(draws),
    log10NI: new Float64Array(draws),
  };
  const horns = { 1: 0, 2: 0, "1+2": 0, 3: 0, unresolved: 0 };
  const hist = new Array(24).fill(0); // log10 x from -12 to +12, clipped
  const sample = [];
  let ssaSum = 0;
  const stride = Math.max(1, Math.floor(draws / keep));

  for (let i = 0; i < draws; i++) {
    const pt = {
      log10fP: uniform(rng, ...ranges.log10fP),
      log10fI: uniform(rng, ...ranges.log10fI),
      log10NI: uniform(rng, ...ranges.log10NI),
    };
    const c = classify(pt, epsilon);
    lx[i] = c.log10x;
    cols.log10fP[i] = pt.log10fP;
    cols.log10fI[i] = pt.log10fI;
    cols.log10NI[i] = pt.log10NI;
    ssaSum += c.fsim;
    horns[c.horn]++;
    hist[Math.min(23, Math.max(0, Math.floor(c.log10x + 12)))]++;
    if (i % stride === 0 && sample.length < keep) sample.push({ ...c.weights, horn: c.horn });
  }

  // SIA: log10 Σ x  −  log10 Σ (1 + x)
  const log10SumX = log10SumExp(lx);
  const log10SumOnePlusX = log10SumExp(Array.from(lx, log10OnePlus));
  const sia = 10 ** (log10SumX - log10SumOnePlusX);

  // Exact first moment for the independent log-uniform design.
  const logMean = ([a, b]) => {
    const z = (b - a) * Math.LN10;
    return z === 0 ? a : b + Math.log10(-Math.expm1(-z) / z);
  };
  const log10MeanX = Object.keys(cols).reduce((v, k) => v + logMean(ranges[k]), 0);
  const sorted = Float64Array.from(lx).sort();
  const q = (p) => sorted[Math.min(draws - 1, Math.floor(p * (draws - 1)))];

  const sensitivity = Object.entries(cols)
    .map(([key, col]) => ({ key, rho: spearman(col, lx) }))
    .sort((a, b) => Math.abs(b.rho) - Math.abs(a.rho));

  for (const k of Object.keys(horns)) horns[k] /= draws;

  return {
    draws,
    ssa: ssaSum / draws,
    sia,
    log10MeanX,
    exactSia: ratioFromLog10(log10MeanX),
    median: { log10x: q(0.5), fsim: ratioFromLog10(q(0.5)) },
    p10: ratioFromLog10(q(0.1)),
    p90: ratioFromLog10(q(0.9)),
    horns,
    histogram: { from: -12, to: 12, counts: hist },
    sensitivity,
    sample,
  };
}

function validateRanges(r) {
  for (const k of ["log10fP", "log10fI", "log10NI"]) {
    const v = r?.[k];
    if (
      !Array.isArray(v) ||
      v.length !== 2 ||
      !v.every((x) => Number.isFinite(x) && Math.abs(x) <= 200) ||
      v[0] > v[1]
    ) {
      throw new RangeError(`${k} must be [lo, hi] with lo ≤ hi`);
    }
  }
  if (r.log10fP[1] > 0 || r.log10fI[1] > 0) throw new RangeError("fractions must have log10 ≤ 0");
  if (r.log10NI[0] < 0) throw new RangeError("N_I must have log10 ≥ 0");
}

export function spearman(xs, ys) {
  const n = xs.length;
  if (n < 3) return 0;
  const rx = rank(xs);
  const ry = rank(ys);
  const m = (n + 1) / 2;
  let num = 0,
    dx = 0,
    dy = 0;
  for (let i = 0; i < n; i++) {
    const a = rx[i] - m,
      b = ry[i] - m;
    num += a * b;
    dx += a * a;
    dy += b * b;
  }
  return dx && dy ? num / Math.sqrt(dx * dy) : 0;
}

function rank(arr) {
  const n = arr.length;
  const idx = Array.from({ length: n }, (_, i) => i).sort((a, b) => arr[a] - arr[b]);
  const r = new Float64Array(n);
  for (let i = 0; i < n; ) {
    let j = i;
    while (j + 1 < n && arr[idx[j + 1]] === arr[idx[i]]) j++;
    const avg = (i + j) / 2 + 1;
    for (let k = i; k <= j; k++) r[idx[k]] = avg;
    i = j + 1;
  }
  return r;
}

export { log10X };
