# Addis Eats API

NestJS REST API capstone for Addis Eats. It demonstrates restaurant and dish discovery, customer orders, role-based access, uploads, notifications, real-time order events, and asynchronous support triage.

## Requirements

- Node.js 22 or newer and npm.
- Docker Desktop with Compose, for Redis.
- Git.

## Getting started

```powershell
git clone <repository-url> addis-eats-api
cd addis-eats-api
Copy-Item .env.example .env
docker compose up -d redis
npm ci
npm run seed
npm run start:dev
```

The API listens on `http://localhost:3000`. The seed command builds the project and verifies that the deterministic local fixtures can be applied twice. The in-memory repositories initialize the same fixtures each time the API starts. Redis stores BullMQ jobs and support message state. To stop Redis, run `docker compose down`.

### Redis connection on Windows

If startup reports `Redis is unavailable at 127.0.0.1:6379`, start Docker Desktop and wait for its engine to be ready. In CMD or PowerShell, run these commands from the project folder.

```text
docker compose up -d redis
docker compose ps
docker compose exec redis redis-cli ping
npm run start:dev
```

The ping should return `PONG`. If you already have a Redis server, set `REDIS_URL` in `.env` to its connection URL and start the API. Use `redis://` for an unencrypted connection or `rediss://` for TLS. Keep credentials out of Git. Redis is required for queues and support triage.

For a clean-clone check, follow these commands in a new folder with no existing `.env`, `node_modules`, or Redis container. The same Newman run described under Testing is the final check; do not rely on values exported in your current shell.

## Accounts

Local and test environments seed these synthetic accounts. Do not use them outside local development.

| Email | Role | Password |
|---|---|---|
| `customer.one@example.test` | customer | `CustomerOne-D62-Test!` |
| `customer.two@example.test` | customer | `CustomerTwo-D62-Test!` |
| `courier@example.test` | courier | `Courier-D62-Test!` |
| `restaurant@example.test` | restaurant | `Restaurant-D62-Test!` |
| `staff@example.test` | staff | `Staff-D62-Test!` |

## Testing

With Redis running and the API available in a second terminal:

```powershell
npm test
npm run test:e2e
npm run postman:test
bash starter/audit.sh
```

`npm run postman:test` runs the checked-in collection with Newman against `http://localhost:3000`, writes a local HTML report under `postman/reports`, and exits nonzero on a failed assertion. The generated report and local environment file are ignored by Git. `npm run seed` is safe to repeat.

## API documentation

Swagger UI is at `http://localhost:3000/docs` in local development. `openapi.json` is the checked-in API contract. Protected HTTP routes use `Authorization: Bearer <accessToken>`. Login and registration are under `/api/v1/auth`; health is `/api/v1/health`.

## Architecture

`AppModule` composes the feature modules and declares the request pipeline in order: throttle, authenticate, authorize, log, time out, normalize errors, and validate input. `src/config/configuration.ts` loads `.env`, validates settings at startup, and is the only source file that reads `process.env`. `INVENTORY.md` lists the fourteen concerns and owners; [docs/module-graph.md](docs/module-graph.md) shows the module imports. The photographed hand-drawn graph belongs alongside that source diagram when available.

## Decisions and known gaps

- Currency amounts are integer santim; formatting goes through `src/common/format-etb.ts`.
- Reading another customer's order returns 404 so callers cannot distinguish a missing order from one they may not access.
- Jobs are persisted before an order request succeeds; Redis is therefore required for order creation.
- Local fixture accounts are not created in production. Production startup requires distinct token secrets of at least 32 characters.

See [GAPS.md](GAPS.md) for current limitations and their reasons. The API's route and authorization conventions are in [docs/api-standard.md](docs/api-standard.md).

## API contract and demonstration

Open `/docs` for request examples, authentication and failure responses.
The checked-in `openapi.json` can be imported into Postman. The generated
`addis-eats.openapi.postman_collection.json` uses `baseUrl` and
`accessToken` collection variables. For file uploads, select a local PNG or
JPEG in Postman. Keep tokens in a local environment.

After changing controllers or DTOs, rebuild and regenerate the contract.

```powershell
npm run build
node scripts/export-openapi.mjs
node scripts/import-openapi.mjs
node scripts/check-contract.mjs
```

The exporter needs Redis available. Review and commit the generated files.
Follow [demo.md](demo.md) for the eight-step demonstration. It records one
request ID across the order and its notification job. See
[the observer protocol](starter/readme-observer.md) for the independent
README test.

## Day 73 verification

Start Redis with `docker compose up -d`, then run `npm ci`, `npm run build`,
`npm test` and `npm run test:e2e`.

Run the authorization matrices with
`npm run test:e2e -- test/authz-matrix.e2e-spec.ts test/all-routes-authz.e2e-spec.ts`.
See [route policies](docs/route-policies.md), [security results](SECURITY.md)
and [known exclusions](GAPS.md).

For the local room demonstration, start the API and open
`/restaurant-room.html` in two browsers. Sign in with the local fixtures
`restaurant@example.test` and `restaurant.two@example.test` using the passwords
in `src/auth/users.seed.ts`. Update dish 1 from the first browser. Only that
browser should receive the event. If the demo origin differs from the API
origin, configure `CORS_ORIGINS` accordingly. The automated equivalent is
`test/restaurant-room.e2e-spec.ts` with two authenticated Socket.IO clients.
