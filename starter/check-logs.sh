#!/usr/bin/env bash
set -euo pipefail

PORT="${PORT:-3199}"
LOG_FILE="$(mktemp)"
RESPONSE_FILE="$(mktemp)"
SERVER_PID=""
ACCESS_TOKEN_SECRET="$(openssl rand -hex 32)"
REFRESH_TOKEN_SECRET="$(openssl rand -hex 32)"
PASSWORD="$(openssl rand -hex 16)"
EMAIL="log-check-$(date +%s)-$RANDOM@example.test"

cleanup() {
  if [[ -n "$SERVER_PID" ]]; then
    kill "$SERVER_PID" 2>/dev/null || true
    wait "$SERVER_PID" 2>/dev/null || true
  fi
  rm -f "$LOG_FILE" "$RESPONSE_FILE"
}
trap cleanup EXIT

npm run build >/dev/null
NODE_ENV=test LOG_LEVEL=info PORT="$PORT" ACCESS_TOKEN_SECRET="$ACCESS_TOKEN_SECRET" \
  REFRESH_TOKEN_SECRET="$REFRESH_TOKEN_SECRET" ACCESS_TOKEN_TTL_SECONDS=3 \
  node dist/main.js >"$LOG_FILE" 2>&1 &
SERVER_PID=$!

BASE_URL="http://localhost:$PORT/api/v1"
ready=0
for _ in $(seq 1 40); do
  if curl -fsS -o /dev/null "$BASE_URL/restaurants" 2>/dev/null; then
    ready=1
    break
  fi
  sleep 0.25
done
if [[ "$ready" != 1 ]]; then
  cat "$LOG_FILE"
  echo "API did not start on port $PORT" >&2
  exit 1
fi

registration="$(curl -fsS -X POST "$BASE_URL/auth/register" -H 'Content-Type: application/json' \
  -d "{\"email\":\"$EMAIL\",\"password\":\"$PASSWORD\"}")"
token="$(printf '%s' "$registration" | jq -er '.accessToken')"
status=$(curl -sS -o "$RESPONSE_FILE" -w '%{http_code}' -H "Authorization: Bearer $token" \
  -H 'Content-Type: application/json' \
  -d '{"restaurantId":1,"customerName":"Log Check","area":"Bole","teleBirrNumber":"0912345678","lines":[{"dishId":1,"quantity":1}]}' \
  "$BASE_URL/orders")
if [[ "$status" != 201 ]]; then
  cat "$RESPONSE_FILE"
  cat "$LOG_FILE"
  echo "Expected a created order (201), got $status" >&2
  exit 1
fi

for sensitive in "$PASSWORD" "$ACCESS_TOKEN_SECRET" "$REFRESH_TOKEN_SECRET" '0912345678'; do
  if grep -Fq -- "$sensitive" "$LOG_FILE"; then
    echo "Unredacted sensitive value found in logs" >&2
    exit 1
  fi
done
if grep -Eq '\$argon2(id|i|d)\$' "$LOG_FILE"; then
  echo 'Password hash found in logs' >&2
  exit 1
fi

node -e '
const fs = require("node:fs");
const rows = fs.readFileSync(process.argv[1], "utf8").trim().split(/\r?\n/);
const records = rows.map((line) => JSON.parse(line));
const created = records.find((record) => record.msg === "Order created");
if (!created?.requestId) throw new Error("Order service log has no requestId");
if (!records.some((record) => record.msg === "Request completed" && record.requestId === created.requestId)) {
  throw new Error("No request log shares the service requestId");
}
console.log(`Validated ${records.length} JSON log records and auth-field redaction.`);
' "$LOG_FILE"
