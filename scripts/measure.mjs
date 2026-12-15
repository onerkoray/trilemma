import { readFileSync, writeFileSync } from "node:fs";
import { measure, measureDefault } from "../public/engine/measure.mjs";
import { verify } from "../public/engine/verify.mjs";
const labels = ["triangle", "box"],
  keys = ["ordinary", "simulation", "fluctuation"];
const columns = ["finite", "limit"].flatMap((time) =>
  labels.flatMap((rule) => keys.map((k) => [time, rule, k].join("_"))),
);
const grid = [[...Object.keys(measureDefault), ...columns].join(",")];
for (const growth of [1, 1.01, 2, 4])
  for (const logCopies of [0, 1, 2])
    for (const delay of [0, 3, 10])
      for (const logRate of [null, -2, 0])
        for (const decay of [0, 0.0001, 0.5, 1])
          for (const cutoff of [0, 4, 32, 128]) {
            const input = { growth, logCopies, delay, logRate, decay, cutoff };
            const { curve, limit } = measure(input);
            const cells = [curve.at(-1), limit].flatMap((r) =>
              labels.flatMap((rule) => keys.map((k) => r[rule][k].toFixed(10))),
            );
            grid.push([...Object.values(input), ...cells].join(","));
          }
const fixture = {
  version: "0.7.0",
  model: "measure",
  input: measureDefault,
  result: measure(measureDefault),
};
for (const [name, value] of [
  ["public/data/measure-v1.csv", grid.join("\n")],
  ["replication/measure.json", fixture],
]) {
  const url = new URL("../" + name, import.meta.url);
  if (process.argv.includes("--write"))
    writeFileSync(url, (typeof value === "string" ? value : JSON.stringify(value, null, 2)) + "\n");
  const saved = readFileSync(url, "utf8").trimEnd().replaceAll("\r\n", "\n");
  if (typeof value === "string") {
    if (saved !== value) throw Error("Measure grid mismatch");
  } else verify(value, JSON.parse(saved));
}
console.log("PASS", grid.length - 1, "measure scenarios and default trajectory");
