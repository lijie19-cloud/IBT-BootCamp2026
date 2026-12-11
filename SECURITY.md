# Day 63 API security findings

## Scope and method

The ten attacks below follow slide 24 of the supplied Day 63 deck. They run as end-to-end HTTP requests against an in-process Nest application using the seeded accounts and orders. The tests configure the controls under test. Attack 10 injects an unexpected `TypeError` in the test process because the API has no public route intended to generate a server failure.

## Ten attacks

| # | Attack | What actually happened | What changed |
| --- | --- | --- | --- |
| 1 | Customer two requested `GET /api/v1/orders/1`, owned by customer one. | The API returned 404, hiding the other customer's order. | Kept the ownership policy and its 404 response for stranger orders. |
| 2 | Registered with `roles: ["staff"]` using `starter/bad-bodies/mass-assignment.json`. | The global validation pipe returned 400 and identified the unrecognized `roles` property. | Kept `whitelist` plus `forbidNonWhitelisted`; registration assigns only the `customer` role in service code. |
| 3 | Sent six invalid login attempts in sequence. | Attempts one through five returned 401. Attempt six returned 429 with a positive `Retry-After`, the five-field Day 58 error body, and the supplied request ID. | Set login, registration, and refresh to a strict 5 requests per minute. |
| 4 | Sent a 5 MB JSON body. | The parser refused it with 413 and the standard error shape; no parser internals were returned. | Capped JSON and URL-encoded bodies at 100 KB and normalized parser errors. |
| 5 | A customer tried `DELETE /api/v1/orders/1`. | The API returned 403 before deletion. | Kept deletion restricted to the `staff` role. |
| 6 | Requested a protected resource without an `Authorization` header. | The API returned 401. | Kept the global JWT guard on protected routes. |
| 7 | Requested `/api/v1/auth/me` with a signed but expired access token. | The API returned 401. | Kept JWT expiry verification enabled. |
| 8 | Requested `/docs` with production mode configured. | The API returned 404; Swagger routes were not registered. | Kept Swagger disabled in production. |
| 9 | Sent an `OPTIONS` preflight from `https://evil.example`. | It received no `Access-Control-Allow-Origin`; the allowlisted origin received the configured methods and credentials. | Read allowed origins from `CORS_ORIGINS`; configured credentials, methods, and allowed headers explicitly. |
| 10 | Forced an unexpected `TypeError` while reading an order, then inspected the response. | The API returned 500 with a generic message and no stack trace or injected error detail. | Kept internal details in server logs and returned the standard five-field error shape. |

## Additional acceptance checks

- Helmet is applied before routing. The health response carried HSTS and no `X-Powered-By` header.
- The public restaurant list completed 400 reads within the test's one-minute throttle window. Its route ceiling is 500 per minute to allow that acceptance burst; other routes use the global 300 per minute limit. The dishes check allowed 300 requests and throttled request 301.
- More than 300 health checks succeeded because `/api/v1/health` has `@SkipThrottle()`.
- The supplied `starter/bad-bodies/nosql-login.json` operator-shaped credentials returned 400. Create services assign allowed fields explicitly instead of spreading request bodies.
- The 5 MB payload is generated in the test rather than stored as a multi-megabyte fixture. The CORS browser fixture is `starter/cors-test.html`.

## Verification

`starter/attack.sh` runs `LOG_LEVEL=silent npm run test:e2e -- --reporter=dot`. The sandbox denied starting Git Bash, so this run used that same npm command directly; it completed with 27 passing tests across three files. `npm run build` also completed successfully. These were in-process tests, not requests sent through a separately launched server with `curl`.
