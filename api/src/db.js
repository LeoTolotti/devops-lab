const fs = require("node:fs");
const path = require("node:path");
const { Pool } = require("pg");
const config = require("./config");

const pool = new Pool(config.db);

async function ensureSchema() {
  const schema = fs.readFileSync(
    path.join(__dirname, "..", "db", "schema.sql"),
    "utf8",
  );
  await pool.query(schema);
}

module.exports = { pool, ensureSchema };
