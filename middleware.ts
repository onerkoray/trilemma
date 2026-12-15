// Page view counter. It keeps one number per page and nothing else: no IP
// address, cookie, browser ID, user agent, referrer or location is read into
// storage or logged. Counts go to the same Upstash Redis database as the
// registry (KV_REST_API_URL, KV_REST_API_TOKEN), in one hash,
// views:trilemma.korayoner.dev -> { <path>: <count> }. GET /api/views shows
// the totals. Self-hosted copies without those variables count nothing.

const PAGES = new Set([
  "/", "/classic/", "/lab/", "/limits/", "/measure/", "/quantum/", "/research/", "/studies/",
  "/methods", "/privacy", "/p/",
]);

export const config = {
  matcher: [
    "/", "/classic/:path*", "/lab/:path*", "/limits/:path*", "/measure/:path*", "/quantum/:path*",
    "/research/:path*", "/studies/:path*", "/methods", "/methods.html", "/privacy", "/privacy.html",
    "/p/:path*", "/api/views",
  ],
};

const KEY = "views:trilemma.korayoner.dev";

const redis = (command) =>
  fetch(process.env.KV_REST_API_URL, {
    method: "POST",
    headers: { authorization: `Bearer ${process.env.KV_REST_API_TOKEN}`, "content-type": "application/json" },
    body: JSON.stringify(command),
  });

// One name per page: /studies and /studies/index.html count as /studies/, every
// record link /p/<id> counts as /p/, so no record identifier is kept.
function page(pathname) {
  let path = pathname.replace(/index\.html$/, "").replace(/\.html$/, "");
  if (/^\/p\/[a-z0-9]{8}\/?$/.test(path)) return "/p/";
  if (path !== "/" && !path.endsWith("/") && PAGES.has(`${path}/`)) path = `${path}/`;
  if (path.length > 1 && path.endsWith("/") && PAGES.has(path.slice(0, -1))) path = path.slice(0, -1);
  return PAGES.has(path) ? path : null;
}

export default function middleware(request, context) {
  if (!process.env.KV_REST_API_URL || !process.env.KV_REST_API_TOKEN) return;
  const url = new URL(request.url);
  if (url.pathname === "/api/views") return views();
  // Count real page loads only: a browser navigation, not a prefetch, a bot's
  // plain fetch or a HEAD request.
  if (request.method !== "GET") return;
  if (request.headers.get("sec-fetch-dest") !== "document") return;
  if (/prefetch|prerender/i.test(`${request.headers.get("sec-purpose") || ""} ${request.headers.get("purpose") || ""}`)) return;
  const name = page(url.pathname);
  if (!name) return;
  context?.waitUntil?.(redis(["HINCRBY", KEY, name, 1]).catch(() => {}));
}

async function views() {
  const counts = {};
  try {
    const { result } = await (await redis(["HGETALL", KEY])).json();
    for (let i = 0; i + 1 < (result || []).length; i += 2) counts[result[i]] = Number(result[i + 1]);
  } catch {
    return Response.json({ error: "Counts are unavailable" }, { status: 503, headers: { "cache-control": "no-store" } });
  }
  return Response.json({ views: counts, note: "Page loads per page. No personal data is stored." }, { headers: { "cache-control": "no-store" } });
}
