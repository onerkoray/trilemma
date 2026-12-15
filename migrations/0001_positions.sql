-- One row per submitted position. No free text is stored; the client hash is a
-- salted SHA-256 prefix of the IP address, used only for the daily rate limit.
CREATE TABLE IF NOT EXISTS positions (
  id          TEXT PRIMARY KEY,
  created_at  TEXT NOT NULL,
  stance      TEXT NOT NULL CHECK (stance IN ('1', '2', '3', 'undecided')),
  log10_fp    REAL NOT NULL CHECK (log10_fp BETWEEN -100 AND 0),
  log10_fi    REAL NOT NULL CHECK (log10_fi BETWEEN -100 AND 0),
  log10_ni    REAL NOT NULL CHECK (log10_ni BETWEEN 0 AND 100),
  log10_x     REAL NOT NULL,
  implied     TEXT NOT NULL CHECK (implied IN ('1', '2', '1+2', '3', 'unresolved')),
  coherent    INTEGER CHECK (coherent IN (0, 1)),
  client_hash TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_positions_client_time ON positions (client_hash, created_at);
CREATE INDEX IF NOT EXISTS idx_positions_stance_implied ON positions (stance, implied);
