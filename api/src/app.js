const express = require("express");

const USERS_CACHE_KEY = "users";

function validateName(name) {
  if (typeof name !== "string") return "name must be a string";
  const trimmed = name.trim();
  if (trimmed.length === 0) return "name is required";
  if (trimmed.length > 100) return "name must have at most 100 characters";
  return null;
}

// The cache is an optimisation: if Redis is down, serve from PostgreSQL
async function tryCache(operation) {
  try {
    return await operation();
  } catch (error) {
    console.warn("Cache unavailable:", error.message);
    return null;
  }
}

function createApp({ db, cache, cacheTtlSeconds = 30 }) {
  const app = express();
  app.use(express.json());

  app.get("/health", async (req, res) => {
    const checks = { db: "ok", cache: "ok" };
    try {
      await db.query("SELECT 1");
    } catch {
      checks.db = "down";
    }
    try {
      await cache.ping();
    } catch {
      checks.cache = "down";
    }
    const healthy = Object.values(checks).every((status) => status === "ok");
    res.status(healthy ? 200 : 503).json({ status: healthy ? "ok" : "degraded", ...checks });
  });

  app.post("/users", async (req, res) => {
    const error = validateName(req.body?.name);
    if (error) return res.status(400).json({ error });

    const result = await db.query(
      "INSERT INTO users (name) VALUES ($1) RETURNING id, name, created_at",
      [req.body.name.trim()],
    );

    // The cached list is now stale
    await tryCache(() => cache.del(USERS_CACHE_KEY));

    res.status(201).json(result.rows[0]);
  });

  app.get("/users", async (req, res) => {
    const cached = await tryCache(() => cache.get(USERS_CACHE_KEY));
    if (cached) {
      res.set("X-Cache", "HIT");
      return res.json(JSON.parse(cached));
    }

    const result = await db.query(
      "SELECT id, name, created_at FROM users ORDER BY id",
    );
    await tryCache(() =>
      cache.setEx(USERS_CACHE_KEY, cacheTtlSeconds, JSON.stringify(result.rows)),
    );

    res.set("X-Cache", "MISS");
    res.json(result.rows);
  });

  app.use((req, res) => {
    res.status(404).json({ error: "Not found" });
  });

  // Express 5 forwards errors thrown in async handlers here
  // eslint-disable-next-line no-unused-vars
  app.use((err, req, res, next) => {
    if (err.type === "entity.parse.failed") {
      return res.status(400).json({ error: "Invalid JSON body" });
    }
    console.error(err);
    res.status(500).json({ error: "Internal server error" });
  });

  return app;
}

module.exports = { createApp, validateName };
