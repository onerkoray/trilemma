# Provenance and public release notes

The starting artifact was the author-supplied trilemma.zip, package version 0.1.0, SHA-256 869fcb9ec462005d500bf97e80b77e0ef9273c7f7e653a36d948b8f689892ea6. This distribution preserves its MIT notice. It extends the application without changing a live repository or database.

Version 0.3.0 builds on the delivered 0.2.0 archive with SHA-256 b38202ea6e7c7e504bcc28a41853cc9eb07dba4518b3e25eebd3404ed4b023b4. The benchmark records eight reported numerical means from Radford M. Neal, arXiv math/0608592v1, Section 7.1, printed pages 40–41. Both numerical implementations and the generated selection grid are original project work. The paper and its figures are not bundled. No endorsement is implied.

Version 0.4.0 extends the 0.3.0 archive with SHA-256 24a4a9a16c49b2548336ac596fe18effa2be48733663827ce5f3189e09716f93. The [review protocol](REVIEW.md) lists the sources, contributions, review status and reproducibility boundaries. The project PDF was created from its own template with local Liberation fonts. The external articles are linked only.

Version 0.5.0 extends the 0.4.0 package with SHA-256 b522eac5ca94d38f66412e081def0e2868202ad4019941e6a0cc5c085bc89b66. The [Bell source register](BELL.md) describes the six experimental runs, data reductions, attribution and review limits. The second working paper uses a project-authored diagram and derived statistics.

Version 0.6.0 extends the 0.5.0 archive with SHA-256 8ae6846edfdd95c512517d112f5f093d028ddca040375a6a94f46e32a1d3df57. The [limits protocol](LIMITS.md) identifies the four printed quantities, SI constants, synthetic scenarios and the scope of the new draft. The interface is an original implementation informed by the project owner's [portfolio directory](https://oss.korayoner.dev/). Portfolio links navigate to existing sites. The application does not import their scripts, user data or stylesheets. The GitHub icon links to the author profile. (Since 15 December 2026 the source is public at https://github.com/onerkoray/trilemma.)

Version 0.7.0 extends the 0.6.0 archive with SHA-256 d115948649de7d3cd8fa43302576695bec1024f7f4a02e1d9f0a19df37bc50a3. See the [measure protocol](MEASURE.md) for the simulated design grid, the published special case and the distinction between the toy and physical models. Note 04 is an AI-assisted draft. No external review or endorsement is claimed.

### Local typography

The directory, limits and measure pages bundle the unmodified Latin variable weight WOFF2 files distributed by Fontsource. [Inter 5.3.2](https://www.npmjs.com/package/@fontsource-variable/inter/v/5.3.2) and [JetBrains Mono 5.3.1](https://www.npmjs.com/package/@fontsource-variable/jetbrains-mono/v/5.3.1) use SIL OFL 1.1. The full notices accompany the fonts in [inter-LICENSE.txt](../public/fonts/inter-LICENSE.txt) and [jetbrains-mono-LICENSE.txt](../public/fonts/jetbrains-mono-LICENSE.txt). Preserve these notices when redistributing the fonts.

## Source boundaries

The [reading catalogue](../public/reading.js) contains bibliographic titles, links and original annotations. Primary materials stay on the authors’ or publishers’ sites. No publisher PDFs, scans, third-party figures, external runtime libraries or raw experimental files are distributed. The MIT notice applies to project software. External works retain their own terms. The selection atlas is synthetic. The bell-v1 files are derived from published aggregate measurements. The likelihood scenarios are hypothetical.

The model comparison, prior box, shared eligibility switch, binary signal experiment and finite-tree distribution are project constructions. Their attribution is distinct from reproductions of named equations. The [methods](../public/methods.html) identify numerical conventions and include a reference for mutual information. The physical experiment illustrates separate constraints. It does not claim to implement Vazza’s cosmology or reproduce an observational analysis.

## Optional registry

The lab works without submitting positions. The research tab share action stores the setup in a URL fragment. Anyone with that link can see its parameters. The voluntary registry is a separate service. Every submission exposes a timestamp, rounded inputs, stance and classification to anyone who has the record URL. The identifier is a locator, not an access credential.

Since 0.8.0 the registry stores nothing about the person or their connection. Earlier editions kept a salted digest of the client IP address for a per-client daily limit. Migration 0002 deletes that column. Writes now share one limit of 20 per minute at each Cloudflare location, with a fixed key, so the application never reads the client address. Cloudflare, as host, processes connection data under its own terms. The [privacy page](../public/privacy.html) states retention and deletion. Reassess research ethics requirements before using submissions as human-subject evidence. None are used here.

Migration 0001 creates the original schema and 0002 removes the client digest. Check both against a staging D1 instance before public use. Review [D1 prepared statements](https://developers.cloudflare.com/d1/worker-api/prepared-statements/) and [static asset routing](https://developers.cloudflare.com/workers/static-assets/). No production deployment, rights clearance, ethics approval or endorsement is implied.
