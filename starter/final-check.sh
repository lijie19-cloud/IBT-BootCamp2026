#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."
npm run build
npm test
npm run test:e2e
node scripts/import-openapi.mjs
node scripts/check-contract.mjs
