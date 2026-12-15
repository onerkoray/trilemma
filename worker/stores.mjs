// Storage adapters with one interface:
//   insert(record), get(id), aggregate()
// Records hold no client address or anything derived from it.

const HIST_WIDTH = 5; // log10 x bins

export class D1Store {
  constructor(db) {
    this.db = db;
  }
  async insert(r) {
    await this.db
      .prepare(
        `INSERT INTO positions (id, created_at, stance, log10_fp, log10_fi, log10_ni, log10_x, implied, coherent)
         VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9)`,
      )
      .bind(
        r.id,
        r.created_at,
        r.stance,
        r.log10_fp,
        r.log10_fi,
        r.log10_ni,
        r.log10_x,
        r.implied,
        r.coherent === null ? null : r.coherent ? 1 : 0,
      )
      .run();
  }
  async get(id) {
    return this.db.prepare(`SELECT * FROM positions WHERE id = ?1`).bind(id).first();
  }
  async aggregate() {
    const groups = await this.db
      .prepare(`SELECT stance, implied, COUNT(*) AS n FROM positions GROUP BY stance, implied`)
      .all();
    const histogram = await this.db
      .prepare(
        `SELECT CAST(((log10_x + 1000) / ${HIST_WIDTH}) AS INTEGER) * ${HIST_WIDTH} - 1000 AS bin, COUNT(*) AS n
         FROM positions GROUP BY bin ORDER BY bin`,
      )
      .all();
    return { groups: groups.results, histogram: histogram.results };
  }
}

export class MemoryStore {
  constructor() {
    this.rows = new Map();
  }
  async insert(r) {
    this.rows.set(r.id, { ...r });
  }
  async get(id) {
    return this.rows.get(id) ?? null;
  }
  async aggregate() {
    const g = new Map();
    const h = new Map();
    for (const r of this.rows.values()) {
      const k = `${r.stance}|${r.implied}`;
      g.set(k, (g.get(k) || 0) + 1);
      const bin = Math.floor((r.log10_x + 1000) / HIST_WIDTH) * HIST_WIDTH - 1000;
      h.set(bin, (h.get(bin) || 0) + 1);
    }
    return {
      groups: [...g].map(([k, n]) => {
        const [stance, implied] = k.split("|");
        return { stance, implied, n };
      }),
      histogram: [...h].sort((a, b) => a[0] - b[0]).map(([bin, n]) => ({ bin, n })),
    };
  }
}

/** Local stand-in for Cloudflare's rate limiting binding: one shared sliding minute, in memory. */
export class MemoryLimiter {
  constructor(limit = 20, windowMs = 60_000, now = () => Date.now()) {
    Object.assign(this, { limit, windowMs, now, hits: new Map() });
  }
  async allow(key = "positions") {
    const t = this.now();
    const recent = (this.hits.get(key) || []).filter((x) => x > t - this.windowMs);
    if (recent.length >= this.limit) {
      this.hits.set(key, recent);
      return false;
    }
    recent.push(t);
    this.hits.set(key, recent);
    return true;
  }
}
