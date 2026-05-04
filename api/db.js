const { Pool } = require("pg");

const pool = new Pool({
  host: process.env.DB_HOST,
  user: "dev",
  password: "dev",
  database: "devops",
  port: 5432,
});

module.exports = pool;
