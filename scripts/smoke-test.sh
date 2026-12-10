#!/usr/bin/env bash
set -euo pipefail

BASE_URL="${1:-http://localhost:${APP_PORT:-3000}}"

echo "1. Checking health endpoint: ${BASE_URL}/health"
HEALTH=$(curl -fsS "${BASE_URL}/health")
echo "   Response: ${HEALTH}"

echo "2. Creating smoke-test todo..."
CREATED=$(curl -fsS -X POST "${BASE_URL}/api/todos" \
  -H "Content-Type: application/json" \
  -d '{"title":"CD Smoke Test Task"}')
TODO_ID=$(echo "${CREATED}" | node -e "const d = JSON.parse(require('fs').readFileSync(0,'utf8')); console.log(d.id);")
echo "   Created todo ID: ${TODO_ID}"

echo "3. Verifying todo is listed..."
curl -fsS "${BASE_URL}/api/todos" | grep -q "CD Smoke Test Task"
echo "   Found in GET /api/todos"

echo "4. Cleaning up smoke-test todo..."
curl -fsS -X DELETE "${BASE_URL}/api/todos/${TODO_ID}" >/dev/null
echo "   Deleted todo ID: ${TODO_ID}"

echo "Smoke test passed against ${BASE_URL}!"

