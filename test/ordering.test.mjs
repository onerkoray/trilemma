import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { orderDefault, cycleDefault, ordering, cycles, profilePoint } from "../public/engine/ordering.mjs";
import { selectionPoint } from "../public/engine/selection.mjs";
import { neal, nealDefault } from "../public/engine/conditioning.mjs";
import { handleApi } from "../worker/api.mjs";
const near = (a, b, tol = 2e-13) => assert.ok(Math.abs(a - b) < tol, `${a} versus ${b}`);
const cert = JSON.parse(readFileSync(new URL("../public/data/enclosures-v1.json", import.meta.url)));
const inside = (x, [lo, hi]) => assert.ok(Number(lo) < x && x < Number(hi));
test("Published comparison uses certified intervals for the complete fixed table", () => {
  const results = neal(nealDefault).benchmark;
  assert.equal(new Set(cert.neal.rows.map((x) => x.volume + x.component)).size, 8);
  for (const row of cert.neal.rows) {
    const r = results.find((x) => x.volume === Number(row.volume));
    const p = row.component === "p1";
    assert.equal(Number(row.printed), p ? r.publishedP : r.publishedF);
    inside(p ? r.p : r.f, [row.lower, row.upper]);
    const outside = row.component === "f1" && ["1", "10"].includes(row.volume);
    assert.equal(row.status, outside ? "outside" : "inside");
    for (const y of [row.lower, row.upper]) assert.equal(Math.abs(y - row.printed) > 0.0005, outside);
  }
});
test("Peak location and high value land inside independent enclosures", () => {
  const { selected, peak, ssa, sia } = ordering(orderDefault);
  inside(peak.rate, cert.peak.rate);
  inside(peak.full, cert.peak.full);
  inside(selected.full, cert.peak.atMinusSix);
  assert.ok(ssa < 0.01 && sia < 0.01 && selected.full > 0.98);
});
test("Independent log-space selection agrees for every mode, including prior limits", () => {
  for (const mode of ["peak", "ordered", "pair"])
    for (const logB of [0, -2, -6])
      for (const logC of [0, -4, -9])
        for (const rarity of [-16, -12, -8, -6, -4, 0]) {
          const d = ordering({ mode, logB, logC, rarity });
          const other = selectionPoint(d.setup);
          near(d.selected.full, other.existence.full);
          near(d.ssa, other.ssa.full);
          near(d.sia, other.sia.full);
          if (mode !== "peak") {
            assert.equal(d.peak, null);
            assert.ok(d.curve.every(({ full }, i) => !i || full <= d.curve[i - 1].full + 1e-14));
          } else {
            assert.ok(d.curve.every((t) => t.full < d.peak.full + 1e-14));
            assert.ok(d.peak.full > Math.max(d.ssa, d.sia));
          }
        }
});
test("Derivative agrees with central log differences", () => {
  for (let j = -14; j <= 0; j++) {
    const f = (t) =>
      profilePoint([1, 3, 2, 5], [1, 24, 1e4, 1e11], [0.1, 0.9, 0.43, 0.7], 10 ** j * Math.exp(t));
    near(f(0).slope, (f(0.00001).full - f(-0.00001).full) / 0.00002, 3e-10);
  }
});
test("Monotone and complementary targets, with ties and repeated sizes", () => {
  for (let mask = 0; mask < 81; mask++) {
    const t = Array.from({ length: 4 }, (_, j) => 10 ** (Math.floor(mask / 3 ** j) % 3));
    const w = [0.02, 0.5, 4, 1];
    for (const r of [0.000001, 0.001, 0.1, 1, 10]) {
      const u = profilePoint(
        w,
        t,
        t.map((v) => v / 100),
        r,
      );
      const v = profilePoint(
        w,
        t,
        t.map((v) => 1 - v / 100),
        r,
      );
      assert.ok(u.slope <= 0 && u.slope >= -0.25 && v.slope >= 0);
      near(u.slope, -v.slope);
      near(u.full + v.full, 1);
    }
  }
});
test("A common change of exposure units leaves the profile invariant at reciprocal rate", () => {
  const a = profilePoint([2, 1, 5], [1, 20, 60], [0.3, 0.7, 0.2], 0.4);
  const b = profilePoint([2, 1, 5], [1e7, 2e8, 6e8], [0.3, 0.7, 0.2], 4e-8);
  near(a.slope, b.slope);
  near(a.full, b.full);
});
test("Red/blue likelihoods by exhaustive enumeration of independent occupancy", () => {
  for (let n = 2; n <= 9; n++)
    for (let red = 1; red < n; red++)
      for (const p of [0.01, 0.3, 0.5, 1]) {
        let all = 0,
          matching = 0,
          observer = 0;
        for (let mask = 1; mask < 2 ** n; mask++) {
          let r = 0,
            t = 0;
          for (let j = 0; j < n; j++)
            if (mask & (1 << j)) {
              t++;
              if (j < red) r++;
            }
          const mass = p ** t * (1 - p) ** (n - t);
          all += mass;
          matching += r ? mass : 0;
          observer += (mass * r) / t;
        }
        const v = cycles({ cycles: n, red, p });
        near(v.matching.all, all);
        near(v.matching.some, matching);
        near(v.observers.some, observer);
        near(v.observers.bayesFactor, n / red);
        near(v.matching.posterior, all / (all + matching));
      }
});
test("Cycle evidence depends on the selection rule when occupancy saturates", () => {
  near(cycles({ ...cycleDefault, p: 1 }).matching.posterior, 0.5);
  near(cycles(cycleDefault).observers.posterior, 0.8);
  near(cycles({ ...cycleDefault, p: 1e-12 }).matching.posterior, 0.8, 1e-11);
});
test("Both models accept JSON requests and reject out-of-domain settings", async () => {
  for (const [model, input, run, invalid] of [
    ["cycles", cycleDefault, cycles, [{ red: 12 }, { red: 1.1 }, { p: 0 }, { cycles: 3.5 }]],
    ["ordering", orderDefault, ordering, [{ mode: "x" }, { rarity: 1 }, { logB: null }, { logC: -10 }]],
  ]) {
    for (const patch of [null, ...invalid]) {
      const response = await handleApi(
        new Request("https://test.invalid/api/research", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ model, input: { ...input, ...patch } }),
        }),
        {},
      );
      assert.equal(response.status, patch ? 400 : 200);
      if (!patch) assert.deepEqual((await response.json()).result, run(input));
    }
  }
});
