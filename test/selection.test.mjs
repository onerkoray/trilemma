import test from "node:test";
import assert from "node:assert/strict";
import {
  compare,
  defaults,
  selection,
  selectionDefault as s,
  neal,
  nealDefault as n,
  atlas,
  atlasDefault as a,
  atCell,
} from "../public/engine/index.mjs";
import { logOccurrence, selectionPoint } from "../public/engine/selection.mjs";
import { verify } from "../public/engine/verify.mjs";
import { handleApi } from "../worker/api.mjs";
import { readFileSync } from "node:fs";
const approx = (x, y, e = 1e-11) => assert.ok(Math.abs(x - y) < e, `${x} versus ${y}`);

test("Poisson log occurrence retains both extremes", () => {
  approx(logOccurrence(-600), -600);
  approx(logOccurrence(0), Math.log10(1 - Math.exp(-1)));
  assert.equal(logOccurrence(250), 0);
});
test("equal event intensities reproduce both original transfer endpoints", () => {
  for (const mode of ["gate", "fraction"]) {
    const inputs = { ...s, mode, eligibility: 0.36 };
    const original = compare({ ...defaults, ...inputs });
    const matched = selection(inputs);
    for (const k of ["ssa", "sia"])
      for (const t of ["base", "local", "sim", "full"]) approx(original[k][t], matched[k][t]);
  }
});
test("rare events approach pooled observer weighting", () => {
  const r = selection({ ...s, rarity: -100, fullBias: -4, localBias: -2 });
  for (const k of ["base", "full", "local"]) approx(r.existence[k], r.sia[k]);
});
test("saturation recovers priors when all branches have many matches", () => {
  const r = selection({ ...s, rarity: 0, rows: s.rows.map((row) => [row[0], 8, row[2], row[3]]) });
  r.branches.forEach((v) => approx(v.prior, v.existence));
});
test("gating and dilution yield the same SIA and different existence answers", () => {
  const a = selection({ ...s, eligibility: 0.1 });
  const b = selection({ ...s, eligibility: 0.1, mode: "gate" });
  approx(a.sia.full, b.sia.full);
  assert.ok(Math.abs(a.existence.full - b.existence.full) > 0.01);
});
test("branch contributions exactly allocate full-share differences", () => {
  for (const mode of ["gate", "fraction"])
    for (const q of [0, 0.1, 0.8, 1]) {
      const r = selection({ ...s, eligibility: q, mode, fullBias: -2 });
      for (const [k, key] of [
        ["sia", "deltaSia"],
        ["existence", "deltaExistence"],
      ])
        approx(
          r.branches.reduce((x, b) => x + b[key], 0),
          100 * (r[k].full - r.ssa.full),
        );
      for (const k of ["ssa", "sia", "existence"]) {
        approx(
          r[k].models.reduce((x, y) => x + y),
          1,
        );
        approx(r[k].local + r[k].full, r[k].sim);
      }
    }
});
test("a single mixed model needs a copy rule to recover any class probability", () => {
  const r = selection({
    ...s,
    rows: s.rows.map((row, i) => (i === 0 ? [0, 0, 1, 1] : [null, 0, null, null])),
  });
  approx(r.existence.models[0], 1);
  approx(r.existence.full, 10 / 21);
  approx(r.existence.sim, 20 / 21);
});
test("memory rate and unit changes compensate in every posterior", () => {
  const b = selection({
    ...s,
    rarity: s.rarity - 5,
    rows: s.rows.map((row) => row.map((x, i) => (i && x !== null ? x + 5 : x))),
  });
  for (const k of ["ssa", "sia", "existence"]) approx(b[k].full, selection(s)[k].full);
});
test("invalid match settings rejected", () => {
  for (const input of [
    { rarity: 2 },
    { mode: null },
    { rows: [[]] },
    { localBias: NaN },
    { fullBias: "3" },
    { eligibility: -1 },
  ])
    assert.throws(() => selection({ ...s, ...input }), RangeError);
});
test("Neal no-interference analytical identity", () => {
  const { prior, selected } = neal({ ...n, volume: 0 });
  approx(prior, selected.f);
  approx(selected.p, 0.1 * Math.exp(1.5 * (n.sigmaPart * Math.LN10) ** 2));
});
test("matched factors obey the Gaussian tilt identity over the grid", () => {
  for (const r of neal(n).curve) approx(r.p / r.f, Math.exp((n.sigmaPart * Math.LN10) ** 2));
});
test("interference grid decreases monotonically at benchmark parameters", () => {
  const r = neal(n).curve;
  assert.ok(r.slice(1).every((v, i) => v.f < r[i].f && v.p < r[i].p));
});
test("retain the two discrepancies at published precision", () => {
  const rows = neal(n).benchmark;
  assert.ok(rows.every((v) => v.withinP));
  assert.deepEqual(
    rows.map((v) => v.withinF),
    [true, true, false, false],
  );
  approx(rows[2].f, 0.09352150822, 1e-10);
  approx(rows[3].f, 0.09005463174, 1e-10);
});
test("zero component variance fixes both factor means", () => {
  for (const v of neal({ ...n, sigmaPart: 0 }).curve) {
    approx(v.p, 0.1);
    approx(v.f, 0.1);
  }
});
test("invalid factor spread rejected", () =>
  assert.throws(() => neal({ ...n, sigmaF: 0.25, sigmaPart: 0.4 }), RangeError));
