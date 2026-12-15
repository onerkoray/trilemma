import test from "node:test";
import assert from "node:assert/strict";
import {
  compare,
  defaults as d,
  tree,
  resources,
  cascade,
  classify,
  kipping,
  log10NIFromCompute,
  runUncertainty,
  counts,
} from "../public/engine/index.mjs";
import { branchDefault, costDefault, budgetDefault } from "../public/engine/experiments.mjs";
import { handleApi } from "../worker/api.mjs";
import { MemoryLimiter, MemoryStore } from "../worker/stores.mjs";
import worker from "../worker/index.mjs";
import { sources } from "../public/reading.js";
const close = (x, y, t = 1e-11) => assert.ok(Math.abs(x - y) < t, `${x} vs ${y}`);
const unused = [null, 0, null, null];
const pair = (a, b = unused) => ({ ...d, rows: [a, b, unused, unused] });
const base = [0, 0, null, null];
const call = (body, store = new MemoryStore(), path = "research", limiter) =>
  handleApi(new Request("https://lab.test/api/" + path, { method: "POST", body: JSON.stringify(body) }), {
    store,
    ...(limiter ? { limiter: () => limiter.allow() } : {}),
  });

test("SSA and SIA give exact limiting examples under a common reference class", () => {
  const { ssa, sia } = compare(pair(base, [0, 0, 2, null]));
  close(ssa.sim, 50 / 101);
  close(sia.sim, 100 / 102);
});
test("a large simulation count can be outweighed by prior rarity", () => {
  const { sia } = compare(pair(base, [-30, 0, 20, null]));
  close(sia.sim, 1e-10 / (1 + 1e-10), 1e-22);
});
test("local minds can dominate without full universes", () => {
  const r = compare(pair([0, 0, null, 12]));
  assert.equal(r.ssa.full, 0);
  assert.ok(r.ssa.sim > 0.999999);
});
test("unequal bases change SIA", () =>
  close(compare(pair([0, 3, null, null], [0, 0, 2, null])).sia.full, 100 / 1101));
