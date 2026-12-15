// Local dev server: same API handler as the Worker, in-memory store, static files
// from ./public with SPA fallback. Zero dependencies.
//   node scripts/dev.mjs [--port 4173]

import { createServer } from "node:http";
import { readFile, stat } from "node:fs/promises";
import { extname, join, normalize, resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { handleApi } from "../worker/api.mjs";
import { MemoryLimiter, MemoryStore } from "../worker/stores.mjs";
import { readFileSync } from "node:fs";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "../public");
const portArg = process.argv.indexOf("--port");
const PORT = portArg > -1 ? Number(process.argv[portArg + 1]) : 4173;
// Serve the production security headers, so local tests see CSP violations. The local
// server is plain HTTP, so upgrade-insecure-requests is left out here.
const HEADERS = Object.fromEntries(
  JSON.parse(readFileSync(resolve(ROOT, "../vercel.json"), "utf8"))
    .headers.find((h) => h.source === "/(.*)")
    .headers.map((h) => [h.key, h.key === "Content-Security-Policy" ? h.value.replace("; upgrade-insecure-requests", "") : h.value]),
);
const store = new MemoryStore();
const limiter = new MemoryLimiter();

const TYPES = {
  ".woff2":"font/woff2",
  ".txt":"text/plain; charset=utf-8",
  ".pdf": "application/pdf",
  ".csv": "text/csv; charset=utf-8",
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".mjs": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".svg": "image/svg+xml",
  ".json": "application/json",
  ".ico": "image/x-icon",
};

createServer(async (req, res) => {
  try {
    const url = new URL(req.url, `http://${req.headers.host}`);
    if (url.pathname.startsWith("/api/")) {
      const chunks = [];
      let size = 0;
      for await (const c of req) {
        if ((size += c.length) > 2048) {
          res.writeHead(413, { "content-type": "application/json" });
          return res.end(JSON.stringify({ error: "body too large" }));
        }
        chunks.push(c);
      }
      const body = chunks.length ? Buffer.concat(chunks) : undefined;
      const request = new Request(url, {
        method: req.method,
        headers: req.headers,
        body: req.method === "GET" ? undefined : body,
      });
      const response = await handleApi(request, { store, limiter: () => limiter.allow() });
      res.writeHead(response.status, Object.fromEntries(response.headers));
      res.end(Buffer.from(await response.arrayBuffer()));
      return;
    }
    if (/^\/p\/[a-z0-9]{8}$/.test(url.pathname)) url.pathname = "/classic/";
    let file = normalize(join(ROOT, decodeURIComponent(url.pathname)));
    if (file !== ROOT && !file.startsWith(join(ROOT, "/"))) throw new Error("path escape");
    const s = await stat(file).catch(() => null);
    if (!s || s.isDirectory())
      file =
        s?.isDirectory() && (await stat(join(file, "index.html")).catch(() => null))
          ? join(file, "index.html")
          : join(ROOT, "index.html");
    res.writeHead(200, { ...HEADERS, "content-type": TYPES[extname(file)] || "application/octet-stream" });
    res.end(await readFile(file));
  } catch (e) {
    res.writeHead(500, { "content-type": "text/plain" });
    res.end(String(e));
  }
}).listen(PORT, "127.0.0.1", () => console.log(`trilemma dev → http://127.0.0.1:${PORT}/`));
