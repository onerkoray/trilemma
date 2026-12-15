import { ordering, cycles, orderDefault, cycleDefault } from "../engine/ordering.mjs";
import { setupLink } from "../study-views.js";
const $ = (id) => document.getElementById(id);
const pct = (n) =>
  (n > 0 && n < 0.00005 ? "<0.005" : n < 1 && n > 0.99995 ? ">99.995" : (100 * n).toFixed(2)) + "%";
const put = (id, value) => {
  $(id).textContent = value;
};
const get = (id) => Number($(id).value);
let first, second;
function load(o, c) {
  for (const [key, v] of Object.entries(o)) $(key).value = v;
  $("cyclesN").value = c.cycles;
  $("red").max = c.cycles - 1;
  $("red").value = c.red;
  $("p").value = c.p;
}
function update() {
  const o = { mode: $("mode").value, rarity: get("rarity"), logB: get("logB"), logC: get("logC") };
  $("red").max = get("cyclesN") - 1;
  const c = { cycles: get("cyclesN"), red: get("red"), p: get("p") };
  $("cRow").hidden = o.mode === "pair";
  for (const [key, v] of Object.entries({
    r: o.rarity,
    b: o.logB,
    c: o.logC,
    n: c.cycles,
    k: c.red,
    pNow: c.p,
  }))
    put(key, v);
  const d = ordering(o),
    z = cycles(c);
  first = { version: "0.7.0", model: "ordering", input: o, result: d };
  second = { version: "0.7.0", model: "cycles", input: c, result: z };
  put("ssa", pct(d.ssa));
  put("sia", pct(d.sia));
  put("ex", pct(d.selected.full));
  put(
    "message1",
    d.peak
      ? `The curve peaks at ${pct(d.peak.full)} when log₁₀ r ≈ ${d.peak.rarity.toFixed(4)}. The marker shows your selected rate.`
      : "Target share rises with population. The curve decreases from the pooled estimate towards the world-first estimate. The marker shows your selected rate.",
  );
  $("open").href = "/" + setupLink("selection", d.setup);
  const x = (t) => 68 + (t + 16) * 35,
    y = (p) => 190 - 168 * p;
  $("chart").innerHTML = `<title>Full simulated share. Selected rate gives ${pct(d.selected.full)}</title>
 <g fill="#8b919a" font-family="Inter,system-ui,sans-serif" font-size="14">
 ${[0, 0.5, 1].map((v) => `<path stroke="#8b919a55" d="M68 ${y(v)}H628"/><text text-anchor="end" x="60" y="${y(v) + 5}">${100 * v}%</text>`).join("")}
 ${[-16, -12, -8, -4, 0].map((v) => `<text x="${x(v)}" y="213" text-anchor="middle">${v}</text>`).join("")}
 <text x="348" y="239" text-anchor="middle">Log₁₀ match rate</text></g>
 <path d="M${d.curve.map((v) => x(v.rarity) + "," + y(v.full)).join(" L")} V190 H68 Z" fill="#5f76dc" fill-opacity=".14"/>
 <path d="M${d.curve.map((v) => x(v.rarity) + "," + y(v.full)).join(" L")}" stroke="#5f76dc" stroke-width="3.5" fill="none"/>
 <path d="M${x(o.rarity)} 18V190" stroke="#c88626" stroke-dasharray="4 4" stroke-width="2"/>
 <circle cx="${x(o.rarity)}" cy="${y(d.selected.full)}" r="7" fill="#c88626" stroke="white" stroke-width="2"/>`;
  $("bars").innerHTML = [
    ["Red observers", z.matching],
    ["All observers", z.observers],
  ]
    .map(
      ([k, v]) =>
        `<div>${k} · BF ${v.bayesFactor.toFixed(3)} <strong style="float:right">${pct(v.posterior)}</strong></div><div class="meter"><div style="width:${100 * v.posterior}%"></div></div>`,
    )
    .join("");
  const params = new URLSearchParams({ ...o, ...c });
  history.replaceState(null, "", "?" + params + location.hash);
}
function download(doc, csv = false) {
  const content = csv
    ? ["log10_rate,full_share", ...doc.result.curve.map((v) => v.rarity + "," + v.full)].join("\n") + "\n"
    : JSON.stringify(doc, null, 2) + "\n";
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([content], { type: csv ? "text/csv" : "application/json" }));
  a.download = doc.model + (csv ? ".csv" : ".json");
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 5000);
}
$("save").onclick = () => download(first);
$("save2").onclick = () => download(second);
$("csv").onclick = () => download(first, true);
$("reset").onclick = () => {
  load(orderDefault, second.input);
  update();
};
$("reset2").onclick = () => {
  load(first.input, cycleDefault);
  update();
};
$("copy").onclick = async () => {
  try {
    await navigator.clipboard.writeText(location.href);
    put("copy", "Copied");
    setTimeout(() => put("copy", "Share setup"), 1600);
  } catch {
    put("status", location.href);
  }
};
const params = new URLSearchParams(location.search);
function parse(defaults) {
  return Object.fromEntries(
    Object.entries(defaults).map(([k, v]) => {
      if (!params.has(k)) return [k, v];
      const raw = params.get(k);
      if (!raw.trim()) throw Error("Empty");
      return [k, k === "mode" ? raw : Number(raw)];
    }),
  );
}
try {
  const o = parse(orderDefault),
    c = parse(cycleDefault);
  ordering(o);
  cycles(c);
  if (c.cycles > 100 || c.p < 0.01) throw Error("Outside controls");
  load(o, c);
  for (const [k, v] of Object.entries({ ...o, ...c })) {
    if (k !== "mode" && v !== get(k === "cycles" ? "cyclesN" : k)) throw Error("Off grid");
  }
} catch {
  load(orderDefault, cycleDefault);
  put("status", "Invalid research settings. Both examples were reset.");
}
document.querySelectorAll("input,select").forEach((e) => e.addEventListener("input", update));
update();
try {
  const data = await (await fetch("/data/enclosures-v1.json")).json();
  for (const r of data.neal.rows) {
    const row = $("bounds").insertRow();
    row.className = r.status;
    for (const v of [r.volume, r.component, r.printed, r.lower, r.upper, r.status])
      row.insertCell().textContent = v;
  }
} catch {
  put("status", "Could not load the enclosure table. See the JSON download or the paper.");
}
