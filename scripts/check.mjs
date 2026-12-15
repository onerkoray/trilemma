// Validate a clean release, without downloading tools or accessing the network.
import { createHash } from "node:crypto";
import { readFileSync, readdirSync } from "node:fs";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
process.chdir(fileURLToPath(new URL("..", import.meta.url)));
const manifest = readFileSync("SHA256SUMS", "utf8").trimEnd().split(/\r?\n/);
for (const line of manifest) {
  const [digest, file] = line.split("  ");
  if (!file || !/^([a-zA-Z0-9_.-]+\/)*[a-zA-Z0-9_.-]+$/.test(file) || file.includes(".."))
    throw Error("Invalid path");
  if (createHash("sha256").update(readFileSync(file)).digest("hex") !== digest)
    throw Error("Modified file " + file);
}
console.log("PASS", manifest.length, "file hashes");
const node = process.execPath,
  python = process.env.PYTHON || "python";
function run(cmd, args, quiet = false) {
  const r = spawnSync(cmd, args, { stdio: ["ignore", quiet ? "ignore" : "inherit", "inherit"] });
  if (r.error) throw r.error;
  if (r.status !== 0) throw Error("Failed " + args.join(" "));
}
run(node, [
  "--test",
  ...readdirSync("test")
    .filter((x) => x.endsWith(".test.mjs"))
    .map((x) => "test/" + x),
]);
run(node, ["scripts/atlas.mjs"]);
run(node, ["scripts/bell.mjs"]);
run(node, ["scripts/limits.mjs"]);
run(node, ["scripts/measure.mjs"]);
for (const file of readdirSync("replication").filter((x) => x.endsWith(".json"))) {
  console.log("Replaying", file);
  run(node, ["scripts/replay.mjs", "replication/" + file], true);
}
if (process.argv.includes("--full")) {
  for (const name of ["reference", "selection", "bell", "limits", "measure", "followup", "diagnostics", "certify"])
    run(python, ["replication/" + name + ".py"]);
}
console.log(
  "PASS",
  process.argv.includes("--full") ? "release and Python checks" : "release checks (Node only)",
);
