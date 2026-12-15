import { measure, measureDefault } from "./engine/measure.mjs";
import { ordering, orderDefault } from "./engine/ordering.mjs";
import { bell, bellDefault } from "./engine/bell.mjs";

const pct = (x) => (x * 100).toFixed(2) + "%";
const el = (tag, cls, text) => {
  const n = document.createElement(tag);
  if (cls) n.className = cls;
  if (text !== undefined) n.textContent = text;
  return n;
};
function bar(label, value, segments) {
  const row = el("div", "bar");
  row.append(el("span", "", label), el("span", "value", value));
  const track = el("span", "track");
  track.setAttribute("aria-hidden", "true");
  for (const [cls, from, to] of segments) {
    const seg = el("i", cls);
    seg.style.width = ((to - from) * 100).toFixed(3) + "%";
    if (from > 0) seg.style.marginLeft = (from * 100).toFixed(3) + "%";
    track.append(seg);
  }
  row.append(track);
  return row;
}
const fig = (name) => document.querySelector(`[data-figure="${name}"]`);

// Part I. Limiting shares in the two windows.
const m = measure(measureDefault).limit;
const names = { ordinary: "Ordinary", simulation: "Simulated", fluctuation: "Fluctuation" };
for (const [label, r] of [
  ["Snapshot through time T", m.triangle],
  ["Equal follow-up by age", m.box],
]) {
  fig("window").append(
    bar(label, `${names[r.dominant]} ${pct(r[r.dominant])}`, [
      ["s-ord", 0, r.ordinary],
      ["s-sim", 0, r.simulation],
      ["s-fl", 0, r.fluctuation],
    ]),
  );
}

// Part II. Three rules on the same three worlds.
const o = ordering(orderDefault);
for (const [label, x] of [
  ["Select a world first (SSA)", o.ssa],
  ["Pool all observers (SIA)", o.sia],
  ["A match exists, select one", o.selected.full],
]) {
  fig("selection").append(bar(label, pct(x), [["s-sim", 0, x]]));
}

// Part III. Delft I under identical and differing predictions.
const b = bell(bellDefault);
const [lo, hi] = b.comparison.range.map((v) => v.value);
fig("evidence").append(
  bar("Same predictions in both worlds", pct(b.comparison.posterior.value), [
    ["s-sim", 0, b.comparison.posterior.value],
  ]),
  bar("Different predictions", `${pct(lo)} to ${pct(hi)}`, [["s-sim range", lo, hi]]),
);
fig("evidence-note").textContent =
  `Posterior probability of the simulated world from even prior odds. ` +
  `Delft run I: ${b.reference.wins} wins in ${b.reference.n.toLocaleString("en")} trials.`;