test("a global gate differs from thinning under SSA", () => {
  const s = { ...pair([0, 0, 2, null]), eligibility: 0.1 };
  const a = compare(s),
    b = compare({ ...s, mode: "gate" });
  close(a.ssa.sim, 10 / 11);
  close(b.ssa.sim, 10 / 101);
  close(a.sia.sim, b.sia.sim);
});
test("no simulated observers are eligible at q=0", () => {
  for (const mode of ["gate", "fraction"]) close(compare({ ...d, mode, eligibility: 0 }).sia.base, 1);
});
test("common prior and population rescaling cancel", () => {
  const r = compare(d);
  const z = compare({
    ...d,
    rows: d.rows.map((row) => row.map((x, i) => (x === null ? null : x + (i ? 7 : -3)))),
  });
  r.curve.forEach((p, i) => close(p.sim, z.curve[i].sim));
});
test("41 curve points and corner bounds obey invariants", () => {
  const r = compare({ ...d, outcome: "miss", trials: 9, mode: "gate", eligibility: 0.25 });
  assert.equal(r.curve.length, 41);
  for (const p of r.curve) {
    close(p.base + p.full + p.local, 1);
    close(
      p.modelWeights.reduce((a, b) => a + b),
      1,
    );
    for (const k of ["sim", "full"]) {
      assert.ok(p[k] >= p[k + "Bounds"][0] - 1e-12 && p[k] <= p[k + "Bounds"][1] + 1e-12);
    }
  }
});
test("corner bounds for two alternatives have a closed form", () => {
  const a = compare({ ...pair(base, [0, 0, 0, null]), width: 1 }).ssa;
  close(a.simBounds[0], 0.5 / 101);
  close(a.simBounds[1], 50 / 101);
});
test("a single implementation is retained across repeated trials", () => {
  const s = { ...d, outcome: "miss", coverage: 0.25, power: 0.5, falseAlarm: 0, trials: 2 };
  close(10 ** compare(s).log10Likelihood[1], 0.75 + 0.25 * 0.25);
});
test("nonidentifying evidence preserves the distribution", () => {
  const r = compare({ ...d, outcome: "hit", coverage: 0, trials: 7 });
  close(r.initial.full, r.active.full);
});
test("perfectly specific signal removes base and local classes", () => {
  close(compare({ ...d, outcome: "hit", falseAlarm: 0 }).active.full, 1);
});
test("impossible evidence is rejected", () => {
  assert.throws(() => compare({ ...d, outcome: "hit", falseAlarm: 0, coverage: 0 }), /zero probability/);
});
test("extreme log likelihoods retain a finite diagnostic", () => {
  const r = compare({ ...d, outcome: "miss", coverage: 1, trials: 10000, power: 0.99 });
  assert.ok(r.active.log10Posterior[1] < -19000);
  assert.ok(Number.isFinite(r.active.log10Posterior[1]));
});
test("exact probability polynomial for a two-child tree", () => {
  const r = tree({ lambda: 2, G: 3, p: 0.5 });
  assert.deepEqual(r.distribution, [
    { n: 2, mass: 0.25 },
    { n: 4, mass: 0.5 },
    { n: 6, mass: 0.25 },
  ]);
  close(r.worldFirst, (0.25 * 2) / 3 + (0.5 * 4) / 5 + (0.25 * 6) / 7);
  close(r.observerFirst, 0.8);
});
test("all small trees match the independent expected-count formula", () => {
  for (let lambda = 1; lambda <= 4; lambda++)
    for (let G = 2; G <= 6; G++)
      for (const p of [0, 0.1, 0.5, 1]) {
        const s = { lambda, p, G },
          r = tree(s);
        close(r.mean, 10 ** counts(s).log10Nsim, 1e-8);
        assert.ok(r.gap >= -1e-12);
        close(
          r.distribution.reduce((a, v) => a + v.mass, 0),
          1,
        );
      }
});
test("Bibeau-Delisle and Brassard Eqs. 4, 7 and 11–14", () => {
  const r = cascade({ civ: 0, ded: 0, capacity: 0, environment: 0, eff: 0, depth: 3 });
  close(r.baseline, 0.5);
  close(r.single, 1 / 3);
  close(r.share, 7 / 15);
  close(r.limit, 0.5);
  assert.ok(r.share < r.limit && r.meetsEq9);
});
test("critical cascade and subcritical branching stay distinct", () => {
  const r = cascade({
    ...costDefault,
    civ: 0,
    ded: 0,
    eff: 0,
    capacity: Math.log10(2),
    environment: 0,
    depth: 5,
  });
  close(r.share, 5 / 6);
  assert.equal(r.limit, null);
  const k = kipping({ lambda: 2, p: 0, G: 400 });
  close(k.bayesFactorNull, 2 / 3);
});
test("Landauer and orthogonalization units", () => {
  const r = resources({ work: 0, erasure: 0, seconds: 0, temperature: 0, energy: 0, heat: 0 });
  close(10 ** r.heatNeed / (1.380649e-23 * Math.LN2), 1);
  close((10 ** r.speedLimit * 6.62607015e-34) / 4, 1);
  assert.ok(r.passes);
});
test("increasing erasure by a decade adds a decade of heat only", () => {
  const r = resources(budgetDefault),
    s = resources({ ...budgetDefault, erasure: 1 });
  close(s.heatNeed - r.heatNeed, 1);
  close(s.speedLimit, r.speedLimit);
});
test("horn-three threshold uses 99, not one hundredth", () => {
  const s = { log10fP: -2, log10fI: 0, log10NI: 2 + Math.log10(99) };
  close(classify(s).log10EscapeGap, 0);
  assert.equal(classify({ ...s, log10NI: 4 }).horn, "3");
  assert.equal(classify({ ...s, log10NI: 3.99 }).horn, "unresolved");
});
test("below one feasible simulation stays below one", () => {
  assert.ok(
    log10NIFromCompute({
      log10OpsPerSecond: 2,
      log10Share: 0,
      years: 1,
      log10Humans: 11,
      lifespanYears: 50,
      log10BrainOps: 14,
    }) < 0,
  );
});
test("the log-uniform SIA first moment is analytical", () => {
  const r = runUncertainty({ log10fP: [0, 0], log10fI: [0, 0], log10NI: [0, 1] }, { draws: 10 });
  close(r.exactSia, 9 / (9 + Math.LN10));
});
test("the log correction survives equal-prior rounding", () => {
  const k = kipping({ lambda: 1e8, p: 1, G: 100 });
  assert.ok(k.log10BaseCorrection < -790);
});
test("new research API matches all browser kernels", async () => {
  for (const [model, input, fn] of [
    ["compare", d, compare],
    ["tree", branchDefault, tree],
    ["cascade", costDefault, cascade],
    ["resources", budgetDefault, resources],
  ]) {
    const r = await call({ model, input });
    assert.equal(r.status, 200);
    assert.deepEqual((await r.json()).result, JSON.parse(JSON.stringify(fn(input))));
  }
});
test("invalid assumptions cannot silently produce a model", async () => {
  for (const body of [
    {},
    { model: "compare", input: { ...d, rows: [] } },
    { model: "tree", input: { lambda: 3, p: 1, G: 30 } },
    { model: "resources", input: {} },
    { model: "__proto__", input: {} },
    { model: "compare", input: { ...d, alpha: null } },
  ]) {
    assert.equal((await call(body)).status, 400);
  }
});
test("numeric null rejected in original API", async () => {
  assert.equal((await call({ log10fP: null, log10fI: 0, log10NI: 2 }, undefined, "evaluate")).status, 400);
});
test("concurrent submissions respect the shared limit", async () => {
  const store = new MemoryStore();
  const limiter = new MemoryLimiter(5);
  const items = await Promise.all(
    Array.from({ length: 12 }, () =>
      call({ log10fP: 0, log10fI: 0, log10NI: 4, stance: "3" }, store, "positions", limiter),
    ),
  );
  assert.equal(items.filter((r) => r.status === 201).length, 5);
  assert.equal(items.filter((r) => r.status === 429).length, 7);
});
test("worker refuses positions without its rate limiting binding", async () => {
  assert.equal(
    (await worker.fetch(new Request("https://lab.test/api/positions", { method: "POST" }), {})).status,
    503,
  );
});
test("worker resolves legacy permalink to classic assets", async () => {
  const r = await worker.fetch(new Request("https://lab.test/p/abcd1234"), {
    ASSETS: { fetch: (q) => new URL(q.url).pathname },
  });
  assert.equal(r, "/classic/");
});
test("reading room references have distinct secure URLs", () => {
  assert.equal(new Set(sources.map((r) => r[4])).size, 17);
  for (const r of sources) assert.equal(new URL(r[4]).protocol, "https:");
});
test("one perfect binary experiment at even odds carries one bit", () => {
  const r = compare({ ...pair([0, 0, 0, null]), coverage: 1, power: 1, falseAlarm: 0 });
  for (const row of r.designs) close(row.informationBits, 1);
});
test("equal test likelihoods have zero information", () => {
  for (const row of compare({ ...d, power: 0.2, falseAlarm: 0.2 }).designs) close(row.informationBits, 0);
});
test("coarse detection can saturate with repetition", () => {
  const x = compare({ ...d, power: 0.8, falseAlarm: 0.1, coverage: 1 }).designs;
  assert.ok(x[0].informationBits > x.at(-1).informationBits);
});
test("oversized inputs fail before model execution", async () => {
  assert.equal((await call({ model: "compare", input: d, extra: "x".repeat(2049) })).status, 400);
});
