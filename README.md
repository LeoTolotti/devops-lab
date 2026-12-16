# 🧪 DevOps Lab

A hands-on lab for a production-like local environment: a Node.js API backed by PostgreSQL and Redis, AWS services emulated with LocalStack, everything orchestrated with Docker Compose and built in CI with GitHub Actions.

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

- **Cache-aside pattern**: `GET /users` reads from Redis first and falls back to PostgreSQL, caching the result for 30 seconds
- **Multi-service orchestration** with Docker Compose: dependencies, volumes, environment variables
- **AWS without AWS**: LocalStack plus an init script that creates an S3 bucket
- **CI pipeline**: GitHub Actions installs dependencies, starts the API and builds the Docker image on every push to `main` and `development`

## 📡 Endpoints

| Method | Path | Description |
|---|---|---|
| `POST` | `/users` | Create a user (`{ "name": "Ada" }`) |
| `GET` | `/users` | List users (cached in Redis for 30 s) |

## 🚀 Getting started

**Requirements:** Docker and Docker Compose.

```bash
git clone https://github.com/LeoTolotti/devops-lab.git
cd devops-lab
docker compose up --build
```

Create the S3 bucket in LocalStack:

```bash
docker compose exec localstack sh -c "$(cat api/scripts/init-localstack.sh)"
```

Try it:

```bash
curl -X POST localhost:3000/users -H "Content-Type: application/json" -d '{"name":"Ada"}'
curl localhost:3000/users
```

## 🔮 Next steps

- Real tests in the CI pipeline
- Database migrations
- An SQS consumer and a Lambda deployed to LocalStack
- Infrastructure as code (Terraform against LocalStack)

---

Built by [Leonardo Tolotti](https://www.linkedin.com/in/leonardotolotti).
