import { verify } from "./engine/verify.mjs";
import { atlas, selection, neal, atlasDefault, selectionDefault, nealDefault } from "./engine/index.mjs";
import {
  titles,
  axisValue,
  currentPick,
  setupLink,
  newControls,
  heatmap,
  wireHeat,
  resetPick,
  selectionResults,
  nealResults,
} from "./study-views.js";
import { compare, defaults } from "./engine/worlds.mjs";
import {
  tree,
  resources,
  cascade,
  branchDefault,
  budgetDefault,
  costDefault,
} from "./engine/experiments.mjs";
import { sources } from "./reading.js";

const $ = (id) => document.getElementById(id);
const pct = (x) =>
  x === 0
    ? "0%"
    : x < 1e-4
      ? (100 * x).toExponential(2) + "%"
      : x > 0.9999 && x < 1
        ? ">99.99%"
        : (x * 100).toFixed(2) + "%";
const nice = (x) => Number(x.toPrecision(5)).toString();
const views = {
  ...titles,
  observers: [
    "Observer selection",
    "Who counts as an observer?",
    "A computer could support a single mind or an entire cosmos. Compare their shares in a finite set of hypothetical worlds.",
    "compare",
  ],
  evidence: [
    "Conditional likelihoods",
    "What would a signal tell us?",
    "Imagine a search for a signature specific to one implementation. How far can this experiment move your starting assumptions?",
    "compare",
  ],
  trees: [
    "Finite branching",
    "What happens in a typical tree?",
    "Compare drawing a tree first with drawing a reality from a pool of trees. Each reality carries one unit of observer mass.",
    "tree",
  ],
  cost: [
    "Bibeau-Delisle & Brassard",
    "Can a simulation afford its children?",
    "Measure the cost of representing the environment alongside simulated minds. Keep population ratios distinct from counts of universes.",
    "cascade",
  ],
  physics: [
    "Resource bounds",
    "Would the hardware suffice?",
    "Test a specified workload under familiar physical laws. A resource constraint can rule out a design without assigning a probability to other designs.",
    "resources",
  ],
  library: [
    "Annotated references",
    "Reading room",
    "Follow the argument from observer selection to cosmology and the physical limits of computation. Each entry identifies how the work is used here.",
    null,
  ],
};
const engines = { compare, tree, cascade, resources, atlas, selection, neal };
const original = {
  atlas: atlasDefault,
  selection: selectionDefault,
  neal: nealDefault,
  compare: defaults,
  tree: branchDefault,
  cascade: costDefault,
  resources: budgetDefault,
};
const state = structuredClone(original);
let page,
  model,
  input,
  result,
  recipe = "Mixed worlds";
const recipes = {
  "Mixed worlds": defaults,
  "Local minds only": {
    ...defaults,
    rows: [
      [0, 0, null, null],
      [0, 0, null, 6],
      [null, 0, null, null],
      [null, 0, null, null],
    ],
  },
  "Rare giant": {
    ...defaults,
    rows: [
      [0, 0, null, null],
      [-30, 0, 20, null],
      [null, 0, null, null],
      [null, 0, null, null],
    ],
  },
  "Equal prior models": {
    ...defaults,
    rows: [
      [0, 0, null, null],
      [0, 0, 6, null],
      [null, 0, null, null],
      [null, 0, null, null],
    ],
  },
  "Unequal base populations": {
    ...defaults,
    rows: [
      [0, 8, null, null],
      [0, 0, 4, null],
      [null, 0, null, null],
      [null, 0, null, null],
    ],
  },
};


const field = (key, label, min, max, step, slider = false) =>
  `<label><span class="split">${label}${slider ? `<output id="o-${key}">${input[key]}</output>` : ""}</span><input type="${slider ? "range" : "number"}" data-field="${key}" min="${min}" max="${max}" step="${step}" value="${input[key]}" required></label>`;
const choose = (key, label, options) =>
  `<label>${label}<select data-field="${key}">${Object.entries(options)
    .map(([v, k]) => `<option value="${v}" ${input[key] === v ? "selected" : ""}>${k}</option>`)
    .join("")}</select></label>`;
