// Tests pin the engine to statements made in the source papers, not just to
// "values are in [0, 1]".
import test from "node:test";
import assert from "node:assert/strict";
import {
  fSim,
  fBase,
  log10X,
  log10HistoryOps,
  log10NIFromCompute,
  BOSTROM_2003,
  classify,
  exactFraction,
  naive2003,
  twoClass,
  patch1LowerBound,
  counts,
  kipping,
  maxDepthForBudget,
  runUncertainty,
  createRng,
} from "../public/engine/index.mjs";

const close = (a, b, tol = 1e-12) => assert.ok(Math.abs(a - b) <= tol, `${a} ≉ ${b}`);

// ── Bostrom 2003 ────────────────────────────────────────────────────────────

test("Bostrom 2003: f_sim = x/(x+1) with x = f_P·f_I·N_I", () => {
  close(fSim({ log10fP: -1, log10fI: -1, log10NI: 2 }), 0.5);
  close(fSim({ log10fP: -2, log10fI: -2, log10NI: 6 }), 100 / 101);
  close(fSim({ log10fP: 0, log10fI: 0, log10NI: 0 }), 0.5);
});

test("log space keeps extreme magnitudes exact", () => {
  // f_base = 1/(1 + 10^40): would round to 0 if computed as 1 − f_sim
  close(fBase({ log10fP: 0, log10fI: 0, log10NI: 40 }), 1e-40, 1e-52);
  close(fSim({ log10fP: -60, log10fI: 0, log10NI: 20 }), 1e-40, 1e-52);
});

test("rejects impossible inputs", () => {
  assert.throws(() => log10X({ log10fP: 0.1, log10fI: 0, log10NI: 3 }));
  assert.throws(() => log10X({ log10fP: -1, log10fI: -1, log10NI: -1 }));
  assert.throws(() => log10X({ log10fP: NaN, log10fI: -1, log10NI: 1 }));
});

// Bostrom (2003) writes: 100 billion humans × 50 years × 30 million s/yr × [10^14, 10^17] ops/s
// ≈ [10^33, 10^36]. The product as written is 1.5·10^34 – 1.5·10^37: the quoted range is
// about one order of magnitude low. The engine does the multiplication; the test pins both.
test("Bostrom 2003 history-ops estimate: product is 1.5e34–1.5e37 (paper quotes 1e33–1e36)", () => {
  const base = { log10Humans: 11, lifespanYears: BOSTROM_2003.lifespanYears };
  const lo = log10HistoryOps({ ...base, log10BrainOps: 14 });
  const hi = log10HistoryOps({ ...base, log10BrainOps: 17 });
  close(lo, Math.log10(1e11 * 50 * 31_557_600 * 1e14), 1e-9);
  assert.equal(Math.floor(lo), 34);
  assert.equal(Math.floor(hi), 37);
  assert.ok(lo - 33 < 1.3 && hi - 36 < 1.3); // within ~1 order of the quoted range
});

test("a 10^42 ops/s computer: one second covers the whole history 10^4.8–10^7.8 times", () => {
  const lo = log10HistoryOps({ log10Humans: 11, lifespanYears: 50, log10BrainOps: 14 });
  const hi = log10HistoryOps({ log10Humans: 11, lifespanYears: 50, log10BrainOps: 17 });
  assert.ok(42 - hi > 4.7 && 42 - lo < 7.9);
  // "less than one millionth of its processing power for one second" holds only for the low brain estimate
  assert.ok(lo - 42 < -6 && hi - 42 > -6);
});

test("N_I from compute scales linearly with budget and inversely with cost", () => {
  const p = {
    log10OpsPerSecond: 42,
    log10Share: -6,
    years: 1e6,
    log10Humans: 11,
    lifespanYears: 50,
    log10BrainOps: 16,
  };
  const a = log10NIFromCompute(p);
  close(log10NIFromCompute({ ...p, log10Share: -5 }) - a, 1, 1e-9);
  close(log10NIFromCompute({ ...p, log10BrainOps: 17 }) - a, -1, 1e-9);
  close(log10NIFromCompute({ ...p, log10Compression: 2 }) - a, 2, 1e-9);
});

