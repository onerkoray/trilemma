// HTTP API, runtime-agnostic: takes a standard Request and a store adapter.
// Used by the Cloudflare Worker (D1 store) and the local dev server (memory store).

import { classify, HORN_TEXT } from "../public/engine/horns.mjs";

import { selection, atlas, neal, ordering, cycles, bell, limits, measure } from "../public/engine/index.mjs";
import { compare } from "../public/engine/worlds.mjs";
import { tree, resources, cascade } from "../public/engine/experiments.mjs";
const STANCES = new Set(["1", "2", "3", "undecided"]);
const MAX_BODY = 2048;
export const RATE_LIMIT = { perMinute: 20 };
const BOUNDS = { log10fP: [-100, 0], log10fI: [-100, 0], log10NI: [0, 100] };
const ID_ALPHABET = "23456789abcdefghjkmnpqrstuvwxyz"; // no 0/1/i/l/o

export async function handleApi(
  request,
  { store, limiter = async () => true, now = () => new Date() },
) {
  const url = new URL(request.url);
  const path = url.pathname.replace(/\/+$/, "");
  try {
    if (path === "/api/research" && request.method === "POST") {
      const body = await readJson(request);
      const fn = new Map([
        ["compare", compare],
        ["atlas", atlas],
        ["selection", selection],
        ["neal", neal],
        ["ordering", ordering],
        ["cycles", cycles],
        ["bell", bell],
        ["limits", limits],
        ["measure", measure],
        ["tree", tree],
        ["resources", resources],
        ["cascade", cascade],
      ]).get(body?.model);
      if (!fn || !body.input || typeof body.input !== "object")
        return error(400, "Expected model and input");
      return json({ version: "0.7.0", model: body.model, result: fn(body.input) });
    }
    if (path === "/api/evaluate" && request.method === "POST") {
      const body = await readJson(request);
      const params = parsePoint(body);
      return json(evaluate(params));
    }

    if (path === "/api/positions" && request.method === "POST") {
      const body = await readJson(request);
      const params = parsePoint(body);
      const stance = body.stance;
      if (!STANCES.has(stance)) return error(400, "stance must be one of 1, 2, 3, undecided");

      // A shared limit for all writers; nothing about the client is read or stored.
      if (!(await limiter())) return error(429, "The registry is busy. Try again in a minute");
      const t = now();
      const ev = evaluate(params);
      const record = {
        id: newId(),
        created_at: t.toISOString(),
        stance,
        log10_fp: params.log10fP,
        log10_fi: params.log10fI,
        log10_ni: params.log10NI,
        log10_x: ev.log10x,
        implied: ev.horn,
        coherent: coherence(stance, ev.horn),
      };
      await store.insert(record);
      return json(publicRecord(record), 201);
    }

    const m = path.match(/^\/api\/positions\/([a-z0-9]{8})$/);
    if (m && request.method === "GET") {
      const rec = await store.get(m[1]);
      return rec ? json(publicRecord(rec)) : error(404, "not found");
    }

    if (path === "/api/stats" && request.method === "GET") {
      return json(shapeStats(await store.aggregate()), 200, { "cache-control": "public, max-age=30" });
    }

    return error(404, "no such endpoint");
  } catch (e) {
    if (e instanceof RangeError || e instanceof SyntaxError) return error(400, e.message);
    console.error(e);
    return error(500, "internal error");
  }
}

export function evaluate(params) {
  const c = classify(params);
  return {
    params,
    log10x: round(c.log10x, 4),
    fsim: c.fsim,
    fbase: c.fbase,
    horn: c.horn,
    hornText: HORN_TEXT[c.horn],
    weights: c.weights,
  };
}

/** Does the horn the person says they hold match the one their numbers imply? */
export function coherence(stance, implied) {
  if (stance === "undecided") return null;
  if (stance === implied) return true;
  if (implied === "1+2" && (stance === "1" || stance === "2")) return true;
  return false;
}

function publicRecord(r) {
  return {
    id: r.id,
    created_at: r.created_at,
    stance: r.stance,
    params: { log10fP: r.log10_fp, log10fI: r.log10_fi, log10NI: r.log10_ni },
    log10x: r.log10_x,
    implied: r.implied,
    impliedText: HORN_TEXT[r.implied],
    coherent: r.coherent === null || r.coherent === undefined ? null : Boolean(r.coherent),
    url: `/p/${r.id}`,
  };
}

function shapeStats({ groups, histogram }) {
  const total = groups.reduce((s, g) => s + g.n, 0);
  const byStance = {},
    byImplied = {},
    matrix = {};
  let decided = 0,
    coherent = 0;
  for (const g of groups) {
    byStance[g.stance] = (byStance[g.stance] || 0) + g.n;
    byImplied[g.implied] = (byImplied[g.implied] || 0) + g.n;
    (matrix[g.stance] ||= {})[g.implied] = g.n;
    if (g.stance !== "undecided") {
      decided += g.n;
      if (coherence(g.stance, g.implied)) coherent += g.n;
    }
  }
  return {
    total,
    byStance,
    byImplied,
    matrix,
    coherenceRate: decided ? coherent / decided : null,
    histogram: histogram.map((h) => ({ log10xBin: h.bin, n: h.n })), // bins of width 5 in log10 x
  };
}

function parsePoint(body) {
  if (!body || typeof body !== "object") throw new RangeError("JSON object expected");
  const out = {};
  for (const [k, [lo, hi]] of Object.entries(BOUNDS)) {
    const v = body[k];
    if (!Number.isFinite(v) || v < lo || v > hi)
      throw new RangeError(`${k} must be a number in [${lo}, ${hi}]`);
    out[k] = round(v, 2);
  }
  return out;
}

async function readJson(request) {
  if (!request.body) throw new RangeError("Expected a JSON body");
  const reader = request.body.getReader();
  const chunks = [];
  let n = 0;
  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    n += value.byteLength;
    if (n > MAX_BODY) {
      await reader.cancel();
      throw new RangeError("body too large");
    }
    chunks.push(value);
  }
  const data = new Uint8Array(n);
  let offset = 0;
  for (const chunk of chunks) {
    data.set(chunk, offset);
    offset += chunk.byteLength;
  }
  return JSON.parse(new TextDecoder().decode(data));
}

function newId() {
  const bytes = new Uint8Array(8);
  crypto.getRandomValues(bytes);
  let s = "";
  for (const b of bytes) s += ID_ALPHABET[b % ID_ALPHABET.length];
  return s;
}


function round(v, d) {
  const f = 10 ** d;
  return Math.round(v * f) / f;
}

function json(obj, status = 200, headers = {}) {
  return new Response(JSON.stringify(obj), {
    status,
    headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store", ...headers },
  });
}

function error(status, message) {
  return json({ error: message }, status);
}
