import test from "node:test";
import assert from "node:assert/strict";
import { handleApi, coherence } from "../worker/api.mjs";
import { MemoryLimiter, MemoryStore } from "../worker/stores.mjs";

const call = (store, method, path, body, limiter) =>
  handleApi(new Request(`http://x${path}`, { method, body: body ? JSON.stringify(body) : undefined }), {
    store,
    ...(limiter ? { limiter: () => limiter.allow() } : {}),
  });

test("evaluate returns the implied horn", async () => {
  const r = await call(new MemoryStore(), "POST", "/api/evaluate", {
    log10fP: -5,
    log10fI: -1,
    log10NI: 20,
  });
  assert.equal(r.status, 200);
  const j = await r.json();
  assert.equal(j.horn, "3");
  assert.equal(j.log10x, 14);
});

test("rejects out-of-range and malformed input", async () => {
  const s = new MemoryStore();
  assert.equal(
    (await call(s, "POST", "/api/evaluate", { log10fP: 1, log10fI: -1, log10NI: 2 })).status,
    400,
  );
  assert.equal(
    (await call(s, "POST", "/api/evaluate", { log10fP: "x", log10fI: -1, log10NI: 2 })).status,
    400,
  );
  const bad = await handleApi(new Request("http://x/api/evaluate", { method: "POST", body: "{not json" }), {
    store: s,
  });
  assert.equal(bad.status, 400);
  assert.equal(
    (await call(s, "POST", "/api/positions", { log10fP: -1, log10fI: -1, log10NI: 2, stance: "4" })).status,
    400,
  );
});

test("position round-trip, permalink, coherence verdict and stats", async () => {
  const s = new MemoryStore();
  // says horn 1, numbers imply horn 3 → incoherent
  const a = await (
    await call(s, "POST", "/api/positions", { log10fP: -5, log10fI: -1, log10NI: 20, stance: "1" })
  ).json();
  assert.equal(a.implied, "3");
  assert.equal(a.coherent, false);
  assert.match(a.url, /^\/p\/[a-z0-9]{8}$/);
  assert.equal(a.client_hash, undefined);

  const got = await (await call(s, "GET", `/api/positions/${a.id}`)).json();
  assert.deepEqual(got, a);

  await call(
    s,
    "POST",
    "/api/positions",
    { log10fP: -40, log10fI: -1, log10NI: 20, stance: "1" },
  );
  await call(
    s,
    "POST",
    "/api/positions",
    { log10fP: -1, log10fI: -1, log10NI: 20, stance: "undecided" },
  );
  const st = await (await call(s, "GET", "/api/stats")).json();
  assert.equal(st.total, 3);
  assert.equal(st.coherenceRate, 0.5);
  assert.equal(st.matrix["1"]["3"], 1);
  assert.equal(st.matrix["1"]["1"], 1);
});

test("shared rate limit and no client data in stored records", async () => {
  const s = new MemoryStore();
  let t = 1_000_000;
  const limiter = new MemoryLimiter(20, 60_000, () => t);
  const body = { log10fP: -1, log10fI: -1, log10NI: 5, stance: "3" };
  for (let i = 0; i < 20; i++) assert.equal((await call(s, "POST", "/api/positions", body, limiter)).status, 201);
  assert.equal((await call(s, "POST", "/api/positions", body, limiter)).status, 429);
  t += 60_001;
  assert.equal((await call(s, "POST", "/api/positions", body, limiter)).status, 201);
  const keys = new Set([...s.rows.values()].flatMap((r) => Object.keys(r)));
  assert.deepEqual([...keys].sort(), ["coherent", "created_at", "id", "implied", "log10_fi", "log10_fp", "log10_ni", "log10_x", "stance"]);
});

test("coherence rules", () => {
  assert.equal(coherence("1", "1+2"), true);
  assert.equal(coherence("3", "unresolved"), false);
  assert.equal(coherence("undecided", "3"), null);
});

test("unknown id → 404", async () => {
  assert.equal((await call(new MemoryStore(), "GET", "/api/positions/abcdefgh")).status, 404);
});
