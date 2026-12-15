// Cloudflare Worker entry. /api/* is handled here; everything else is served
// from ./public by Workers Static Assets (a separate route handles /p/<id> permalinks).

import { handleApi } from "./api.mjs";
import { D1Store } from "./stores.mjs";

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.pathname.startsWith("/api/")) {
      if (request.method === "POST" && /^\/api\/positions\/*$/.test(url.pathname) && !env.POSITIONS_LIMIT)
        return Response.json({ error: "Registry writes require the POSITIONS_LIMIT binding" }, { status: 503 });
      return handleApi(request, {
        store: new D1Store(env.DB),
        // One shared key: the application never reads the client's address.
        limiter: async () => (await env.POSITIONS_LIMIT.limit({ key: "positions" })).success,
      });
    }
    if (/^\/p\/[a-z0-9]{8}$/.test(url.pathname)) {
      url.pathname = "/classic/";
      return env.ASSETS.fetch(new Request(url, request));
    }
    return env.ASSETS.fetch(request);
  },
};
