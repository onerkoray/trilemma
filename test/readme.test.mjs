// Figures quoted in README.md are recomputed here, so the README cannot drift from the
// engines and data. The home page needs no such test: its figures are drawn by the
// engines in the browser (public/home.js), and test/meta.test.mjs ties the sharing
// card's text to the same engine.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { compare } from "../public/engine/index.mjs";

const readme = readFileSync("README.md", "utf8");
const csv = (path) => {
  const [head, ...rows] = readFileSync(path, "utf8").trim().split(/\r?\n/);
  const keys = head.split(",");
  return rows.map((r) => Object.fromEntries(r.split(",").map((v, i) => [keys[i], v])));
};
const thousands = (n) => n.toLocaleString("en-US");

test("README: the Rare giant flips from negligible to dominant between priors 10^-30 and 10^-10", () => {
  assert.match(readme, /holds 10²⁰ simulated observers/);
  assert.match(readme, /negligible when that world's prior weight is 10⁻³⁰ and dominant at 10⁻¹⁰/);
  const base = JSON.parse(readFileSync("replication/rare-giant.json", "utf8")).input;
  assert.equal(base.rows[1][2], 20);
  const at = (log10Prior) => {
    const input = structuredClone(base);
    input.rows[1][0] = log10Prior;
    return compare(input).sia.sim;
  };
  assert.ok(at(-30) < 1e-9, `share at 10^-30 is ${at(-30)}`);
  assert.ok(at(-10) > 1 - 1e-9, `share at 10^-10 is ${at(-10)}`);
});

test("README: six Bell-test runs with 24,556 trials", () => {
  const runs = csv("public/data/bell-runs-v1.csv");
  const trials = runs.reduce((s, r) => s + Number(r.trials), 0);
  assert.equal(runs.length, 6);
  assert.match(readme, new RegExp(`Six published Bell-test runs \\(Delft and Munich, ${thousands(trials)} trials\\)`));
});

test("README: the selection atlas has 22,815 synthetic scenarios", () => {
  const n = csv("public/data/selection-v1.csv").length;
  assert.match(readme, new RegExp(`${thousands(n)} synthetic scenarios`));
});
