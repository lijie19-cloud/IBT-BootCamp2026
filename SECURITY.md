# Security verification

## 2026-12-21

The Day 63 checks run in the end-to-end suite. The three Day 73 checks run in
`test/day73-security-events.e2e-spec.ts`. All requests use local test fixtures.

| # | Attack | Expected and observed result |
|---|---|---|
| 1 | Read another customer's order | 404, with ownership hidden. |
| 2 | Register with a staff role | 400, unknown field rejected. |
| 3 | Repeat failed login | Sixth attempt returns 429 and Retry-After. |
| 4 | Submit a 5 MB JSON body | 413, normalized response. |
| 5 | Customer deletes an order | 403. |
| 6 | Read a protected route without a token | 401. |
| 7 | Use an expired signed token | 401. |
| 8 | Request Swagger in production mode | 404. |
| 9 | Send an untrusted CORS preflight | No allow-origin header. |
| 10 | Inject an unexpected order-read error in the test | 500 with generic response and no stack. |
| 11 | Restaurant edits another restaurant's dish | 404. |
| 12 | Restaurant changes the dish restaurantId in a patch | 400. |
| 13 | Restaurant uploads an image for a foreign dish | 404 before file processing. |

## Reproduce

Start Redis using `docker compose up -d`, then run `npm run test:e2e`.
Checks 1–10 are in `test/authorization.e2e-spec.ts`,
`test/security.e2e-spec.ts` and `test/app.e2e-spec.ts`. The controlled 500
is injected in the test process. No public fault route is exposed.

The route policies are listed in [docs/route-policies.md](docs/route-policies.md).
The test suite also verifies two-client room isolation and one status event
queued by the listener. Local test credentials are synthetic and unavailable
in production.

## Verification results

The final candidate passed a fresh clone installation, build, 66 unit tests
and 217 end-to-end tests on 2026-12-21. The matrix includes 45 focused cells
and 135 exhaustive route and role cells. The local run used Redis 5.0.14.1,
which BullMQ warns is below its recommended 6.2 minimum. Use the Compose
Redis version for normal development.

The original production audit reported two moderate advisories through the
unused swagger-jsdoc dependency. It was removed in the final lockfile.
The final offline install reported zero vulnerabilities. An online audit
should be repeated before deployment.
