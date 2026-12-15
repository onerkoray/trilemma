// Kipping (2020), "A Bayesian Approach to the Simulation Argument", Universe 6(8):109.
//
// Dilemma: H_P (no conscious simulations are made — horns 1 or 2) vs H_S (horn 3).
// Under H_S: base reality (g = 1) makes λ simulations; each simulated reality is
// parous (makes λ of its own) with probability p; depth is capped at G.
//
//   n_g     = λ (pλ)^(g−2),  g = 2..G
//   N_sim   = Σ n_g
//   P(g=1 | CES)          = 1/2 + 1/(2(N_sim+1))                       (Eq. 22)
//   P(nulliparous | H_S)  → 1 − 1/λ  for growing trees at large G                       (Eqs. 7–8)
//   P(H_P | nulliparous)  → λ / (2λ − 1)                               (Eq. 27)
//
// The prior P(H_S) defaults to 1/2 (Kipping's indifference prior) but is exposed.
// Counts are exact sums (not asymptotics), computed in log space.

import { log10SumExp, finite } from "./num.mjs";

function check({ lambda, p, G }) {
  finite(lambda, "lambda");
  finite(p, "p");
  if (!(lambda >= 1)) throw new RangeError("λ must be ≥ 1");
  if (!(p >= 0 && p <= 1)) throw new RangeError("p must be in [0, 1]");
  if (!(Number.isInteger(G) && G >= 2 && G <= 100_000))
    throw new RangeError("G must be an integer in [2, 100000]");
}

/** log10 n_g for g ≥ 2. */
function log10Gen(lambda, p, g) {
  if (p === 0) return g === 2 ? Math.log10(lambda) : -Infinity;
  return Math.log10(lambda) + (g - 2) * Math.log10(p * lambda);
}

export function counts({ lambda, p, G }) {
  check({ lambda, p, G });
  const gens = [];
  for (let g = 2; g <= G; g++) gens.push(log10Gen(lambda, p, g));
  const log10Nsim = log10SumExp(gens);
  // nulliparous: a fraction (1 − p) of every level below the cap, plus the whole last level
  const nulli = [];
  if (p < 1) for (let g = 2; g < G; g++) nulli.push(gens[g - 2] + Math.log10(1 - p));
  nulli.push(gens[G - 2]);
  const log10Nnull = log10SumExp(nulli);
  // parous: base reality + a fraction p of every level below the cap
  const parous = [0];
  if (p > 0) for (let g = 2; g < G; g++) parous.push(gens[g - 2] + Math.log10(p));
  const log10Nparous = log10SumExp(parous);
  const log10Total = log10SumExp([0, log10Nsim]); // + base reality
  return { log10Nsim, log10Nnull, log10Nparous, log10Total, log10Generations: gens };
}

/**
 * Posterior probabilities of being simulated under Bayesian model averaging.
 * Returns P(sim) unconditioned, conditioned on being nulliparous, and on being parous,
 * plus the "frequentist" P(sim | H_S) for comparison.
 */
export function kipping({ lambda, p, G, priorHS = 0.5 }) {
  finite(priorHS, "priorHS");
  if (!(priorHS >= 0 && priorHS <= 1)) throw new RangeError("priorHS must be in [0, 1]");
  const c = counts({ lambda, p, G });
  const prHP = 1 - priorHS;

  // P(sim | H_S) = N_sim / (N_sim + 1)
  const pSimGivenHS = 10 ** (c.log10Nsim - c.log10Total);

  // Unconditioned (CES only): P(sim) = P(H_S) · P(sim | H_S)
  const pSim = priorHS * pSimGivenHS;
  // Retain the log correction separately even when pBase rounds to the prior.
  const pBase = prHP + priorHS * 10 ** -c.log10Total;

  // Nulliparous: under H_P we are nulliparous with probability 1 (and in base reality);
  // under H_S nulliparous realities are all simulated (base reality is parous).
  const likeNullHS = 10 ** (c.log10Nnull - c.log10Total);
  const pSimGivenNull = (priorHS * likeNullHS) / (priorHS * likeNullHS + prHP);
  const bayesFactorNull = likeNullHS; // P(null | H_S) / P(null | H_P)

  // Parous: impossible under H_P. Under H_S we are base with probability 1 / N_parous.
  const pSimGivenParous = priorHS > 0 ? 1 - 10 ** -c.log10Nparous : NaN;

  return {
    ...c,
    pSimGivenHS,
    pSim,
    pBase,
    log10BaseCorrection: Math.log10(priorHS) - c.log10Total,
    pSimGivenNull,
    pSimGivenParous,
    bayesFactorNull,
  };
}

/**
 * Deepest G whose total simulated realities fit in a budget (in units of
 * "one ancestor-simulation"), reflecting that nested costs accrue to the base
 * hardware (Bostrom 2003, §VI).
 */
export function maxDepthForBudget({ lambda, p, log10Budget, cap = 10_000 }) {
  check({ lambda, p, G: 2 });
  finite(log10Budget, "log10Budget");
  if (!Number.isInteger(cap) || cap < 2 || cap > 100000) throw new RangeError("Invalid cap");
  if (p * lambda < 1 && Math.log10(lambda) - Math.log10(1 - p * lambda) <= log10Budget)
    return { G: Infinity, bounded: false };
  let acc = -Infinity;
  let best = 1;
  for (let g = 2; g <= cap; g++) {
    const gen = log10Gen(lambda, p, g);
    const next = log10SumExp([acc, gen]);
    if (next > log10Budget) return { G: best, bounded: true };
    best = g;

    acc = next;
  }
  return { G: best, bounded: false };
}
