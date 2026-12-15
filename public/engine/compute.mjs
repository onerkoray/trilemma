// Deriving N_I from physical compute, following the estimates in Bostrom (2003) §III–IV:
//   • brain: 10^14 – 10^17 ops/s
//   • whole mental history: ~100 billion humans × 50 years × ~3·10^7 s/yr × brain ops
//     printed as 10^33 – 10^36 ops. Direct multiplication gives 1.5e34 – 1.5e37.
//   • a planetary-mass computer: ~10^42 ops/s
//
// N_I = (fraction of compute devoted · ops/s · seconds of operation) / (ops per ancestor-simulation)
// "compression" > 1 models cheaper-than-brain simulation (simulating only what is observed).

import { finite } from "./num.mjs";

export const SECONDS_PER_YEAR = 31_557_600; // Julian year

export const BOSTROM_2003 = Object.freeze({
  humans: 1e11,
  lifespanYears: 50,
  brainOpsLow: 1e14,
  brainOpsHigh: 1e17,
  planetaryOpsPerSecond: 1e42,
});

/** log10 of operations needed to simulate the full mental history of one civilization. */
export function log10HistoryOps({ log10Humans, lifespanYears, log10BrainOps, log10Compression = 0 }) {
  if (!(lifespanYears > 0)) throw new RangeError("Lifespan must be positive");
  return (
    finite(log10Humans, "log10Humans") +
    Math.log10(finite(lifespanYears, "lifespanYears")) +
    Math.log10(SECONDS_PER_YEAR) +
    finite(log10BrainOps, "log10BrainOps") -
    finite(log10Compression, "log10Compression")
  );
}

/** log10 N_I: how many full ancestor-simulations the devoted compute buys. */
export function log10NIFromCompute({
  log10OpsPerSecond,
  log10Share,
  years,
  log10Humans,
  lifespanYears,
  log10BrainOps,
  log10Compression = 0,
}) {
  if (!(years > 0) || log10Share > 0)
    throw new RangeError("Require positive years and a share at most one");
  const budget =
    finite(log10OpsPerSecond, "log10OpsPerSecond") +
    finite(log10Share, "log10Share") +
    Math.log10(finite(years, "years")) +
    Math.log10(SECONDS_PER_YEAR);
  const perSim = log10HistoryOps({ log10Humans, lifespanYears, log10BrainOps, log10Compression });
  return budget - perSim;
}
