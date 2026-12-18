# 🧪 DevOps Lab

A hands-on lab for a production-like local environment: a Node.js API backed by PostgreSQL and Redis, AWS services emulated with LocalStack, everything orchestrated with Docker Compose and built in CI with GitHub Actions.

[![CI](https://github.com/LeoTolotti/devops-lab/actions/workflows/ci.yml/badge.svg)](https://github.com/LeoTolotti/devops-lab/actions/workflows/ci.yml)
![Docker](https://img.shields.io/badge/Docker_Compose-2496ED?style=flat-square&logo=docker&logoColor=white)
![Node.js](https://img.shields.io/badge/Node.js-339933?style=flat-square&logo=node.js&logoColor=white)
![PostgreSQL](https://img.shields.io/badge/PostgreSQL_16-4169E1?style=flat-square&logo=postgresql&logoColor=white)
![Redis](https://img.shields.io/badge/Redis_7-DC382D?style=flat-square&logo=redis&logoColor=white)
![LocalStack](https://img.shields.io/badge/LocalStack-1D2433?style=flat-square)
![GitHub Actions](https://img.shields.io/badge/GitHub_Actions-2088FF?style=flat-square&logo=githubactions&logoColor=white)

## 🧱 Architecture

```
                ┌──────────────┐
  HTTP :3000 ──▶│  API (Node)  │
                └──┬────┬────┬─┘
                   │    │    │
        ┌──────────┘    │    └──────────────┐
        ▼               ▼                   ▼
 ┌─────────────┐  ┌───────────┐   ┌───────────────────┐
 │ PostgreSQL  │  │   Redis   │   │    LocalStack     │
 │ (users)     │  │  (cache)  │   │  S3 · SQS · Lambda│
 └─────────────┘  └───────────┘   └───────────────────┘
```

| Service | Image | Port | Role |
|---|---|---|---|
| `api` | built from `./api` | 3000 | Express API with hot reload (nodemon) |
| `db` | postgres:16 | 5432 | Persistent storage (named volume) |
| `redis` | redis:7 | 6379 | Cache |
| `localstack` | localstack/localstack:3.0 | 4566 | Local S3, SQS and Lambda |

## ✨ What it demonstrates

- **Cache-aside pattern**: `GET /users` reads from Redis first and falls back to PostgreSQL, caching the result for 30 seconds. Creating a user invalidates the cache, so the list is never stale
- **Graceful degradation**: if Redis goes down the API keeps working from PostgreSQL, and `/health` reports `degraded`
- **Multi-service orchestration** with Docker Compose: health checks, startup order, volumes, environment variables
- **Schema on startup**: the `users` table is created from `api/db/schema.sql`, both by Postgres on a fresh volume and by the API at boot
- **AWS without AWS**: LocalStack runs an init script automatically and creates an S3 bucket
- **Tests and CI**: Jest + Supertest unit tests with in-memory fakes for PostgreSQL and Redis, then a second job that starts the whole stack with Docker Compose and runs an end-to-end smoke test (`scripts/smoke-test.sh`)

## 📡 Endpoints

| Method | Path | Description |
|---|---|---|
| `POST` | `/users` | Create a user (`{ "name": "Ada" }`, 1–100 characters) |
| `GET` | `/users` | List users; `X-Cache: HIT` or `MISS` shows where it came from |
| `GET` | `/health` | `200` when PostgreSQL and Redis respond, `503` when one is down |

Errors return `{ "error": "message" }` with `400` (invalid input), `404` (unknown route) or `500`.

## 🗂 Project structure

```
api/
├─ db/schema.sql          # Idempotent schema, shared by Postgres init and the API
├─ scripts/               # LocalStack init script
├─ src/
│  ├─ app.js              # Express app (routes, validation, error handling)
│  ├─ config.js           # Settings from environment variables
│  ├─ db.js               # PostgreSQL pool and schema setup
│  └─ redis.js            # Redis client
├─ index.js               # Entry point: connects, starts, shuts down gracefully
└─ Dockerfile
docker-compose.yml
```

## 🚀 Getting started

**Requirements:** Docker and Docker Compose.

```bash
git clone https://github.com/LeoTolotti/devops-lab.git
cd devops-lab
docker compose up --build
```

Database credentials default to `dev` / `dev`. To change them, copy `.env.example` to `.env` and edit it.

Try it:

```bash
curl -X POST localhost:3000/users -H "Content-Type: application/json" -d '{"name":"Ada"}'
curl -i localhost:3000/users
curl localhost:3000/health
docker compose exec localstack awslocal s3 ls
```

Run the tests:

```bash
cd api && npm test          # unit tests, no services needed
./scripts/smoke-test.sh     # end-to-end, with the stack running
```

## 🧠 Technical decisions

- **Cache-aside with explicit invalidation**: reads fill the cache, writes delete it. Simple and predictable for a single list key.
- **Redis is optional at runtime**: cache errors are logged and the API falls back to PostgreSQL, so a cache outage degrades speed, not availability.
- **One idempotent `schema.sql`** used by both the Postgres init script and the API at boot, so fresh and existing volumes end up with the same schema.
- **Dependencies injected into `createApp`**: unit tests run with in-memory fakes, while the CI smoke test exercises the real stack.

## ⚠️ Known limitations

- **Single table, no migration tool**: schema changes beyond `CREATE TABLE IF NOT EXISTS` would need something like node-pg-migrate.
- **SQS and Lambda are enabled in LocalStack but not used yet**; only the S3 bucket is created.
- **No authentication** on the API.
- **Development image**: the container runs nodemon with a bind mount; there is no separate production Dockerfile stage.
- **One cache key for the whole list**: fine for a lab, but it would not scale with pagination or filters.

## 🔮 Next steps

- Versioned database migrations
- An SQS consumer and a Lambda deployed to LocalStack
- Infrastructure as code (Terraform against LocalStack)

## 📄 License

MIT. See [LICENSE](LICENSE).

---

Built by [Leonardo Tolotti](https://www.linkedin.com/in/leonardotolotti).
