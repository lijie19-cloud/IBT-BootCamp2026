#!/usr/bin/env bash
set -euo pipefail

base_url="${BASE_URL:-http://localhost:3000/api/v1/orders}"
expected_file="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)/expected.md"
body_dir="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)/bad-requests"
failures=0

while IFS=$'\t' read -r filename expected_status expected_message; do
  [[ -z "${filename}" ]] && continue
  request_id="day58-${filename%.json}"
  response="$(curl --silent --show-error \
    -H 'Content-Type: application/json' \
    -H "x-request-id: ${request_id}" \
    --data-binary "@${body_dir}/${filename}" \
    --write-out $'\n%{http_code}' \
    "${base_url}")" || true
  status="${response##*$'\n'}"
  body="${response%$'\n'*}"

  actual_message="$(jq -r '.message' <<<"${body}" | tr '\n' ' ')"
  shape_ok="$(jq -r '((keys | sort) == ["message", "path", "requestId", "statusCode", "timestamp"]) and (.path | type == "string") and (.timestamp | type == "string") and (.requestId | type == "string") and ((tostring | test("stack|TypeError"; "i")) | not)' <<<"${body}")"

  printf '%s -> HTTP %s: %s\n' "${filename}" "${status}" "${actual_message}"
  if [[ "${status}" != "${expected_status}" || "${actual_message}" != "${expected_message}" || "${shape_ok}" != "true" ]]; then
    printf '  expected HTTP %s and: %s\n' "${expected_status}" "${expected_message}" >&2
    failures=$((failures + 1))
  fi
done < "${expected_file}"

if (( failures > 0 )); then
  printf '%s of 12 requests did not match expected.md\n' "${failures}" >&2
  exit 1
fi

printf 'All 12 error responses matched expected.md.\n'