// ── Horns ───────────────────────────────────────────────────────────────────

test("a 'great filter' of 10^-5 does not escape horn 3 when N_I = 10^20", () => {
  // The prototype classified this as 'extinction'. It is deep in horn 3.
  const c = classify({ log10fP: -5, log10fI: -1, log10NI: 20 });
  assert.equal(c.horn, "3");
  assert.equal(c.log10x, 14);
});

test("horn attribution follows the larger log deficit", () => {
  assert.equal(classify({ log10fP: -30, log10fI: -2, log10NI: 20 }).horn, "1");
  assert.equal(classify({ log10fP: -2, log10fI: -30, log10NI: 20 }).horn, "2");
  assert.equal(classify({ log10fP: -15, log10fI: -15, log10NI: 20 }).horn, "1+2");
  assert.equal(classify({ log10fP: -1, log10fI: -1, log10NI: 2 }).horn, "unresolved");
});

test("ternary weights sum to 1", () => {
  const rng = createRng("w");
  for (let i = 0; i < 1000; i++) {
    const w = classify({ log10fP: -40 * rng(), log10fI: -40 * rng(), log10NI: 60 * rng() }).weights;
    close(w.h1 + w.h2 + w.h3, 1, 1e-12);
  }
});

// ── Bostrom & Kulczycki 2011 ────────────────────────────────────────────────

test("2011 bug: averaged formula ≈ 1 while the true fraction ≈ 0", () => {
  // One huge civilization that never goes posthuman, one small one that runs 1000 sims.
  const civs = [
    { H: 1e20, posthuman: false, sims: 0 },
    { H: 1e10, posthuman: true, sims: 1000 },
  ];
  const naive = naive2003(civs);
  const exact = exactFraction(civs);
  assert.ok(naive > 0.99, `naive ${naive}`);
  assert.ok(exact < 1e-6, `exact ${exact}`);
});

test("averaged formula is exact when populations are equal", () => {
  const civs = [
    { H: 5, posthuman: false, sims: 0 },
    { H: 5, posthuman: true, sims: 7 },
    { H: 5, posthuman: true, sims: 3 },
  ];
  close(naive2003(civs), exactFraction(civs));
});

test("two-class model matches exact count and the patch-1 bound binds at H_n = K·H_s", () => {
  const q = 0.3,
    N = 1e4,
    ratio = 1e6;
  const civs = [];
  for (let i = 0; i < 10; i++)
    civs.push(i < 3 ? { H: 1, posthuman: true, sims: N } : { H: ratio, posthuman: false, sims: 0 });
  const tc = twoClass({ q, N, ratio });
  close(tc.exact, exactFraction(civs), 1e-12);
  close(tc.naive, naive2003(civs), 1e-12);
  close(patch1LowerBound({ q, N, K: ratio }), tc.exact, 1e-12);
  assert.ok(patch1LowerBound({ q, N, K: 1e6 }) <= twoClass({ q, N, ratio: 10 }).exact);
});

// ── Kipping 2020 ────────────────────────────────────────────────────────────

test("Kipping Eq. 1: N_sim is the geometric sum λ(1 − (pλ)^(G−1))/(1 − pλ)", () => {
  const lambda = 3,
    p = 0.5,
    G = 7;
  const expected = (lambda * (1 - (p * lambda) ** (G - 1))) / (1 - p * lambda);
  close(10 ** counts({ lambda, p, G }).log10Nsim, expected, 1e-9);
});

