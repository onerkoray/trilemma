import { num } from "./worlds.mjs";

function power(dist, n) {
  let result = [1];
  for (let i = 0; i < n; i++) {
    const next = Array(result.length + dist.length - 1).fill(0);
    result.forEach((a, j) => {
      if (a)
        dist.forEach((b, k) => {
          next[j + k] += a * b;
        });
    });
    result = next;
  }
  return result;
}

// The root always reproduces. Each eligible simulated node independently
// either produces lambda children or stops. Iterate its probability polynomial.
export function tree({ lambda, p, G }) {
  num(lambda, 1, 4);
  num(G, 2, 6);
  num(p, 0, 1);
  if (!Number.isInteger(lambda) || !Number.isInteger(G))
    throw new RangeError("Integer tree parameters required");
  let node = [0, 1];
  for (let i = 2; i < G; i++) {
    const descendants = power(node, lambda).map((v) => v * p);
    descendants[0] += 1 - p;
    node = [0, ...descendants];
  }
  const pmf = power(node, lambda);
  const scale = pmf.reduce((a, b) => a + b, 0);
  const distribution = pmf.map((v, n) => ({ n, mass: v / scale })).filter((x) => x.mass > 0);
  const expect = (f) => distribution.reduce((v, row) => v + row.mass * f(row.n), 0);
  const mean = expect((n) => n);
  const worldFirst = expect((n) => n / (1 + n));
  const observerFirst = mean / (1 + mean);
  return {
    distribution,
    mean,
    worldFirst,
    observerFirst,
    gap: observerFirst - worldFirst,
    variance: expect((n) => (n - mean) ** 2),
  };
}

// Separate necessary bounds for a specified physical architecture.
// h and k are SI defining constants. The transition count is orthogonalizations.
export function resources({ work, erasure, temperature, seconds, energy, heat }) {
  num(work, 0, 200);
  num(erasure, -100, 10);
  num(temperature, -10, 15);
  num(seconds, -20, 100);
  num(energy, -50, 200);
  num(heat, -50, 200);
  const log = Math.log10;
  const heatNeed = work + erasure + temperature + log(1.380649e-23 * Math.LN2);
  const speedLimit = energy + seconds + log(4 / 6.62607015e-34);
  const heatMargin = heat - heatNeed,
    speedMargin = speedLimit - work;
  return { heatNeed, speedLimit, heatMargin, speedMargin, passes: Math.min(heatMargin, speedMargin) >= 0 };
}
export const branchDefault = { lambda: 3, p: 0.35, G: 5 };
export const budgetDefault = {
  work: 120,
  erasure: 0,
  temperature: 2.48,
  seconds: 17.64,
  energy: 70,
  heat: 70,
};

import { log10OnePlus, log10SumExp, ratioFromLog10 } from "./num.mjs";
export const costDefault = { civ: -2, ded: -2, capacity: 12, eff: -2, environment: 8, depth: 8 };
// Bibeau-Delisle & Brassard, preprint Eqs. 4, 7, 11–14.
export function cascade({ civ, ded, capacity, eff, environment, depth }) {
  [civ, ded, eff].forEach((v) => num(v, -100, 0));
  num(capacity, 0, 100);
  num(environment, -100, 200);
  num(depth, 1, 200);
  if (!Number.isInteger(depth)) throw new RangeError("Depth must be integral");
  const raw = civ + ded + capacity;
  const ratio = raw + eff - log10OnePlus(environment);
  const levels = Array.from({ length: depth + 1 }, (_, i) => ratio * i);
  const log10Odds = log10SumExp(levels.slice(1));
  return {
    baseline: ratioFromLog10(raw),
    single: ratioFromLog10(ratio),
    log10Ratio: ratio,
    log10Odds,
    share: ratioFromLog10(log10Odds),
    levels,
    meetsEq9: environment >= raw,
    meetsEq8: environment >= civ + capacity,
    limit: ratio < 0 ? 10 ** ratio : null,
  };
}
