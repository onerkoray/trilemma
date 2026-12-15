import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { handleApi } from "../worker/api.mjs";
import { RedisRestStore, RedisRestLimiter } from "../worker/stores.mjs";

// A minimal in-memory imitation of the Redis REST protocol used by RedisRestStore.
function fakeRedis() {
  const kv = new Map(), hashes = new Map();
  const run = ([cmd, key, ...args]) => {
    switch (cmd) {
      case "SET": if (args[1] === "NX" && kv.has(key)) return null; kv.set(key, args[0]); return "OK";
      case "GET": return kv.get(key) ?? null;
      case "INCR": { const v = Number(kv.get(key) || 0) + 1; kv.set(key, String(v)); return v; }
      case "EXPIRE": return 1;
      case "HINCRBY": { const h = hashes.get(key) || new Map(); hashes.set(key, h); const v = (h.get(args[0]) || 0) + Number(args[1]); h.set(args[0], v); return v; }
      case "HGETALL": return [...(hashes.get(key) || new Map())].flatMap(([k, v]) => [k, String(v)]);
      default: throw Error("unsupported " + cmd);
    }
  };
  return async (url, init) => {
    const body = JSON.parse(init.body);
    const path = new URL(url).pathname;
    const out = path === "/" || path === "" ? { result: run(body) } : body.map((c) => ({ result: run(c) }));
    return new Response(JSON.stringify(out), { status: 200 });
  };
}

const call = (store, limiter, method, path, body) =>
  handleApi(new Request("https://trilemma.test" + path, {
    method, headers: { "content-type": "application/json" },
    body: body ? JSON.stringify(body) : undefined,
  }), { store, limiter });

test("Redis REST store keeps records, aggregates and the shared limit", async () => {
  const f = fakeRedis();
  const store = new RedisRestStore("https://redis.test", "t", f);
  const limiter = new RedisRestLimiter("https://redis.test", "t", 2, f, () => 0);
  const point = { log10fP: -1, log10fI: -1, log10NI: 6, stance: "3" };
  const a = await call(store, () => limiter.allow(), "POST", "/api/positions", point);
  assert.equal(a.status, 201);
  const rec = await a.json();
  const got = await (await call(store, null, "GET", `/api/positions/${rec.id}`)).json();
  assert.deepEqual(got, rec);
  assert.equal((await call(store, () => limiter.allow(), "POST", "/api/positions", point)).status, 201);
  assert.equal((await call(store, () => limiter.allow(), "POST", "/api/positions", point)).status, 429);
  const stats = await (await call(store, null, "GET", "/api/stats")).json();
  assert.equal(stats.total, 2);
  assert.equal(stats.byStance["3"], 2);
  assert.equal(stats.histogram.length, 1);
});

test("Vercel configuration routes the API and permalinks", () => {
  const cfg = JSON.parse(readFileSync("vercel.json", "utf8"));
  assert.equal(cfg.outputDirectory, "public");
  const dest = Object.fromEntries(cfg.rewrites.map((r) => [r.source, r.destination]));
  assert.equal(dest["/api/:path*"], "/api/handler?path=:path*");
  assert.equal(dest["/p/:id([a-z0-9]{8})"], "/classic/index.html");
});