const note = (s) => `<p class="note">${s}</p>`;
const call = (s) => `<p class="call">${s}</p>`;
const box = (s) => `<div class="card">${s}</div>`;
const metrics = (items) =>
  `<div class="metrics">${items.map(([k, v]) => `<div><span>${k}</span><strong>${v}</strong></div>`).join("")}</div>`;
const table = (head, rows) =>
  `<div class="scroll"><table><thead><tr>${head.map((x) => `<th>${x}</th>`).join("")}</tr></thead><tbody>${rows.map((r) => `<tr>${r.map((x) => `<td>${x}</td>`).join("")}</tr>`).join("")}</tbody></table></div>`;
const more = (title, s) => `<details><summary>${title}</summary>${s}</details>`;
const guide = () =>
  note(
    '<a href="/methods.html#' +
      (model || "guide") +
      '">Equations and assumptions</a> &nbsp; · &nbsp; <a href="#library">Reading room</a>',
  );
const ids = ["A", "B", "C", "D"];
function matrix() {
  const comparison = page === "selection";
  const names = ["Prior weight", "Base", "Full universe", "Local only"];
  return box(`<h3>Alternative worlds</h3>${note("Each row is a possible world. Enter base-10 exponents for relative prior weights and absolute observer masses. A zero means one unit. Leave a cell blank for no mass. Each row needs a base.")}
  ${table(
    ["World", ...names, "Prior", comparison ? "Existence" : "Updated"],
    input.rows.map((r, i) => [
      ids[i],
      ...r.map(
        (x, j) =>
          `<input type="number" class="matrix" min="-200" max="200" step="any" aria-label="${ids[i]} ${names[j]}" placeholder="—" data-cell="${i},${j}" value="${x ?? ""}">`,
      ),
      `<span id="w${i}"></span>`,
      `<span id="u${i}"></span>`,
    ]),
  )}
  <p class="note spacer">Full and local are disjoint observer classes. Full means that the observer’s entire universe is simulated. Local means only a mind or limited environment is simulated. Base observers are outside both. ${comparison ? "Existence weights condition on at least one match." : "Updated weights include selection and any chosen evidence."}</p>`);
}
function drawControls() {
  let content = "";
  $("extra").innerHTML = "";
  if (Object.hasOwn(titles, page)) {
    content = newControls(page, input, { choose, field, note });
    if (page === "selection") $("extra").innerHTML = matrix();
  } else if (page === "observers") {
    content =
      '<h3>Assumptions</h3><label>Example<select id="preset">' +
      [...Object.keys(recipes), "Custom"]
        .map((n) => `<option ${recipe === n ? "selected" : ""}>${n}</option>`)
        .join("") +
      "</select></label>" +
      field("alpha", "Population weighting α", 0, 1, 0.025, true) +
      note(
        "0 samples a world first (SSA). 1 samples across observers (SIA). Intermediate values test sensitivity.",
      ) +
      field("width", "Prior variation ± log₁₀", 0, 4, 0.1, true) +
      note("Each row weight can move independently. The shaded region covers all allowed combinations.") +
      choose("mode", "Consciousness assumption", {
        fraction: "Eligible fraction in each world",
        gate: "All or none in each world",
      }) +
      field("eligibility", "Eligible fraction or chance", 0, 1, 0.01, true) +
      note("Apply only to simulated observers. Base observers always count.") +
      '<div class="separate"><a href="#evidence">Configure a hypothetical signal →</a></div>';
    $("extra").innerHTML = matrix();
  } else if (page === "evidence") {
    content =
      "<h3>Signal model</h3>" +
      choose("outcome", "Observation", {
        none: "No observation",
        hit: "At least one signal",
        miss: "No signals detected",
      }) +
      field("coverage", "Detectable share of full worlds", 0, 1, 0.01, true) +
      field("power", "Detection per trial", 0, 1, 0.01, true) +
      field("falseAlarm", "Background per trial", 0, 1, 0.001, true) +
      field("trials", "Independent trials", 1, 10000, 1) +
      note(
        "Background applies to base, local and undetectable implementations. The implementation stays fixed across trials.",
      ) +
      '<div class="separate"><a href="#observers">Edit world assumptions →</a></div>';
  } else if (page === "trees") {
    content =
      "<h3>Branching process</h3>" +
      field("lambda", "Children per reproducing node", 1, 4, 1, true) +
      field("p", "Reproduction probability", 0, 1, 0.01, true) +
      field("G", "Generations including root", 2, 6, 1, true) +
      note("The root always reproduces. Other nodes reproduce independently until the final generation.");
  } else if (page === "cost") {
    content =
      "<h3>Computational cost</h3>" +
      note("All inputs except depth are base-10 exponents.") +
      field("civ", "Access fraction", -100, 0, "any") +
      field("ded", "Dedicated fraction", -100, 0, "any") +
      field("capacity", "Compute per mind", 0, 100, "any") +
      field("eff", "Simulation efficiency", -100, 0, "any") +
      field("environment", "Environment cost per mind", -100, 200, "any") +
      field("depth", "Simulated levels", 1, 200, 1);
  } else if (page === "physics") {
    content =
      "<h3>Host architecture</h3>" +
      note(
        "All inputs are base-10 exponents. The default workload illustrates Lloyd’s order of magnitude.",
      ) +
      field("work", "Orthogonal transitions", 0, 200, "any") +
      field("erasure", "Bit erasures per transition", -100, 10, "any") +
      field("temperature", "Bath temperature · K", -10, 15, "any") +
      field("seconds", "Elapsed time · s", -20, 100, "any") +
      field("energy", "Mean energy above ground · J", -50, 200, "any") +
      field("heat", "Heat disposal budget · J", -50, 200, "any");
  }
  $("controls").innerHTML = content ? box(content) : "";
  if (page === "selection")
    $("fromObservers").onclick = () => {
      const { rows, mode, eligibility } = state.compare;
      try {
        const next = { ...input, rows: structuredClone(rows), mode, eligibility };
        selection(next);
        state.selection = next;
        history.replaceState(null, "", "#selection");
        show();
      } catch {
        announce("Check the population rows in Observers before copying.");
      }
    };
}
function plot(lines, xaxis, marker = null, band = null) {
  const W = 620,
    H = 220,
    X = (t) => 49 + t * 550,
    Y = (v) => H - 192 * v;
  const path = (v) => v.map((y, i) => X(i / (v.length - 1)) + "," + Y(y));
  let s = `<svg class="plot" viewBox="0 0 ${W} 267" role="img" aria-label="${xaxis}"><g font-family="Arial,sans-serif" fill="#8b919a" font-size="14">`;
  for (let i = 0; i <= 4; i++) {
    const y = Y(i / 4);
    s += `<path stroke="#dbe3e5" d="M49 ${y}H599"/><text x="41" y="${y + 5}" text-anchor="end">${i * 25}%</text>`;
  }
  if (band)
    s += `<polygon fill="#cce8e0" opacity=".8" points="${path(band[0]).concat(path(band[1]).reverse()).join(" ")}"/>`;
  if (marker !== null) s += `<path d="M${X(marker)} 25V220" stroke="#8b919a" stroke-dasharray="4 4"/>`;
  lines.forEach((v, i) => {
    const c = i ? "#c88626" : "#5f76dc";
    s += `<polyline fill="none" stroke="${c}" stroke-width="3" stroke-linejoin="round" ${i ? 'stroke-dasharray="8 4"' : ""} points="${path(v).join(" ")}"/>`;
    if (marker !== null)
      s += `<circle cx="${X(marker)}" cy="${Y(v[Math.round(marker * (v.length - 1))])}" r="5" stroke="white" stroke-width="2" fill="${c}"/>`;
  });
  xaxis.forEach(
    (x, i) => (s += `<text x="${X(i / (xaxis.length - 1))}" y="247" text-anchor="middle">${x}</text>`),
  );
  return s + "</g></svg>";
}
function legend(a, b, c = "") {
  return `<div class="legend"><span><i></i>${a}</span><span><i class="gold"></i>${b}</span>${c ? `<span><i class="fog"></i>${c}</span>` : ""}</div>`;
}
const logText = (x) => (x === null ? "zero" : "10^" + nice(x));
function observerResults(r) {
  const { active: a, initial, ssa, sia, curve } = r;
  ids.forEach((_, i) => {
    if ($("w" + i)) {
      $("w" + i).textContent = pct(r.prior[i]);
      $("u" + i).textContent = pct(a.modelWeights[i]);
    }
  });
  let top = "";
  if (page === "evidence") {
    const [b, f] = r.log10Likelihood;
    const ratio = b === null ? "Infinite" : f === null ? "Zero" : logText(f - b);
    top = box(
      "<h3>Likelihood of this outcome</h3>" +
        table(
          ["Observer", "Log₁₀ likelihood", "Before", "After"],
          ["Base", "Full universe", "Local only"].map((k, i) => [
            k,
            r.log10Likelihood[i] === null ? "−∞" : nice(r.log10Likelihood[i]),
            pct(initial[["base", "full", "local"][i]]),
            pct(a[["base", "full", "local"][i]]),
          ]),
        ) +
        call(
          `Full versus base likelihood ratio · ${ratio}. A signal with equal likelihood in every class leaves the distribution unchanged.`,
        ) +
        '<p class="note spacer">This is a hypothetical experiment. No cosmic-ray measurements enter these likelihoods. A null result bears only on the detectable subset. Trials are assumed independent within each implementation.</p>' +
        '<div class="separate"><h3>What can this experiment teach us?</h3></div>' +
        table(
          ["Trials", "Chance of any signal", "Expected information"],
          r.designs.map((d) => [
            d.trials + (d.trials === input.trials ? " · selected" : ""),
            pct(d.hit),
            nice(d.informationBits) + " bits",
          ]),
        ) +
        note(
          "This design keeps only a yes or no answer. As background signals accumulate, large batches can convey less information than small ones. The calculation uses the distribution before the observation.",
        ),
    );
  }
  return (
    top +
    box(
      '<div class="eyebrow" style="margin-bottom:12px">Illustrative model · conditional shares</div>' +
        metrics([
          ["Any simulation", pct(a.sim)],
          ["Full universe", pct(a.full)],
          ["Local only", pct(a.local)],
        ]) +
        '<div class="separate"><h3>How selection changes the result</h3></div>' +
        legend("Any simulation", "Full universe", "Prior range · any") +
        plot(
          [curve.map((v) => v.sim), curve.map((v) => v.full)],
          ["SSA", "0.25", "0.50", "0.75", "SIA"],
          a.alpha,
          [0, 1].map((i) => curve.map((v) => v.simBounds[i])),
        ) +
        note(
          `Population weighting α = ${a.alpha}. The two curves differ by the local-only share. The band is a sensitivity range over prior weights, without a confidence level.`,
        ) +
        call(
          `${input.outcome === "none" ? "No evidence supplied." : input.outcome === "hit" ? "Hypothetical signal observed." : "Hypothetical null result."} These values describe the selected assumptions. They have no empirical calibration.`,
        ),
    ) +
    box(
      "<h3>Compare the rules</h3>" +
        table(
          ["Selection", "Base", "Full", "Local", "Any"],
          [
            ["SSA", ssa],
            ["Selected", a],
            ["SIA", sia],
          ].map(([label, v]) => [label, ...[v.base, v.full, v.local, v.sim].map(pct)]),
        ) +
        `<p class="note spacer">At the selected weighting, the full-universe range is ${a.fullBounds.map(pct).join(" to ")}. The any-simulation range is ${a.simBounds.map(pct).join(" to ")}.</p>` +
        more(
          "Inspect small probabilities",
          note(
            "Log₁₀ shares for base, full, local and any simulation, in that order. Structural zeros are marked −∞. Rounded percentages can hide small tails.",
          ) + `<p>${a.log10Posterior.map((v) => (v === null ? "−∞" : nice(v))).join(" · ")}</p>`,
        ) +
        '<div class="separate">' +
        guide() +
        "</div>",
    )
  );
}
function treeResults(r) {
  let y = 0;
  const curve = r.distribution.map((d) => ({ x: d.n, y: (y += d.mass) }));
  const max = curve.at(-1).x;
  const scale = Array.from({ length: 121 }, (_, i) => (max * i) / 120);
  const cdf = (weighted) => {
    let j = 0,
      sum = 0;
    return scale.map((x) => {
      while (j < curve.length && curve[j].x <= x) {
        const d = r.distribution[j++];
        sum += d.mass * (weighted ? (1 + d.n) / (1 + r.mean) : 1);
      }
      return sum;
    });
  };
  return (
    box(
      metrics([
        ["Tree first", pct(r.worldFirst)],
        ["Reality first", pct(r.observerFirst)],
        ["Gap in points", (r.gap * 100).toFixed(3)],
      ]) +
        '<div class="separate"><h3>Chance of at most n descendants</h3></div>' +
        legend("Sample a tree", "Sample a reality") +
        plot(
          [cdf(false), cdf(true)],
          Array.from({ length: 5 }, (_, i) => nice((max * i) / 4)),
        ) +
        note(
          `Horizontal axis · simulated descendants n. The chart joins 121 CDF evaluations. Mean ${nice(r.mean)}, variance ${nice(r.variance)}. The CSV contains the discrete distribution.`,
        ) +
        call(
          "The share n / (1 + n) is concave. Averaging it over trees cannot exceed the share computed from the mean count. Pooling realities gives more weight to larger trees.",
        ),
    ) +
    box(
      "<h3>Why it matters</h3>" +
        note(
          "Kipping’s expected generation counts answer a different question from sampling finite trees equally. Here the root always reproduces. There is no prior on a separate no-simulation model.",
        ) +
        '<p class="spacer"><a href="/classic/#nested">Compare Kipping’s model →</a></p>' +
        guide(),
    )
  );
}
function costResults(r) {
  return box(
    metrics([
      ["Ignoring costs", pct(r.baseline)],
      ["One level", pct(r.single)],
      ["All levels", pct(r.share)],
    ]) +
      '<div class="separate"><h3>Population by depth</h3></div>' +
      note(
        `The next level has ${logText(r.log10Ratio)} times the previous population. ${r.limit === null ? "There is no finite infinite-depth population sum." : "If the ratio stays fixed, the limiting simulated fraction is " + pct(r.limit) + "."}`,
      ) +
      call(
        `The scenario ${r.meetsEq9 ? "meets" : "violates"} the environment-cost condition in Eq. 9 and ${r.meetsEq8 ? "meets" : "violates"} the stronger condition in Eq. 8. Treat violations as counterfactuals.`,
      ) +
      table(
        ["Level", "Log₁₀ mass relative to base"],
        r.levels.map((v, i) => [i, nice(v)]).filter(([i]) => i < 7 || i === input.depth),
      ) +
      note(
        "Up to the first seven levels and the final level are shown. The CSV includes every level. These are continuous estimates of observer mass.",
      ) +
      '<div class="separate">' +
      guide() +
      "</div>",
  );
}
function physicsResults(r) {
  return box(
    "<h3>Two necessary conditions</h3>" +
      table(
        ["Constraint", "Log₁₀ required", "Log₁₀ available", "Result"],
        [
          ["Heat · J", nice(r.heatNeed), input.heat, r.heatMargin < 0 ? "Fails" : "Within"],
          ["Transitions", input.work, nice(r.speedLimit), r.speedMargin < 0 ? "Fails" : "Within"],
        ],
      ) +
      call(
        r.passes
          ? "Both bounds allow this workload. Memory, communication and actual algorithmic costs could still rule it out."
          : "At least one requirement exceeds the supplied resources. The specified architecture fails this check.",
      ) +
      '<div class="separate"><h3>Where the limits come from</h3></div>' +
      note(
        "Landauer’s bound concerns irreversible erasure of unbiased bits in a symmetric memory. Reversible operations need not erase a bit at every step. Heat disposal is a separate budget.",
      ) +
      '<p class="note spacer">The Margolus–Levitin speed bound limits orthogonal state transitions for energy above the ground state. We assume one orthogonalization per work unit. Different encodings or unfamiliar host physics would require a new model.</p>' +
      '<div class="separate">' +
      guide() +
      "</div>",
  );
}
function refresh() {
  $("error").hidden = true;
  try {
    if (document.querySelector("input:invalid"))
      throw new RangeError("Complete all required fields within their allowed range.");
    result = engines[model](input);
    const ui = { box, metrics, table, note, pct, guide, call, plot, legend };
    $("results").innerHTML = {
      atlas: (r) => heatmap(input, r, ui),
      selection: (r) => selectionResults(input, r, ui),
      neal: (r) => nealResults(r, ui),
      compare: observerResults,
      tree: treeResults,
      cascade: costResults,
      resources: physicsResults,
    }[model](result);
    if (page === "atlas") wireHeat(input, result, pct);
    if (page === "selection")
      ids.forEach((id, i) => {
        $("w" + i).textContent = pct(
          result.branches.filter((b) => b.world === id).reduce((v, b) => v + b.prior, 0),
        );
        $("u" + i).textContent = pct(result.existence.models[i]);
      });
  } catch (e) {
    result = null;
    $("error").textContent = e.message + " Check the inputs or reset this experiment.";
    $("error").hidden = false;
    $("results").replaceChildren();
    for (const x of document.querySelectorAll("#extra span[id]")) x.textContent = "—";
  }
  for (const k of ["csv", "json", "copy"]) $(k).disabled = !result;
}
function show() {
  if (["#position", "#registry", "#uncertainty", "#bug", "#nested", "#sources"].includes(location.hash)) {
    location.replace("/classic/" + location.hash);
    return;
  }
  page = location.hash.slice(1).split("?")[0];
  if (!Object.hasOwn(views, page)) page = "atlas";
  document.body.dataset.page = page;
  if (page === "atlas") {
    const pick = new URLSearchParams(location.hash.split("?")[1]).get("pick");
    resetPick(pick !== null && Number.isInteger(+pick) && +pick >= 0 && +pick < 169 ? +pick : -1);
  }
  const [tag, title, focus, key] = views[page];
  model = key;
  input = state[key];
  $("label").textContent = tag;
  $("title").textContent = title;
  $("focus").textContent = focus;
  for (const a of $("tabs").children) {
    if (a.hash === "#" + page) a.setAttribute("aria-current", "page");
    else a.removeAttribute("aria-current");
  }
  for (const id of ["actions", "copy", "error", "message"])
    $(id).hidden = !key || id === "error" || id === "message";
  $("results").replaceChildren();
  drawControls();
  if (key) refresh();
  else
    $("extra").innerHTML =
      guide() +
      '<div class="cards">' +
      sources
        .map(([group, author, title, text, url]) =>
          box(
            `<div class="read"><div class="eyebrow">${group}</div><h3>${author}</h3><i>${title}</i><p>${text}</p><a href="${url}" target="_blank" rel="noopener noreferrer">Original work ↗</a></div>`,
          ),
        )
        .join("") +
      "</div>";
}
function edit(e) {
  const t = e.target;
  if (t.id === "import") return;
  if (location.hash.includes("?")) history.replaceState(null, "", "#" + page);
  if (t.id === "preset") {
    if (t.value === "Custom") {
      recipe = "Custom";
      return;
    }
    recipe = t.value;
    state.compare = structuredClone(recipes[recipe]);
    show();
    return;
  }
  if (t.dataset.axis) {
    input[t.dataset.axis] = axisValue(t.dataset.axis, +t.value);
  } else if (t.dataset.cell) {
    const [i, j] = t.dataset.cell.split(",");
    input.rows[i][j] = t.value === "" ? null : t.valueAsNumber;
  } else if (t.dataset.field) {
    const k = t.dataset.field;
    input[k] = t.tagName === "SELECT" ? t.value : t.valueAsNumber;
    if ($("o-" + k)) $("o-" + k).textContent = t.value;
  } else return;
  if (model === "compare") {
    recipe = "Custom";
    if ($("preset")) $("preset").value = recipe;
  }
  $("message").hidden = true;
  refresh();
}
$("work").addEventListener("input", edit);
$("reset").onclick = () => {
  history.replaceState(null, "", "#" + page);
  state[model] = structuredClone(original[model]);
  if (model === "compare") recipe = "Mixed worlds";
  show();
};
function download(ext, content) {
  const a = document.createElement("a");
  a.download = "trilemma-" + model + "." + ext;
  a.href = URL.createObjectURL(
    new Blob([content], { type: ext === "csv" ? "text/csv" : "application/json" }),
  );
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 2000);
}
$("json").onclick = () =>
  download(
    "json",
    JSON.stringify(
      {
        version: "0.7.0",
        page,
        model,
        input,
        result,
        ...(page === "atlas" ? { pick: currentPick() } : {}),
      },
      null,
      2,
    ) + "\n",
  );
