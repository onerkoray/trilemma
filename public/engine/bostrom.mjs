// Bostrom (2003), "Are You Living in a Computer Simulation?", Phil. Quarterly 53(211).
//
//   f_sim = f_P · f_I · N_I · H̄ / (f_P · f_I · N_I · H̄ + H̄) = x / (x + 1),
//   x     = f_P · f_I · N_I
//
// f_P : fraction of human-level civilizations that reach a posthuman stage
// f_I : fraction of posthuman civilizations interested in ancestor-simulations
// N_I : average number of ancestor-simulations run by an interested civilization
//
// All three are taken as log10 so N_I can be 10^60 and f_P can be 10^-40.

import { ratioFromLog10, complementFromLog10, finite } from "./num.mjs";

export function log10X({ log10fP, log10fI, log10NI }) {
  const a = finite(log10fP, "log10fP");
  const b = finite(log10fI, "log10fI");
  const c = finite(log10NI, "log10NI");
  if (a > 0 || b > 0) throw new RangeError("f_P and f_I are fractions (log10 ≤ 0)");
  if (c < 0) throw new RangeError("N_I is a count of simulations (log10 ≥ 0)");
  return a + b + c;
}

/** Fraction of observers with human-type experiences who are simulated. */
export function fSim(params) {
  return ratioFromLog10(log10X(params));
}

/** 1 - f_sim, computed directly so values like 1e-40 are not lost to rounding. */
export function fBase(params) {
  return complementFromLog10(log10X(params));
}

/**
 * The parity threshold (50%) is distinct from the 99% label. A
 * share below half needs f_P · f_I < 1 / N_I. Returns the log10 margin by which the
 * given values clear (negative) or miss (positive) that threshold.
 */
export function escapeMargin(params) {
  return log10X(params);
}

/**
 * Bland indifference principle: absent other information, credence that you are
 * simulated equals f_sim. Exposed separately because it is a substantive premise,
 * not arithmetic.
 */
export function blandIndifferenceCredence(params) {
  return fSim(params);
}
