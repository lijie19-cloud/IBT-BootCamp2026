# Addis Eats API

NestJS API for Addis Eats. Protected endpoints use short-lived bearer access tokens. Create an account with `POST /api/v1/auth/register`, then send the returned `accessToken` as `Authorization: Bearer <token>`. Public endpoints include restaurant listings and the authentication routes.

Set `ACCESS_TOKEN_SECRET` and `REFRESH_TOKEN_SECRET` to different, strong random values before starting in production. `.env.example` contains empty placeholders; local development generates ephemeral process-only values when either is unset, so tokens stop working after a restart.

`POST /api/v1/auth/login` accepts an email and password and returns an access token and rotating refresh token. `POST /api/v1/auth/refresh` accepts `{ "refreshToken": "..." }`, verifies its stored SHA-256 hash, and rotates both tokens. `GET /api/v1/auth/me` returns the authenticated user's safe profile. Passwords are stored using Argon2id; password and refresh hashes are never returned.

Order deletion remains restricted to users with the `staff` role. Swagger UI is available at `/docs` outside production, with bearer authentication documented in the OpenAPI document at `/docs-json`.

Pino logs redact authorization headers and password/token fields. Request IDs are returned in `x-request-id` and included in request logs.
For the supplied flow script, run the server with ACCESS_TOKEN_TTL_SECONDS=3 so the expiry step completes quickly, then run ash starter/auth-flow.sh.
