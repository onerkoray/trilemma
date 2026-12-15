// Log10 prior weights and absolute observer masses. null is structural zero.
import { log10SumExp as sum } from "./num.mjs";

const zero = -Infinity;
const log = Math.log10;
export function num(x, a, b) {
  if (!Number.isFinite(x) || x < a || x > b) throw new RangeError(`Expected a number in [${a}, ${b}]`);
  return x;
}
const unit = (x) => num(x, 0, 1);
const encode = (x) => (x === zero ? null : x);
const mass = (x) => (x === null ? zero : num(x, -200, 200));

export const defaults = {
  rows: [
    [0, 0, null, null],
    [-1, 0, 4, null],
    [-0.5, 0, null, 2],
    [-2, 0, 3, 4],
  ],
  alpha: 0,
  width: 0.3,
  eligibility: 1,
  mode: "fraction",
  outcome: "none",
  coverage: 0.1,
  power: 0.8,
  falseAlarm: 0.01,
  trials: 1,
};

// An implementation is drawn once. Trials are independent conditional on that choice.
export function likelihood({ outcome, coverage, power, falseAlarm, trials }) {
  unit(coverage);
  unit(power);
  unit(falseAlarm);
  if (!Number.isInteger(trials)) throw new RangeError("Trials must be integral");
  num(trials, 1, 10000);
  if (!["none", "hit", "miss"].includes(outcome)) throw new RangeError("Invalid outcome");
  const observation = (r) => {
    const lnMiss = trials * Math.log1p(-r);
    if (outcome === "none") return 0;
    return outcome === "hit" ? log(-Math.expm1(lnMiss)) : lnMiss / Math.LN10;
  };
  const b = observation(falseAlarm);
  const f = outcome === "none" ? 0 : sum([log(coverage) + observation(power), log(1 - coverage) + b]);
  return [b, f, b];
}

export function prepare(s) {
  if (!Array.isArray(s?.rows) || s.rows.length !== 4) throw new RangeError("Four rows required");
  num(s.alpha, 0, 1);
  num(s.width, 0, 4);
  const q = unit(s.eligibility);
  if (!["fraction", "gate"].includes(s.mode)) throw new RangeError("Invalid eligibility rule");
  const evidence = likelihood(s);
  const groups = s.rows.map((row) => {
    if (!Array.isArray(row) || row.length !== 4) throw new RangeError("Expected four cells");
    const [w, b, f, l] = row.map(mass);
    if (b === zero) throw new RangeError("Each row needs a base observer mass");
    const branch = (prob, scale) => {
      const counts = [b, f + log(scale), l + log(scale)];
      return { w: w + log(prob), total: sum(counts), counts };
    };
    return s.mode === "gate" ? [branch(1 - q, 0), branch(q, 1)] : [branch(1, q)];
  });
  if (s.rows.every((row) => row[0] === null)) throw new RangeError("Enable at least one world");
  return { groups, evidence };
}

function evaluate({ groups, evidence }, alpha, width) {
  const cells = groups.map((branches) =>
    evidence.map((like, k) => sum(branches.map((v) => v.w + (alpha - 1) * v.total + v.counts[k] + like))),
  );
  const kinds = [0, 1, 2].map((i) => sum(cells.map((row) => row[i])));
  const z = sum(kinds);
  if (z === zero) throw new RangeError("Every active model gives this outcome zero probability");
  const prob = (x) => 10 ** Math.min(0, x - z);
  const sim = sum(kinds.slice(1));
  // Linear-fractional functions of positive weights attain their extrema at vertices.
  const envelope = (full) => {
    const events = cells.map((r) => sum(r.slice(1, full ? 2 : 3)));
    const others = cells.map((r) => (full ? sum([r[0], r[2]]) : r[0]));
    const rates = Array.from({ length: 16 }, (_, mask) => {
      const weighted = (arr) => sum(arr.map((v, i) => v + ((mask >> i) & 1 ? width : -width)));
      const a = weighted(events),
        b = weighted(others);
      return 10 ** Math.min(0, a - sum([a, b]));
    });
    return [Math.min(...rates), Math.max(...rates)];
  };
  return {
    alpha,
    base: prob(kinds[0]),
    full: prob(kinds[1]),
    local: prob(kinds[2]),
    sim: prob(sim),
    log10Posterior: [...kinds, sim].map((x) => encode(Math.min(0, x - z))),
    modelWeights: cells.map((row) => prob(sum(row))),
    simBounds: envelope(false),
    fullBounds: envelope(true),
  };
}

// Information in the binary observation "at least one hit" before seeing data.
// Base and local have the same conditional law, so the full indicator is sufficient.
function design(s, full, trials) {
  const [logB, logF] = likelihood({ ...s, trials, outcome: "hit" });
  const pB = Math.min(1, 10 ** logB),
    pF = Math.min(1, 10 ** logF);
  const hit = Math.min(1, (1 - full) * pB + full * pF);
  const h = (x) => (x <= 0 || x >= 1 ? 0 : -(x * Math.log(x) + (1 - x) * Math.log1p(-x)) / Math.LN2);
  const bits = h(hit) - ((1 - full) * h(pB) + full * h(pF));
  return { trials, hit, informationBits: Math.max(0, Math.min(1, bits)) };
}

export function compare(s) {
  const model = prepare(s);
  const curve = Array.from({ length: 41 }, (_, i) => evaluate(model, i / 40, s.width));
  const norm = sum(s.rows.map((r) => mass(r[0])));
  const active = evaluate(model, s.alpha, s.width);
  const prior = s.rows.map((r) => 10 ** (mass(r[0]) - norm));
  const initial = evaluate({ ...model, evidence: [0, 0, 0] }, s.alpha, 0);
  return {
    prior,
    designs: [...new Set([1, 5, 25, 100, 1000, s.trials])]
      .sort((a, b) => a - b)
      .map((m) => design(s, initial.full, m)),
    active,
    ssa: curve[0],
    sia: curve.at(-1),
    curve,
    initial,
    log10Likelihood: model.evidence.map(encode),
  };
}
