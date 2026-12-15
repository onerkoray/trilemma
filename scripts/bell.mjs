// Derive stable CSV files and the replay fixture from the aggregate data module.
import { readFileSync, writeFileSync } from "node:fs";
import { runs, sources } from "../public/data/bell-v1.mjs";
import { bell, bellDefault, reference } from "../public/engine/bell.mjs";
import { verify } from "../public/engine/verify.mjs";
const cells = ["run,doi,location,state,input,trials,equal,winning_parity,wins"];
const table = [
  "run,trials,wins,reference_ppm,ideal_tail,reference_tail,reported,crossing_ppm,log10_local_over_q80",
];
for (const r of runs) {
  const d = reference(r);
  for (const b of d.blocks)
    for (const c of b.cells)
      cells.push(
        [
          r.id,
          sources[r.source].doi,
          r.where,
          b.state === "+" ? "plus" : "minus",
          "s" + c.input,
          c.trials,
          c.equal,
          c.require,
          c.wins,
        ].join(","),
      );
  table.push(
    [
      r.id,
      d.n,
      d.wins,
      d.ppm,
      d.idealTail.toPrecision(10),
      d.referenceTail.toPrecision(10),
      r.reported,
      d.crossingPpm,
      bell({ ...bellDefault, run: r.id }).comparison.localVsQuantumLog10.toPrecision(10),
    ].join(","),
  );
}
const doc = { version: "0.5.0", model: "bell", input: bellDefault, result: bell(bellDefault) };
for (const [file, body] of [
  ["public/data/bell-cells-v1.csv", cells.join("\n")],
  ["public/data/bell-runs-v1.csv", table.join("\n")],
  ["replication/bell.json", JSON.stringify(doc, null, 2)],
]) {
  const path = new URL("../" + file, import.meta.url);
  if (process.argv.includes("--write")) writeFileSync(path, body + "\n");
  const text = readFileSync(path, "utf8").trimEnd().replaceAll("\r\n", "\n");
  if (file.endsWith(".json")) verify(doc, JSON.parse(text));
  else if (text !== body) throw Error("Artifact drift in " + file);
}
console.log("PASS regenerated parity counts, run summaries and Bell replay fixture");
