const config = require("./src/config");
const { pool, ensureSchema } = require("./src/db");
const cache = require("./src/redis");
const { createApp } = require("./src/app");

async function main() {
  await cache.connect();
  await ensureSchema();

  const app = createApp({
    db: pool,
    cache,
    cacheTtlSeconds: config.cacheTtlSeconds,
  });

  const server = app.listen(config.port, () => {
    console.log(`API listening on port ${config.port}`);
  });

  const shutdown = async (signal) => {
    console.log(`${signal} received, shutting down`);
    server.close();
    await Promise.allSettled([pool.end(), cache.quit()]);
    process.exit(0);
  };
  process.on("SIGTERM", shutdown);
  process.on("SIGINT", shutdown);
}

main().catch((error) => {
  console.error("Failed to start:", error);
  process.exit(1);
});
