import { measure, measureDefault } from "./engine/measure.mjs";
import { laptop } from "./engine/limits.mjs";
const $ = (id) => document.getElementById(id);
const names = ["All", "Physics", "Observers", "Verification", "Research"];
const bench = laptop();
const example = measure(measureDefault);
const entries = [
  [
    "measure",
    4,
    "Counting observers",
    "two ways to approach infinity",
    "Which records dominate in an expanding universe? Keep the model fixed and vary the counting rule for ordinary, simulated and fluctuation records.",
    "/measure/",
    "/measure.pdf",
    "Largest share at each cutoff",
    ["Window", "Record", "Share"],
    [
      ["Triangle · 128", example.curve.at(-1).triangle],
      ["Box · 128", example.curve.at(-1).box],
      ["Box · limit", example.limit.box],
    ].map(([label, r]) => [label, r.dominant, (r[r.dominant] * 100).toFixed(2) + "%"]),
    "These are shares of expected records. The model supplies no personal probability of living in a simulation.",
    "Cosmology · Boltzmann brains · Measure problem",
    "limits",
  ],
  [
    "limits",
    1,
    "Computational limits",
    "what can a physical host support?",
    "Compare three ways to represent a quantum state. Test memory, heat, transition speed and signal travel against a host you specify.",
    "/limits/",
    "/limits.pdf",
    "One kilogram, one litre",
    ["Lloyd benchmark", "SI calculation"],
    [
      ["Transitions / s", bench.rate.toExponential(4)],
      ["Photon gas · K", bench.photonK.toExponential(3)],
      ["Photon gas · bits", bench.photonBits.toExponential(3)],
    ],
    "These are idealised scales. They do not describe a buildable computer.",
    "Landauer · Margolus–Levitin · Bekenstein",
    "bell",
  ],
  [
    "bell",
    1,
    "Bell tests",
    "six experiments in Delft and Munich",
    "Reconstruct 24,556 trials from published counts. Change the bias allowance, then compare what two possible worlds predict.",
    "/quantum/",
    "/bell.pdf",
    "Game outcomes",
    ["Laboratory", "Trials", "Wins"],
    [
      ["Delft I", "245", "196"],
      ["Delft II", "300", "237"],
      ["Munich · June", "10,000", "7,626"],
    ],
    "Three of six experimental runs. Raw event streams are outside this collection.",
    "Quantum information · CHSH",
    "evidence",
  ],
  [
    "note",
    4,
    "When the middle wins",
    "a three-world counterexample",
    "Explore a case where the probability of a full simulation lies outside two familiar estimates. Change the worlds and test the proof.",
    "/research/",
    "/paper.pdf",
    "One model, three answers",
    ["Observer rule", "Full simulation"],
    [
      ["World first", "0.99%"],
      ["Pool first", "0.01%"],
      ["Existence + copy", "98.43%"],
    ],
    "Conditional example at a match rate of one in a million.",
    "Research note 01 · Proofs · Replication",
    "selection",
  ],
  [
    "atlas",
    2,
    "Selection atlas",
    "22,815 synthetic scenarios",
    "Inspect a grid of assumptions and follow any cell to the population model that generated it.",
    "/lab/#atlas",
    "/data/selection-v1.csv",
    "Across the 50% threshold",
    ["Target", "Cases"],
    [
      ["Full simulation", "4,360"],
      ["Any simulation", "9,935"],
    ],
    "Counts depend on the grid design. They are not probabilities.",
    "Sensitivity · Synthetic data",
    "selection",
  ],
  [
    "selection",
    2,
    "Copy selection",
    "who counts as a matching observer?",
    "Compare three ways of choosing a world and a copy. Inspect the effect of a change in eligibility or in the number of matching observers.",
    "/lab/#selection",
    "",
    "Sampling weights",
    ["Rule", "Weight"],
    [
      ["SSA", "World prior*"],
      ["SIA", "Expected matches"],
      ["Existence", "At least one match"],
    ],
    "*With equal rates and full eligibility. Weights are relative to the prior for SIA and existence.",
    "Self-location · Poisson matches",
    "note",
  ],
  [
    "neal",
    3,
    "Interference",
    "audit eight numerical results by Neal",
    "Recalculate a published example about the Fermi paradox and inspect the two unresolved differences at printed precision.",
    "/lab/#neal",
    "/data/enclosures-v1.json",
    "Posterior mean of f₁",
    ["Volume", "Printed", "Computed"],
    [
      ["0", "0.111", "0.11119"],
      ["1", "0.093", "0.09352"],
      ["10", "0.089", "0.09005"],
    ],
    "The last two estimates fall outside the printed rounding bins.",
    "Replication · Numerical analysis",
    "note",
  ],
  [
    "observers",
    2,
    "Observer populations",
    "how much do rare worlds matter?",
    "Adjust priors and population sizes. Compare a world-first sample with an observer-first sample across three observer classes.",
    "/lab/#observers",
    "",
    "Reference classes",
    ["Class", "Location"],
    [
      ["Base", "Host world"],
      ["Full", "Simulated universe"],
      ["Local", "Limited simulation"],
    ],
    "Eligibility assumptions change which observers can be selected.",
    "SSA · SIA · Prior sensitivity",
    "trees",
  ],
  [
    "evidence",
    3,
    "Conditional evidence",
    "which observations change the odds?",
    "Specify a signal, its false alarm rate and shared implementation assumptions. Compare posteriors and expected information.",
    "/lab/#evidence",
    "",
    "Equal predictions",
    ["Quantity", "Value"],
    [
      ["Bayes factor", "1"],
      ["Prior", "20%"],
      ["Posterior", "20%"],
    ],
    "The example assumes the same likelihood for both hypotheses.",
    "Bayesian inference · Information gain",
    "bell",
  ],
  [
    "trees",
    2,
    "Branching worlds",
    "sample a tree or pool its descendants",
    "Compare the full distribution of a finite branching process with a ratio of expected counts.",
    "/lab/#trees",
    "",
    "Three generations",
    ["Generation", "Mean children"],
    [
      ["1", "1"],
      ["2", "1"],
      ["3", "1"],
    ],
    "Two potential children per parent with probability ½ each. The expected tree size including its root is four.",
    "Probability · Finite trees",
    "cost",
  ],
  [
    "cost",
    1,
    "Recursion costs",
    "how much survives each level?",
    "Vary the resources passed down a chain of nested simulations and inspect its finite geometric sum.",
    "/lab/#cost",
    "",
    "Halving each layer",
    ["Depth", "Relative resources"],
    [
      ["0", "1"],
      ["1", "0.5"],
      ["2", "0.25"],
    ],
    "A constant transmission ratio is a modelling choice.",
    "Nested simulations · Resource allocation",
    "limits",
  ],
  [
    "physics",
    1,
    "Heat and speed",
    "two checks for a computing budget",
    "Set a transition count, an erasure rate and a deadline. Check the separate energy and heat requirements.",
    "/lab/#physics",
    "",
    "At 300 kelvin",
    ["Reset bits", "Minimum heat"],
    [
      ["1", "2.871e−21 J"],
      ["10²¹", "2.871 J"],
    ],
    "Ideal reset of unbiased bits without side information.",
    "Thermodynamics · Computation",
    "limits",
  ],
  [
    "classic",
    3,
    "Ancestor argument",
    "Bostrom, Kulczycki and Kipping",
    "Revisit the ancestor-simulation calculation, the correction for population weighting and the model comparison. Inspect the optional position registry.",
    "/classic/",
    "",
    "Chronology",
    ["Study", "Year"],
    [
      ["Bostrom", "2003"],
      ["Bostrom & Kulczycki", "2011"],
      ["Kipping", "2020"],
    ],
    "The registry records voluntary submissions. It is not a representative survey.",
    "Philosophy · Population weighting",
    "observers",
  ],
  [
    "library",
    4,
    "Reading room",
    "seventeen annotated works",
    "Trace the assumptions to their sources. Compare objections, different research programmes and the limits of each model.",
    "/lab/#library",
    "",
    "Research materials",
    ["Resource", "Contents"],
    [
      ["Reading room", "17 works"],
      ["Research notes", "4 drafts"],
      ["Methods", "Models and API"],
    ],
    "The papers are project working drafts. No external peer review is claimed.",
    "Sources · Methods · Interpretation",
    "classic",
  ],
];
const art = [
  "M7 29V7h22v22H7L29 7",
  "M6 26 18 7 30 26ZM12 21H24",
  "M5 18Q12 1 18 18T31 18M5 18Q12 35 18 18T31 18",
  "M6 27V22H11V27ZM15 27V8H21V27ZM25 27V24H30V27Z",
  "M6 7H13V14H6ZM17 7H28V14H17ZM6 18H13V28H6ZM17 18H28V28H17Z",
  "M7 7H23V23H7ZM13 13H29V29H13Z",
  "M6 10H19M6 17H15M6 24H22M22 16L25 19L31 11",
  "M18 6A5 5 0 1 0 18.1 6M8 28Q8 19 18 19T28 28",
  "M5 26H30M8 21L15 13L21 19L29 8",
  "M18 6V14H8V26M18 14H28V26M18 14V26",
  "M28 9Q8 1 7 17T25 26Q35 14 21 12T17 23",
  "M8 24L16 7V18H28L20 29",
  "M6 9L18 27L30 9ZM18 9V27",
  "M6 7H15L18 10L21 7H30V26H21L18 29L15 26H6ZM18 10V27",
];
function icon(id) {
  const i = entries.findIndex((v) => v[0] === id);
  return `<svg aria-hidden="true" class="glyph" viewBox="0 0 36 36"><rect width="36" height="36" rx="8" fill="#171a22"/><path d="${art[i]}" stroke="#91a6ff" stroke-linecap="round" stroke-linejoin="round" stroke-width="2.65" fill="none"/><circle cx="${[18, 18, 18, 18, 22, 21, 25, 18, 21, 18, 18, 16, 18, 18][i]}" cy="${[18, 17, 18, 9, 23, 22, 18, 11, 19, 7, 17, 18, 22, 12][i]}" r="3.1" fill="#edaf44"/></svg>`;
}
const arrow =
  '<svg aria-hidden="true" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M3 13 13 3M4 3h9v9"/></svg>';
