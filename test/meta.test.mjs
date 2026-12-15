import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync, statSync } from "node:fs";
import { join } from "node:path";
import { measure, measureDefault } from "../public/engine/measure.mjs";

const pages = (dir) =>
  readdirSync(dir).flatMap((n) => {
    const p = join(dir, n);
    return statSync(p).isDirectory() ? pages(p) : p.endsWith(".html") ? [p] : [];
  });
const decode = (s) => s.replace(/&quot;/g, '"').replace(/&#x27;|&#39;/g, "'").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&amp;/g, "&");
const meta = (html, attr, key) => {
  const m = html.match(new RegExp(`<meta\\s+${attr}="${key}"\\s+content="([^"]*)"`));
  return m && decode(m[1]);
};

test("every page carries sharing metadata that repeats its own title, description and address", () => {
  for (const file of pages("public").filter((p) => !p.endsWith("404.html"))) {
    const html = readFileSync(file, "utf8");
    const title = decode(html.match(/<title>([^<]*)<\/title>/)[1].trim());
    const description = decode(html.match(/<meta\s+name="description"\s+content="([^"]*)"/)[1].trim());
    const canonical = html.match(/<link rel="canonical" href="([^"]*)"/)[1];
    assert.equal(meta(html, "property", "og:title"), title, file);
    assert.equal(meta(html, "property", "og:description"), description, file);
    assert.equal(meta(html, "property", "og:url"), canonical, file);
    assert.equal(meta(html, "property", "og:image"), "https://trilemma.korayoner.dev/social.png", file);
    assert.equal(meta(html, "name", "twitter:card"), "summary_large_image", file);
    assert.doesNotMatch(html, /\sstyle="/, `${file} has an inline style attribute, which the CSP blocks`);
    assert.doesNotMatch(html, /<style[\s>]/, `${file} has an inline style element, which the CSP blocks`);
    assert.doesNotMatch(html, /<script>(?!<\/script>)/, `${file} has an inline script, which the CSP blocks`);
  }
});

test("the sharing image's alt text quotes the engine's limiting shares", () => {
  const { triangle, box } = measure(measureDefault).limit;
  const alt = meta(readFileSync("public/index.html", "utf8"), "property", "og:image:alt");
  assert.match(alt, new RegExp(`${(triangle.ordinary * 100).toFixed(2)}%`));
  assert.match(alt, new RegExp(`${(box.fluctuation * 100).toFixed(2)}%`));
  const png = readFileSync("public/social.png");
  assert.equal(png.readUInt32BE(16), 1200);
  assert.equal(png.readUInt32BE(20), 630);
});

test("the production headers carry a strict content security policy", () => {
  const cfg = JSON.parse(readFileSync("vercel.json", "utf8"));
  const headers = Object.fromEntries(cfg.headers.find((h) => h.source === "/(.*)").headers.map((h) => [h.key, h.value]));
  const csp = headers["Content-Security-Policy"];
  for (const d of ["default-src 'self'", "script-src 'self'", "style-src 'self'", "object-src 'none'", "frame-ancestors 'none'"])
    assert.ok(csp.includes(d), d);
  assert.doesNotMatch(csp, /unsafe-inline|unsafe-eval|https?:/);
});

test("every page uses one top bar, styled by header.css loaded last", () => {
  const shells = new Set();
  for (const file of pages("public")) {
    const html = readFileSync(file, "utf8");
    const header = html.match(/<header[^>]*>[\s\S]*?<\/header>/)[0];
    shells.add(header.replace(/ aria-current="page"/g, "").replace('<button id="copy">Share setup</button>', ""));
    const sheets = [...html.split("</head>")[0].matchAll(/<link rel="stylesheet" href="([^"]+)"/g)].map((m) => m[1]);
    assert.equal(sheets.at(-1), "/header.css", file);
    assert.match(html, /<script src="\/theme\.js"><\/script>/, file);
  }
  assert.equal(shells.size, 1, [...shells].join("\n\n"));
});

test("Cloudflare's _headers file repeats the Vercel security headers", () => {
  const cfg = JSON.parse(readFileSync("vercel.json", "utf8"));
  const want = cfg.headers.find((h) => h.source === "/(.*)").headers.map((h) => `  ${h.key}: ${h.value}`);
  const got = readFileSync("public/_headers", "utf8").split("\n").filter((l) => l.startsWith("  "));
  assert.deepEqual(got, want);
});
