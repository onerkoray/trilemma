// Vercel Function entry. vercel.json rewrites /api/* here; the same runtime-agnostic
// handler serves the Cloudflare Worker (worker/index.mjs) and the local dev server.
//
// The optional position registry needs a Redis-compatible REST store. Set
// KV_REST_API_URL and KV_REST_API_TOKEN (the names Vercel's Upstash integration uses).
// Without them the research and evaluate endpoints work and registry writes return 503.

import { handleApi } from "../worker/api.mjs";
import { RedisRestStore, RedisRestLimiter } from "../worker/stores.mjs";

const ENDPOINT = /^\/api\/(research|evaluate|stats|positions(\/[a-z0-9]{8})?)\/?$/;

function apiRequest(request) {
  const url = new URL(request.url);
  if (!ENDPOINT.test(url.pathname)) {
    const path = url.searchParams.get("path");
    if (path !== null) url.pathname = "/api/" + path;
    url.searchParams.delete("path");
  }
  const init = { method: request.method, headers: request.headers };
  if (request.method !== "GET" && request.method !== "HEAD") {
    init.body = request.body;
    init.duplex = "half";
  }
  return new Request(url, init);
}

function unavailable() {
  return Response.json(
    { error: "The position registry is not configured on this deployment" },
    { status: 503, headers: { "cache-control": "no-store" } },
  );
}

async function handle(request) {
  const url = process.env.KV_REST_API_URL;
  const token = process.env.KV_REST_API_TOKEN;
  const req = apiRequest(request);
  const path = new URL(req.url).pathname;
  if (!url || !token) {
    if (/^\/api\/(stats|positions)/.test(path)) return unavailable();
    return handleApi(req, { store: null });
  }
  const store = new RedisRestStore(url, token);
  const limiter = new RedisRestLimiter(url, token);
  return handleApi(req, { store, limiter: () => limiter.allow() });
}

export const GET = handle;
export const POST = handle;
