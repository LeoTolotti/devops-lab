-- Runs on a fresh database (docker-entrypoint-initdb.d) and again at API
-- startup. Every statement must be idempotent.
CREATE TABLE IF NOT EXISTS users (
  id         SERIAL PRIMARY KEY,
  name       VARCHAR(100) NOT NULL,
  created_at TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);
