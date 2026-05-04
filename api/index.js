const express = require("express");
const db = require("./db");
const redis = require("./redis");

const app = express();
app.use(express.json());

// CREATE
app.post("/users", async (req, res) => {
  const { name } = req.body;

  const result = await db.query(
    "INSERT INTO users (name) VALUES ($1) RETURNING *",
    [name],
  );

  res.json(result.rows[0]);
});

// READ (com cache)
app.get("/users", async (req, res) => {
  const cached = await redis.get("users");

  if (cached) {
    return res.json(JSON.parse(cached));
  }

  const result = await db.query("SELECT * FROM users");

  await redis.setEx("users", 30, JSON.stringify(result.rows));

  res.json(result.rows);
});

app.listen(3000, () => console.log("API rodando 🚀"));
