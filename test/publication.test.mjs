import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";

test("project identity and offline navigation stay consistent", () => {
  const read = (name) => readFileSync(name, "utf8");
  assert.equal(read("brand/logo.svg"), read("public/favicon.svg"));
  const pages = readdirSync("public", {recursive: true}).filter(x => x.endsWith(".html"));
  assert.ok(pages.length >= 10);
  for (const name of pages) {
    const page = read(join("public", name));
    for (const marker of ['name="author" content="Koray Öner"', '/favicon.svg', 'Built by',
      'https://korayoner.dev/koray-oner/', 'https://oss.korayoner.dev/', '/report.pdf']) {
      assert.ok(page.includes(marker), name + " is missing " + marker);
    }
    assert.doesNotMatch(page, /<(script|img)[^>]*src=["']https?:/i);
  }
});
