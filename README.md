# Trilemma

<!-- project-logo -->
<img src="brand/logo.svg" alt="Trilemma logo" width="72">

[![CI](https://github.com/onerkoray/trilemma/actions/workflows/ci.yml/badge.svg?branch=main)](https://github.com/onerkoray/trilemma/actions/workflows/ci.yml)

[Live site](https://trilemma.korayoner.dev/) · [Technical report](public/report.pdf) · [Reproduction](docs/VALIDATION.md) · [Citation](CITATION.cff) · [Security](SECURITY.md) · [MIT code](LICENSE)

**Simulation arguments turn on assumptions that are easy to leave implicit. Trilemma makes each one a control you can change, and shows when the conclusion changes with it.**

Three examples set the pattern:

- **Who counts.** In the *Rare giant* example, a second world holds 10²⁰ simulated observers. Under the self-indication assumption they are negligible when that world's prior weight is 10⁻³⁰ and dominant at 10⁻¹⁰. The observers are the same; the counting rule and the prior decide.
- **How to count at infinity.** Two cutoffs that each eventually include every event can disagree about which kind of observer is in the majority. Research note 04 gives the exact condition and checks 432 settings.
- **What evidence can do.** Six published Bell-test runs (Delft and Munich, 24,556 trials) constrain locally responding devices. If a simulated and a base world predict the same counts, no Bell result changes their odds.

The site asks one question: **how much of a simulation estimate comes from the counting rule rather than from data?** The overview answers it with three studies (notes 04, 01 and 02). A [technical report](public/report.pdf) binds the four notes in that order, and a [position statement](docs/POSITION.md) distinguishes model results from replication exercises.

Trilemma has fourteen studies, four working notes and a replication layer. It does not estimate whether our universe is simulated. Every number on the site is either a published value it reproduces or the output of an explicit, exportable assumption.

## Research review candidate

[Start with the report](public/report.pdf), especially pages iii–iv. Six settings conceal a change of majority when only the two endpoints are inspected. A separate constructed case attains the three-switch bound. [Protocol and review checklist](docs/FOLLOWUP.md) · [Exact classifications](public/data/followup-v1.csv).

For distinct positive exposures, monotone shares are necessary and sufficient for bracketing under every positive prior. [Read the assumptions and benchmark checks](docs/DIAGNOSTICS.md). The Lloyd rate is recoverable at printed precision. Two Neal values remain unresolved.

## Run it

Node.js 22 or later. There are no packages to install.

~~~sh
npm run verify     # digests, all Node tests and the numerical replays
npm run dev        # http://127.0.0.1:4173
~~~

Start at the overview (`/`). All fourteen studies are listed at `/studies/`; there, press <kbd>/</kbd> to search, the arrow keys to move and <kbd>Enter</kbd> to open. Every study exports its inputs and outputs as JSON, and the command line replays any export.

## Studies

| Study | Question | Page |
|---|---|---|
| Counting observers · note 04 | Can two counting rules that both cover everything give opposite majorities? | `/measure/` · [paper](public/measure.pdf) · [protocol](docs/MEASURE.md) |
| Computational limits · note 03 | Which workloads exceed a physical bound on memory, heat or communication? | `/limits/` · [paper](public/limits.pdf) · [protocol](docs/LIMITS.md) |
| Bell tests · note 02 | Can the observed wins distinguish two implementations? | `/quantum/` · [paper](public/bell.pdf) · [protocol](docs/BELL.md) |
| When the middle wins · note 01 | Can two sampling rules bound a third? | `/research/` · [paper](public/paper.pdf) · [protocol](docs/REVIEW.md) |
| Selection atlas | Where do SSA, SIA and the existence update disagree? 22,815 synthetic scenarios | `/lab/#atlas` · [note](docs/SELECTION.md) |
| Copy selection, observers, evidence, branching, recursion, physics | Single-assumption experiments in the lab | `/lab/` |
| Replication | Can an independent calculation recover a published result? Neal, Section 7.1, with two numerical methods | `/lab/#neal` |
| Ancestor argument | What follows from Bostrom's premises, the Bostrom–Kulczycki correction and Kipping's treatment? | `/classic/` |
| Reading room | Seventeen annotated works, including objections | `/lab/#library` |

The [technical reference](public/methods.html) defines the measures, units and conditional assumptions. [Interpretation and limitations](docs/RESEARCH.md) works through one comparison in full.

## Scope of the results

Checked against the literature on 15 December 2026. Details and sources are in [docs/POSITION.md](docs/POSITION.md).

| Note | Result | Verdict |
|---|---|---|
| 04 | Two exhaustive counting windows can name different majorities; a reversal condition | Model result |
| 01 | When existence-then-selection leaves the SSA–SIA interval | Model result |
| 02 | Reanalysis of six Bell-test runs | Known (replication) |
| 03 | Resource bounds for a stated quantum workload | Known (calculation) |

`python scripts/report.py` rebuilds the report after the four note PDFs (it needs Playwright and pypdf).

## Check a result

~~~sh
node scripts/replay.mjs replication/rare-giant.json      # any exported JSON
node scripts/atlas.mjs && node scripts/bell.mjs && node scripts/limits.mjs && node scripts/measure.mjs
python replication/reference.py                          # Python 3.11+, exact fractions, SQLite registry
python replication/selection.py && python replication/bell.py && python replication/limits.py && python replication/measure.py
python replication/certify.py                            # optional, needs python-flint: interval enclosures
~~~

Replays use a relative tolerance of 10⁻¹¹. The Python checks are separate implementations: exact fractions, 70-digit decimals, 20,736 decimal comparisons for note 04 and certified intervals for note 01. Two discrepancies with Neal's published values remain open and are recorded in [replication/neal.json](replication/neal.json). See [validation](docs/VALIDATION.md).

## API

The browser, the HTTP handler and the command line import the same pure modules in [public/engine](public/engine/).

| Request | Body or response |
|---|---|
| `POST /api/research` | `{model, input}` for atlas, selection, neal, compare, tree, cascade, resources, ordering, cycles, bell, limits or measure. Returns the export schema version, model and result. Nothing is stored. |
| `POST /api/evaluate` | `log10fP`, `log10fI`, `log10NI`. Returns the share and the implied horn. |
| `POST /api/positions` | The same numbers and a stance. Stores a public record and returns its link. |
| `GET /api/positions/:id` | One public record |
| `GET /api/stats` | Aggregate stances and histogram |

Bodies are JSON, at most 2,048 bytes. Exports keep schema 0.7.0 in this release because no model changed.

## Privacy

There are no accounts, cookies, analytics scripts or third-party requests. On the public site the server keeps one total per page of how often it was opened, with nothing about the visitor ([middleware.ts](middleware.ts), totals at `/api/views`). The optional position registry stores a random identifier, the time, three rounded numbers, a stance and the computed classification. It stores nothing about the person or their connection: since 0.8.0 all writes share one limit of 20 per minute, and migration 0002 removes the IP digest that earlier editions kept. Retention and deletion are on the [privacy page](public/privacy.html); requests go to iletisim@korayoner.dev.

## Deploy

Local use needs no account. The same handler runs on two hosts.

**Vercel** (the public site, https://trilemma.korayoner.dev/). [vercel.json](vercel.json) serves `public/` as static files and routes `/api/*` to [api/handler.js](api/handler.js); there is no build step. The stateless endpoints (`/api/research`, `/api/evaluate`) need nothing else. The position registry needs a Redis database with a REST interface, such as Upstash from the Vercel Marketplace, exposed as `KV_REST_API_URL` and `KV_REST_API_TOKEN`. Without them, `/api/positions` and `/api/stats` answer 503 and the rest of the site works. Writes share one fixed-window limit of 20 per minute. On Vercel only, [middleware.ts](middleware.ts) also keeps one page-load total per page in the same database; self-hosted copies count nothing.

**Cloudflare Workers** (self-hosting). Create a D1 database, put its ID in [wrangler.toml](wrangler.toml) and apply both migrations. The rate limiting binding is already configured; no secret is needed.

Both hosts send the same security headers: a Content-Security-Policy that allows only the site's own scripts, styles, fonts and API, with no inline code ([vercel.json](vercel.json), mirrored in [public/_headers](public/_headers) for Cloudflare). `npm run dev` serves them too, so the browser test fails on a violation.

~~~sh
npx wrangler d1 create trilemma
npx wrangler d1 migrations apply trilemma --remote
npx wrangler deploy
~~~

Test against a staging database first. A consolidated bibliography is in [docs/REFERENCES.md](docs/REFERENCES.md). See [provenance](docs/PROVENANCE.md) for source boundaries and registry notes.

## Status

Public review candidate 0.9.1-rc.2 · 15 December 2026. See the [changelog](CHANGELOG.md).

The four notes are AI-assisted working drafts. ChatGPT assisted with derivations, implementation and literature comparison, as each note states. Release 0.9.0 (literature check, report and interface) was prepared with Claude (Anthropic). OpenAI assisted with the follow-up and selection extensions and checks. None has had external review. No claim of priority or institutional endorsement is made.

## Cite

Öner, Koray (2026). *Trilemma. Comparative models of the simulation hypothesis*, version 0.9.1-rc.2. Cite the experiment, the exported assumptions and the original works. See [CITATION.cff](CITATION.cff). Code is MIT; external works keep their own terms.

Source code · Software Heritage [`swh:1:rev:9c1b501deff780b35814b3645b0e835b16e3f3c3`](https://archive.softwareheritage.org/swh:1:rev:9c1b501deff780b35814b3645b0e835b16e3f3c3/)

Built by Koray Öner.
