#!/usr/bin/env bash
set -euo pipefail

BASE_URL="${BASE_URL:-http://localhost:3000}"
API="$BASE_URL/api/v1"

cat <<EOF
Day 68 job matrix (eight scenarios)
API: $API
Redis: ${REDIS_URL:-redis://127.0.0.1:6379}

Run each scenario and compare the observed result with its expected result.
The worker shares the API process; use a forced process kill for the crash case.

1. Blocking route: request /api/v1/block/blocking?ms=1000 and check the next
   ten-second Event loop lag p99 log. Expect a visible lag spike and delayed health request.
2. Worker route: request /api/v1/block/worker?ms=1000. Expect the health request
   to remain responsive and lag to stay near baseline.
3. Retry policy: start with MAILER_MODE=broken, create an order, and watch logs.
   Expect five failed attempts, exponential delays, then a failed queue record.
4. Restart recovery: while a notification is delayed between retries, force-kill
   the API process, restart it, and wait for recovery. Expect the job to resume.
5. Idempotent duplicate: enqueue two notification jobs for the same order using
   distinct BullMQ job IDs. Expect one confirmation file and a duplicate-skipped log.
6. Triage queue: POST /api/v1/support-messages, then GET the returned ID.
   Expect immediate pending status followed by a classified result.
7. Scheduled sweep: inspect OrphanSweepScheduler's Sunday 00:00 Africa/Addis_Ababa
   tick or invoke enqueueWeeklySweep from a debugger. Expect a dated queue job; the
   scheduler must not delete files itself.
8. Job observability and shutdown: complete one healthy job, fail one broken job,
   then stop the API with SIGTERM. Expect completed/failed logs and graceful drain.

Useful requests:
  curl -i "$API/block/blocking?ms=1000"
  curl -i "$API/block/worker?ms=1000"
  curl -i -X POST "$API/support-messages" -H 'Content-Type: application/json' \\
    -d '{"message":"My delivery is late"}'

The seeded customer login for creating orders is customer.one@example.test /
CustomerOne-D62-Test! in local mode. Do not use the demo account in production.
EOF
