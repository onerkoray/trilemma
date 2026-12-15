// Validate a clean release, without downloading tools or accessing the network.
import { createHash } from "node:crypto";
import { readFileSync, readdirSync, statSync } from "node:fs";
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
// Every file in the distribution must be listed, so a new file cannot escape the manifest.
const listed = new Set(manifest.map((l) => l.split("  ")[1]));
const skip = new Set([".git", "node_modules", "__pycache__", ".wrangler", ".vercel"]);
const walk = (dir) =>
  readdirSync(dir).flatMap((name) => {
    if (skip.has(name)) return [];
    const path = dir === "." ? name : `${dir}/${name}`;
    return statSync(path).isDirectory() ? walk(path) : [path];
  });
const unlisted = walk(".").filter((f) => f !== "SHA256SUMS" && !listed.has(f));
if (unlisted.length) throw Error("Not in SHA256SUMS: " + unlisted.slice(0, 10).join(", "));
console.log("PASS", manifest.length, "file hashes, no unlisted file");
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
