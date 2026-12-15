import { reversal, copies } from "./engine/selection.mjs";
import { axes, atCell, ruleKeys } from "./engine/atlas.mjs";

const $ = (id) => document.getElementById(id);
const fmt = (x) => (x < 1 && x > 0.99995 ? ">99.99" : (100 * x).toFixed(2));
const changes = (x) => (x > 0 ? "+" : "") + x.toFixed(3);
const labels = ["SSA", "SIA", "Existence + copy"];
const exponent = (x) => (x === null ? "Absent" : "10^" + x);
const scale = ["#e6e9f7", "#c3cbef", "#98a6e6", "#6b80dc", "#4157c2", "#2b3a85"];
const chartColor = (x) => scale[Math.min(5, Math.floor(x * 6))];
export const titles = {
  atlas: [
    "22,815 synthetic scenarios",
    "Where do the rules disagree?",
    "Each cell compares three ways of locating an observer in the same two possible worlds. Select a cell to inspect the assumptions behind it.",
    "atlas",
  ],
  selection: [
    "Matched alternatives",
    "What changes when we count copies?",
    "Hold the candidate worlds fixed. Compare sampling a world, pooling observers and conditioning on the existence of a memory match.",
    "selection",
  ],
  neal: [
    "Published benchmark · Neal 2006",
    "How does interference change an inference?",
    "Recalculate a published observer-selection example. This benchmark concerns the Fermi paradox and does not supply a simulation probability.",
    "neal",
  ],
};
export const setupLink = (key, s) => "#" + key + "?v=3&setup=" + encodeURIComponent(JSON.stringify(s));

export function newControls(key, s, { field, choose, note }) {
  if (key === "atlas") {
    const dropdown = (k, label) =>
      `<label>${label}<select data-axis="${k}">${axes[k].map((x, i) => `<option value="${i}" ${s[k] === x ? "selected" : ""}>${x === null ? "Absent" : x === 0 ? "1" : exponent(x)}</option>`).join("")}</select></label>`;
    return (
      "<h3>Scenario slice</h3>" +
      choose("target", "Measure", { full: "Full universe", sim: "Any simulation" }) +
      dropdown("base", "Base observers in B") +
      dropdown("local", "Local-only observers in B") +
      dropdown("rarity", "Memory match rate per unit") +
      dropdown("fullBias", "Relative match rate in full universes") +
      field("threshold", "Decision threshold", 0.01, 0.99, 0.01, true) +
      note(
        "A has one base observer. B contains the populations you specify. Thresholds only affect the markers.",
      ) +
      '<div class="separate"><a href="/data/selection-v1.csv" download>All scenarios · CSV</a> &nbsp; <a href="/data/selection-v1.json" download>Manifest</a></div>'
    );
  }
  if (key === "selection")
    return (
      "<h3>Memory model</h3>" +
      `<div class="examples"><a href="${setupLink("selection", reversal)}">Three-world reversal</a><a href="${setupLink("selection", copies)}">Abundant copies</a></div>` +
      field("rarity", "Log₁₀ match rate", -200, 0, 0.25, true) +
      note("One common rate per eligible unit. A value of −5 means one expected match per 100,000 units.") +
      field("fullBias", "Log₁₀ full multiplier", -30, 0, 0.25, true) +
      field("localBias", "Log₁₀ local multiplier", -30, 0, 0.25, true) +
      choose("mode", "Eligibility mechanism", {
        fraction: "Fraction in each world",
        gate: "All or none by world",
      }) +
      field("eligibility", "Eligible fraction or chance", 0, 1, 0.01, true) +
      note("Base units always count. A gate splits each world into two possible branches.") +
      '<div class="separate"><button id="fromObservers">Use current Observers worlds</button></div>' +
      note("Copies the rows and eligibility only. The signal experiment stays separate.")
    );
  if (key === "neal")
    return (
      "<h3>Prior assumptions</h3>" +
      field("volume", "Interference volume V", 0, 100, "any") +
      field("sigmaP", "Spread of log₁₀ p", 0.25, 2, 0.05, true) +
      field("sigmaF", "Spread of log₁₀ f", 0.25, 2, 0.05, true) +
      field("sigmaPart", "Spread of each log factor", 0, 0.5, 0.01, true) +
      note(
        "p governs the appearance of an observer with the specified memories. f governs interference. The factor spread cannot exceed either total spread.",
      ) +
      '<div class="separate"><a href="https://arxiv.org/pdf/math/0608592#page=38" target="_blank" rel="noopener noreferrer">Primary text · Eq. 24</a></div>'
    );
}

