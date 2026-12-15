// Alternative sampling rules for one finite set of worlds. See methods.html#selection.
import { log10SumExp as sum } from "./num.mjs";
import { num, prepare } from "./worlds.mjs";

const log = Math.log10;
export const selectionDefault = {
  rows: [
    [0, 0, null, null],
    [-3, 0, 9, null],
    [-2, 0, null, 5],
    [null, 0, null, null],
  ],
  eligibility: 1,
  mode: "fraction",
  rarity: -5,
  fullBias: 0,
  localBias: 0,
};

export const reversal = {
  ...selectionDefault,
  rarity: -6,
  rows: [
    [0, 0, null, null],
    [-2, 0, 6, null],
    [-4, 0, null, 12],
    [null, 0, null, null],
  ],
};
export const copies = {
  ...selectionDefault,
  rarity: -3,
  rows: [
    [0, 5, 5, 5],
    [null, 0, null, null],
    [null, 0, null, null],
    [null, 0, null, null],
  ],
};

export function logOccurrence(z) {
  // log10 P(N>0) for N ~ Poisson(10^z).
  if (z < -16) return z;
  if (z > 2) return 0;
  return log(-Math.expm1(-(10 ** z)));
}

function components(s) {
  num(s.rarity, -200, 0);
  num(s.fullBias, -30, 0);
  num(s.localBias, -30, 0);
  const { groups } = prepare({
    rows: s.rows,
    eligibility: s.eligibility,
    mode: s.mode,
    alpha: 0,
    width: 0,
    outcome: "none",
    trials: 1,
    power: 1,
    falseAlarm: 0,
    coverage: 0,
  });
  const out = [];
  for (const [index, group] of groups.entries()) {
    for (const { w, total, counts } of group) {
      if (w === -Infinity) continue;
      const classes = [counts[0], counts[1] + s.fullBias, counts[2] + s.localBias];
      const intensity = sum(classes);
      out.push({ index, w, total, intensity, classes, shares: classes.map((v) => v - intensity) });
    }
  }
  return out;
}
const linear = (v) => 10 ** Math.min(v, 0);
const encode = (v) => (v === -Infinity ? null : v);
function weights(rows, rule, r) {
  const score = rows.map(
    (x) =>
      x.w +
      (rule === "ssa"
        ? x.intensity - x.total
        : rule === "sia"
          ? x.intensity
          : logOccurrence(r + x.intensity)),
  );
  const scale = sum(score);
  return score.map((x) => x - scale);
}
function tally(rows, w) {
  const logs = [0, 1, 2].map((k) => sum(rows.map((x, i) => w[i] + x.shares[k])));
  const any = sum(logs.slice(1));
  const models = [0, 1, 2, 3].map((k) => sum(rows.map((x, i) => (x.index === k ? w[i] : -Infinity))));
  return {
    base: linear(logs[0]),
    full: linear(logs[1]),
    local: linear(logs[2]),
    sim: linear(any),
    log10Class: [...logs, any].map(encode),
    models: models.map(linear),
    log10Models: models.map(encode),
  };
}
function rules(rows, r) {
  const out = {};
  for (const key of ["ssa", "sia", "existence"]) out[key] = tally(rows, weights(rows, key, r));
  return out;
}
export function selectionPoint(s) {
  return rules(components(s), s.rarity);
}

// Conditional on existence, allow a selector to prefer or avoid target matches.
// Endpoints are attainable by choosing a target whenever possible or only when forced.
function bounds(rows, r, full) {
  const norm = sum(rows.map((v) => v.w + logOccurrence(v.intensity + r)));
  const events = rows.map((v) => {
    const target = full ? v.classes[1] : sum(v.classes.slice(1));
    const others = full ? sum([v.classes[0], v.classes[2]]) : v.classes[0];
    const possible = v.w + logOccurrence(r + target);
    return [possible - 10 ** (r + others) / Math.LN10, possible];
  });
  return [0, 1].map((i) => linear(sum(events.map((t) => t[i])) - norm));
}
export function selection(s) {
  const rows = components(s);
  const result = rules(rows, s.rarity);
  const prior = sum(rows.map((x) => x.w));
  const a = weights(rows, "ssa", s.rarity),
    b = weights(rows, "sia", s.rarity),
    c = weights(rows, "existence", s.rarity);
  const branches = rows.map((v, i) => {
    const share = linear(v.shares[1]),
      start = linear(a[i]),
      end = linear(b[i]),
      exists = linear(c[i]);
    return {
      world: "ABCD"[v.index],
      prior: linear(v.w - prior),
      log10Matches: v.intensity + s.rarity,
      occurrence: linear(logOccurrence(s.rarity + v.intensity)),
      fullShare: share,
      ssa: start,
      sia: end,
      existence: exists,
      deltaSia: 100 * (end - start) * share,
      deltaExistence: 100 * (exists - start) * share,
    };
  });
  const start = Math.max(
    -200,
    Math.min(-12, s.rarity, Math.floor(-Math.max(...rows.map((v) => v.intensity))) - 2),
  );
  const curve = Array.from({ length: 81 }, (_, i) => {
    const rarity = (start * (80 - i)) / 80;
    const point = tally(rows, weights(rows, "existence", rarity));
    const [fullMin, fullMax] = bounds(rows, rarity, true);
    return { rarity, full: point.full, sim: point.sim, fullMin, fullMax };
  });
  return {
    ...result,
    branches,
    curve,
    copyBounds: { full: bounds(rows, s.rarity, true), sim: bounds(rows, s.rarity, false) },
  };
}
