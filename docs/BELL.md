# Research Note 02 · Bell-test replication protocol

[Working paper](../public/bell.pdf) · [Editable source](../paper/bell.html) · Open the local experiment (`/quantum/` after `npm run dev`) · [Engine](../public/engine/bell.mjs) · [CSV inputs](../public/data/bell-cells-v1.csv) · [CSV results](../public/data/bell-runs-v1.csv)

## Research question

Which features of a Bell experiment put a constraint on a proposed implementation of simulated physics? We study a narrow class of locally responding devices with conditionally bounded input predictability. This is an operational restriction. A computer simulating both devices could coordinate outputs using information about both inputs. The label “simulation” does not force the CHSH local cap. The experiment also leaves any two hypotheses with identical observation laws indistinguishable.

## Data provenance and source boundaries

The six runs are a purposive collection of published aggregates, with 11 state blocks of four settings each. We use the opening dates from the Munich supplement. No chronological ordering of individual events is available here. Counts of device trials and computed model scenarios are different units and must never be summed.

| Run | Primary source and locator | Conversion | Comparator |
| --- | --- | --- | --- |
| delft-1 | B. Hensen et al. (2015), [Nature 526, 682–686](https://doi.org/10.1038/nature15759), [preprint Fig. 4a and caption](https://arxiv.org/pdf/1508.05949#page=6) | Four correlation bars for Ψ−. Convert equal and unequal counts to total and equal. | 196 of 245. Published upper bound shown to three decimal places. |
| delft-2 | B. Hensen et al. (2016), [Scientific Reports 6, 30289](https://doi.org/10.1038/srep30289), [preprint Fig. 2a](https://arxiv.org/pdf/1603.05705#page=3) | Eight bars. Change the winning sign for the last two settings in Ψ+. | 237 of 300. Complete analysis comparator, excluding Fisher and pooled results. |
| munich-2015-11-27 | W. Rosenfeld et al. (2017), [Phys. Rev. Lett. 119, 010402](https://doi.org/10.1103/PhysRevLett.119.010402), [supplement pp. 26–29](https://journals.aps.org/prl/supplemental/10.1103/PhysRevLett.119.010402/BellTest-supplement.pdf#page=26), Tables IV–V | Collapse four outcomes to parity within state and setting. | 241 of 300 |
| munich-2016-04-07 | Same supplement, Tables VI–VII | Same parity reduction. | 2,899 of 3,711 |
| munich-2016-04-15 | Same supplement, Tables VIII–IX | Same parity reduction. | 7,775 of 10,000 |
| munich-2016-06-14 | Same supplement, Tables X–XI | Same parity reduction. | 7,626 of 10,000 |

All locators were checked on 14 December 2026. See the Munich supplement on p. 12 and equations 13–15 for the 0.00063 allowance and the game calculation. The Delft reference deliberately sets the input bias to zero. Reproducing a rounded number under that approximation does not replicate the RNG analysis in those papers. The second Delft state combination uses wins only. It does not reconstruct the authors’ weighted S estimator. We exclude the overlapping combined tables and all redefinitions of the heralding window. The six runs cannot establish a global significance level or a representative distribution across Bell tests.

The data module contains a new representation of limited aggregate numerical facts and the source locations. Neither source PDFs, published photographs, scanned figures, original tables in their published layouts, event streams nor source code from the studies are included. The 2016 Scientific Reports article by Hensen et al. carries [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) with the qualifications in the article. Changes here include re-expressing the counts as totals and parities and recomputing statistics. No blanket reuse permission is assumed for the other publications. Links and citations identify their sources. The MIT notice covers the project software. It does not relicense third-party material. No endorsement, formal rights clearance or legal review is asserted.

## Data dictionary and checks

The canonical module [bell-v1.mjs](../public/data/bell-v1.mjs) holds pairs of trial totals and equal-output counts, organised by run and state. The first CSV is a long view with a unique key of run, state and input. The prefix s protects leading zeroes in spreadsheets. Input order is s00, s01, s10, s11. For Munich the first bit denotes 0° or 90° and the second −45° or 45°. The two equal output categories were added to obtain the equal count. A plus sign in a scoring mask means agreement wins. The minus sign means disagreement wins. The state label itself does not specify the required parity.

The second CSV contains one row per experiment with trial and win counts, reference bias in parts per million, fair and reference upper tails, the printed comparator, the smallest whole ppm allowance with an upper tail of at least 0.05 and the base-10 log likelihood ratio for L versus Q at visibility 0.80. The bias crossing is a project diagnostic. It is neither measured hardware performance nor a confidence bound. A zero indicates that the fair tail already reaches 0.05. Recalculated floating values in CSV use ten significant digits. Export JSON for full floating-point values.

~~~sh
node scripts/bell.mjs
python replication/bell.py
node --test test/bell.test.mjs
node scripts/replay.mjs replication/bell.json
~~~

The first command regenerates both CSVs and the default fixture in memory and compares them with the release. Its explicit --write flag replaces the derived files. The Python checker works from the CSV, uses the source-specific parity formulas and recomputes the binomial tail from an integer coefficient at the observed count with 70-digit decimal arithmetic. The numerical paths share input facts. Neither recovers information lost in aggregation. Checks include the published win totals and printed state scores where supplied, the rounded comparators and both sides of the bias crossing. The Node tests enumerate all 16 deterministic response functions per scoring rule, compare small tails with explicit event sequences and check a history-dependent example.

To regenerate the paper, follow the browser setup in [VALIDATION.md](VALIDATION.md), then run **python scripts/bell_paper.py**. Inspect the four pages after changes. The results table and crossing chart come from the checked CSV. The prose is edited separately. Font requirements match Note 01.

## Statistical interpretation

For a fixed trial count and a conditional per-trial upper bound, the survival tail is a valid upper bound under memory. It is exact for independent trials at the cap. A changing stopping rule or different trial selection demands a separate argument. For the ideal quantum game see the [CHSH lesson](https://qiskit.qotlabs.org/learning/courses/basics-of-quantum-information/entanglement-in-action/chsh-game). The visibility model mixes the ideal predictor with unbiased output noise. The cap and point predictors are distinct models.

The Bayesian section is an illustrative construction. L is one independent Bernoulli count model at 0.75. Q is another at 0.5 + v√2/4. Each hypothesis chooses a predictor once for an entire run. Within-predictor independence is assumed here. Changing the bias cap for the tail never changes either likelihood. BF compares simulation against base reality. Exported log odds preserve information when the displayed posterior is indistinguishable from 0 or 1. The posterior range varies the two mixture weights freely for the selected visibility and prior. Neither weight nor visibility is inferred from the experiment. Interactive sensitivity choices were not preregistered.

## Review status

The software, derivations, data conversions, numerical checks, figures and manuscript were developed with OpenAI ChatGPT assistance. The project metadata preserves the software attribution inherited from the preceding release. A future manuscript author list requires human approval. There is no external review, independent event-level replication or claim of original experimental discovery. A useful external check would compare the 44 reduced cells with a separate extraction, verify device-specific assumptions and challenge the specification of the predictive alternatives.
