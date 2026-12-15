# Changelog

## Unreleased · public site

- **Hosting.** The site is published at https://trilemma.korayoner.dev/ on Vercel. [vercel.json](vercel.json) and [api/handler.js](api/handler.js) run the same API handler as the Cloudflare Worker. The position registry uses a Redis REST store when one is configured and answers 503 otherwise. The Cloudflare configuration is kept for self-hosting.
- **References.** Corrected publication years, titles and DOIs in the reading room and on the ancestor-argument page (Bibeau-Delisle and Brassard 2021, Birch 2013, Chalmers 2024, Beane, Davoudi and Savage 2014, Hong et al. 2016, Lloyd 2002, Margolus and Levitin 1998, Srednicki and Hartle 2010). Added a consolidated bibliography, [docs/REFERENCES.md](docs/REFERENCES.md).
- **Argument.** The ancestor-argument page now states how the fraction is derived and why at least one of the three propositions must hold.
- **Addresses.** `/methods` and `/privacy` open their pages on Vercel, as they did on Cloudflare, and unknown addresses show a page with links back instead of the host's error. Every footer links to [research.korayoner.dev](https://research.korayoner.dev/); Trilemma is listed in the [open source directory](https://oss.korayoner.dev/).
- **Registry.** The public registry is enabled, with records in an Upstash Redis database (free plan, US East) connected through Vercel. The privacy page names it.
- **Page totals.** On Vercel, [middleware.ts](middleware.ts) counts how often each page is opened, one number per page in the registry database, with no IP address, cookie, browser ID or user agent. `/api/views` shows the totals and the privacy page describes them.
- **Metadata.** Canonical links, page descriptions, `robots.txt`, `sitemap.xml`, and repository links in `CITATION.cff` and `package.json`. The privacy page names the current host.

- **Security headers.** A strict Content-Security-Policy on every page: only the site's own scripts, styles, fonts and API, no inline code, no framing. Inline styles were moved to stylesheets; computed widths and colours are applied through the CSSOM. The same headers are mirrored for Cloudflare in `public/_headers`, and the local server sends them, so the browser test fails on any violation.
- **Sharing cards.** Every page has Open Graph and Twitter metadata. The card image, drawn by `scripts/social.py`, shows Part I with the engine's limiting shares.
- **One top bar.** All eleven pages use the same header markup, styled by `public/header.css`, with the GitHub link everywhere. A test fails if any page differs.
- **Responsive Monte Carlo.** The 20,000-world run on the ancestor-argument page runs in a module worker. On a four-times slowed CPU the page now repaints about 30 ms after a click instead of 260 ms; results are identical.
- **Checks.** The browser test runs in CI under the production headers. The Python replications run once instead of in both Node jobs. README figures (the Rare giant flip, 24,556 Bell trials, 22,815 atlas scenarios) are recomputed by a test. `npm run verify` fails on a file missing from `SHA256SUMS`.
- **Python 3.14.** `replication/reference.py` bound a sequence to the numbered placeholders of the D1 statement, which Python 3.13 warns about and 3.14 rejects. It now checks their order and binds positionally.
- **Discoverability.** The overview links the ancestor-argument page and its registry directly.

No model changed. Exports keep schema 0.7.0.

## 0.9.1-rc.2 · public review candidate

Add the converse for universal bracketing, 2,500 exact triples, a printed-input reconstruction of Lloyd and an interval diagnostic for Neal. Align the logo, navigation and authorship metadata with the project family. Retain all model outputs and export schemas.

## 0.9.1-rc.1 · unpublished

Add a proof and exact audit of delayed cutoffs, clarify the evidence and scope of the four notes, and run grid checks in CI. The browser engines and JSON schemas are unchanged.

All dates are 2026.

## 0.9.0 · 15 December

- **Position.** Each note's main claim was checked against the literature. Notes 04 and 01 are partly new; notes 02 and 03 are a replication and a calculation. The verdicts and sources are in [docs/POSITION.md](docs/POSITION.md). Notes 01, 02 and 03 now cite the closest prior work found (Brewer, Lewis and Goodman 2026; Hall 2010 and Pütz et al. 2014; Vazza 2025).
- **Focus.** The home page asks one question and shows three studies with figures computed by the engines in the browser. The fourteen-study directory moved to `/studies/`; old `/#study=` links redirect there.
- **Report.** `public/report.pdf` binds the four notes, led by the two partly new results, with a summary and a position page. `scripts/report.py` builds it.
- **Interface.** The ancestor-argument page uses the family palette inside as well: horn colours (amber, green, indigo) checked for colour-vision separation on both themes, indigo controls and buttons, and no light-only fills in the dark theme. Every page shares one navigation: Overview, All studies, Lab, Report.

No model changed. Exports keep schema 0.7.0 and every earlier export replays. Prepared with Claude (Anthropic).

## 0.8.0 · 14 December

- **Privacy.** The position registry no longer stores a salted IP digest. Migration 0002 drops the column and its index. Writes share one limit of 20 per minute through Cloudflare's rate limiting binding, with a fixed key, so the application never reads the client address. No `IP_SALT` secret is needed. A [privacy page](public/privacy.html) states what is stored, retention and deletion.
- **Interface.** The lab, Bell, note 01, ancestor-argument and methods pages use the korayoner.dev family top bar, palette, typefaces and footer, like the study directory. All pages follow the system theme until a reader chooses one. The decorative orbit drawing and its code were removed.
- **README.** One narrative and a study table. Local links no longer point to 127.0.0.1.
- **CI.** GitHub Actions are pinned to commit SHAs.

No model changed. Exports keep schema 0.7.0 and every earlier export replays.

## 0.7.0 · 14 December

- Research note 04: counting observers at infinity, 432 settings and an independent Python grid audit.

## 0.6.0 · 14 December

- Research note 03: computational limits, 567 scenarios and the one-litre benchmark of Lloyd (2000).

## 0.5.0 · 14 December

- Research note 02: Bell-test replication from published aggregates of six runs.

## 0.4.0 · 14 December

- Research note 01: when the middle wins, with numerical enclosures.

## 0.3.0 and earlier

- Selection atlas, observer models, evidence, branching, recursion and physics experiments; the ancestor-argument page and position registry.
