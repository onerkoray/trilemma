# When conditioning on a match changes the ranking

Trilemma 0.3.0 · Synthetic benchmark and numerical replication · 14 December 2026

Interactive comparison (`/#selection` after `npm run dev`) · [Equations](../public/methods.html) · [Reversal fixture](../replication/reversal.json) · [Reproduction protocol](VALIDATION.md)

The [selection supplement](DIAGNOSTICS.md) gives the converse for distinct exposures and all positive priors. It also tests whether the printed posterior pairs admit the fixed theoretical ratio.

## One set of worlds, three answers

Imagine a randomly located observer in a finite model. A simulated universe contains one kind of matching observer. A simulation of a local environment contains another. Is the probability of being in a simulated universe necessarily between the SSA and SIA answers when we condition on the existence of at least one matching observer?

The following construction answers no. It requires three models, unequal populations and a full-universe target separated from local simulations. All rates are hypothetical. We make no claim of priority for this construction.

| Model | Relative prior | Base mass | Full-universe mass | Local mass |
| --- | ---: | ---: | ---: | ---: |
| A | 1 | 1 | 0 | 0 |
| B | 0.01 | 1 | 1,000,000 | 0 |
| C | 0.0001 | 1 | 0 | 1,000,000,000,000 |

Assume all units are eligible. The independent Poisson match rate is 10⁻⁶ per unit. In A, at least one match is extremely unlikely. In B, approximately one match is expected. In C, the event of any match is virtually certain.

| Rule | Full-universe share |
| --- | ---: |
| Uniform observer within a prior-weighted world (SSA) | 0.990000% |
| Uniform draw across prior-weighted observer mass (SIA) | 0.009999% |
| Condition on existence, then choose a match uniformly | 98.427234% |

A dominates the first calculation by prior weight. C dominates the second by its enormous local population. Under existence conditioning, additional matches contribute little once one is nearly certain. The unnormalised weights for A, B and C are approximately 0.000001, 0.006321 and 0.0001. Only B contains full-universe observers.

These are different sampling and conditioning assumptions. The contrast does not adjudicate between them. Each calculation uses the same numerical inputs, without a claim that the philosophical questions are identical. The example is separate from the two-world atlas.

## Is a uniform copy draw essential?

For the three worlds above, allowing the target to be preferred or avoided among existing matches gives a narrow range of approximately 98.427177% to 98.427275%. Within this example, the reversal survives all selectors in the specified class.

In [Abundant copies](../replication/copies.json), a single world has equal masses of 100,000 in all three classes with rate 0.001. A uniform selection gives one third to each class. Every rule assigns probability one to the world. With unrestricted choice among the matches present, the attainable full-universe share runs from approximately 1.38 × 10⁻⁸⁷ to nearly one. Here the rule for choosing a copy matters greatly.

These intervals allow the selector to observe class membership. They are sharp under independent Poisson counts in the declared model. They do not apply unchanged to dependence, duplicate observers with correlated memories, or a selector that cannot tell classes apart. The graph connects a finite grid of rate settings. Plotted percentages can round to endpoints.

## Atlas design and field guide

[CSV](../public/data/selection-v1.csv) · [Manifest](../public/data/selection-v1.json) · [Generator](../scripts/atlas.mjs) · [Independent verifier](../replication/selection.py)

The atlas is a deterministic factorial design. A contains one base unit and no simulated units. B varies across the following base-10 exponents.

| Column | Meaning | Values |
| --- | --- | --- |
| prior | B prior relative to A | −12 through 0 |
| base | B base exposure | 0, 3, 6 |
| full | B full-universe exposure | 0 through 12 |
| local | B local exposure | empty, 3, 9 |
| rarity | Common match rate | −15, −9, −6, −3, 0 |
| fullBias | Relative full match rate | 0, −2, −6 |

An empty local field means zero exposure. Every numeric zero in the design columns means one unit. All combinations use full eligibility and a relative local rate of one. Each pair of output columns with prefix ssa, sia or existence contains fractions from 0 to 1. The suffix full identifies full-universe locations. The suffix sim combines local and full. The existence columns include a uniform copy draw. The 135 slices each contain 169 cells. The six inputs together form the unique key.

At a strict 50% threshold, 4,360 of 22,815 cells have answers on both sides for the full target. For any simulation, the count is 9,935. The tolerance is 10⁻¹² on each side. The frequencies depend on grid design. Repeating, omitting or weighting grid values would change them. These numbers do not measure population beliefs, evidence about the universe or the credibility of the premises.

## Comparison with a published example

[Neal, preprint v1](https://arxiv.org/pdf/math/0608592#page=40) · [Numerical results](../replication/neal.json)

Neal’s Section 7.1 concerns interference and the Fermi paradox. Its likelihood p exp(−Vpf) is distinct from the atlas occurrence probability. The benchmark follows the Gaussian log assumptions and the component spreads on printed pages 38–41. It evaluates conditional arithmetic means.

| V | Printed p₁ | Calculated p₁ | Printed f₁ | Calculated f₁ |
| ---: | ---: | ---: | ---: | ---: |
| 0 | 0.137 | 0.1374533 | 0.111 | 0.1111864 |
| 0.1 | 0.120 | 0.1198947 | 0.097 | 0.0969832 |
| 1 | 0.116 | 0.1156152 | 0.093 | 0.0935215 |
| 10 | 0.111 | 0.1113293 | 0.089 | 0.0900546 |

The comparison tolerance is half a unit in the third decimal place. The last two f₁ entries fall outside that tolerance. The JavaScript integral over the tilted log sum and the Python integral over two original Gaussian variables agree to within 5 × 10⁻¹⁵ on this build’s six test settings. Both implementations share the stated interpretation of the source. The cause of the difference from the printed values remains unresolved. These checks do not establish an error in the paper.

## Scope of the contribution

Neal motivates conditioning on the existence of a memory match. [Srednicki and Hartle](https://arxiv.org/abs/0906.0042) motivate stating how a copy is selected. The finite population examples, match-rate model, copy bounds, decomposition and grid are project constructions. They are provided for falsifiable arithmetic and sensitivity checks. External peer review and a survey of all possible observer measures are outside this release.
