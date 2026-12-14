#!/usr/bin/env bash
set -eu
cd "$(dirname "$0")/.."

count() {
  label="$1"; shift
  if output=$("$@" 2>/dev/null); then
    value=$(printf '%s\n' "$output" | awk 'NF { n++ } END { print n+0 }')
  else
    value=0
  fi
  printf '%-38s %s\n' "$label" "$value"
}

rg_count() {
  label="$1"; pattern="$2"; path="$3"; exclude="$4"
  if [ -n "$exclude" ]; then
    value=$(rg -n "$pattern" "$path" -g "!$exclude" 2>/dev/null | wc -l | tr -d ' ' || true)
  else
    value=$(rg -n "$pattern" "$path" 2>/dev/null | wc -l | tr -d ' ' || true)
  fi
  printf '%-38s %s\n' "$label" "${value:-0}"
}

rg_count 'process.env outside config' 'process\.env' src 'src/config/configuration.ts'
rg_count 'localhost in src' 'localhost' src ''
rg_count 'TODO / FIXME / XXX' 'TODO|FIXME|XXX' src ''
rg_count 'console.log in src' 'console\.log' src ''
rg_count 'ApiKeyGuard in src' 'ApiKeyGuard' src ''
rg_count 'Forbidden/NotFound exception sites' 'ForbiddenException|NotFoundException' src ''
rg_count 'HttpException outside filters' 'HttpException' src 'src/common/filters/**'
rg_count 'santim formatting candidates' 'santim|/ 100|toFixed\(2\)' src ''
rg_count 'forwardRef in src' 'forwardRef' src ''
printf '%-38s %s\n' 'Route auth review findings' "${ROUTE_AUTH_FINDINGS:-0}"
printf '%-38s %s\n' 'DTO validation review findings' "${DTO_VALIDATION_FINDINGS:-0}"
printf '%-38s %s\n' 'API consistency review findings' "${API_CONSISTENCY_FINDINGS:-0}"
