// The bug reported in Bostrom & Kulczycki (2011), "A Patch for the Simulation
// Argument", Analysis 71(1):54–61.
//
// The 2003 formula uses population AVERAGES (H̄ over all civilizations). If the
// pre-posthuman population of civilizations that run simulations differs greatly
// from that of civilizations that don't, the averaged formula can be wildly wrong,
// and all three horns can fail at once.
//
// `exactFraction` does the honest count. `naive2003` reproduces the averaged
// formula on the same population so the gap is visible. `patch1LowerBound` is the
// bound implied by the first patch's assumption (pre-posthuman populations of
// non-simulating civilizations are at most K times those of simulating ones;
// the paper's appendix uses K = 10^6). The bound is derived here for a two-class
// population, not copied from the paper.

/**
 * @param {{H:number, posthuman:boolean, sims:number}[]} civs
 *   H     pre-posthuman cumulative population (observers)
 *   sims  number of ancestor-simulations of its own history it runs (0 if none)
 * Each simulation is assumed to contain the civilization's own H observers.
 */
export function exactFraction(civs) {
  let base = 0;
  let sim = 0;
  for (const c of civs) {
    base += c.H;
    sim += (c.sims || 0) * c.H;
  }
  return sim / (sim + base);
}

export function naive2003(civs) {
  const n = civs.length;
  const post = civs.filter((c) => c.posthuman);
  const fP = post.length / n;
  const Nbar = post.length ? post.reduce((s, c) => s + (c.sims || 0), 0) / post.length : 0;
  const Hbar = civs.reduce((s, c) => s + c.H, 0) / n;
  const num = fP * Nbar * Hbar;
  return num / (num + Hbar);
}

/**
 * Two-class population: a fraction q of civilizations simulate (N sims each,
 * population H_s); the rest don't (population H_n = ratio · H_s).
 * Returns exact and naive fractions; in linear units for finite, representable populations.
 */
export function twoClass({ q, N, ratio }) {
  if (![q, N, ratio].every(Number.isFinite) || !(N >= 0 && ratio > 0))
    throw new RangeError("Invalid population values");
  if (!(q > 0 && q <= 1)) throw new RangeError("q must be in (0, 1]");
  const exact = (q * N) / (q * N + q + (1 - q) * ratio);
  const Hbar = q + (1 - q) * ratio; // in units of H_s
  const naive = (q * N) / (q * N + 1); // = qN/(qN+1)
  return { exact, naive, Hbar };
}

/** Lower bound on f_sim when H_n / H_s ≤ K (first patch). */
export function patch1LowerBound({ q, N, K }) {
  return (q * N) / (q * N + q + (1 - q) * K);
}
