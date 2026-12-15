import { runs, sources } from "../data/bell-v1.mjs";
import { bell, reference, likelihoods, tail, bellDefault } from "../engine/bell.mjs";
const $ = (id) => document.getElementById(id);
const put = (id, text) => {
  $(id).textContent = text;
};
const fmt = (v) => (v < 0.0001 ? v.toExponential(3) : v.toPrecision(5));
const pct = (v) => (v > 0.99995 ? ">99.995%" : v < 0.00005 ? "<0.005%" : (100 * v).toFixed(2) + "%");
const props = ["prior", "simLocal", "baseLocal", "visibility"];
const run = () => runs.find((v) => v.id === $("run").value);
let doc;
const label = (x, y, text, anchor = "middle") =>
  `<text x="${x}" y="${y}" text-anchor="${anchor}">${text}</text>`;
function massGraph(d) {
  const { wins, n } = d.reference,
    mu = n * d.cap,
    sd = Math.sqrt(mu * (1 - d.cap));
  const first = Math.max(0, Math.floor(Math.min(mu - 4 * sd, wins - sd))),
    last = Math.min(n, Math.ceil(Math.max(mu + 4 * sd, wins + sd)));
  const data = new Float64Array(n + 1);
  tail(n, wins, d.cap, data);
  const width = 596 / (last - first + 1),
    x = (k) => 32 + (k - first) * width;
  let bars = ["", ""];
  for (let k = first; k <= last; k++) {
    const h = 130 * data[k];
    bars[Number(k >= wins)] += `M${x(k)} 166v-${h}h${width * (width > 2 ? 0.93 : 1)}v${h}Z`;
  }
  $("chart").innerHTML =
    `<title>Local cap distribution. ${wins} or more wins has upper tail ${fmt(d.tail)}.</title>
 <path fill="#5f76dc" d="${bars[0]}"/><path fill="#c88626" d="${bars[1]}"/>
 <path d="M32 166H628 M${x(wins)} 24V166" stroke="#c88626" stroke-width="1.5" fill="none"/>
 ${label(x(wins), 19, "Observed " + wins, x(wins) > 490 ? "end" : x(wins) < 160 ? "start" : "middle")}
 ${[first, Math.round((first + last) / 2), last].map((k) => label(x(k), 189, k)).join("")}${label(330, 214, "Number of wins")}`;
}
function sensitivity(s, d) {
  const { wins, n } = d.reference;
  const path = Array.from({ length: 201 }, (_, i) =>
    [68 + 2.8 * i, 160 - 138 * likelihoods(n, wins, { ...s, simLocal: i / 200 }).posterior.value].join(","),
  ).join(" L");
  const y = (v) => 160 - v * 138;
  $("sweep").innerHTML =
    `<title>Posterior conditional on the local share in simulated worlds. Dashed line is the prior.</title>
 ${[0, 0.5, 1].map((v) => `<path d="M68 ${y(v)}H628" stroke="#8b919a55"/>` + label(61, y(v) + 5, v * 100 + "%", "end")).join("")}
 <path d="M68 ${y(s.prior)}H628" stroke="#8d500e" stroke-width="2" stroke-dasharray="5 4"/>
 <path d="M${path}" stroke="#5f76dc" stroke-width="3" fill="none"/>
 <circle fill="#bb5f12" stroke="#fff" stroke-width="2" r="7" cx="${68 + s.simLocal * 560}" cy="${y(d.comparison.posterior.value)}"/>
 ${label(68, 184, "0%") + label(348, 184, "50%") + label(628, 184, "100%") + label(348, 209, "L in simulated worlds")}`;
}
function update() {
  const r = run(),
    src = sources[r.source];
  const input = { run: r.id, ppm: Number($("ppm").value) };
  for (const k of props) {
    input[k] = Number($(k).value) / 100;
    put(k + "Out", $(k).value + "%");
  }
  const d = bell(input),
    b = d.reference,
    c = d.comparison;
  doc = { version: "0.7.0", model: "bell", input, result: d };
  put("bias", input.ppm.toLocaleString("en-US") + " ppm");
  put(
    "equipment",
    src.material + " · " + b.blocks.length + " state group" + (b.blocks.length === 1 ? "" : "s"),
  );
  put("wins", b.wins + " / " + b.n);
  put("cap", pct(d.cap));
  put("pvalue", fmt(d.tail));
  put(
    "tailtext",
    `At the local cap, the amber tail covers ${b.wins} or more wins. Its probability bounds the chance of a result at least this high under the stated local assumptions.`,
  );
  put(
    "reftext",
    `Reference at ${b.ppm} ppm gives ${fmt(b.referenceTail)}. The paper reports ${b.reported}. ${r.source === "m" ? "The allowance follows the supplement." : "The fair-settings reference omits the authors’ input imperfections."}`,
  );
  put(
    "stress",
    b.crossingPpm === 0
      ? "Even the ideal upper tail is at least 5%."
      : "The upper tail first reaches 5% at a bias allowance of " +
          b.crossingPpm.toLocaleString("en-US") +
          " ppm. This is a sensitivity threshold, not an estimate of hardware bias.",
  );
  put("source", src.by + " · " + r.where);
  $("source").href = src.url + (r.page ? "#page=" + r.page : "");
  put("blocks", b.blocks.map((t) => "Ψ" + t.state + "   S = " + t.S.toFixed(5)).join("    /    "));
  $("counts").replaceChildren();
  for (const block of b.blocks)
    for (const cell of block.cells) {
      const tr = $("counts").insertRow();
      for (const text of ["Ψ" + block.state, cell.input, cell.trials, cell.equal, cell.require, cell.wins])
        tr.insertCell().textContent = text;
    }
  for (const tr of $("catalog").rows) tr.classList.toggle("active", tr.dataset.id === r.id);
  put("q", pct(c.q));
  put("post", pct(c.posterior.value));
  put("bf", c.log10BF.toFixed(4));
  const same = input.simLocal === input.baseLocal;
  put(
    "result",
    (same
      ? "Both worlds predict exactly the same win counts in distribution. The posterior equals the prior."
      : `This choice shifts the odds towards ${c.log10BF > 0 ? "simulation" : "base reality"}. The log₁₀ posterior odds are ${c.posterior.log10Odds.toFixed(4)}.`) +
      " The dashed line marks the prior.",
  );
  put(
    "interval",
    `At this visibility and prior, varying both mixture weights freely gives a posterior range from ${pct(c.range[0].value)} to ${pct(c.range[1].value)}. This range reflects assumptions, not sampling error.`,
  );
  massGraph(d);
  sensitivity(input, d);
  history.replaceState(null, "", "#" + new URLSearchParams(input));
}
function load(s) {
  bell(s);
  for (const k of ["run", "ppm", ...props]) {
    $(k).value = props.includes(k) ? Math.round(100 * s[k]) : s[k];
    if (k === "run" ? $(k).value !== s[k] : Number($(k).value) / (props.includes(k) ? 100 : 1) !== s[k])
      throw Error("Off grid");
  }
  update();
}
function choose(id) {
  $("run").value = id;
  $("ppm").value = Math.round(run().tau * 1e6);
  update();
}
for (const r of runs) {
  $("run").add(new Option(r.label, r.id));
  const row = $("catalog").insertRow();
  row.dataset.id = r.id;
  const btn = document.createElement("button");
  btn.textContent = r.label;
  row.insertCell().append(btn);
  btn.onclick = () => {
    choose(r.id);
    $("run").focus();
    $("work").scrollIntoView();
  };
  const d = reference(r);
  for (const v of [d.n, d.wins, fmt(d.idealTail), fmt(d.referenceTail), d.reported, d.crossingPpm])
    row.insertCell().textContent = v;
}
$("run").onchange = () => choose($("run").value);
for (const k of ["ppm", ...props]) $(k).oninput = update;
$("ref").onclick = () => choose(run().id);
$("fair").onclick = () => {
  $("ppm").value = 0;
  update();
};
$("same").onclick = () => {
  $("simLocal").value = $("baseLocal").value;
  update();
};
$("different").onclick = () => {
  $("simLocal").value = 100;
  $("baseLocal").value = 0;
  update();
};
$("swap").onclick = () => {
  const v = $("simLocal").value;
  $("simLocal").value = $("baseLocal").value;
  $("baseLocal").value = v;
  update();
};
$("reset").onclick = () => {
  put("status", "");
  load(bellDefault);
};
$("copy").onclick = async () => {
  try {
    await navigator.clipboard.writeText(location.href);
    put("copy", "Copied");
    setTimeout(() => put("copy", "Share setup"), 1400);
  } catch {
    put("status", location.href);
  }
};
$("save").onclick = () => {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(
    new Blob([JSON.stringify(doc, null, 2) + "\n"], { type: "application/json" }),
  );
  a.download = "trilemma-" + run().id + ".json";
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 3000);
};
function read() {
  try {
    const s = { ...bellDefault };
    for (const [k, v] of new URLSearchParams(location.hash.slice(1))) {
      if (!Object.hasOwn(s, k) || !v.trim()) throw Error("Invalid key");
      s[k] = k === "run" ? v : Number(v);
    }
    load(s);
  } catch {
    put("status", "Invalid or out-of-range settings. Loaded the first Delft run.");
    load(bellDefault);
  }
}
read();
