import { writeFileSync } from "node:fs";
import { selection, reversal, copies } from "../public/engine/selection.mjs";
import { neal, nealDefault } from "../public/engine/conditioning.mjs";
for (const [name, model, input, compute] of [
  ["reversal", "selection", reversal, selection],
  ["copies", "selection", copies, selection],
  ["neal", "neal", nealDefault, neal],
]) {
  const result = compute(input);
  writeFileSync(
    new URL("../replication/" + name + ".json", import.meta.url),
    JSON.stringify({ version: "0.3.0", model, input, result }, null, 2) + "\n",
  );
}
