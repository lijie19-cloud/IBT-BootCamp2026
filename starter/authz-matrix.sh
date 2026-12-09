#!/usr/bin/env bash
set -euo pipefail

base_url="${BASE_URL:-http://localhost:3000/api/v1}"
customer_email="${AUTHZ_CUSTOMER_EMAIL:-customer.one@example.test}"
customer_password="${AUTHZ_CUSTOMER_PASSWORD:-CustomerOne-D62-Test!}"
staff_email="${AUTHZ_STAFF_EMAIL:-staff@example.test}"
staff_password="${AUTHZ_STAFF_PASSWORD:-Staff-D62-Test!}"
courier_email="${AUTHZ_COURIER_EMAIL:-courier@example.test}"
courier_password="${AUTHZ_COURIER_PASSWORD:-Courier-D62-Test!}"
restaurant_email="${AUTHZ_RESTAURANT_EMAIL:-restaurant@example.test}"
restaurant_password="${AUTHZ_RESTAURANT_PASSWORD:-Restaurant-D62-Test!}"
temp_file="$(mktemp)"
trap 'rm -f "$temp_file"' EXIT
calls=0
failures=0

login() {
  local email="$1" password="$2"
  curl --silent --show-error --fail \
    -H 'Content-Type: application/json' \
    --data "$(jq -n --arg email "$email" --arg password "$password" '{email:$email,password:$password}')" \
    "$base_url/auth/login" | jq -er '.accessToken'
}

customer_token="$(login "$customer_email" "$customer_password")"
staff_token="$(login "$staff_email" "$staff_password")"
courier_token="$(login "$courier_email" "$courier_password")"
restaurant_token="$(login "$restaurant_email" "$restaurant_password")"

check() {
  local actor="$1" token="$2" rule="$3" method="$4" path="$5" expected="$6" body="${7:-}" expected_total="${8:-}"
  local status
  local args=(--silent --show-error --output "$temp_file" --write-out '%{http_code}'
    -X "$method" -H "Authorization: Bearer $token" -H 'Content-Type: application/json')
  if [[ -n "$body" ]]; then args+=(--data "$body"); fi
  status="$(curl "${args[@]}" "$base_url$path")"
  calls=$((calls + 1))
  if [[ "$status" != "$expected" ]]; then
    printf 'FAIL %-10s rule %s: expected %s, got %s\n' "$actor" "$rule" "$expected" "$status"
    failures=$((failures + 1))
    return
  fi
  if [[ -n "$expected_total" ]] && ! jq -e --argjson total "$expected_total" '.total == $total and (.data | type == "array")' "$temp_file" >/dev/null; then
    printf 'FAIL %-10s rule %s: collection total did not match %s\n' "$actor" "$rule" "$expected_total"
    failures=$((failures + 1))
    return
  fi
  printf 'PASS %-10s rule %s -> HTTP %s\n' "$actor" "$rule" "$status"
}

run_actor() {
  local actor="$1" token="$2" collection_status="$3" collection_total="$4" read_path="$5" read_status="$6" cancel_path="$7" cancel_status="$8" assigned_path="$9" assigned_status="${10}" transition_path="${11}" transition_status="${12}" dish_status="${13}" transition_body="${14}"
  check "$actor" "$token" 1 GET /orders "$collection_status" '' "$collection_total"
  check "$actor" "$token" 2 GET "$read_path" "$read_status"
  check "$actor" "$token" 3 PATCH "$cancel_path" "$cancel_status" '{"status":"CANCELLED"}'
  check "$actor" "$token" 4 PATCH "$assigned_path" "$assigned_status" '{"status":"DELIVERED"}'
  check "$actor" "$token" 5 PATCH "$transition_path" "$transition_status" "$transition_body"
  check "$actor" "$token" 6 PATCH /dishes/1 "$dish_status" '{"name":"Slide 16 test edit"}'
}

# Start from a newly restarted API so seeded order states are pristine.
run_actor customer "$customer_token" 200 7 /orders/1 200 /orders/1 200 /orders/1 404 /orders/9 404 403 '{"status":"DELIVERED"}'
run_actor staff "$staff_token" 200 14 /orders/2 200 /orders/11 200 /orders/8 200 /orders/12 200 403 '{"status":"PREPARING"}'
run_actor courier "$courier_token" 403 '' /orders/1 403 /orders/3 404 /orders/3 200 /orders/4 409 403 '{"status":"DELIVERED"}'
run_actor restaurant "$restaurant_token" 403 '' /orders/1 403 /orders/1 403 /orders/1 403 /orders/1 403 200 '{"status":"DELIVERED"}'

if [[ "$calls" -ne 24 ]]; then
  printf 'FAIL expected 24 rule calls, made %s\n' "$calls" >&2
  exit 1
fi
if [[ "$failures" -gt 0 ]]; then
  printf '%s of 24 authorization checks failed.\n' "$failures" >&2
  exit 1
fi
printf 'All 24 authorization checks matched rules.md.\n'
