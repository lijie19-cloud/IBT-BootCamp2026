#!/usr/bin/env bash
set -euo pipefail

# The slide-24 cases run as end-to-end requests with seeded identities. The
# controlled 500 case injects a failure in the test process instead of adding
# a public fault route to the API.
cd "$(dirname "$0")/.."
LOG_LEVEL=silent npm run test:e2e -- --reporter=dot
