// Fixed exposures from Research Note 01. Match rates are identical across classes.
import { num } from "./worlds.mjs";
import { reversal } from "./selection.mjs";

export const orderDefault = { mode: "peak", logB: -2, logC: -4, rarity: -6 };
const T = [1, 1000001, 1000000000001];

function elasticity(t) {
  if (t > 700) return 0;
  return t / Math.expm1(t);
}
function mean(w, s) {
  return w.reduce((a, v, i) => a + v * s[i], 0) / w.reduce((a, v) => a + v, 0);
}

// D = dX/d ln r. Pairwise form avoids subtracting two raw moments.
export function profilePoint(w, t, s, rate) {
  const g = t.map((v) => -Math.expm1(-rate * v));
  const e = t.map((v) => elasticity(rate * v));
  const u = w.map((v, i) => v * g[i]);
  const z = u.reduce((a, b) => a + b, 0);
  let slope = 0;
  for (let i = 1; i < u.length; i++)
    for (let j = 0; j < i; j++) slope += (u[i] * u[j] * (s[i] - s[j]) * (e[i] - e[j])) / (z * z);
  return { full: mean(u, s), slope };
}

export function ordering({ logB, logC, rarity, mode }) {
  num(logB, -6, 0);
  num(logC, -9, 0);
  num(rarity, -16, 0);
  if (!["peak", "ordered", "pair"].includes(mode)) throw new RangeError("Unknown profile");
  const w = [1, 10 ** logB, mode === "pair" ? 0 : 10 ** logC];
  const s = [0, 1 - 1 / T[1], mode === "ordered" ? 1 - 1 / T[2] : 0];
  const setup = {
    ...reversal,
    rarity,
    rows: [
      [0, 0, null, null],
      [logB, 0, 6, null],
      [mode === "pair" ? null : logC, 0, mode === "ordered" ? 12 : null, mode === "ordered" ? null : 12],
      [null, 0, null, null],
    ],
  };
  const point = (x) => profilePoint(w, T, s, 10 ** x);
  let peak = null;
  if (mode === "peak") {
    // The derivative has a unique sign change on this bracket throughout the input box.
    const at = (r) => profilePoint(w, T, s, r);
    let lo = 1e-10,
      hi = 1e-4;
    if (!(at(lo).slope > 0 && at(hi).slope < 0)) throw Error("Peak outside bracket");
    for (let i = 0; i < 64; i++) {
      const m = (lo + hi) / 2;
      if (at(m).slope > 0) lo = m;
      else hi = m;
    }
    const x = (lo + hi) / 2;
    peak = { rate: x, rarity: Math.log10(x), full: at(x).full };
  }
  return {
    ssa: mean(w, s),
    sia: mean(
      w.map((a, i) => a * T[i]),
      s,
    ),
    selected: point(rarity),
    peak,
    setup,
    curve: Array.from({ length: 321 }, (_, i) => {
      const x = i / 20 - 16;
      return { rarity: x, full: point(x).full };
    }),
  };
}

// Srednicki & Hartle, arXiv:0906.0042, Section V, equations 5.5 and 5.8.
// Direct evaluation of both joint likelihoods, with independent cycle occupancies.
export const cycleDefault = { cycles: 12, red: 3, p: 0.4 };
export function cycles({ cycles: n, red: k, p }) {
  num(n, 2, 1000);
  num(k, 1, n - 1);
  num(p, 1e-12, 1);
  if (!Number.isInteger(n) || !Number.isInteger(k)) throw new RangeError("Use whole cycles");
  const occupied = (m) => -Math.expm1(m * Math.log1p(-p));
  const all = occupied(n);
  const compare = (some) => ({ all, some, bayesFactor: all / some, posterior: all / (all + some) });
  return { matching: compare(occupied(k)), observers: compare(all * (k / n)) };
}
