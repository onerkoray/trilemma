import test from "node:test";
import assert from "node:assert/strict";
import { limits, limitsDefault as initial, laptop, hosts, constants } from "../public/engine/limits.mjs";
import { resources } from "../public/engine/experiments.mjs";
import { handleApi } from "../worker/api.mjs";
const run = (patch = {}) => limits({ ...initial, ...patch });
const near = (x, y, e = 1e-11) => assert.ok(Math.abs(x - y) < e, `${x} vs ${y}`);
test("Separate Lloyd photon and rate calculations at printed precision", () => {
  const d = laptop();
  assert.equal(d.photonBits.toPrecision(3), "2.13e+31");
  assert.equal(d.photonK.toPrecision(3), "5.87e+8");
  assert.equal(d.entropy.toPrecision(3), "2.04e+8");
  assert.equal(d.rate.toPrecision(5), "5.4256e+50");
  near(d.rate / 5.4258e50, 1, 0.00005);
  near((d.entropy * d.photonK) / d.joules, 4 / 3);
});
test("Area ratio recovers compactness over distinct weak-field hosts", () => {
  for (const massKg of [1e-15, 1, 1e9, 1e18])
    for (const radiusM of [0.01, 1, 1e10]) {
      const r = run({ massKg, radiusM });
      near(r.capacity.bekenstein - r.capacity.area, Math.log10(r.compactness));
    }
});
test("Unscored fields are suppressed near the gravitational scale", () => {
  for (const [input, regime] of [
    [hosts.horizon, "horizon"],
    [{ massKg: 1e24, radiusM: 1 }, "outside"],
  ]) {
    const d = run(input);
    assert.equal(d.regime, regime);
    assert.equal(d.capacity, null);
    assert.equal(d.denseFrontier, null);
    assert.ok(d.rows.every((r) => !r.margins && r.status === "unscored"));
  }
});
test("Scalar speed and heat budgets reproduce the original physics engine", () => {
  const x = run();
  for (const row of x.rows) {
    const r = resources({
      work: row.demand.transitions,
      erasure: 0,
      temperature: Math.log10(300),
      seconds: 0,
      energy: Math.log10(constants.c ** 2 * 0.01),
      heat: 2,
    });
    near(row.margins.heat, r.heatMargin);
    near(row.margins.speed, r.speedMargin);
  }
});
test("Dense state threshold inverts the forward inequalities", () => {
  for (const seconds of [1e-9, 0.001, 1, 1e12])
    for (const erasures of [0, 1, 128])
      for (const logLayers of [0, 6, 12, 80]) {
        const s = { seconds, erasures, logLayers, supportBits: 0 };
        const n = run(s).denseFrontier.maxQubits;
        if (n > 0) assert.notEqual(run({ ...s, qubits: n }).rows[1].status, "excluded");
        assert.equal(run({ ...s, qubits: n + 1 }).rows[1].status, "excluded");
      }
});
test("One litre and a million layers have a reset-limited dense representation", () => {
  assert.deepEqual(run().denseFrontier, {
    memory: 133,
    speed: 141,
    heat: 54,
    blocked: false,
    maxQubits: 54,
  });
  assert.deepEqual(
    run().rows.map((r) => r.status),
    ["open", "excluded", "open"],
  );
  assert.equal(run({ erasures: 0 }).denseFrontier.maxQubits, 133);
});
test("Zero resets and zero crossings impose no charges", () => {
  for (const r of run({ erasures: 0, rounds: 0 }).rows) {
    assert.equal(r.margins.heat, null);
    assert.equal(r.margins.signal, null);
    assert.equal(r.demand.erased, null);
    assert.equal(r.demand.traversals, null);
  }
});
test("At the light crossing boundary there is no categorical exclusion", () => {
  const d = run({ seconds: (2 * initial.radiusM) / constants.c, rounds: 1, logLayers: 0, erasures: 0 });
  assert.equal(d.rows[0].status, "boundary");
  assert.equal(run({ seconds: 1e-9 }).denseFrontier.blocked, true);
});
test("Changing support only affects the indexed workload", () => {
  const a = run(),
    b = run({ supportBits: 50 });
  assert.deepEqual(a.rows.slice(0, 2), b.rows.slice(0, 2));
  near(b.rows[2].demand.bits - a.rows[2].demand.bits, 20 * Math.log10(2));
});
test("Dense speed and memory margins lose a factor of two per added qubit", () => {
  const x = run().rows[1],
    y = run({ qubits: 101 }).rows[1];
  for (const k of ["memory", "heat", "speed"]) near(x.margins[k] - y.margins[k], Math.log10(2));
});
test("Representations remain finite at one million qubits", () => {
  const a = run({ qubits: 1e6, supportBits: 1e6, logLayers: 200 });
  for (const r of a.rows) assert.ok(Object.values(r.margins).every(Number.isFinite));
  assert.ok(a.rows[1].demand.bits > 300000);
});
test("HTTP and CLI model contract uses bounded SI inputs", async () => {
  for (const patch of [
    null,
    { supportBits: 101 },
    { massKg: -1 },
    { rounds: 3.6 },
    { activeFraction: 2 },
    { qubits: null },
    { logLayers: 201 },
    { erasures: -1 },
    { seconds: 0 },
    { temperatureK: 0 },
    { heatW: "100" },
  ]) {
    const input = { ...initial, ...patch };
    const response = await handleApi(
      new Request("https://test.invalid/api/research", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ model: "limits", input }),
      }),
      {},
    );
    assert.equal(response.status, patch ? 400 : 200);
    if (!patch)
      assert.deepEqual(await response.json(), { version: "0.7.0", model: "limits", result: run() });
  }
});
