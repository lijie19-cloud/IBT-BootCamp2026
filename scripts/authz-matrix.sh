#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."
LOG_LEVEL=silent npm run test:e2e -- test/authz-matrix.e2e-spec.ts test/all-routes-authz.e2e-spec.ts
