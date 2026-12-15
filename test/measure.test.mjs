import test from "node:test";
import assert from "node:assert/strict";
import { measure, measureDefault as base } from "../public/engine/index.mjs";
import { handleApi } from "../worker/api.mjs";
const run = (o = {}) => measure({ ...base, ...o });
const close = (x, y) => assert.ok(Math.abs(x - y) < 3e-12, `${x} != ${y}`);
const rules = ["triangle", "box"];
const keys = ["ordinary", "simulation", "fluctuation"];
test("finite windows agree with direct enumeration of the event array", () => {
  for (const g of [1, 1.01, 2, 9])
    for (const p of [0, 1e-5, 0.3, 1])
      for (const d of [0, 3, 12]) {
        const { curve } = run({ growth: g, decay: p, delay: d, cutoff: 10 });
        for (const { t: T, ...row } of curve)
          for (const rule of rules) {
            const counts = [0, 0, 0];
            for (let t = 0; t <= T; t++)
              for (let a = 0; a <= T; a++) {
                if (rule === "triangle" && t + a > T) continue;
                if (a === 0) counts[0] += g ** t;
                if (a === d) counts[1] += 10 * g ** t;
                counts[2] += 0.01 * g ** t * (1 - p) ** a;
              }
            for (const [i, k] of keys.entries())
              close(row[rule][k], counts[i] / counts.reduce((a, b) => a + b));
          }
      }
});
test("Guth–Vanchurin early-report fraction Z/(Z+1) under geometric growth", () => {
  for (const g of [1, 1.25, 2, 4])
    for (const d of [0, 1, 3, 12]) {
      const z = g ** d,
        r = run({ growth: g, delay: d, logCopies: 0, logRate: null }).limit;
      close(r.triangle.ordinary, z / (1 + z));
      close(r.box.ordinary, 0.5);
    }
});
test("cutoff includes both boundaries and preserves the onset of late reports", () => {
  const { curve } = run({ cutoff: 4096, delay: 2000 });
  assert.ok(curve.length <= 123);
  assert.equal(curve.at(-1).t, 4096);
  for (const rule of rules) {
    assert.equal(curve.find((r) => r.t === 1999)[rule].log_simulation, null);
    assert.ok(Number.isFinite(curve.find((r) => r.t === 2000)[rule].log_simulation));
  }
});
test("default record leader depends on horizon and window", () => {
  const { curve, limit } = run();
  assert.deepEqual(
    [curve.at(-1).triangle, curve.at(-1).box, limit.box].map((x) => x.dominant),
    ["ordinary", "simulation", "fluctuation"],
  );
  close(limit.box.fluctuation, 100 / 111);
  close(limit.triangle.simulation, 0.3125 / (1 + 0.3125 + 0.02 / 1.0001));
});
test("finite growth discount may reverse either majority", () => {
  const a = run().limit,
    b = run({ logCopies: 2, delay: 10, decay: 0.5, logRate: 0 }).limit;
  assert.ok(a.box.fluctuation > 0.5 && a.triangle.fluctuation < 0.5);
  assert.ok(b.box.fluctuation < 0.5 && b.triangle.fluctuation > 0.5);
  for (const delay of [0, 1, 10])
    for (const rule of rules) {
      const logRate = run({ delay }).limit[rule].logRate50;
      close(run({ delay, logRate }).limit[rule].fluctuation, 0.5);
    }
});
test("no growth gives equal limits, even for a non-decaying background", () => {
  for (const decay of [0, 0.0001, 1])
    for (const logRate of [null, -10, 2]) {
      const result = run({ growth: 1, decay, logRate }).limit;
      assert.deepEqual(result.triangle, result.box);
    }
});
test("the zero-rate and infinite-time operations need not commute", () => {
  for (const rule of rules) {
    const tiny = run({ growth: 1, logRate: -99, decay: 0 });
    assert.equal(tiny.limit[rule].fluctuation, 1);
    assert.equal(tiny.limit[rule].logRate50, null);
    assert.ok(tiny.curve.at(-1)[rule].fluctuation < 1e-95);
    assert.equal(run({ growth: 1, logRate: null, decay: 0 }).limit[rule].fluctuation, 0);
  }
});
test("a non-decaying background remains finite relative to launches in a growing triangle", () => {
  const x = run({ decay: 0 }).limit;
  close(x.triangle.fluctuation, 0.02 / (1 + 0.3125 + 0.02));
  assert.equal(x.box.fluctuation, 1);
});
test("only the product of delay and log growth matters for the limiting copy ratio", () => {
  close(
    run({ growth: 4, delay: 3, logRate: null }).limit.triangle.simulation,
    run({ growth: 2, delay: 6, logRate: null }).limit.triangle.simulation,
  );
});
test("coincident records and instant background decay yield a three-way tie", () => {
  const { curve, limit } = run({ logRate: 0, logCopies: 0, delay: 0, decay: 1, cutoff: 0 });
  for (const r of [curve[0], limit]) for (const k of rules) assert.equal(r[k].dominant, "tie");
});
test("extreme underflow retains finite logarithms through JSON", () => {
  const x = run({ growth: 10, delay: 2048, cutoff: 4096, logCopies: -100, logRate: 100, decay: 1e-300 });
  assert.deepEqual(JSON.parse(JSON.stringify(x)), x);
  assert.equal(x.limit.triangle.simulation, 0);
  assert.ok(x.limit.triangle.log_simulation < -2200);
  assert.ok(x.limit.box.log_ordinary < -399);
});
test("strict input contract and bounded integer windows", () => {
  for (const bad of [
    { growth: 0 },
    { growth: Infinity },
    { delay: 2049 },
    { delay: 0.1 },
    { decay: -1 },
    { decay: null },
    { logRate: "" },
    { logCopies: 101 },
    { cutoff: 4097 },
    { cutoff: -1 },
    { cutoff: 1.5 },
    { extra: 0 },
  ]) {
    assert.throws(() => run(bad), RangeError);
  }
  assert.throws(() => measure({}), RangeError);
});
test("research endpoint returns the same trajectory and rejects malformed windows", async () => {
  for (const bad of [false, true]) {
    const response = await handleApi(
      new Request("https://test.invalid/api/research", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ model: "measure", input: bad ? { ...base, delay: -1 } : base }),
      }),
      {},
    );
    assert.equal(response.status, bad ? 400 : 200);
    if (!bad)
      assert.deepEqual(await response.json(), { version: "0.7.0", model: "measure", result: run() });
  }
});
test("a rounded unit share retains the leading logarithmic correction", () => {
  const { box } = run({ logRate: null, logCopies: 40 }).limit;
  assert.equal(box.simulation, 1);
  close(box.log_simulation * 1e40, -1 / Math.LN10);
});
