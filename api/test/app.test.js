const request = require("supertest");
const { createApp, validateName } = require("../src/app");

// In-memory stand-ins for PostgreSQL and Redis
function fakeDb() {
  const users = [];
  return {
    users,
    async query(sql, params = []) {
      if (sql.startsWith("SELECT 1")) return { rows: [{ "?column?": 1 }] };
      if (sql.startsWith("INSERT")) {
        const user = { id: users.length + 1, name: params[0], created_at: new Date().toISOString() };
        users.push(user);
        return { rows: [user] };
      }
      if (sql.startsWith("SELECT id, name")) return { rows: [...users] };
      throw new Error(`Unexpected query: ${sql}`);
    },
  };
}

function fakeCache() {
  const store = new Map();
  return {
    store,
    down: false,
    async get(key) {
      if (this.down) throw new Error("cache down");
      return store.get(key) ?? null;
    },
    async setEx(key, ttl, value) {
      if (this.down) throw new Error("cache down");
      store.set(key, value);
    },
    async del(key) {
      if (this.down) throw new Error("cache down");
      store.delete(key);
    },
    async ping() {
      if (this.down) throw new Error("cache down");
      return "PONG";
    },
  };
}

function setup() {
  const db = fakeDb();
  const cache = fakeCache();
  const app = createApp({ db, cache });
  return { app, db, cache };
}

beforeAll(() => {
  jest.spyOn(console, "warn").mockImplementation(() => {});
});

describe("validateName", () => {
  it.each([
    [undefined, "name must be a string"],
    [42, "name must be a string"],
    ["   ", "name is required"],
    ["a".repeat(101), "name must have at most 100 characters"],
    ["Ada", null],
  ])("validates %p", (name, expected) => {
    expect(validateName(name)).toBe(expected);
  });
});

describe("POST /users", () => {
  it("creates a user with a trimmed name", async () => {
    const { app } = setup();
    const res = await request(app).post("/users").send({ name: "  Ada  " });

    expect(res.status).toBe(201);
    expect(res.body).toMatchObject({ id: 1, name: "Ada" });
  });

  it("rejects an invalid body", async () => {
    const { app } = setup();
    const res = await request(app).post("/users").send({ name: "" });

    expect(res.status).toBe(400);
    expect(res.body.error).toBe("name is required");
  });

  it("rejects malformed JSON", async () => {
    const { app } = setup();
    const res = await request(app)
      .post("/users")
      .set("Content-Type", "application/json")
      .send("{bad");

    expect(res.status).toBe(400);
  });
});

describe("GET /users cache", () => {
  it("serves the second request from the cache", async () => {
    const { app } = setup();
    const first = await request(app).get("/users");
    const second = await request(app).get("/users");

    expect(first.headers["x-cache"]).toBe("MISS");
    expect(second.headers["x-cache"]).toBe("HIT");
  });

  it("invalidates the cache when a user is created", async () => {
    const { app } = setup();
    await request(app).get("/users");
    await request(app).post("/users").send({ name: "Grace" });
    const res = await request(app).get("/users");

    expect(res.headers["x-cache"]).toBe("MISS");
    expect(res.body).toHaveLength(1);
  });

  it("falls back to the database when Redis is down", async () => {
    const { app, cache } = setup();
    cache.down = true;

    const created = await request(app).post("/users").send({ name: "Linus" });
    const list = await request(app).get("/users");

    expect(created.status).toBe(201);
    expect(list.status).toBe(200);
    expect(list.body).toHaveLength(1);
  });
});

describe("GET /health", () => {
  it("is ok when both services respond", async () => {
    const { app } = setup();
    const res = await request(app).get("/health");

    expect(res.status).toBe(200);
    expect(res.body).toEqual({ status: "ok", db: "ok", cache: "ok" });
  });

  it("reports degraded when Redis is down", async () => {
    const { app, cache } = setup();
    cache.down = true;
    const res = await request(app).get("/health");

    expect(res.status).toBe(503);
    expect(res.body.cache).toBe("down");
  });
});

it("returns 404 for unknown routes", async () => {
  const { app } = setup();
  const res = await request(app).get("/nope");
  expect(res.status).toBe(404);
});
