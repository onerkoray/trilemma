# Review packet · Note 01 (originally Trilemma 0.4.0)

See [the current review checklist](FOLLOWUP.md) for all four notes and the follow-up extension.

[Working paper](../public/paper.pdf) · [Editable text](../paper/note.html) · [Interval artifact](../public/data/enclosures-v1.json) · [Validation](VALIDATION.md)

The question for review is whether two finite sampling rules can bound a third. The result concerns conditional likelihoods under stated assumptions. No measurements are used to estimate an actual simulation probability. This release contains no claim of priority, endorsement or external peer review.

## Reproduce the fixed results

Use an unmodified extraction with Node 22 or newer. Run **npm run verify** for the Node-only path. The commands below extend it to the rational reference, two-dimensional integration and ball arithmetic. For an isolated environment with Python 3.12, activate the environment before running them. Set the PYTHON environment variable if the interpreter is named differently.

~~~sh
python -m pip install --only-binary=:all: python-flint==0.8.0
npm run verify -- --full
~~~

The checks are offline once the optional package is available. All JavaScript calculations use the same pure modules across browser, API and replay. Their agreement checks transport and determinism. The Python paths implement separate numerical calculations. They are still part of this project and have not been independently reviewed. SHA256SUMS identifies the distributed bytes, without authenticating who generated them.

| Item | Evidence | How to challenge it |
| --- | --- | --- |
| R1 · Bracketing when ordered | Note p. 2 and [derivative tests](../test/ordering.test.mjs) | Look for a sign violation with positive exposure, fixed monotone shares, equal match intensity and a uniform draw. Test ties and complement labels. |
| R2 · Peak in the middle-only family | Note p. 3, [analytic profile](../public/engine/ordering.mjs), [frozen export](../replication/ordering.json) | Check the zero of H, the strict inequality and equality case. Vary the middle prior alone and compare peak locations. |
| R3 · Fixed maximum | [Ball calculation](../replication/certify.py), peak keys in the interval artifact | Check derivative signs at both decimal rates, followed by monotonicity of numerator and denominator. Bounds apply to the page 1 table only. |
| R4 · Red and blue observations | Note p. 4 and [example](../replication/cycles.json) | Contrast the two likelihoods with enumeration at all 144 settings. Check whether equal occupancy and independent cycles match the cited model. |
| R5 · Posterior means | Note p. 5 and [two-dimensional check](../replication/selection.py) | Reconstruct the Gaussian weighting directly from the primary texts. Retain both unmatched f₁ values when reporting agreement. |

R1 and R2 are project derivations. We have not established whether equivalent results already exist. The note uses finite Poisson exposure and a uniform copy selector inspired by the selection literature. Neither source below is credited with those specific propositions.

## Source audit

- [Srednicki and Hartle, arXiv 0906.0042](https://arxiv.org/pdf/0906.0042#page=6), Section V, equations 5.5 and 5.8. The formulas are transcribed as probabilities for the joint event. The choice of 12 cycles, three red cycles and occupancy 0.4 is illustrative. A red cycle represents a model property. It does not stand for a simulation in this replication.
- [Neal, 2006](https://arxiv.org/pdf/math/0608592#page=38), Section 7.1, equation 24 and printed pages 38–41. [Author's revision listing](https://glizen.com/radfordneal/anth.abstract.html) and [September 2007 version, p. 40](https://glizen.com/radfordneal/ftp/anth2.pdf#page=40). The eight means agree across these two texts. Neither text supplies the software used to produce those numbers in this package. We make no inference about its implementation.
- The two f₁ enclosures at V = 1 and 10 lie above their respective upper rounding edges 0.0935 and 0.0895. The calculation precludes truncation, discretisation and arithmetic error of **this bounded computation** as explanations under the selected interpretation. It cannot diagnose the source of the discrepancy. No inference about a publication error is justified.
- The application uses three distinct constructions. The interference likelihood in R5, the Bernoulli cycle model in R4 and Poisson occurrence in R1–R3 must not be substituted for each other.

## Audit the error bound

For the integrand on page 5 write t = V exp(a²L² + u + βz). Each successive derivative of exp(−t) has the form βʲ exp(−t) Pⱼ(t). Starting at 1, use Pⱼ₊₁ = t(P′ⱼ − Pⱼ). The nonconstant polynomials through order four are

~~~text
−t
t² − t
−t³ + 3t² − t
t⁴ − 6t³ + 7t² − t
~~~

For powers 1 to 4, upper bounds on tʲ exp(−t) are 1, 1, 2 and 5. With β < 4 this bounds the derivatives of orders 0 to 4 by 1, 4, 32, 384 and 6400. For the Gaussian factor use the derivative polynomials 1, −z, z²−1, −z³+3z, z⁴−6z²+3 and the bounds 1, 1, 2, 3 for |z|ʲ exp(−z²/2) at orders 1 to 4. The resulting fourth derivative bound on the product is 12 + 4·5·4 + 6·2·32 + 4·384 + 6400 = 8412. The code rounds that bound up to 10000. Outside ±10 the integrand is bounded by the Gaussian, whose two tails integrate to at most 2 exp(−50)/10 by comparison with |z|/10 times the Gaussian.

The enclosure script uses [Arb via python-flint](https://python-flint.readthedocs.io/en/latest/arb.html). Integers and decimal strings define inputs. A floating-point midpoint only proposes reporting digits. Strict comparisons against the entire ball must approve both endpoints. A failure to separate a rounding bin or derivative sign stops generation. The proof uses the documented semantics of ball arithmetic, ordinary calculus and a human-readable remainder bound. No formal proof assistant has verified these steps.

## Rebuild and inspect

- Run **python replication/certify.py** to compare without writing. Use its **--write** switch only to intentionally regenerate the fixed artifact. The default export files can be reproduced by selecting Reset in each research panel and downloading JSON. Replaying each file checks the raw settings and output before printing the new record.
- Install Playwright and Chromium as in [VALIDATION.md](VALIDATION.md). Run **python scripts/paper.py** to render the draft from the HTML source, two frozen exports and interval JSON. The reference layout uses Liberation Serif and Sans. Other fonts can change the page breaks. The script fails on insufficient clearance above footers. Inspect rendered pages and cross-check prose after changing inputs. PDF metadata and font rendering can vary by host.
- The research interface is available at the local research path (`/research/` after `npm run dev`). No registry writes are required for these experiments. Query parameters describe the controls and can appear in browser history or server logs.

## Research integrity

The application and the paper are a draft under the Trilemma project name. OpenAI ChatGPT assisted with the derivations, implementation, literature comparison, tests, prose and formatting. Software attribution follows the existing project metadata. This package records no personal sign-off on the manuscript. A public author list, disclosures, journal suitability, independent replication and novelty assessment remain for human review. No DOI or remote release is asserted.
