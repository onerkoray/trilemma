import test from "node:test";
import assert from "node:assert/strict";
import { runs } from "../public/data/bell-v1.mjs";
import {
  bell,
  bellDefault as def,
  reference,
  likelihoods,
  localCap,
  quantumRate,
  tail,
} from "../public/engine/bell.mjs";
import { handleApi } from "../worker/api.mjs";
const near = (a, b, eps = 2e-12) => assert.ok(Math.abs(a - b) < eps, `${a} versus ${b}`);
test("Six distinct runs, correct source totals, 44 settings without pooled duplicates", () => {
  const totals = runs.map((r) => {
    const { n, wins, blocks } = reference(r);
    return [n, wins, blocks.length];
  });
  assert.deepEqual(totals, [
    [245, 196, 1],
    [300, 237, 2],
    [300, 241, 2],
    [3711, 2899, 2],
    [10000, 7775, 2],
    [10000, 7626, 2],
  ]);
  assert.equal(new Set(runs.map((r) => r.id)).size, 6);
  assert.equal(
    totals.reduce((s, x) => s + x[0], 0),
    24556,
  );
});
test("All response functions and both setting-bias directions attain the stated cap", () => {
  for (const sign of new Set(runs.flatMap((r) => r.blocks.map((b) => b.sign)))) {
    for (const t of [0, 0.00063, 0.02, 0.05])
      for (const a of [0.5 - t, 0.5 + t])
        for (const b of [0.5 - t, 0.5 + t]) {
          const weights = [(1 - a) * (1 - b), (1 - a) * b, a * (1 - b), a * b];
          const strategies = Array.from({ length: 16 }, (_, mask) =>
            weights.reduce((s, w, i) => {
              const alice = (mask >> (i >> 1)) & 1,
                bob = (mask >> (2 + (i % 2))) & 1;
              return s + ((alice === bob) === (sign[i] === "+") ? w : 0);
            }, 0),
          );
          near(Math.max(...strategies), localCap(t));
        }
  }
});
test("Fair quantum rate follows cos²(pi/8) with white noise", () => {
  near(quantumRate(1), Math.cos(Math.PI / 8) ** 2);
  near(quantumRate(0.8), 0.8 * Math.cos(Math.PI / 8) ** 2 + 0.1);
});
test("Exact tail on all small samples against bit-string enumeration", () => {
  for (let n = 1; n <= 9; n++)
    for (const p of [0, 0.15, 0.5, 0.75, 0.998, 1]) {
      const hist = new Float64Array(n + 1);
      for (let x = 0; x < 2 ** n; x++) {
        const k = x.toString(2).split("1").length - 1;
        hist[k] += p ** k * (1 - p) ** (n - k);
      }
      for (let w = 0; w <= n; w++)
        near(
          tail(n, w, p),
          hist.slice(w).reduce((a, b) => a + b),
        );
    }
});
test("Memory-dependent local win probabilities respect the bound", () => {
  let q = [1];
  for (let i = 0; i < 60; i++) {
    const next = Array(i + 2).fill(0);
    q.forEach((v, k) => {
      const p = (k + 2 * i) % 3 === 0 ? 0.58 : 0.75;
      next[k] += v * (1 - p);
      next[k + 1] += v * p;
    });
    q = next;
    for (let k = 0; k < q.length; k++)
      assert.ok(q.slice(k).reduce((a, b) => a + b) <= tail(i + 1, k, 0.75) + 1e-13);
  }
});
test("Reference tail values round to the six published comparators", () => {
  for (const r of runs) {
    const d = reference(r);
    const tol = [0.0005, 0.0005, 0.00005, 5e-10, 5e-14, 5e-7][runs.indexOf(r)];
    near(d.referenceTail, +d.reported, tol);
    assert.ok(d.referenceTail >= d.idealTail);
  }
});
test("First five percent crossing in whole ppm, with a left boundary case", () => {
  const cross = runs.map((r) => reference(r).crossingPpm);
  assert.deepEqual(cross, [3301, 0, 11881, 20137, 20990, 5526]);
  for (const r of runs) {
    const d = reference(r);
    assert.ok(tail(d.n, d.wins, localCap(d.crossingPpm / 1e6)) >= 0.05);
    if (d.crossingPpm) assert.ok(tail(d.n, d.wins, localCap((d.crossingPpm - 1) / 1e6)) < 0.05);
  }
});
test("Same likelihoods preserve the prior across the entire corpus", () => {
  for (const r of runs)
    for (const prior of [0.001, 0.5, 0.999])
      for (const p of [0, 0.05, 0.7, 1]) {
        const c = bell({ ...def, run: r.id, prior, simLocal: p, baseLocal: p }).comparison;
        assert.equal(c.log10BF, 0);
        assert.equal(c.posterior.value, prior);
      }
});
test("Bias changes the local tail only, never the hypothetical likelihoods", () => {
  const fixed = { ...def, simLocal: 0.3, baseLocal: 0.9 };
  const a = bell(fixed),
    b = bell({ ...fixed, ppm: 30000 });
  assert.deepEqual(a.comparison, b.comparison);
  assert.ok(a.tail < b.tail);
  assert.equal(b.tail, bell({ ...fixed, visibility: 1, ppm: 30000 }).tail);
});
test("Analytic mixture bounds contain all grid points and endpoints are attained", () => {
  for (const { n, wins } of runs.map(reference)) {
    const vals = [];
    for (const simLocal of [0, 0.1, 0.5, 0.8, 1])
      for (const baseLocal of [0, 0.25, 0.5, 0.99, 1]) {
        const c = likelihoods(n, wins, { ...def, simLocal, baseLocal });
        near(
          c.log10BF,
          -likelihoods(n, wins, { ...def, simLocal: baseLocal, baseLocal: simLocal }).log10BF,
        );
        vals.push(c.posterior.value);
      }
    const { range } = likelihoods(n, wins, def);
    near(Math.min(...vals), range[0].value);
    near(Math.max(...vals), range[1].value);
  }
});
test("Mixtures are across whole runs and agree with direct probability arithmetic", () => {
  const q = quantumRate(0.8),
    L = 0.75 ** 8 * 0.25 ** 2,
    Q = q ** 8 * (1 - q) ** 2;
  const c = likelihoods(10, 8, { ...def, simLocal: 0.2, baseLocal: 0.8 });
  near(10 ** c.log10BF, (0.2 * L + 0.8 * Q) / (0.8 * L + 0.2 * Q));
});
test("The June run can reject a local cap and prefer it over one fixed alternative", () => {
  const a = bell({ ...def, run: runs[5].id, ppm: 630, simLocal: 1 });
  assert.ok(a.tail < 0.003 && a.comparison.log10BF > 3);
  const b = bell({ ...def, run: runs[5].id, ppm: 630, simLocal: 1, visibility: 0.74 });
  assert.ok(b.comparison.log10BF < 0 && b.tail === a.tail);
});
test("Log odds remain usable for near-degenerate comparisons", () => {
  const c = likelihoods(10000, 10000, { ...def, simLocal: 1, visibility: 1 });
  assert.ok(c.log10BF < -300 && Number.isFinite(c.posterior.log10Odds));
});
test("JSON transport checks domains, including missing run and non-integer ppm", async () => {
  for (const bad of [
    null,
    { run: "pooled" },
    { ppm: 1.1 },
    { prior: 0 },
    { visibility: 1.2 },
    { baseLocal: "0" },
    { simLocal: -1 },
    { ppm: 50001 },
  ]) {
    const input = { ...def, ...bad };
    const r = await handleApi(
      new Request("https://test.invalid/api/research", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ model: "bell", input }),
      }),
      {},
    );
    assert.equal(r.status, bad ? 400 : 200);
    if (!bad) assert.deepEqual(await r.json(), { version: "0.7.0", model: "bell", result: bell(def) });
  }
});
