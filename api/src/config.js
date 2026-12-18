const config = {
  port: Number(process.env.PORT ?? 3000),
  db: {
    host: process.env.DB_HOST ?? "localhost",
    port: Number(process.env.DB_PORT ?? 5432),
    user: process.env.DB_USER ?? "dev",
    password: process.env.DB_PASSWORD ?? "dev",
    database: process.env.DB_NAME ?? "devops",
  },
  redisUrl: process.env.REDIS_URL ?? "redis://localhost:6379",
  cacheTtlSeconds: Number(process.env.CACHE_TTL_SECONDS ?? 30),
};

module.exports = config;
