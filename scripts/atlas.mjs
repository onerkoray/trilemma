import { createHash } from "node:crypto";
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { axes, atlasDefault, range13, atCell, ruleKeys } from "../public/engine/atlas.mjs";
import { selectionPoint } from "../public/engine/selection.mjs";
const dest = new URL("../public/data/", import.meta.url);
const key = ["prior", "base", "full", "local", "rarity", "fullBias"];
const rows = [[...key, ...ruleKeys.flatMap((r) => [r + "_full", r + "_sim"])].join(",")];
const summary = {};
for (const t of ["full", "sim"]) summary[t] = { crossings: 0, maxGap: 0 };
for (const base of axes.base)
  for (const local of axes.local)
    for (const rarity of axes.rarity)
      for (const fullBias of axes.fullBias)
        for (const i of range13)
          for (const full of range13) {
            const s = { ...atlasDefault, base, local, rarity, fullBias };
            const r = selectionPoint(atCell(s, -i, full));
            const data = ruleKeys.flatMap((k) => [r[k].full, r[k].sim]);
            rows.push(
              [-i, base, full, local, rarity, fullBias, ...data.map((x) => x.toPrecision(13))].join(","),
            );
            for (const target in summary) {
              const vals = ruleKeys.map((k) => r[k][target]);
              const hi = Math.max(...vals),
                lo = Math.min(...vals);
              if (lo < 0.5 - 1e-12 && hi > 0.5 + 1e-12) summary[target].crossings++;
              summary[target].maxGap = Math.max(summary[target].maxGap, hi - lo);
            }
          }
const csv = rows.join("\n") + "\n";
const digest = createHash("sha256").update(csv).digest("hex");
const manifest = { version: 1, synthetic: true, rows: rows.length - 1, sha256: digest, axes, summary };
const outputs = { "selection-v1.csv": csv, "selection-v1.json": JSON.stringify(manifest, null, 2) + "\n" };
if (process.argv.includes("--write")) {
  mkdirSync(dest, { recursive: true });
  for (const [file, content] of Object.entries(outputs)) writeFileSync(new URL(file, dest), content);
} else {
  const saved = readFileSync(new URL("selection-v1.csv", dest), "utf8");
  const meta = JSON.parse(readFileSync(new URL("selection-v1.json", dest)));
  if (createHash("sha256").update(saved).digest("hex") !== meta.sha256) throw Error("CSV digest");
  const stored = saved.trimEnd().split("\n");
  if (stored.length !== rows.length || stored[0] !== rows[0]) throw Error("Atlas schema");
  for (let i = 1; i < rows.length; i++) {
    const a = stored[i].split(","),
      b = rows[i].split(",");
    if (
      a.length !== 12 ||
      a.some((v, j) => (j < 6 ? v !== b[j] : !v || !Number.isFinite(+v) || Math.abs(+v - b[j]) > 1e-11))
    )
      throw Error("Mismatch " + i);
  }
}
console.log(JSON.stringify(manifest));
