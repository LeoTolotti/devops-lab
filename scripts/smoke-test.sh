#!/usr/bin/env bash
# End-to-end check against the running Docker Compose stack.
set -euo pipefail

API=${API_URL:-http://localhost:3000}

fail() { echo "FAIL: $*" >&2; exit 1; }

echo "Waiting for the API..."
for _ in $(seq 1 30); do
  curl -fs "$API/health" > /dev/null && break
  sleep 2
done
curl -fs "$API/health" | grep -q '"status":"ok"' || fail "health check"

echo "Creating a user..."
created=$(curl -fs -X POST "$API/users" -H "Content-Type: application/json" -d '{"name":"Smoke Test"}')
echo "$created" | grep -q '"name":"Smoke Test"' || fail "create user: $created"

echo "Checking the cache..."
first=$(curl -fs -D - -o /dev/null "$API/users" | tr -d '\r' | grep -i '^x-cache:')
second=$(curl -fs -D - -o /dev/null "$API/users" | tr -d '\r' | grep -i '^x-cache:')
[[ "$first" == *MISS* ]] || fail "first read should miss the cache ($first)"
[[ "$second" == *HIT* ]] || fail "second read should hit the cache ($second)"
curl -fs "$API/users" | grep -q '"Smoke Test"' || fail "user not listed"

echo "Checking LocalStack..."
for _ in $(seq 1 30); do
  docker compose exec -T localstack awslocal s3 ls 2>/dev/null | grep -q devops-bucket && break
  sleep 2
done
docker compose exec -T localstack awslocal s3 ls | grep -q devops-bucket || fail "S3 bucket missing"

echo "All smoke tests passed"
