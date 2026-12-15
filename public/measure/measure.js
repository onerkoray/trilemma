import { measure, measureDefault as base } from "../engine/measure.mjs";
import { verify } from "../engine/verify.mjs";
const $ = (id) => document.getElementById(id);
const presets = {
  baseline: [
    base,
    "In the opening example, recent cohorts account for most records in the triangle. After tick 5 the box favours simulated records for a time, but the background accumulates slowly over thousands of ticks. Compare the finite rows with the two limits.",
  ],
  reverse: [
    { ...base, logCopies: 2, delay: 10, decay: 0.5, logRate: 0 },
    "The triangle discounts delayed copies so strongly that fluctuations take a majority there alone. Switch back to the opening example to see the opposite direction in the limit.",
  ],
  delayOnly: [
    { ...base, logCopies: 0, delay: 3, logRate: null, decay: 0 },
    "Read the ordinary and simulated columns as early and late reports from equally frequent outcomes. In the triangle limit the early fraction is 8/9. Guth and Vanchurin’s delay example motivates this test. The frequency of outcomes at launch remains equal.",
  ],
  immortal: [
    { ...base, decay: 0, cutoff: 4096 },
    "With no decay, even a small positive rate eventually gives fluctuations all the mass in the box limit. Growth keeps their relative weight finite in the triangle.",
  ],
  steady: [
    { ...base, growth: 1 },
    "When the cohort size stays constant, the two shares agree in the limit for every fixed delay. Large finite differences may persist when decay is slow.",
  ],
  custom: [
    null,
    "Compare one column across the two windows at a fixed tick, then compare their limiting values. The graph samples integer ticks and connects them for readability.",
  ],
};
const keys = Object.keys(base),
  records = ["ordinary", "simulation", "fluctuation"],
  rules = ["triangle", "box"];