$("csv").onclick = () => {
  const flat = (rows) => [Object.keys(rows[0]), ...rows.map((row) => Object.values(row))];
  const data =
    model === "atlas"
      ? flat(result.cells.map((c) => ({ ...input, ...c })))
      : model === "selection"
        ? flat(result.curve)
        : model === "neal"
          ? flat(result.curve)
          : model === "compare"
            ? [
                ["alpha", "base", "full", "local", "sim", "sim_min", "sim_max", "full_min", "full_max"],
                ...result.curve.map((v) => [
                  v.alpha,
                  v.base,
                  v.full,
                  v.local,
                  v.sim,
                  ...v.simBounds,
                  ...v.fullBounds,
                ]),
              ]
            : model === "tree"
              ? [["descendants", "mass"], ...result.distribution.map((d) => [d.n, d.mass])]
              : model === "cascade"
                ? [["level", "log10Relative"], ...result.levels.map((x, i) => [i, x])]
                : [Object.keys(result), Object.values(result)];
  download("csv", data.map((row) => row.join(",")).join("\r\n") + "\r\n");
};
function announce(text) {
  $("message").textContent = text;
  $("message").hidden = false;
}
$("copy").onclick = async () => {
  const url = new URL("/", location.origin);
  url.hash = setupLink(page, input) + (page === "atlas" ? "&pick=" + currentPick() : "");
  try {
    await navigator.clipboard.writeText(url.href);
    announce("Setup link copied. Parameters stay in the URL fragment.");
  } catch {
    announce(url.href);
  }
};
function loadPage() {
  const [key, query] = location.hash.slice(1).split("?");
  if (key === "work" && page) return;
  let issue = "";
  if (query) {
    try {
      const params = new URLSearchParams(query);
      if (
        !Object.hasOwn(views, key) ||
        !views[key][3] ||
        !["2", "3"].includes(params.get("v")) ||
        query.length > 4096
      )
        throw Error();
      const kind = views[key][3],
        raw = JSON.parse(params.get("setup"));
      const next = Object.fromEntries(Object.keys(original[kind]).map((k) => [k, raw[k]]));
      engines[kind](next);
      state[kind] = next;
      if (kind === "compare") recipe = "Custom";
    } catch {
      issue = "Invalid setup link. The current assumptions were kept.";
    }
    if (issue) history.replaceState(null, "", "#observers");
  }
  show();
  if (issue) announce(issue);
}
window.addEventListener("hashchange", () => {
  loadPage();
  if (location.hash !== "#work" && window.scrollY > 240) $("tabs").scrollIntoView();
});
loadPage();

