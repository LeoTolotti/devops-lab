const { createClient } = require("redis");
const config = require("./config");

const client = createClient({
  url: config.redisUrl,
  // Fail fast while Redis is down instead of queueing commands forever
  disableOfflineQueue: true,
});

client.on("error", (error) => {
  console.error("Redis error:", error.message);
});

module.exports = client;