export function axisValue(k, i) {
  return axes[k][i];
}
let picked = -1;
export function resetPick(i = -1) {
  picked = i;
}
export function currentPick() {
  return picked;
}
export function heatmap(s, r, { box, guide, note }) {
  if (picked < 0) picked = r.cells.indexOf(r.widest);
  const slices = r.cells
    .map((v, i) => {
      const desc = `Full log ${v.full}, prior log ${v.prior}, gap ${fmt(v.gap)} points${v.crosses ? ", threshold crossed" : ""}`;
      return (
        (i % 13 === 0 ? `<span>${v.full}</span>` : "") +
        `<button data-pick="${i}" data-css="background:${chartColor(v.gap)}" tabindex="${i === picked ? 0 : -1}" aria-pressed="${i === picked}" title="${desc}" aria-label="${desc}">${v.crosses ? "<i></i>" : ""}</button>`
      );
    })
    .join("");
  return (
    box(`<div class="split"><h3>Gap between rules</h3><button id="largest">Widest gap</button></div>
   <div class="heatLayout"><div class="heatFigure">
    <p class="small">Full-universe mass in B · log₁₀</p>
    <div class="heat" role="group" aria-label="Difference in percentage points. Navigate with arrow keys">${slices}
     <span></span>${r.cells
       .slice(0, 13)
       .map((v) => `<span>${v.prior}</span>`)
       .join("")}</div>
    <p class="small center">Prior odds B / A · log₁₀</p>
    <div class="colorKey">0 ${scale.map((c) => `<i data-css="background:${c}"></i>`).join("")} 100 pp</div>
   </div><div id="inspect"></div></div>
   <div class="separate">${note(`An amber dot marks a cell with answers on both sides of ${fmt(s.threshold)}%. This slice has <strong>${r.crossings} of 169</strong> such cells. Each shade spans one sixth of the 0–100 percentage point range.`)}</div>`) +
    box(
      `<h3>Interpreting the grid</h3>${note("A is a base-only model. In B the number of simulated observers varies by row. Move right to increase B’s prior weight. The grid has no empirical sampling weights. Its design determines the counts.")} <div class="examples"><a href="${setupLink("selection", reversal)}">Three-world reversal →</a><a href="${setupLink("selection", copies)}">Abundant copies →</a></div><div class="spacer">${guide()}</div>`,
    )
  );
}
export function inspect(s, r, i, pct) {
  const v = r.cells[i];
  if (!v) return;
  picked = i;
  const children = document.querySelectorAll("[data-pick]");
  children.forEach((b, j) => {
    b.tabIndex = i === j ? 0 : -1;
    b.setAttribute("aria-pressed", i === j);
  });
  $("inspect").innerHTML =
    `<div class="eyebrow">Selected scenario</div><div class="bigGap">${fmt(v.gap)} <small>pp</small></div>
    <p class="small">Prior odds · 10^${v.prior}<br>Full mass · 10^${v.full}</p>
    ${ruleKeys.map((k, j) => `<div class="ruleBar"><div class="split"><span>${labels[j]}</span><b>${pct(v[k])}</b></div><div><i data-css="width:${v[k] * 100}%"></i></div></div>`).join("")}
    <a class="jump" href="${setupLink("selection", atCell(s, v.prior, v.full))}">Explain this cell →</a>`;
}
export function wireHeat(s, r, pct) {
  inspect(s, r, picked, pct);
  $("largest").onclick = () => inspect(s, r, r.cells.indexOf(r.widest), pct);
  for (const b of document.querySelectorAll("[data-pick]")) {
    const i = +b.dataset.pick;
    b.onclick = () => inspect(s, r, i, pct);
    b.onkeydown = (e) => {
      const move = { ArrowUp: -13, ArrowDown: 13, ArrowLeft: -1, ArrowRight: 1 }[e.key];
      if (!move) return;
      e.preventDefault();
      const j = i + move;
      if (j < 0 || j > 168 || (Math.abs(move) === 1 && Math.floor(j / 13) !== Math.floor(i / 13))) return;
      inspect(s, r, j, pct);
      document.querySelector('[data-pick="' + j + '"]').focus();
    };
  }
}
export function selectionResults(s, r, { box, metrics, table, note, pct, call, guide, plot, legend }) {
  const begin = r.curve[0].rarity;
  const endpoints = ruleKeys.map((k) => r[k].full);
  const diff = 100 * (Math.max(...endpoints) - Math.min(...endpoints));
  return (
    box(
      `<div class="eyebrow chartTitle">Full-universe share · illustrative</div>` +
        metrics(labels.map((label, i) => [label, pct(endpoints[i])])) +
        call(
          `The largest difference is ${fmt(diff / 100)} percentage points. Existence weights a world by the chance of at least one match. The third percentage also assumes a uniform draw among those matches.`,
        ) +
        '<div class="separate"><h3>Memory rarity and saturation</h3></div>' +
        legend("Uniform · full", "Uniform · any", "Possible full share") +
        plot(
          ["full", "sim"].map((k) => r.curve.map((v) => v[k])),
          [0, 1, 2, 3, 4].map((i) => Number(((begin * (4 - i)) / 4).toFixed(2))),
          1 - s.rarity / begin,
          ["fullMin", "fullMax"].map((k) => r.curve.map((v) => v[k])),
        ) +
        note(
          "Horizontal axis · log₁₀ memory rate. When matches are rare, existence weights approach SIA. Once nearly every branch has a match, this update carries little information about which world exists.",
        ) +
        table(
          ["Rule", "Base", "Full", "Local", "Any"],
          ruleKeys.map((k, i) => [labels[i], ...["base", "full", "local", "sim"].map((j) => pct(r[k][j]))]),
        ),
    ) +
    box(
      "<h3>If the copy rule is unknown</h3>" +
        note(
          "Keep the same world probabilities. A selector can avoid the target when another kind is present, choose uniformly, or prefer the target whenever available.",
        ) +
        table(
          ["Target", "Avoid", "Uniform", "Prefer"],
          ["full", "sim"].map((k, i) => [
            i === 0 ? "Full universe" : "Any simulation",
            pct(r.copyBounds[k][0]),
            pct(r.existence[k]),
            pct(r.copyBounds[k][1]),
          ]),
        ) +
        note(
          "These are attainable limits under independent Poisson match counts. The endpoints use different selectors, so they do not define one common distribution.",
        ),
    ) +
    box(
      "<h3>Which branches move the answer?</h3>" +
        note(
          "Each contribution multiplies the change in a branch’s weight by its full-universe share. The last two columns add up to the changes from SSA, in percentage points.",
        ) +
        table(
          ["Branch", "Expected matches", "≥1 match", "Full share", "Δ SIA", "Δ Existence"],
          r.branches.map((v, i) => [
            v.world +
              (s.mode === "gate" && s.eligibility > 0 && s.eligibility < 1 ? (i % 2 ? " on" : " off") : ""),
            "10^" + v.log10Matches.toFixed(2),
            pct(v.occurrence),
            pct(v.fullShare),
            changes(v.deltaSia),
            changes(v.deltaExistence),
          ]),
        ) +
        '<p class="spacer"></p>' +
        note(
          "The existence column is a posterior over worlds. The separate copy draw is needed only for locations. Disabled worlds have zero weight.",
        ) +
        table(
          ["World", "SSA", "SIA", "Existence"],
          ["A", "B", "C", "D"].map((name, i) => [name, ...ruleKeys.map((k) => pct(r[k].models[i]))]),
        ) +
        '<div class="separate">' +
        guide() +
        "</div>",
    )
  );
}

