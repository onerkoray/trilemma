import { verify } from "../engine/verify.mjs";
import { limits, limitsDefault, hosts, laptop } from "../engine/limits.mjs";
const $ = (id) => document.getElementById(id),
  put = (k, v) => ($(k).textContent = v);
const fields = {
  massKg: "Total mass · kg",
  radiusM: "Radius · m",
  activeFraction: "Active energy fraction",
  seconds: "Elapsed time · s",
  temperatureK: "Bath · K",
  heatW: "Heat removal · W",
  qubits: "Qubits · n",
  supportBits: "Support log₂ · b",
  logLayers: "Log₁₀ layers",
  erasures: "Bits reset / update",
  rounds: "Serial crossings",
};
const names = { logical: "Logical register", dense: "Dense vector", indexed: "Indexed vector" };
const titles = { memory: "Memory", heat: "Heat", signal: "Signal", speed: "Speed" };
let doc;
function value(x) {
  return x === null ? "—" : Math.abs(x) >= 10000 ? x.toExponential(1) : x.toFixed(2);
}
function render(input) {
  const result = limits(input);
  doc = { version: "0.7.0", model: "limits", input, result };
  $("output").hidden = false;
  for (const k of ["copy", "csv", "json"]) $(k).disabled = false;
  put("status", "");
  const { regime, rows, capacity, compactness } = result;
  put("regime", regime === "weak" ? "Weak-field model" : "Outside model");
  put(
    "description",
    regime === "weak"
      ? "A negative margin excludes this particular workload under the stated assumptions. An open row clears these checks only."
      : regime === "horizon"
        ? "The radius is at or below the Schwarzschild scale. Flat-space resource tests have been withheld."
        : "Compactness exceeds the study cutoff of 0.0001. No physical verdict is issued.",
  );
  $("bars").innerHTML = rows
    .map((r) => {
      if (!r.margins) return "";
      const tracks = Object.entries(r.margins)
        .map(([key, v]) => {
          const w = Math.min(Math.abs(v ?? 0) * 2.5, 50);
          return `<div class="track"><span>${titles[key]}</span><div aria-hidden="true"><i class="${v < 0 ? "negative" : ""}" data-css="width:${w}%;left:${v < 0 ? 50 - w : 50}%"></i></div><span class="${v < 0 ? "bad" : ""}">${value(v)}</span></div>`;
        })
        .join("");
      return `<section class="stripe"><b>${names[r.id]}<span class="${r.status === "excluded" ? "bad" : ""}">${r.status} · ${r.limiting}</span></b>${tracks}</section>`;
    })
    .join("");
  const frontier = result.denseFrontier;
  put(
    "frontier",
    frontier
      ? frontier.blocked
        ? "The signal deadline excludes every dense size."
        : "Dense vector · largest qubit count not excluded is " +
          frontier.maxQubits +
          ". Memory permits " +
          frontier.memory +
          ", speed " +
          frontier.speed +
          (frontier.heat === null ? ". No reset charge." : ", heat " + frontier.heat + ".")
      : "",
  );
  $("scales").innerHTML = Object.entries({
    bekenstein: "Bekenstein · bits",
    area: "Spherical area · bits",
    transitions: "Orthogonal transitions",
    erased: "Unbiased bit resets",
    traversals: "Diameter crossings",
  })
    .map(
      ([k, label]) =>
        `<tr><td>${label}</td><td>${regime === "weak" ? capacity[k].toFixed(4) : "—"}</td></tr>`,
    )
    .join("");
  put(
    "density",
    "Compactness 2GM/(Rc²) = " +
      compactness.toExponential(4) +
      ". The area scale is shown for context only.",
  );
  history.replaceState(null, "", "#" + new URLSearchParams(input));
}
function set(data) {
  for (const k of Object.keys(fields)) $(k).value = data[k];
  $("preset").value =
    Object.keys(hosts).find((id) => Object.keys(fields).every((k) => hosts[id][k] === data[k])) || "custom";
  render(data);
}
function change() {
  $("preset").value = "custom";
  try {
    const v = {};
    for (const k of Object.keys(fields)) {
      if (!$(k).value.trim()) throw Error("Enter a value for " + fields[k]);
      v[k] = Number($(k).value);
    }
    render(v);
  } catch (e) {
    doc = null;
    $("output").hidden = true;
    put("status", e.message + ". Keep support bits at or below the qubit count.");
    for (const k of ["copy", "csv", "json"]) $(k).disabled = true;
  }
}
for (const [i, [k, label]] of Object.entries(fields).entries()) {
  const el = document.createElement("label");
  el.textContent = label;
  const control = document.createElement("input");
  control.id = k;
  control.type = "number";
  control.step = "any";
  control.required = true;
  control.oninput = change;
  el.append(control);
  $(i < 6 ? "host" : "job").append(el);
}
$("preset").onchange = () => set(hosts[$("preset").value]);
$("reset").onclick = () => set(limitsDefault);
$("copy").onclick = async () => {
  try {
    await navigator.clipboard.writeText(location.href);
    put("status", "Link copied.");
  } catch {
    put("status", location.href);
  }
};
$("import").onclick = () => $("file").click();
$("file").onchange = async (e) => {
  const file = e.target.files[0];
  e.target.value = "";
  if (!file) return;
  try {
    if (file.size > 65536) throw Error("Too large");
    const data = JSON.parse(await file.text());
    if (data.model !== "limits" || !["0.6.0", "0.7.0"].includes(data.version) || !data.result)
      throw Error("Incorrect experiment");
    const s = Object.fromEntries(Object.keys(fields).map((k) => [k, data.input[k]]));
    verify(limits(s), data.result);
    set(s);
    put("status", "Verified the stored results locally.");
  } catch {
    put("status", "Import stopped. Select a valid 0.6.0 or 0.7.0 limits export with matching results.");
  }
};
function download(csv) {
  if (!doc) return;
  const text = csv
    ? [
        "architecture,status,log10_bits,log10_transitions,log10_resets,log10_traversals,memory_margin,speed_margin,heat_margin,signal_margin",
        ...doc.result.rows.map((r) =>
          [
            r.id,
            r.status,
            ...Object.values(r.demand),
            ...["memory", "speed", "heat", "signal"].map((k) => r.margins?.[k] ?? null),
          ].join(","),
        ),
      ].join("\n")
    : JSON.stringify(doc, null, 2);
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([text + "\n"], { type: csv ? "text/csv" : "application/json" }));
  a.download = csv ? "limits.csv" : "limits.json";
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 2000);
}
$("json").onclick = () => download(false);
$("csv").onclick = () => download(true);
const ideal = laptop();
  // Lloyd, preprint p. 2. Keep the printed energy instead of squaring rounded c.
  $("printed-rate").textContent = ((2 * 8.9874e16) / (Math.PI * 1.0545e-34)).toExponential(7);
$("lloyd").innerHTML = [
  ["Transitions / s", "5.4258e50", ideal.rate],
  ["Temperature · K", "5.87e8", ideal.photonK],
  ["Entropy · J/K", "2.04e8", ideal.entropy],
  ["Information · bits", "2.13e31", ideal.photonBits],
]
  .map(([s, p, v]) => `<tr><td>${s}</td><td>${p}</td><td>${v.toExponential(6)}</td></tr>`)
  .join("");
function read() {
  try {
    const s = { ...limitsDefault };
    for (const [k, v] of new URLSearchParams(location.hash.slice(1))) {
      if (!Object.hasOwn(fields, k) || !v.trim()) throw Error();
      s[k] = Number(v);
    }
    limits(s);
    set(s);
  } catch {
    set(limitsDefault);
    put("status", "Invalid setup. The one-litre example was restored.");
  }
}
read();
