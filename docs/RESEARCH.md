# Interpretation and limitations

## Three questions often combined

1. What proportion of eligible observer mass is simulated within one specified population?
2. Given alternative models, a selection rule and an observation, what probability does the resulting distribution assign to a simulated location?
3. Can a host satisfying specified physical assumptions implement a particular simulation?

None of these answers identifies the physical origin of our world from observed data. This package contains mathematical experiments. Its registry is a voluntary convenience sample.

## Five reproducible contrasts

### A large ratio with little weight

Use [Rare giant](../replication/rare-giant.json). A base-only world of prior weight 1 competes with a world of weight 10⁻³⁰ containing one base unit and 10²⁰ simulated units. The simulated mass after prior weighting is 10⁻¹⁰. Under size weighting its posterior share is 10⁻¹⁰ / (1 + 10⁻³⁰ + 10⁻¹⁰). No single observer count can determine this result without specifying how hypotheses are weighted.

For the classic independent log-uniform experiment with fixed base mass, the first moment of 10ˣ for uniform x on [a,b] is (10ᵇ − 10ᵃ)/((b−a) ln 10), with point limit 10ᵃ. Multiply the three first moments and convert this expected ratio to a share. Compare the analytical SIA result to the seeded finite sample. This factorisation depends on independence.

### A mind and its environment

A world contains B = 1, F = 0 and L = 1,000,000. Without evidence the simulated fraction exceeds 99.999% while the full-universe fraction is zero. Reassigning all L to F leaves the first fraction invariant. When the two classes have the same observational likelihood, this allocation cannot be inferred from the aggregate alone.

The ancestor page carries a selected ratio into the main lab in two ways. It adds a base-only competitor of the same prior weight and the same base size. The equal-prior SSA share is then half the original share. Treating a simulated history as an entire universe is an extra assumption.

### Uncertainty about consciousness

With one base unit and 100 simulated candidates, q = 0.1 gives 10/11 under fractional eligibility and 0.1 × 100/101 under a shared all-or-none eligibility gate with SSA. Both yield 10/11 under SIA. Which uncertainty lives inside a world, and which separates alternative worlds, can materially change inference.

### A typical finite tree

Use [the tree fixture](../replication/tree.json). At λ = 2, p = 0.5 and G = 3 the descendant count is 2, 4 or 6 with probabilities 1/4, 1/2 and 1/4. The share averaged across trees is 78.0952%. The share for pooled realities is 80%. This is a comparison conditional on a reproducing root. It does not refute Kipping’s model average.

For the classic model, the equal-prior correction above 1/2 for the base probability is 1 / [2(1 + N)]. It can disappear in a floating-point sum. Its separate log field remains available. The large-tree limits tested for Eqs. 7–8 and 27 should not be extrapolated to a subcritical process with bounded expected total. With λ = 2 and p = 0, the two simulated realities are both childless. Their share among all realities is 2/3 at every depth.

### A test can lose information by discarding its counts

In Mixed worlds under the initial settings, the expected information about the observer class in a single positive/negative trial is roughly 0.01018 bits. For 100 trials collapsed to the single outcome “any positive” it is roughly 0.000278 bits. Even a 1% background rate is likely to trigger a positive across many attempts. This loss follows from reducing the batch to one bit. It does not establish that recording additional raw trials destroys information.

## Attribution and numerical conventions

The classic display assigns label 3 at x ≥ 99 and labels 1 or 2 at x ≤ 1/99 by the larger log deficit, with a joint label for ties. This label is an implementation choice. The 50% parity threshold is x = 1. The 2011 two-population example is a restricted construction. It does not implement every variant of the patch or settle the objections to it.

Multiplying the factors printed in Bostrom’s footnote 10 gives 1.5 × 10³⁴ to 1.5 × 10³⁷ operations. A millionth of 10⁴² operations is 10³⁶. The product falls below that budget for brain rates below approximately 6.67 × 10¹⁵ operations/s under the printed rounded year. The classic calculator uses 31,557,600 seconds per Julian year. The estimate is sensitive to what is being simulated.

The full-universe category does not specify fidelity or imply a cubic lattice. The cost and physics tools do not automatically modify priors. Linking them would require a model for host resources, architecture, motives and mapping from computational states to observer experiences. Infinite populations and a privileged reference class are outside this finite analysis.
