# Counting observers at infinity

Research note 04 · 0.7.0 · AI-assisted working draft · no external peer review

[Paper](../public/measure.pdf) · Interactive experiment (`/measure/` after `npm run dev`) · [Design grid](../public/data/measure-v1.csv) · [Example JSON](../replication/measure.json) · [Source](../public/engine/measure.mjs)

## Estimand and scope

The unit is a record. The statistic for class k in finite window W is E[N_k(W)] divided by the sum of expected counts of all three classes in W. Averaging within-world fractions, sampling distinct people and conditioning on our evidence are different operations. This experiment assumes no identity rule across records and no correspondence between computational events and conscious states. The synthetic grid has no empirical sampling distribution.

At launch tick t ≥ 0 each cohort has weight gᵗ. At age a ≥ 0 each unit gives one ordinary record at zero, m simulated records at d, and a separate expected fluctuation weight λ(1−p)ᵃ. Age zero contributes λ even at p = 1. The background lifetime has a constant hazard p. It does not terminate the other two processes. All times are integers. Non-integral yields are expected masses. There is no offspring recursion.

* The triangle cuts on event time t + a ≤ T.
* The box imposes t ≤ T and a ≤ T separately. It includes later events, up to time 2T.

Each sequence of windows exhausts the same array. Equal T gives different exposure. Even comparing a box at T with a triangle at 2T to align the latest event leaves the same distinct limits when they disagree. A window choice encodes a sampling assumption. Neither scheme has a privileged physical status here.

## Follow-up extension

[Report page iii and verification protocol](FOLLOWUP.md) explore additional follow-up windows offline. The browser and API retain their two original windows.

## API and file contract

POST JSON to `/api/research`. Send only the model and input.

```json
{"model":"measure","input":{"growth":2,"logCopies":1,"delay":5,"logRate":-2,"decay":0.0001,"cutoff":128}}
```

All six fields are required. Unknown keys in the input are rejected. Numeric limits are inclusive.

| Key | Meaning | Domain |
|---|---|---|
| growth | g, launch multiplier per tick | 1 to 10 |
| logCopies | log₁₀ m | −100 to 100 |
| delay | d, age at copy production | integers 0 to 2048 |
| logRate | log₁₀ λ, background yield per live unit per tick | −100 to 100 or null to disable |
| decay | p, probability of terminating the background between ticks | 0 to 1 |
| cutoff | T, final tick included | integers 0 to 4096 |

The response carries version, model and result. Browser JSON also records input. Each element of `curve` has a tick t and results for `triangle` and `box`. The stride is ceil((T+1)/120), with d−1, d and T retained when in range. The chart joins these samples with straight lines. `limit` holds both exact-form asymptotes evaluated in binary64, independent of T.

Each window reports ordinary, simulation and fluctuation fractions and their base-ten logs prefixed by `log_`. A null log denotes zero mass or a vanishing limiting fraction. A zero fraction with a finite log indicates numerical underflow. The largest mass determines `dominant`. Distances under 10⁻¹² in base-ten log weight from the maximum are treated as ties. A leader need not have a majority. Limit field `logRate50` gives the log rate for exactly half fluctuation mass. Null means every positive rate yields limiting share one. Thresholds are hypothetical even if the background is disabled.

The browser CSV includes the six inputs, window, sampled tick or `limit`, three shares, their base-ten logs and the leader. Empty log fields correspond to null. The packaged grid uses a wide layout instead. Its first six fields are the same inputs, followed by twelve columns with names `{finite|limit}_{triangle|box}_{ordinary|simulation|fluctuation}`. Values are fractions rounded to ten decimal places. A blank logRate is a disabled process. Use unrounded values for classifications.

## Numerical method

Write A(T) = 1 + g + … + gᵀ and A(T) = 0 for negative T. The triangle copy ratio is m A(T−d)/A(T). Background events require a separate convolution over age. The implementation uses four recurrences initialized at zero before tick 0, with s = 1−p.

