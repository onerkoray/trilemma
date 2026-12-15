# A delayed observation window

Review candidate · 15 December 2026 · [Report, page iii](../public/report.pdf) · [Baseline definitions](MEASURE.md)

**Question.** If two exhaustive observation windows give the same strict majority classification, must every intermediate follow-up rule agree? In this model, no. We classify only whether the fluctuation share exceeds one half. The negative sign does not identify which of the other two classes leads.

## Analysis plan and provenance

This is an exploratory extension of the existing synthetic design. It was developed after the endpoint results were known. There is no preregistration, population weighting or claim of historical priority. The input archive Trilemma-0.9.0.zip has SHA-256 cda49110e4fb54b7f78e3f8a6255ca253e53ae1e52608253c69b47cdd111076c. No submitted user positions enter the analysis.

For launch date t and age a use t ≤ T and t + a ≤ T + K, with all indices nonnegative integers. T goes to infinity first. This design gives the last cohort K ticks of follow-up and all earlier cohorts more. It interpolates between the limiting fractions, without implying a uniform distribution over cutoffs. At finite T even K = T admits ages above T for early launches, unlike the box.

See page iii for the bound and proof. At g = 1 and positive p the background per launch is the Cesàro mean of partial geometric sums tending to 1/p, multiplied by λ. For p = 0 it is λ(K + 1 + T/2). Copy mass per launch tends to m. At g > 1 the age weight is bounded by g raised to minus the positive part of a − K. For any fixed K this gives a summable geometric majorant. Taking K to infinity first can give divergent counts when p = 0, so the stated order matters for the derivation.

## Exact results

Run `python replication/followup.py` from the root. No network or nonstandard modules are required. The script compares against the frozen CSV. Use `--write` only for an intentional rebuild.

- The 1,728 baseline rows combine 432 parameter tuples with four finite cutoffs. The limiting analysis counts each tuple once. Disabled background rows retain the original decay scenarios for comparability.
- [Output](../public/data/followup-v1.csv) uses rational strings for growth, copy mass, delay, background rate and decay. K0 through K10 and box are signs of the majority margin. Zero denotes exact equality. The switches column counts changes after removing ties. All design delays are at most ten. After the delay the margin is nondecreasing, so the final comparison with the box captures any later strict change.
- Of 432 paths, 353, 73, 6 and 0 have respectively zero, one, two and three switches. Sixteen paths contain equality at a sampled K or the limiting endpoint. Six strict endpoint agreements conceal an intermediate loss of majority. Each has rate 1 and decay 0 or 1/10000. The (growth, copies, delay) triples are (2,100,10), (4,10,3) and (4,100,10).
- For a deliberately selected example outside the grid, growth 2, copies 10, delay 10, rate 9/20 and decay 1/10000 give signs − for K=0, + for 1–8, − for 9–22, and + from 23 onward. The last interval follows by monotonicity. Direct finite counts at T=128 check K=0 through 24. This example proves attainability and gives no prevalence estimate.
- The code checks 972 finite lattices by two summation orders. That check tests the window geometry. The limit proof requires a separate mathematical review.

## External review before a manuscript submission

1. Re-derive the envelope and sign bound without the project code. Seek a fourth switch under the stated assumptions. The conclusion need not extend to multiple release delays, age-dependent hazards or recursive copies.
2. Challenge the novelty assessment against delayed-reward measures and age-structured populations as well as cosmological cutoffs. [Guth and Vanchurin](https://arxiv.org/abs/1108.0665) motivate the timing issue. The integer follow-up design here is a synthetic example.
3. In note 01 check the uniform selection step against [Brewer, Lewis and Goodman](https://arxiv.org/abs/2610.22896) and the two unresolved numerical discrepancies against [Neal](https://arxiv.org/abs/math/0608592). The estimator and the bracketing result are separate claims.
4. In note 02 independently transcribe the 44 aggregate cells using [BELL.md](BELL.md). In note 03 review the [printed-input reconstruction](DIAGNOSTICS.md) of the Lloyd benchmark.
5. Confirm the author list and human responsibility for the claims. The extension, proof draft and tests were developed with OpenAI assistance. No external review, publication or DOI is implied.
