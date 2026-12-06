#!/usr/bin/env bash
set -euo pipefail

API_KEY="${API_KEY:-log-check-key}"
PORT="${PORT:-3199}"
LOG_FILE="$(mktemp)"
RESPONSE_FILE="$(mktemp)"
SERVER_PID=""

cleanup() {
  if [[ -n "$SERVER_PID" ]]; then
    kill "$SERVER_PID" 2>/dev/null || true
    wait "$SERVER_PID" 2>/dev/null || true
  fi
  rm -f "$LOG_FILE" "$RESPONSE_FILE"
}
trap cleanup EXIT

npm run build >/dev/null
NODE_ENV=test LOG_LEVEL=info PORT="$PORT" API_KEY="$API_KEY" STAFF_API_KEY=log-check-staff-key \
  node dist/main.js >"$LOG_FILE" 2>&1 &
SERVER_PID=$!

ready=0
for _ in $(seq 1 40); do
  if curl -fsS -o /dev/null -H "x-api-key: $API_KEY" "http://localhost:$PORT/api/v1/restaurants" 2>/dev/null; then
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

status=$(curl -sS -o "$RESPONSE_FILE" -w '%{http_code}' \
  -H 'Authorization: Bearer auth-check-secret' \
  -H "x-api-key: $API_KEY" \
  -H 'Content-Type: application/json' \
  -d '{"restaurantId":1,"customerName":"Log Check","area":"Bole","teleBirrNumber":"0912345678","lines":[{"dishId":1,"quantity":1}]}' \
  "http://localhost:$PORT/api/v1/orders")
if [[ "$status" != 201 ]]; then
  cat "$RESPONSE_FILE"
  cat "$LOG_FILE"
  echo "Expected a created order (201), got $status" >&2
  exit 1
fi

for secret in 'auth-check-secret' "$API_KEY" '0912345678'; do
  if grep -Fq -- "$secret" "$LOG_FILE"; then
    echo "Unredacted value found in logs: $secret" >&2
    exit 1
  fi
done

node -e '
const fs = require("node:fs");
const rows = fs.readFileSync(process.argv[1], "utf8").trim().split(/\r?\n/);
const records = rows.map((line) => JSON.parse(line));
const created = records.find((record) => record.msg === "Order created");
if (!created?.requestId) throw new Error("Order service log has no requestId");
if (!records.some((record) => record.msg === "Request completed" && record.requestId === created.requestId)) {
  throw new Error("No request log shares the service requestId");
}
console.log(`Validated ${records.length} JSON log records and redaction for the order request.`);
' "$LOG_FILE"
