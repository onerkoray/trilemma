import { readFileSync, writeFileSync } from 'node:fs';
import { sources } from '../public/reading.js';

const groups = [
  ['The simulation argument', '/classic/', 'Ancestor models', [
    sources[0],
    ['Reply · analysis','Nick Bostrom · 2009','The Simulation Argument: Some Explanations','Bostrom replies to Brueckner. Read alongside the original argument to distinguish a disjunction from a probability assigned to any one outcome.','https://simulation-argument.com/brueckner.pdf'],
    sources[1], sources[2], sources[3], sources[6], sources[7],
  ]],
  ['Observer selection', '/research/', 'Selection models', [sources[4],sources[5]]],
  ['Cosmological measures', '/measure/', 'Counting windows', sources.slice(14)],
  ['Computation and physical limits', '/limits/', 'Resource bounds', [
    ['Computation · bound','Seth Lloyd · 2000','Ultimate physical limits to computation','Relates operation rates to available energy. Compare the ceiling with the workload assumed in Note 03.','https://arxiv.org/abs/quant-ph/9908043'],
    ...sources.slice(9,14),
  ]],
  ['Experimental tests', '/quantum/', 'Bell tests', [
    sources[8],
    ['Bell · assumption','Michael J. W. Hall · 2010','Local Deterministic Model of Singlet State Correlations Based on Relaxing Measurement Independence','A construction that changes the independence assumption used in the Bell comparison in Note 02.','https://doi.org/10.1103/PhysRevLett.105.250404'],
    ['Bell · inequalities','Gilles Pütz et al. · 2014','Arbitrarily Small Amount of Measurement Independence Is Sufficient to Manifest Quantum Nonlocality','Shows how the choice of inequality matters when settings have limited independence.','https://arxiv.org/abs/1407.5634'],
  ]],
];
const entries = groups.flatMap(g => g[3]);
if (sources.some(s => !entries.includes(s)) || new Set(entries.map(e=>e[4])).size !== entries.length) throw Error('Check publication coverage');
const escape = s => s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('"','&quot;');
const base = readFileSync('public/studies/index.html','utf8');
const top = base.slice(0,base.indexOf('</header>')+9)
  .replaceAll('All studies · Trilemma','Publications · Trilemma')
  .replaceAll('https://trilemma.korayoner.dev/studies/','https://trilemma.korayoner.dev/publications/')
  .replaceAll(/Investigate physical limits[^"]+/g,'Explore Nick Bostrom’s simulation argument, replies and related research on observer selection, cosmology, computing and Bell tests.')
  .replace('/studies/" aria-current="page"', '/studies/"')
  .replace('/publications/">Publications','/publications/" aria-current="page">Publications')
  .replace('Skip to studies','Skip to publications').replace('<link rel="stylesheet" href="/header.css"', '<link rel="stylesheet" href="/publications.css" />\n    <link rel="stylesheet" href="/header.css"');
const bottom = base.slice(base.indexOf('<footer>')).replace('/directory.js','/publications.js');
const html = `${top}
<main id="directory" class="bibliography">
  <small>Trilemma / Reading index</small>
  <h1>Publications</h1>
  <p>Start with Nick Bostrom’s 2003 argument, then follow the replies and the models they inform. Each section links to a study you can run.</p>
  <p>For our own four working notes, read the <a href="/report.pdf">technical report</a>. For other projects, visit <a href="https://research.korayoner.dev/">Koray Öner’s research index</a>.</p>
  <div hidden id="filters">
    <label>Find a publication<input type="search" placeholder="Author, title or year"></label>
    <label>Topic<select><option value="">All topics</option>${groups.map(([name])=>`<option>${name}</option>`).join('')}</select></label>
    <output aria-live="polite"></output>
  </div>
${groups.map(([name,path,link,items])=>`  <section>
    <div class="heading"><h2>${name}</h2><a href="${path}">${link} →</a></div>
    ${items.map(([kind,author,title,note,url])=>`<article>
      <div><strong>${escape(author)}</strong><small>${escape(kind)}</small></div>
      <div><h3><a href="${escape(url)}">${escape(title)} ↗</a></h3><p>${escape(note)}</p></div>
    </article>`).join('\n    ')}
  </section>`).join('\n')}
</main>
${bottom}`;
const path = 'public/publications/index.html';
if (process.argv.includes('--check')) {
  if (readFileSync(path,'utf8').replaceAll('\r\n','\n') !== html.replaceAll('\r\n','\n')) throw Error('Run node scripts/publications.mjs');
} else writeFileSync(path,html);