function nealGraph(r) {
  const points = r.curve.slice(1);
  const top = Math.max(0.15, r.prior, ...r.curve.flatMap((p) => [p.p, p.f])) * 1.05;
  const y = (x) => 207 - (180 * x) / top;
  let s =
    '<svg class="plot" viewBox="0 0 620 250" role="img" aria-label="Posterior factor means by interference volume"><g font-size="14" fill="#8b919a">';
  for (let i = 0; i < 5; i++) {
    const t = (top * i) / 4;
    s += `<path stroke="#dbe3e5" d="M56 ${y(t)}H601"/><text x="48" y="${y(t) + 5}" text-anchor="end">${t.toFixed(3)}</text>`;
  }
  for (let i = 0; i <= 6; i++) s += `<text x="${56 + i * 90}" y="232" text-anchor="middle">${i - 4}</text>`;
  s += `<path d="M56 ${y(r.prior)}H601" stroke="#8b919a" stroke-dasharray="3 4"/>`;
  for (const k of ["p", "f"])
    s += `<polyline points="${points.map((v, i) => [56 + i * 9, y(v[k])].join(",")).join(" ")}" fill="none" stroke="${k === "p" ? "#5f76dc" : "#c88626"}" stroke-width="3"/>`;
  if (r.selected.volume >= 0.0001)
    s += `<path d="M${56 + 90 * (4 + Math.log10(r.selected.volume))} 25V207" stroke="#8b919a" stroke-dasharray="5 5"/>`;
  return s + "</g></svg>";
}
export function nealResults(r, { box, metrics, table, note, call, guide, legend }) {
  return (
    box(
      '<div class="eyebrow chartTitle">Factor means · current settings</div>' +
        metrics([
          ["Prior", r.prior.toFixed(5)],
          ["Appearance p₁", r.selected.p.toFixed(5)],
          ["Interference f₁", r.selected.f.toFixed(5)],
        ]) +
        '<div class="separate"><h3>How volume shifts the means</h3></div>' +
        legend("Appearance", "Interference") +
        nealGraph(r) +
        note(
          "Horizontal axis · log₁₀ volume. The dotted horizontal line is the prior mean. V = 0 is the no-interference limit, outside this logarithmic axis.",
        ) +
        call(
          "The spread parameters describe a stylised lognormal model. The factors are dimensionless. Neither curve gives the odds of living in a simulation.",
        ),
    ) +
    box(
      "<h3>Published values and recalculation</h3>" +
        note(
          "Fixed at the paper’s parameters. Each pair shows printed and recalculated means. An asterisk marks a discrepancy at three decimal places.",
        ) +
        table(
          ["V", "p₁ printed", "p₁ computed", "f₁ printed", "f₁ computed"],
          r.benchmark.map((v) => [
            v.volume,
            v.publishedP.toFixed(3),
            v.p.toFixed(7) + (v.withinP ? "" : " *"),
            v.publishedF.toFixed(3),
            v.f.toFixed(7) + (v.withinF ? "" : " *"),
          ]),
        ) +
        call(
          "Six of eight means match at printed precision. At V = 1 and 10 the computed f₁ rounds one unit higher in the third decimal place. A separate two-dimensional integration agrees with our calculation. The cause of the difference remains open.",
        ) +
        '<a href="/research/#audit">See the numerical error bounds →</a>' +
        '<p class="spacer"></p>' +
        guide(),
    )
  );
}
