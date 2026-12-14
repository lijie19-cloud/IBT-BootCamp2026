# Addis Eats API

## Authorization rules

Order authorization and 403/404 behavior are documented in [api-standard.md](docs/api-standard.md) and [starter/rules.md](starter/rules.md). Local and test startup seed the four role fixtures plus a second customer; production startup skips them. These deterministic accounts and their test-only passwords are defined in `src/auth/users.seed.ts`.

To verify the 24 role/rule combinations, start the API in local mode, then run `bash starter/authz-matrix.sh`. The matrix changes seeded order statuses, so restart the API before running it again. It needs `bash`, `curl`, and `jq`; set `BASE_URL` to use another local API address.

NestJS API for Addis Eats. Protected endpoints use short-lived bearer access tokens. Create an account with `POST /api/v1/auth/register`, then send the returned `accessToken` as `Authorization: Bearer <token>`. Public endpoints include restaurant listings and the authentication routes.

Set `ACCESS_TOKEN_SECRET` and `REFRESH_TOKEN_SECRET` to different, strong random values before starting in production. `.env.example` contains empty placeholders; local development generates ephemeral process-only values when either is unset, so tokens stop working after a restart.

`POST /api/v1/auth/login` accepts an email and password and returns an access token and rotating refresh token. `POST /api/v1/auth/refresh` accepts `{ "refreshToken": "..." }`, verifies its stored SHA-256 hash, and rotates both tokens. `GET /api/v1/auth/me` returns the authenticated user's safe profile. Passwords are stored using Argon2id; password and refresh hashes are never returned.

Order deletion remains restricted to users with the `staff` role. Swagger UI is available at `/docs` outside production, with bearer authentication documented in the OpenAPI document at `/docs-json`.

Pino logs redact authorization headers and password/token fields. Request IDs are returned in `x-request-id` and included in request logs.

## Live order status

Connect to the Socket.IO `/orders` namespace with the access token in `auth.token`. Authenticated sockets join their `user:{id}` room; restaurant accounts also join `restaurant:{id}`. Send `watchOrder` with `{ "orderId": 1 }` to request an order room. The gateway checks `OrderPolicy` first and returns the same `Order not found` response for missing and unauthorized orders.

After a status PATCH persists, `OrdersService` emits the `order.status-changed` application event. The gateway forwards that fact to the order and restaurant rooms. Open `/live.html` on the running API to use the two-account client: customer one can watch seeded order 1, customer two is denied, and staff can PATCH status to show the live update. Reconnects rejoin account rooms, reissue the current watch, and fetch the current order status.

Security middleware uses Helmet (including HSTS), an explicit comma-separated `CORS_ORIGINS` allowlist, a 100 KB request-body limit, and a 300 requests/minute default throttle. Registration, login, and refresh are limited to 5 requests/minute per client IP; the public restaurant collection allows up to 500 reads/minute to meet catalog traffic needs. `GET /api/v1/health` is exempt from throttling. A 429 response includes `Retry-After` and the standard five-field error body.
For the supplied flow script, run the server with ACCESS_TOKEN_TTL_SECONDS=3 so the expiry step completes quickly, then run ash starter/auth-flow.sh.
# Support message triage

`POST /api/v1/support-messages` accepts a message and returns `201 Created` with an ID and a pending triage result. Classification runs after the response, and `GET /api/v1/support-messages/:id` returns the latest status/result. Support messages and queue state are stored in Redis so they survive API restarts. Configure `REDIS_URL` before starting the API. Redis is required for order creation because the API only accepts an order after its confirmation job is persisted; if enqueueing fails, the in-memory order is rolled back and the request fails with 503.

Without `AI_PROVIDER_TOKEN`, triage uses `FakeAiService` and makes no network requests. Set `AI_PROVIDER_TOKEN` to enable the OpenAI-compatible provider; optionally set `AI_PROVIDER_URL` and `AI_MODEL`. Provider calls have a 4 second timeout and a `max_tokens` ceiling of 128. Provider failures retry five times with exponential backoff before the record is marked for manual review.

The system prompt is loaded at startup from `prompts/triage.system.md`. Customer name and phone fields are never sent to the classifier; names, phone numbers, and email addresses appearing in the message are redacted before classification.

Malformed/non-JSON output, an unsupported category, invalid result fields, or provider errors all produce the same safe result: category `other`, confidence `0`, `fallback: true`, and a manual-review reason. The accepted categories are `order_status`, `delivery`, `payment`, `account`, `food_quality`, and `other`.

Run `npm run triage:score` to evaluate `starter/triage.cases.json` against the offline fake. It prints the score and checks the six prompt-injection examples.

## Background jobs and event-loop demo

Start Redis before the API (`REDIS_URL=redis://127.0.0.1:6379`). Order confirmations, support triage, and the weekly orphan sweep run on BullMQ workers with five attempts and exponential backoff. Jobs remain in Redis after completion or failure for inspection. Every worker logs completed and failed jobs with the job ID, attempt count, and duration. The console mailer writes a stable idempotency-keyed file under `tmp/mail`, and the notification worker records successful order confirmation keys in Redis.

The scheduler enqueues `sweep-orphans` at midnight each Sunday in `Africa/Addis_Ababa`; the worker removes only unreferenced local uploads older than one hour. Date-based job IDs deduplicate scheduler ticks across API instances. `npm run start:prod` enables Nest shutdown hooks; a graceful SIGTERM drains active workers, while a forced process kill leaves BullMQ jobs to be recovered and retried after the stalled-job lock expires.

Event-loop delay is logged every ten seconds as mean and p99 milliseconds. Compare `GET /api/v1/block/blocking?ms=1000` with `GET /api/v1/block/worker?ms=1000`; the first intentionally blocks the request thread, while the second runs the same delay on a worker thread. Both demo routes are public and capped at ten seconds.

Set `MAILER_MODE=broken` to exercise the five-attempt retry and failed-job path, then restore `MAILER_MODE=console` and restart the API. Run `bash starter/job-matrix.sh` for the eight-scenario manual acceptance walkthrough.

## Postman acceptance suite

The [Addis Eats Collection](postman/collections/addis-eats.collection.json) is generated from this repository's `openapi.json` by `npm run postman:build`. It has 39 requests in numbered folders, including ten security checks in folder 04. Each request checks a named HTTP status and response shape; at least half expect a refusal. The suite logs in as the seeded customer and staff, captures their tokens, discovers resource IDs from API responses, and polls queued support triage immediately until it is classified.

For a fresh local run, install dependencies with `npm install`, start Redis, then start the API in another terminal with `npm run start:dev`. Local startup seeds the customer and staff fixtures. Run `npm run postman:test`; this creates the ignored `postman/environments/local.json` from the empty `local.example.json`, reads the local-only fixture credentials from `src/auth/users.seed.ts`, and saves the HTML report to `postman/reports/local-newman-report.html`. The command exits nonzero if any assertion fails. Import the collection and either environment example into Postman to inspect or run requests manually.

For staging, copy `postman/environments/staging.example.json` to the ignored `postman/environments/staging.json`, fill the base URL and test account credentials, then run `npm run postman:test:staging`. Do not commit real environment JSON files; both real environment files and generated reports are gitignored.

Folder 04 includes the 50-ID enumeration, role assignment, login throttling, oversized body, order deletion, missing and stale-token refusals, production docs, CORS, and safe-error checks. The API has no HTTP route that can force an internal 500, and local signing secrets are process-only; those two checks verify a safe timeout response and a 401 for a stale token value rather than forcing a 500 or validating token expiry. This avoids adding a public fault-injection route or committing signing secrets.
