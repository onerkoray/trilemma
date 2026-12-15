# Research note 03 · Physical resource checks

[Working paper](../public/limits.pdf) · [Editable version](../paper/limits.html) · Local interface (`/limits/` after `npm run dev`) · [Numerical grid](../public/data/limits-v1.csv) · [Engine](../public/engine/limits.mjs)

## Question and scope

Given a host, a finite state representation and an update rule, does an explicit resource requirement exceed one of the chosen scales? Every scenario is synthetic. Even if all tests are open, the result leaves timing, circuit design, error correction, control, precision and many other constraints unresolved. Different host laws, compression, approximate simulation and alternative algorithms may invalidate a particular exclusion. The inputs do not describe the measured universe.

## API contract

The model name is **limits**. A JSON input is available in [the replay example](../replication/limits.json). All fields are required numbers. The API is stateless. The bookmark uses URL fragments, and the exported result is replayable with Node. Logarithms below use base 10 unless a different base is indicated.

| Field | Domain | Meaning |
| --- | --- | --- |
| massKg | 10⁻¹⁵ to 10⁶⁰ | Total host mass in kilograms, defining the total energy E = Mc² |
| radiusM | 10⁻¹² to 10³⁵ | Enclosing radius in metres |
| activeFraction | 10⁻³⁰ to 1 | Assumed mean excitation energy as a fraction of total energy |
| seconds | 10⁻¹⁵ to 10³⁰ | Available time in the model frame |
| temperatureK | 10⁻⁹ to 10¹² | Thermal bath temperature in kelvin |
| heatW | 10⁻²⁰ to 10⁶⁵ | Continuous heat removal capacity in watts |
| qubits | 1 to 1,000,000 | Integer n for the logical register |
| supportBits | 0 to n | Integer b. The indexed representation reserves 2ᵇ entries |
| logLayers | 0 to 200 | Log of the number of layers. Non-integral physical layer counts describe effective work |
| erasures | 0 to 10⁹ | Mean unbiased bit resets per record update |
| rounds | 0 to 10¹⁵ | Integer number of sequential diameter crossings |

The heat bath and power allowance represent an external operating assumption. The host entropy comparison idealises the enclosed system as isolated for that check alone. No simultaneous saturation of the scales is assumed. The model counts operations on independent subsystems with additive energy. It does not turn all quantum gates or classical FLOPs into orthogonal transitions. One such transition per record is a workload convention.

The storage model counts log₂ dimension for a native logical register, 128 bits per complex amplitude for a classical dense vector and 128+n bits per entry for an indexed vector. The latter uses bit-packed indices and holds the support bound fixed at every layer. Arbitrary states need not satisfy that assumption. These storage footprints assume full representational capacity and ignore further compression. Counting one logical qubit as one binary degree of freedom gives no procedure for reading out its full state.

## Audit and interpretation

Each margin is log₁₀(capacity / demand). A negative margin below −10⁻¹² is labelled **excluded**. The absolute tolerance of 10⁻¹² log units around zero labels a limiting comparison **boundary**. Other scored rows are **open**. At zero erasure or communication demand the corresponding log and margin are null. The smallest non-null margin selects the limiting comparison. The dense frontier is the minimum of the size thresholds after inversion. A blocked deadline yields zero. Its tolerance matches the forward comparison. These floating-point diagnostics are not interval certificates.

For a spherical isolated host, compactness χ equals the ratio of its Bekenstein estimate to its area estimate. The model suppresses all verdicts, margins, capacities and the dense frontier above χ = 10⁻⁴, an explicitly chosen weak-field guard. The **horizon** label means χ ≥ 1 using the Schwarzschild reference radius. It is not a general relativistic diagnosis. Outside the weak-field regime only workload demands, radius diagnostics and unscored status remain. The code uses the central value of G without uncertainty propagation. The spherical area comparison is not a universal entropy bound for expanding regions.

The one-litre preset has a 100 W heat budget and 10⁶ layers. With one charged reset per update the thermal threshold is 54 qubits in the dense representation. Removing that charge raises the model threshold to 133 because the memory comparison then dominates. This applies to this particular hypothetical workload only. The independent photon calculation puts a kilogram of rest energy in a litre and uses the full excitation scale. Its equilibrium temperature is unrelated to the 300 K bath in the preset.

## Reproduction

~~~sh
node scripts/limits.mjs
node scripts/replay.mjs replication/limits.json
node --test test/limits.test.mjs
python replication/limits.py
~~~

The generator checks the bundled CSV, [Lloyd record](../public/data/lloyd-v1.json) and replay fixture without writing. Use --write to replace these derived files intentionally. The Python 3.11+ checker evaluates thermal capacity from heat per reset, the speed bound from transition time and the photon calculation via Stefan–Boltzmann flux. It uses integer bit lengths for the dense frontier and a 58-digit decimal context. Both calculations implement the same theoretical assumptions. The Python check compares every grid row, accepts a maximum 6 × 10⁻⁹ absolute log difference after rounding to eight decimal places, and checks the photon and speed benchmark at 10⁻¹³ relative tolerance.

The grid holds other inputs at the one-litre preset. Cross n in {10, 32, 54, 55, 100, 1000, 1000000}, b in {0, floor(n/2), n}, resets in {0, 1, 128}, log layers in {0, 6, 12} and seconds in {10⁻⁹, 1, 10⁶}. The first five columns plus representation uniquely identify each of 1,701 rows. Blank heat margins mean zero resets. The last column is the dense comparison threshold repeated across all representations within a scenario. It is not a logical register or indexed-vector threshold.

To rebuild the note, follow the Playwright setup in [VALIDATION.md](VALIDATION.md), install Liberation Serif and Sans if necessary and run **python scripts/limits_paper.py**. The tables read the two checked JSON artifacts. Review the surrounding text and print layout after changes.

## Sources and boundaries

- [S. Lloyd (2000), Ultimate physical limits to computation](https://arxiv.org/pdf/quant-ph/9908043), pp. 5, 8–9 and 11. The benchmark uses four printed numbers. Three round as published. The computed transition rate is about 42 parts per million lower than 5.4258 × 10⁵⁰ per second. The [printed-input reconstruction](DIAGNOSTICS.md) gives 5.4258 × 10⁵⁰ at five significant digits.
- [N. Margolus and L. B. Levitin (1998)](https://arxiv.org/abs/quant-ph/9710043). Time to an orthogonal state in terms of mean energy above the ground state.
- [R. Bousso (2002)](https://arxiv.org/pdf/hep-th/0203101), sections II.B–II.D. Weak-gravity assumptions, discussion of entropy bounds and caveats. We do not implement the covariant light-sheet prescription.
- [NIST CODATA 2022](https://physics.nist.gov/cuu/Constants/Table/allascii.txt). SI c = 299792458 m/s, h = 6.62607015 × 10⁻³⁴ J s, k = 1.380649 × 10⁻²³ J/K and G = 6.67430 × 10⁻¹¹ m³/(kg s²).

The comparison model, numerical design, interface, tests and manuscript are AI-assisted project work. External articles are linked only. The draft has not received external peer review. No priority, journal acceptance or independent experimental replication is claimed.