$("open").onclick = () => $("import").click();
$("import").onchange = async (e) => {
  const file = e.target.files[0];
  e.target.value = "";
  if (!file) return;
  try {
    if (file.size > 1500000) throw Error("File exceeds the 1.5 MB limit.");
    const doc = JSON.parse(await file.text());
    const key = doc.page ?? Object.keys(views).find((k) => views[k][3] === doc.model);
    if (
      !["0.2.0", "0.3.0", "0.4.0", "0.5.0", "0.6.0", "0.7.0"].includes(doc.version) ||
      !Object.hasOwn(views, key) ||
      !views[key][3] ||
      views[key][3] !== doc.model
    )
      throw Error("Unknown version or experiment.");
    const next = Object.fromEntries(Object.keys(original[doc.model]).map((k) => [k, doc.input[k]]));
    const calculated = engines[doc.model](next);
    if (!doc.result) throw Error("No result to verify.");
    verify(doc.result, calculated);
    const pick =
      key === "atlas" && Number.isInteger(doc.pick) && doc.pick >= 0 && doc.pick < 169
        ? "&pick=" + doc.pick
        : "";
    history.replaceState(null, "", setupLink(key, next) + pick);
    loadPage();
    announce("Verified against a fresh local calculation. No file was uploaded.");
  } catch (err) {
    announce("Import stopped. " + err.message);
  }
};