```text
u[T] = 1 + u[T−1]/g             normalized launches A(T)/g^T
v[T] = 1 + (s/g) v[T−1]         live background at T, divided by g^T
z[T] = v[T] + z[T−1]/g          accumulated exposure, divided by g^T
r[T] = 1 + s r[T−1]             box exposure per launch
```

The triangle background ratio is λ z[T]/u[T]. The box uses λ r[T]. Copy mass is accumulated in log space, so an exposure such as g^4096 is never materialized. The trajectory uses O(T) time and memory. In the limit the copy multipliers are g^(−d) and 1. The background lifetimes become g/(g−1+p) and 1/p. See the paper for the proof, vanishing denominators and a strict majority criterion.

Binary64 does not distinguish every near tie. Tiny hazards can round 1−p to one in finite arithmetic. The limiting calculation forms g−1+p separately to preserve small decay at g = 1. The order of limits matters. Holding λ at zero before sending T to infinity can give a different answer from letting positive λ approach zero afterwards. All other inputs including d are held fixed as T grows.

## Reproduction

```sh
node --test test/measure.test.mjs
node scripts/measure.mjs
node scripts/replay.mjs replication/measure.json
python replication/measure.py
```

The grid crosses g in {1, 1.01, 2, 4}, logCopies in {0, 1, 2}, d in {0, 3, 10}, logRate in {off, −2, 0}, p in {0, 0.0001, 0.5, 1} and T in {0, 4, 32, 128}. These levels probe stationary launches, disabled and persistent channels, delay boundaries and growing cohorts. They are illustrative design choices. The opening example uses d = 5 in a separate replay file.

* Node enumerates the small event lattice directly in tests and verifies the grid and saved trajectory in the release check. Use `node scripts/measure.mjs --write` only when intentionally rebuilding the data.
* Python uses 60-digit Decimal geometric sums by launch date, independently of the recurrence. It checks the full Cartesian product, absence of duplicates and all 20,736 shares against an absolute tolerance of 5.01 × 10⁻¹¹ for CSV rounding.
* Exact rational arithmetic compares λ against both limiting thresholds once per distinct setting. Among 432 settings, 63 put fluctuations strictly above half in the box and below in the triangle. Four do the opposite. Equality with either threshold is excluded. These counts do not estimate population prevalence or provide a prior.
* Browser and CLI may differ in the last bits of logarithms. JSON replay uses the repository tolerance of 10⁻¹¹ times the larger absolute magnitude with a 10⁻³⁰⁰ scale floor. Object structure and categorical labels must agree. The browser suite changes a stored result and checks that import fails.

For the PDF install Playwright and Chromium as in [validation](VALIDATION.md), plus Liberation Serif, Sans and Mono fonts. Run `python scripts/measure_paper.py`. The page layout check requires three pages with footer clearance. The script renders [editable paper source](../paper/measure.html) using the example trajectory. PDF metadata and installed fonts can change the file digest on regeneration.

## Source boundary

1. [Guth & Vanchurin, arXiv:1108.0665](https://arxiv.org/abs/1108.0665). The discussion of short and long awakenings supplies the Z/(Z+1) benchmark. The app sets Z = g^d and uses a discrete analogue. The two report types have equal production weights. These are not the paper's numerical inputs.
2. [De Simone et al., Phys. Rev. D 82, 063520](https://arxiv.org/abs/0808.3778). Motivation for comparing fluctuation and ordinary observers. No vacuum network, nucleation rates or scale-factor model are imported.
3. [Bousso et al., Phys. Rev. D 83, 023525](https://arxiv.org/abs/1009.4698). Context for the interpretation of a cutoff. The lab imposes no physical termination of time.

The three-channel array, box comparison, sensitivity grid and figures are project constructions. No priority claim is made. The archive contains original explanations, source links and generated numerical examples. It carries no third-party paper or figure from these references.
