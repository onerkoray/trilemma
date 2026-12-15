# Contributing to Trilemma

Start with the [review packet](docs/REVIEW.md). A counterexample, failed replication or clearer statement of scope is as useful as a new model.

For a discrepancy, give the release version, model, minimal numeric input, expected result, observed result and runtime. Include a primary source location for a claim about a paper. Exclude credentials, addresses, personal records and third-party article files.

For a new model, specify the target, units, sampling process, independence assumptions and boundary cases. Separate source equations from project extensions. Supply a reproducible example and a test using another way to compute the result. Preserve older exports or describe a migration. Keep the English interface usable with the keyboard and on a narrow viewport.

Run **npm test** after changes. Use **npm run verify** on the pristine distribution. The release manifest intentionally flags modified files. Keep changes to generated numbers separate from changes to tolerances. Explain any changed reference value and retain negative results.

Use original text and figures. Link to other works and document reuse terms for imported material. Review technical claims on their merits, respect contributors and avoid personal attacks.
