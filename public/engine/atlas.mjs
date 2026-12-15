import { selectionPoint } from "./selection.mjs";
import { num } from "./worlds.mjs";
export const atlasDefault = {
  base: 0,
  local: null,
  rarity: -6,
  fullBias: 0,
  target: "full",
  threshold: 0.5,
};
export const axes = {
  base: [0, 3, 6],
  local: [null, 3, 9],
  rarity: [-15, -9, -6, -3, 0],
  fullBias: [0, -2, -6],
};
export const range13 = Array.from({ length: 13 }, (_, i) => i);
function check(s) {
  for (const [key, values] of Object.entries(axes)) {
    if (!values.includes(s[key])) throw new RangeError("Invalid atlas axis " + key);
  }
  if (!["sim", "full"].includes(s.target)) throw new RangeError("Unknown target");
  num(s.threshold, 0.01, 0.99);
}
export function atCell(s, prior, full) {
  check(s);
  if (!range13.includes(-prior) || !range13.includes(full))
    throw new RangeError("Invalid atlas coordinates");
  const empty = [null, 0, null, null];
  return {
    rows: [[0, 0, null, null], [prior, s.base, full, s.local], empty, empty],
    eligibility: 1,
    mode: "fraction",
    rarity: s.rarity,
    fullBias: s.fullBias,
    localBias: 0,
  };
}
export const ruleKeys = ["ssa", "sia", "existence"];
export function atlas(s) {
  check(s);
  const cells = [];
  for (const full of range13.slice().reverse()) {
    for (const i of range13.slice().reverse()) {
      const point = selectionPoint(atCell(s, -i, full));
      const [ssa, sia, existence] = ruleKeys.map((k) => point[k][s.target]);
      // Use a small absolute tolerance to keep mathematical ties out of either side.
      const hi = Math.max(ssa, sia, existence),
        lo = Math.min(ssa, sia, existence);
      cells.push({
        prior: -i,
        full,
        ssa,
        sia,
        existence,
        gap: hi - lo,
        crosses: lo < s.threshold - 1e-12 && hi > s.threshold + 1e-12,
      });
    }
  }
  const widest = cells.reduce((a, b) => (a.gap >= b.gap ? a : b));
  return { cells, widest, crossings: cells.filter((v) => v.crosses).length };
}
