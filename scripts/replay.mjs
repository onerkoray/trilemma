import { verify } from "../public/engine/verify.mjs";
// Recompute a browser export locally. Never execute code from an input file.
import { readFile } from "node:fs/promises";
import {
  compare,
  tree,
  cascade,
  resources,
  selection,
  atlas,
  neal,
  ordering,
  cycles,
  bell,
  limits,
  measure,
} from "../public/engine/index.mjs";
const engines = new Map(
  Object.entries({
    compare,
    tree,
    cascade,
    resources,
    selection,
    atlas,
    neal,
    ordering,
    cycles,
    bell,
    limits,
    measure,
  }),
);
const file = process.argv[2];
if (!file) throw Error("Usage: node scripts/replay.mjs PATH_TO_EXPORT.json");
const doc = JSON.parse(await readFile(file, "utf8"));
if (
  (doc.model === "measure" && doc.version !== "0.7.0") ||
  !["0.2.0", "0.3.0", "0.4.0", "0.5.0", "0.6.0", "0.7.0"].includes(doc.version) ||
  !engines.has(doc.model)
)
  throw Error("Unsupported experiment or version");
const result = engines.get(doc.model)(doc.input);
if (Object.hasOwn(doc, "result")) {
  verify(result, doc.result);
  console.error("PASS numerical replay");
}
console.log(JSON.stringify({ version: doc.version, model: doc.model, input: doc.input, result }, null, 2));
