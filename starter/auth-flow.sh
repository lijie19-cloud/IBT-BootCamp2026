#!/usr/bin/env bash
set -euo pipefail

BASE_URL="${BASE_URL:-http://localhost:3000/api/v1}"
EMAIL="auth-flow-$(date +%s)-$RANDOM@example.test"
PASSWORD="$(openssl rand -hex 16)"

curl -fsS "$BASE_URL/restaurants" >/dev/null
orders_without_token="$(curl -sS -o /dev/null -w '%{http_code}' "$BASE_URL/orders")"
test "$orders_without_token" = 401

register="$(curl -fsS -X POST "$BASE_URL/auth/register" \
  -H 'content-type: application/json' \
  -d "{\"email\":\"$EMAIL\",\"password\":\"$PASSWORD\"}")"
printf '%s' "$register" | jq -e '.user.email and .accessToken and .refreshToken and (.user | has("passwordHash") | not)' >/dev/null
duplicate_status="$(curl -sS -o /dev/null -w '%{http_code}' -X POST "$BASE_URL/auth/register" \
  -H 'content-type: application/json' \
  -d "{\"email\":\"$EMAIL\",\"password\":\"$PASSWORD\"}")"
test "$duplicate_status" = 409

login="$(curl -fsS -X POST "$BASE_URL/auth/login" \
  -H 'content-type: application/json' \
  -d "{\"email\":\"$EMAIL\",\"password\":\"$PASSWORD\"}")"
access="$(printf '%s' "$login" | jq -er '.accessToken')"
refresh="$(printf '%s' "$login" | jq -er '.refreshToken')"
me="$(curl -fsS "$BASE_URL/auth/me" -H "Authorization: Bearer $access")"
printf '%s' "$me" | jq -e 'has("id") and has("email") and has("roles") and (has("passwordHash") | not) and (has("refreshHash") | not)' >/dev/null

curl -fsS "$BASE_URL/orders" -H "Authorization: Bearer $access" >/dev/null
header="${access%%.*}"
tail="${access#*.}"
signature="${tail#*.}"
tampered_token="$header.eyJzdWIiOiJ0YW1wZXJlZCJ9.$signature"
tampered_status="$(curl -sS -o /dev/null -w '%{http_code}' "$BASE_URL/orders" -H "Authorization: Bearer $tampered_token")"
test "$tampered_status" = 401
sleep 4
expired_status="$(curl -sS -o /dev/null -w '%{http_code}' "$BASE_URL/orders" -H "Authorization: Bearer $access")"
test "$expired_status" = 401

rotated="$(curl -fsS -X POST "$BASE_URL/auth/refresh" \
  -H 'content-type: application/json' \
  -d "{\"refreshToken\":\"$refresh\"}")"
new_access="$(printf '%s' "$rotated" | jq -er '.accessToken')"
new_refresh="$(printf '%s' "$rotated" | jq -er '.refreshToken')"
test "$refresh" != "$new_refresh"
curl -fsS "$BASE_URL/orders" -H "Authorization: Bearer $new_access" >/dev/null

stale_status="$(curl -sS -o /dev/null -w '%{http_code}' -X POST "$BASE_URL/auth/refresh" \
  -H 'content-type: application/json' -d "{\"refreshToken\":\"$refresh\"}")"
test "$stale_status" = 401
printf '%s\n' 'Auth flow passed: register, login, protected call, expiry, and refresh rotation.'