test("Kipping Eq. 22: P(base | CES) = 1/2 + 1/(2(N_sim+1)), so P(sim) < 1/2 always", () => {
  for (const [lambda, p, G] of [
    [2, 0.1, 3],
    [10, 0.5, 20],
    [1e6, 0.9, 50],
  ]) {
    const k = kipping({ lambda, p, G });
    const N = 10 ** k.log10Nsim;
    close(k.pBase, 0.5 + 1 / (2 * (N + 1)), 1e-12);
    close(k.pSim + k.pBase, 1, 1e-12);
    assert.ok(k.pBase >= 0.5 && k.pSim <= 0.5); // excess is 10^-292 in the last case: below float resolution
  }
});

test("Kipping Eqs. 7–8: P(nulliparous | H_S) → 1 − 1/λ for large G", () => {
  for (const lambda of [2, 5, 100]) {
    const k = kipping({ lambda, p: 0.6, G: 400 });
    close(10 ** (k.log10Nnull - k.log10Total), 1 - 1 / lambda, 1e-9);
  }
});

test("Kipping Eq. 27: P(base | nulliparous) → λ/(2λ − 1) ∈ (1/2, 1]", () => {
  for (const lambda of [1.5, 2, 10, 1e4]) {
    const k = kipping({ lambda, p: 0.8, G: 600 });
    const pBase = 1 - k.pSimGivenNull;
    close(pBase, lambda / (2 * lambda - 1), 1e-9);
    assert.ok(pBase > 0.5 && pBase <= 1);
  }
});

test("Kipping §2.9: once we are parous, P(sim) → 1", () => {
  const k = kipping({ lambda: 10, p: 0.5, G: 40 });
  assert.ok(k.pSimGivenParous > 0.999999);
});

test("nested depth from a compute budget", () => {
  // λ=10, p=1: N_sim(G) = 10 + 100 + … ; a budget of 10^3.1 sims allows G = 4 (1110 sims)
  assert.deepEqual(maxDepthForBudget({ lambda: 10, p: 1, log10Budget: Math.log10(1200) }), {
    G: 4,
    bounded: true,
  });
  // pλ < 1: series converges to λ/(1 − pλ) = 4; a budget of 10 never binds
  assert.equal(maxDepthForBudget({ lambda: 2, p: 0.25, log10Budget: 1 }).bounded, false);
});

// ── Uncertainty & anthropic rules ───────────────────────────────────────────

test("SSA vs SIA on a two-point prior: x ∈ {0-ish, 10^6}", () => {
  // Half the hypotheses have no sims, half have x = 10^6.
  const r = runUncertainty({ log10fP: [0, 0], log10fI: [-200, -200], log10NI: [0, 0] }, { draws: 10 });
  close(r.ssa, 0, 1e-12);
  const big = runUncertainty({ log10fP: [0, 0], log10fI: [0, 0], log10NI: [6, 6] }, { draws: 10 });
  close(big.ssa, 1e6 / (1e6 + 1), 1e-12);
  close(big.sia, 1e6 / (1e6 + 1), 1e-12);
});

test("SIA is dominated by the high-x tail; SSA is not", () => {
  const r = runUncertainty(
    { log10fP: [-30, 0], log10fI: [-30, 0], log10NI: [0, 40] },
    { draws: 20000, seed: "tail" },
  );
  assert.ok(r.sia > 0.999999, `sia ${r.sia}`);
  assert.ok(r.ssa < r.sia);
});

test("uncertainty runs are deterministic per seed and sensitivity signs are right", () => {
  const ranges = { log10fP: [-20, 0], log10fI: [-20, 0], log10NI: [5, 30] };
  const a = runUncertainty(ranges, { draws: 5000, seed: "s" });
  const b = runUncertainty(ranges, { draws: 5000, seed: "s" });
  assert.deepEqual(a, b);
  for (const s of a.sensitivity) assert.ok(s.rho > 0, `${s.key} ${s.rho}`);
  const total = Object.values(a.horns).reduce((x, y) => x + y, 0);
  close(total, 1, 1e-9);
});