let doc;
function fmt(r, k) {
  const x = r[k];
  if (!x && r["log_" + k] !== null) return "10^" + (2 + r["log_" + k]).toFixed(1) + "%";
  if (x > 0 && x < 0.0001) return (100 * x).toExponential(1) + "%";
  return x > 0.99995 && records.some((a) => a !== k && r["log_" + a] !== null)
    ? ">99.99%"
    : (100 * x).toFixed(2) + "%";
}
function draw() {
  if (!doc) return;
  const a = doc.result.curve,
    k = $("target").value,
    T = doc.input.cutoff;
  const W = $("chart").clientWidth < 435 ? 328 : 610,
    H = W === 328 ? 195 : 230;
  const x = (t) => (T ? 45 + ((W - 65) * t) / T : W / 2),
    y = (v) => 15 + (H - 50) * (1 - v);
  let svg = `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${k} share by tick. Solid triangle and dashed box. Final values in the table." font-size="12">`;
  for (const pct of [0, 25, 50, 75, 100]) {
    const h = y(pct / 100);
    svg += `<path d="M45 ${h}H${W - 20}" stroke="var(--border)"/><text text-anchor="end" x="38" y="${h + 4}">${pct}%</text>`;
  }
  for (const t of new Set([0, Math.round(T / 2), T]))
    svg += `<text text-anchor="middle" x="${x(t)}" y="${H - 12}">${t === Math.round(T / 2) ? "T = " : ""}${t}</text>`;
  for (const rule of rules) {
    const tri = rule === "triangle",
      color = tri ? "var(--accent)" : "var(--warn)";
    svg += `<polyline fill="none" stroke="${color}" stroke-width="${tri ? 3 : 2.5}" stroke-dasharray="${tri ? "none" : "7 5"}" points="${a.map((r) => x(r.t) + "," + y(r[rule][k])).join(" ")}"/>`;
    svg += `<circle cx="${x(T)}" cy="${y(a.at(-1)[rule][k])}" r="${tri ? 5 : 3}" fill="${color}"/>`;
  }
  $("chart").innerHTML = svg + "</svg>";
}
function refresh(s) {
  const result = measure(s),
    end = result.curve.at(-1),
    limit = result.limit;
  doc = { version: "0.7.0", model: "measure", input: s, result };
  $("status").textContent = "";
  $("results").hidden = false;
  for (const id of ["json", "csv", "copy"]) $(id).disabled = false;
  const preset =
    Object.keys(presets).find((name) => keys.every((k) => presets[name][0]?.[k] === s[k])) || "custom";
  $("preset").value = preset;
  $("guide").textContent = presets[preset][1];
  $("values").innerHTML = [
    [s.cutoff, end],
    ["∞", limit],
  ]
    .flatMap(([label, obj]) =>
      rules.map(
        (k) =>
          `<tr><th scope="row">${k === "box" ? "Box" : "Triangle"} · ${label}</th>${records.map((name) => `<td class="${obj[k].dominant === name ? "lead" : ""}">${fmt(obj[k], name)}</td>`).join("")}</tr>`,
      ),
    )
    .join("");
  function describe(r) {
    const name = (k) => (k === "simulation" ? "simulated" : k);
    if (r.triangle.dominant === r.box.dominant)
      return r.box.dominant === "tie"
        ? "both windows have a tie for first place"
        : name(r.box.dominant) + " records lead in both windows";
    const clause = (k) =>
      (r[k].dominant === "tie" ? "there is a tie" : name(r[k].dominant) + " records lead") + " in the " + k;
    return clause("triangle") + " and " + clause("box");
  }
  $("summary").textContent =
    "At T = " + s.cutoff + ", " + describe(end) + ". In the limit, " + describe(limit) + ".";
  $("threshold").textContent =
    rules
      .map(
        (k, i) =>
          (i ? "Box" : "Triangle") +
          " in the limit — " +
          (limit[k].logRate50 === null
            ? "any positive rate"
            : "log₁₀ λ > " + Number(limit[k].logRate50.toPrecision(7))) +
          ".",
      )
      .join(" ") + " Thresholds are rounded. A disabled channel has zero share.";
  draw();
}
function set(s) {
  measure(s);
  for (const k of keys) $(k).value = s[k] ?? "";
  refresh(s);
}
function reset() {
  set(base);
}
$("reset").onclick = reset;
$("preset").onchange = (e) => set(presets[e.target.value][0]);
$("target").onchange = draw;
new ResizeObserver(draw).observe($("chart"));
$("settings").oninput = () => {
  try {
    const s = {};
    for (const k of keys) {
      const el = $(k);
      if (!el.validity.valid || (!el.value && k !== "logRate"))
        throw Error(
          k +
            " must be within " +
            el.min +
            " to " +
            el.max +
            (el.step === "any" ? "." : " in whole ticks."),
        );
      s[k] = el.value === "" ? null : el.valueAsNumber;
    }
    refresh(s);
  } catch (e) {
    doc = null;
    $("status").textContent = e.message;
    $("results").hidden = true;
    $("guide").textContent = "";
    $("preset").value = "custom";
    for (const k of ["json", "csv", "copy"]) $(k).disabled = true;
  }
};
$("copy").onclick = async () => {
  const link = location.href.split("#")[0] + "#" + new URLSearchParams(doc.input);
  try {
    await navigator.clipboard.writeText(link);
    $("status").textContent = "Setup link copied.";
  } catch {
    $("status").textContent = link;
  }
};
$("import").onclick = () => $("file").click();
$("file").onchange = async (e) => {
  const file = e.target.files[0];
  e.target.value = "";
  if (!file) return;
  try {
    if (file.size > 256000) throw Error();
    const data = JSON.parse(await file.text());
    if (data.version !== "0.7.0" || data.model !== "measure" || !data.result) throw Error();
    verify(measure(data.input), data.result);
    set(data.input);
    $("status").textContent = "Verified the stored results locally.";
  } catch {
    $("status").textContent = "Import stopped. Check the model, version and stored results.";
  }
};
function download(csv) {
  if (!doc) return;
  const a = document.createElement("a");
  const content = csv
    ? [
        [...keys, "window", "tick", ...records, ...records.map((k) => "log10_" + k), "dominant"].join(","),
        ...[...doc.result.curve, { ...doc.result.limit, t: "limit" }].flatMap((r) =>
          rules.map((k) =>
            [
              ...keys.map((name) => doc.input[name]),
              k,
              r.t,
              ...records.map((j) => r[k][j]),
              ...records.map((j) => r[k]["log_" + j]),
              r[k].dominant,
            ].join(","),
          ),
        ),
      ].join("\n")
    : JSON.stringify(doc, null, 2);
  a.href = URL.createObjectURL(new Blob([content + "\n"], { type: csv ? "text/csv" : "application/json" }));
  a.download = csv ? "measure.csv" : "measure.json";
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 2000);
}
$("json").onclick = () => download(false);
$("csv").onclick = () => download(true);
function read() {
  try {
    const s = { ...base },
      seen = new Set();
    for (const [k, v] of new URLSearchParams(location.hash.slice(1))) {
      if (!Object.hasOwn(s, k) || seen.has(k) || !v.trim()) throw Error();
      seen.add(k);
      s[k] = k === "logRate" && v === "null" ? null : Number(v);
    }
    set(s);
  } catch {
    reset();
    $("status").textContent = "Invalid setup. Restored the opening example.";
  }
}
window.addEventListener("hashchange", read);
read();
