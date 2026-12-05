# Addis Eats API - Day 56

A NestJS REST API exercise for restaurants, dishes, and orders, using DTO validation, dependency injection, and in-memory repositories.

## Run

```bash
npm install
npm run start:dev
```

The API base URL is `http://localhost:3000/api`.

## Orders endpoints

| Method | Endpoint | Description |
| --- | --- | --- |
| GET | `/api/orders` | List orders with optional `status` and `area` filters, pagination, and sorting |
| GET | `/api/orders/pending` | List pending orders |
| GET | `/api/orders/:id` | Get one order |
| GET | `/api/restaurants/:id/orders` | List a restaurant's orders (404 if the restaurant is missing) |
| PATCH | `/api/orders/:id/status` | Update an order status |
| DELETE | `/api/orders/:id` | Delete an order; returns 204 with an empty body |

`FindOrdersQuery` defaults to `limit=10`, `offset=0`, and `sort=asc`. The maximum limit is 100. Sort is by order ID and accepts `asc` or `desc`. Valid statuses are `PENDING`, `CONFIRMED`, `PREPARING`, `READY`, and `DELIVERED`.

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

- [x] The static `/orders/pending` route is declared before `/orders/:id`.
- [x] `limit` is validated with a maximum of 100.
- [x] A missing restaurant is validated before its orders are listed.
- [x] Delete returns 204 with no response body.
- [x] Every collection endpoint returns `Page<T>`.
