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

`POST /api/v1/support-messages` accepts a message and returns `201 Created` with an ID and a pending triage result. Classification runs after the response, and `GET /api/v1/support-messages/:id` returns the latest status/result. The current exercise implementation stores messages in process memory.

Without `AI_PROVIDER_TOKEN`, triage uses `FakeAiService` and makes no network requests. Set `AI_PROVIDER_TOKEN` to enable the OpenAI-compatible provider; optionally set `AI_PROVIDER_URL` and `AI_MODEL`. Provider calls have a 4 second timeout and a `max_tokens` ceiling of 128.

The system prompt is loaded at startup from `prompts/triage.system.md`. Customer name and phone fields are never sent to the classifier; names, phone numbers, and email addresses appearing in the message are redacted before classification.

Malformed/non-JSON output, an unsupported category, invalid result fields, or provider errors all produce the same safe result: category `other`, confidence `0`, `fallback: true`, and a manual-review reason. The accepted categories are `order_status`, `delivery`, `payment`, `account`, `food_quality`, and `other`.

Run `npm run triage:score` to evaluate `starter/triage.cases.json` against the offline fake. It prints the score and checks the six prompt-injection examples.
