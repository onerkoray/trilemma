import { readFileSync, writeFileSync } from "node:fs";
import { limits, limitsDefault, laptop } from "../public/engine/limits.mjs";
import { verify } from "../public/engine/verify.mjs";
const grid = [
  "qubits,support_bits,erasures,log10_layers,seconds,representation,memory_margin,speed_margin,heat_margin,signal_margin,status,dense_max_qubits",
];
for (const qubits of [10, 32, 54, 55, 100, 1000, 1000000])
  for (const supportBits of [0, Math.floor(qubits / 2), qubits])
    for (const erasures of [0, 1, 128])
      for (const logLayers of [0, 6, 12])
        for (const seconds of [1e-9, 1, 1e6]) {
          const r = limits({ ...limitsDefault, qubits, supportBits, erasures, logLayers, seconds });
          for (const row of r.rows) {
            const ms = ["memory", "speed", "heat", "signal"].map((k) => row.margins[k]?.toFixed(8) ?? "");
            grid.push(
              [
                qubits,
                supportBits,
                erasures,
                logLayers,
                seconds,
                row.id,
                ...ms,
                row.status,
                r.denseFrontier.maxQubits,
              ].join(","),
            );
          }
        }
const fixture = { version: "0.6.0", model: "limits", input: limitsDefault, result: limits(limitsDefault) };
for (const [name, value] of [
  ["public/data/limits-v1.csv", grid.join("\n")],
  ["public/data/lloyd-v1.json", laptop()],
  ["replication/limits.json", fixture],
]) {
  const url = new URL("../" + name, import.meta.url);
  if (process.argv.includes("--write"))
    writeFileSync(url, (typeof value === "string" ? value : JSON.stringify(value, null, 2)) + "\n");
  const actual = readFileSync(url, "utf8").trimEnd().replaceAll("\r\n", "\n");
  if (typeof value === "string") {
    if (actual !== value) throw Error("Grid mismatch");
  } else verify(value, JSON.parse(actual));
}
console.log("PASS 567 physical scenarios, 1701 representation checks and Lloyd benchmark");
