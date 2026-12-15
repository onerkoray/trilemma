// Which horn of the trilemma does a parameter point commit you to?
//
// Bostrom's disjunction: (1) f_P ≈ 0, (2) f_I ≈ 0, (3) f_sim ≈ 1.
// "≈ 0" is relative to N_I: since f_sim = x/(1+x) with x = f_P·f_I·N_I,
// the 99% label requires f_P·f_I ≥ 99/N_I. A civilization with
// f_P = 10^-5 is NOT on horn 1 if N_I = 10^20 — it is deep in horn 3.
//
// Convention used here (documented, not taken from the paper):
//   • horn 3  if f_sim ≥ 1 − ε
//   • horn 1/2 if f_sim ≤ ε, attributed to whichever of f_P, f_I contributes the
//     larger log10 deficit (ties → "1+2")
//   • "unresolved" otherwise: the intermediate region of this convention.
//     Bostrom's point is that landing here requires fine-tuning x to within a few
//     orders of magnitude of 1.
//
// Barycentric weights for plotting: w3 = f_sim; the remaining 1 − f_sim is split
// between horns 1 and 2 in proportion to their log10 deficits.

import { log10X } from "./bostrom.mjs";
import { ratioFromLog10, complementFromLog10 } from "./num.mjs";

export const DEFAULT_EPSILON = 0.01;

export function classify(params, epsilon = DEFAULT_EPSILON) {
  if (!Number.isFinite(epsilon) || epsilon <= 0 || epsilon >= 0.5)
    throw new RangeError("Invalid threshold");
  const lx = log10X(params);
  const fsim = ratioFromLog10(lx);
  const fbase = complementFromLog10(lx);
  const d1 = Math.max(0, -params.log10fP);
  const d2 = Math.max(0, -params.log10fI);

  let horn;
  if (fbase <= epsilon) horn = "3";
  else if (fsim <= epsilon) horn = d1 > d2 ? "1" : d2 > d1 ? "2" : "1+2";
  else horn = "unresolved";

  const share1 = d1 + d2 > 0 ? d1 / (d1 + d2) : 0.5;
  const weights = { h1: fbase * share1, h2: fbase * (1 - share1), h3: fsim };

  return {
    horn,
    log10x: lx,
    fsim,
    fbase,
    weights,
    // log10 factor by which f_P·f_I would have to shrink to leave horn 3 (≥ 0 means "you are in it")
    log10EscapeGap: lx - Math.log10((1 - epsilon) / epsilon),
  };
}

export const HORN_TEXT = {
  1: "Horn 1 — almost no civilization at our stage reaches posthumanity.",
  2: "Horn 2 — almost no posthuman civilization runs ancestor-simulations.",
  "1+2": "Horns 1 and 2 jointly — equal log deficits at this point.",
  3: "Horn 3 — almost all observers like us are simulated.",
  unresolved: "Intermediate share under the selected threshold.",
};
