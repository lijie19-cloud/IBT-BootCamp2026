# Addis Eats API - Day 58, 59 & 60

A NestJS REST API exercise for restaurants, dishes, and orders, using DTO validation, dependency injection, in-memory repositories, and a consistent error response contract.

## Day 59 middleware exercise

Set `API_KEY` and `STAFF_API_KEY` in the environment before starting the server. Send either value in the `x-api-key` header. The regular key can access non-staff routes; the staff key can also delete orders. Missing keys return 401 and invalid keys return 403. Do not commit real keys.

Every route receives a caller-supplied or generated `x-request-id`. Requests that reach a handler are logged with the handler, outcome, duration, and request id. Requests time out after five seconds. `GET /api/v1/slow` deliberately waits for six seconds by default; set `SLOW_DELAY_MS` to change the service delay. `GET /api/v1/orders/by-area?area=bole` normalizes the area to `Bole` and rejects unsupported values.

See [requests-d59.http](requests-d59.http) for the twelve exercise calls.

## Day 60 logging and API documentation

The application uses Pino JSON logs. `LOG_LEVEL` controls the threshold (defaults to `info`); `pino-pretty` is enabled only when `NODE_ENV=development`. Authorization headers, `x-api-key`, and phone fields are redacted. Request IDs are returned in `x-request-id`, included in request logs, and available to service logs through asynchronous request context.

Swagger UI is available at `/docs` outside production, with its OpenAPI document at `/docs-json`. It documents the twelve public exercise endpoints, the `x-api-key` header scheme, request summaries, and failure responses. The root greeting route is intentionally excluded. When `NODE_ENV=production`, the docs routes are not registered. `openapi.json` is the committed export.

Run `starter/check-logs.sh` to send a sample order containing an Authorization header, API key, and phone number, then verify JSON log lines and redaction. It requires `curl` and Node.js.

## Run

```bash
npm install
npm run start:dev
```

The API base URL is `http://localhost:3000/api/v1`. See [docs/api-standard.md](docs/api-standard.md) for the design standard and [docs/api-route-audit.md](docs/api-route-audit.md) for the route audit.

## Orders endpoints

| Method | Endpoint | Description |
| --- | --- | --- |
| GET | `/api/v1/restaurants` | List restaurants |
| GET | `/api/v1/dishes` | List dishes; supports field projection and restaurant filtering |
| POST | `/api/v1/dishes` | Create a dish; returns `Location` |
| GET | `/api/v1/orders` | List orders with filters, pagination, and sorting |
| GET | `/api/v1/orders/:id` | Get one order |
| GET | `/api/v1/restaurants/:id/orders` | List a restaurant's orders (404 if the restaurant is missing) |
| PATCH | `/api/v1/orders/:id` | Update order fields, including status |
| DELETE | `/api/v1/orders/:id` | Delete an order idempotently; returns 204 |
| POST | `/api/v1/orders` | Create an order from menu dish IDs; total is computed by the server |

Order queries default to `limit=10`, `offset=0`, and ascending `id`; the maximum limit is 100. Use `sort=-totalSantim` for descending order. Filters accept comma-separated values.

## Collection response shape

Every collection endpoint returns a `Page<T>` envelope rather than a bare array. The `data` field contains the current page; `total` is the number of records after filtering and before pagination; `limit` and `offset` describe the requested page.

```json
{
  "data": [],
  "total": 14,
  "limit": 10,
  "offset": 0
}
```

## Storage and errors

Orders are seeded in memory and reset when the app restarts. Missing orders and restaurants return 404. Invalid query and body values return 400.

Every error response has `statusCode`, `message`, `path`, `timestamp`, and `requestId`. Unexpected failures return a generic 500 message while details stay in server logs. `POST /api/v1/orders` validates nested lines, accepts TeleBirr numbers in `09xxxxxxxx` or `+2519xxxxxxxx` format, and computes its total from menu prices. Four Sisters Restaurant is seeded closed to make the restaurant-state conflict reproducible.

## Exercise acceptance criteria

- [x] URI versioning uses default version `1`; resource paths without `/v1` return 404.
- [x] POST returns 201 and a `Location` header.
- [x] DELETE returns 204 on repeated calls.
- [x] Sorting uses `sort=-field`; multi-value filters use comma-separated values.
- [x] `GET /api/v1/dishes?fields=id,name` returns fewer properties than the default collection response.
- [x] Naming and response conventions are documented in `docs/api-standard.md`.
- [x] Errors use one five-field body, nested order lines are validated, and invalid status transitions return 409.
- [x] Order totals are computed from the selected restaurant's menu.
- [x] `starter/run-all.sh` compares twelve bad requests with `starter/expected.md` (requires the API running, `curl`, and `jq`).
- [x] Structured Pino logging uses `LOG_LEVEL`, request IDs, and redaction for credentials and phone fields.
- [x] `/docs` documents twelve endpoints with summaries, API-key authentication, and failure responses; it is disabled in production.
- [x] `openapi.json` is committed.
