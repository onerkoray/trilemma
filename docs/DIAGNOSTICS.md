# Selection and benchmark checks

[Report, pp. iii–iv](../public/report.pdf) · [Executable diagnostics](../replication/diagnostics.py) · [Frozen intervals](../public/data/enclosures-v1.json)

## Selection across priors

Page iv proves a converse to Part II, Proposition 1. The quantifier over **every positive prior** matters. For a given nonmonotone profile, no conclusion about the actual prior follows from the converse. The proof assumes distinct positive exposures, a common rate, fixed shares and a uniform draw. For coinciding exposures one can first aggregate using a fixed within-group mixture. Allowing that mixture to vary changes the question. Unequal matching intensities can change the shares and invalidate the argument.

The test enumerates all 20 increasing triples drawn from 1 through 6 and all 125 triples of shares in quarter steps. It checks one positive prior per ordered triple and constructs a violating prior per turning triple. The rate ln 2 makes all weights rational. Finite tests cannot prove the universal quantifier. The argument uses the elementary chord inequality, without claiming priority for the underlying mathematics or the [conditioning rule](https://arxiv.org/abs/2610.22896).

## Neal, section 7.1

[Original preprint, printed pp. 38–41](https://arxiv.org/pdf/math/0608592#page=40). Under the Gaussian model used here, tilting by p₁ and by f₁ shifts log₁₀(pf) by the same amount. Both component variances equal t = 0.04 in base-ten log units. The p factor in the likelihood shifts the p₁ mean but leaves the f₁ mean unchanged before the shared suppression factor is applied. Hence E[p₁ | data] / E[f₁ | data] = exp(t (ln 10)²) ≈ 1.23624174245 at every V.

The four pairs of printed three-decimal intervals each admit this ratio. The ratio alone cannot establish an inconsistency. However, under the stated model, the flint lower limits exceed the upper rounding edges for f₁ by 0.0000215050 at V = 1 and 0.0005546061 at V = 10. Final three-decimal rounding of the present results cannot explain either mismatch. The source implementation has not been reconstructed. Retain both differences.

## Lloyd, transition bound

[Original preprint, pp. 2 and 5](https://arxiv.org/pdf/quant-ph/9908043#page=2). For a kilogram at rest, use 2E/(πℏ). The published inputs have limited precision.

| Input convention | Rate in 10⁵⁰ s⁻¹ | Five significant digits |
|---|---:|---:|
| Printed E = 8.9874 × 10¹⁶ J, ℏ = 1.0545 × 10⁻³⁴ J s | 5.4258478352 | 5.4258 |
| Recompute E using printed c = 2.9979 × 10⁸ m/s, same ℏ | 5.4258504976 | 5.4259 |
| [Exact SI](https://physics.nist.gov/cuu/Constants/Table/allascii.txt), 4mc²/h | 5.4255699586 | 5.4256 |

Using the printed energy and reduced Planck constant reproduces the published rate at its displayed precision. The second route crosses a rounding boundary. These calculations demonstrate sensitivity to intermediate precision. They do not identify the author's actual calculation history. The existing engine retains SI constants.

## Review questions

- Test the continuity argument on a plateau followed by a strict reversal. Do not interchange the rate and perturbation quantifiers.
- Reconstruct Neal's suppression integral independently of the tilted-normal implementation and check the definition of the posterior mean.
- Distinguish the printed energy benchmark from the SI result when comparing machines. No empirical claim about simulations follows from either.

Run `python replication/diagnostics.py` with Python 3.12. The tests use the standard library. Regenerating the interval evidence separately requires the pinned flint environment in [VALIDATION.md](VALIDATION.md).
