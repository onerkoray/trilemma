-- Registry rows no longer keep anything derived from the client's address.
-- Rate limiting moved to Cloudflare's rate limiting binding, which keeps no records.
DROP INDEX IF EXISTS idx_positions_client_time;
ALTER TABLE positions DROP COLUMN client_hash;