let selected,
  visible,
  filters = new Set();
const read = () => new URLSearchParams(location.hash.slice(1)).get("study");
const find = (id) => entries.find((v) => v[0] === id);
function choose(id, focus = false) {
  const e = find(id);
  if (!e) return;
  selected = id;
  if (read() !== id) history.replaceState(null, "", "#study=" + id);
  for (const el of $("list").querySelectorAll("a")) {
    if (el.dataset.id === id) {
      el.setAttribute("aria-current", "true");
      if (focus) el.focus({ preventScroll: true });
      if (focus || $("list").scrollHeight > $("list").clientHeight) el.scrollIntoView({ block: "nearest" });
    } else el.removeAttribute("aria-current");
  }
  const [, group, title, , body, url, file, caption, columns, rows, foot, tags, rel] = e;
  const table = (v, t) => "<tr>" + v.map((x) => "<" + t + ">" + x + "</" + t + ">").join("") + "</tr>";
  $("detail").innerHTML =
    `<article><div class="meta"><span>${names[group]}</span><span>MIT · code</span></div><h3>${icon(id)}${title}</h3>
 <p>${body}</p><div class="actions"><a class="btn primary" id="launch" href="${url}">${id === "library" ? "Open sources" : "Open study"}${arrow}</a>${file ? `<a class="btn" href="${file}">${file.endsWith("pdf") ? "Paper · PDF" : "Data · " + file.split(".").pop().toUpperCase()}${arrow}</a>` : ""}<a class="btn" href="/methods.html${id === "measure" ? "#measure" : ""}">Methods</a></div>
 <div class="sample"><b>${caption}<small>Example</small></b><table aria-label="${caption}"><thead>${table(columns, "th")}</thead><tbody>${rows.map((r) => table(r, "td")).join("")}</tbody></table><p>${foot}</p></div>
 <div class="tags">${tags}</div><div class="related">Related study <button id="next">${icon(rel)}${find(rel)[2]} →</button></div></article>`;
  $("next").onclick = () => {
    filters.clear();
    $("find").value = "";
    selected = rel;
    render();
    choose(rel, true);
  };
}
function render() {
  const q = $("find").value.trim().toLowerCase();
  visible = entries.filter(
    (e) =>
      (!filters.size || filters.has(e[1])) &&
      [e[2], e[3], e[4], e[10], e[11]].join(" ").toLowerCase().includes(q),
  );
  $("total").textContent = visible.length + " " + (visible.length === 1 ? "study" : "studies");
  $("filters")
    .querySelectorAll("button")
    .forEach((el, i) => el.setAttribute("aria-pressed", String(i ? filters.has(i) : !filters.size)));
  $("list").innerHTML = visible
    .map(
      ([id, , name, subtitle]) =>
        `<a class="item" data-id="${id}" href="#study=${id}">${icon(id)}<span><strong>${name}</strong><small>${subtitle}</small></span></a>`,
    )
    .join("");
  if (!visible.length) {
    $("list").innerHTML =
      '<div id="empty">No matching studies. <button class="btn" id="clear">Clear filters</button></div>';
    $("detail").replaceChildren();
    $("clear").onclick = clear;
    return;
  }
  choose(visible.some((e) => e[0] === selected) ? selected : visible[0][0]);
}
function clear() {
  filters.clear();
  $("find").value = "";
  render();
}
for (const [i, label] of names.entries()) {
  const btn = document.createElement("button");
  btn.innerHTML = label + "<small>" + entries.filter((e) => !i || e[1] === i).length + "</small>";
  btn.onclick = () => {
    if (!i) filters.clear();
    else if (filters.has(i)) filters.delete(i);
    else filters.add(i);
    render();
  };
  $("filters").append(btn);
}
$("find").oninput = render;
$("list").onclick = (e) => {
  const a = e.target.closest("a");
  if (!a || e.ctrlKey || e.metaKey || e.shiftKey) return;
  e.preventDefault();
  choose(a.dataset.id);
};
addEventListener("keydown", (e) => {
  if (e.ctrlKey || e.metaKey || e.altKey) return;
  if (e.key === "/" && e.target !== $("find")) {
    e.preventDefault();
    $("find").focus();
  }
  if (e.key === "Escape") {
    clear();
    $("find").blur();
  }
  if (!visible.length) return;
  if (e.key === "Enter" && (e.target === $("find") || e.target.closest(".item"))) {
    e.preventDefault();
    if (e.target.closest(".item")) choose(e.target.closest(".item").dataset.id);
    $("launch").click();
  }
  if (e.key === "ArrowDown" || e.key === "ArrowUp") {
    e.preventDefault();
    const i = visible.findIndex((e) => e[0] === selected);
    choose(visible[(i + (e.key === "ArrowDown" ? 1 : -1) + visible.length) % visible.length][0], true);
  }
});
function start() {
  selected = read() || "measure";
  clear();
}
addEventListener("hashchange", () => {
  if (read()) start();
});
if (
  !/^#(atlas|selection|neal|observers|evidence|cost|trees|physics|library|registry|position|uncertainty|nested|sources|bug)(\?|$)/.test(
    location.hash,
  )
)
  start();
