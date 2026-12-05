# Addis Eats API - Day 57

A NestJS REST API exercise for restaurants, dishes, and orders, using DTO validation, dependency injection, and in-memory repositories.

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

## Exercise acceptance criteria

- [x] URI versioning uses default version `1`; resource paths without `/v1` return 404.
- [x] POST returns 201 and a `Location` header.
- [x] DELETE returns 204 on repeated calls.
- [x] Sorting uses `sort=-field`; multi-value filters use comma-separated values.
- [x] `GET /api/v1/dishes?fields=id,name` returns fewer properties than the default collection response.
- [x] Naming and response conventions are documented in `docs/api-standard.md`.