test("all atlas cells recover the same three probabilities in selection", () => {
  for (const scenario of [a, { ...a, local: 3, base: 6, fullBias: -6, target: "sim" }]) {
    const r = atlas(scenario);
    assert.equal(r.cells.length, 169);
    for (const x of r.cells) {
      const v = selectionPoint(atCell(scenario, x.prior, x.full));
      for (const k of ["ssa", "sia", "existence"]) approx(v[k][scenario.target], x[k]);
    }
  }
});
test("threshold changes markers without moving model estimates", () => {
  const before = atlas(a),
    after = atlas({ ...a, threshold: 0.99 });
  assert.notEqual(before.crossings, after.crossings);
  assert.deepEqual(
    before.cells.map((v) => v.gap),
    after.cells.map((v) => v.gap),
  );
});
test("invalid atlas controls fail closed", () => {
  assert.throws(() => atlas({ ...a, target: "data" }));
  assert.throws(() => atCell(a, 0, 13));
  assert.throws(() => atlas({ ...a, base: 2 }));
});
test("replay catches edited results and treats the resolution delta separately", () => {
  verify({ resolutionDelta: 1e-16 }, { resolutionDelta: 0 });
  assert.throws(() => verify({ resolutionDelta: 1e-10 }, { resolutionDelta: 0 }));
  assert.throws(() => verify({ p: 1e-16 }, { p: 0 }));
  assert.throws(() => verify({ p: 1 }, { q: 1 }));
});
test("three new kernels round trip through the research endpoint", async () => {
  for (const [model, input, fn] of [
    ["selection", s, selection],
    ["atlas", a, atlas],
    ["neal", n, neal],
  ]) {
    const res = await handleApi(
      new Request("https://test.invalid/api/research", {
        method: "POST",
        body: JSON.stringify({ model, input }),
      }),
      {},
    );
    assert.equal(res.status, 200);
    const doc = await res.json();
    assert.equal(doc.version, "0.7.0");
    verify(doc.result, fn(input));
  }
});
test("archived fixtures remain replayable", () => {
  const doc = JSON.parse(readFileSync(new URL("../replication/rare-giant.json", import.meta.url)));
  verify(doc.result, compare(doc.input));
});

import { reversal, copies } from "../public/engine/selection.mjs";
test("existence plus uniform matching need not lie between SSA and SIA", () => {
  const r = selection(reversal);
  assert.ok(r.ssa.full < 0.01 && r.sia.full < 0.0001 && r.existence.full > 0.98);
  approx(r.existence.full, 0.984272340481244);
});
test("abundant duplicate matches leave location unidentified without a selection assumption", () => {
  const r = selection(copies);
  approx(r.existence.full, 1 / 3);
  assert.ok(r.copyBounds.full[0] < 1e-80);
  approx(r.copyBounds.full[1], 1);
});
test("sharp bounds agree with independent two-Poisson event arithmetic", () => {
  const r = selection({
    ...copies,
    rarity: 0,
    rows: copies.rows.map((row, i) => (i === 0 ? [0, 0, 0, null] : row)),
  });
  approx(r.copyBounds.full[0], ((1 - Math.exp(-1)) * Math.exp(-1)) / (1 - Math.exp(-2)));
  approx(r.copyBounds.full[1], (1 - Math.exp(-1)) / (1 - Math.exp(-2)));
});
test("uniform matching is always inside the copy envelope", () => {
  for (const mode of ["fraction", "gate"])
    for (const eligibility of [0, 0.2, 0.9, 1]) {
      const r = selection({ ...reversal, mode, eligibility });
      for (const x of r.curve) assert.ok(x.full >= x.fullMin - 1e-12 && x.full <= x.fullMax + 1e-12);
      for (const key of ["sim", "full"]) {
        const [a, b] = r.copyBounds[key];
        assert.ok(a - 1e-12 <= r.existence[key] && r.existence[key] <= b + 1e-12);
      }
    }
});
