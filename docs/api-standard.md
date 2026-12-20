# Addis Eats API Standard

## Naming

- Use lowercase plural nouns for collection resources and their singular identifiers: `/dishes`, `/orders`, `/orders/:id`.
- Use lowercase path segments; separate multiple words with hyphens.
- Keep resource paths noun-based; do not use operation verbs such as `get`, `create`, or `delete`.
- Use a collection noun for a resource family and an identifier for one member.
- Nest a resource only when its parent scopes the collection: `/restaurants/:id/orders`.
- Use query parameters for collection filters; do not encode a changing state such as `pending` as a path segment.
- Do not put verbs or field names in action paths. Update an order representation with `PATCH /orders/:id`.
- Use camelCase for JSON and query field names, matching the TypeScript representation (`restaurantId`, `totalSantim`).
- Identifiers are path segments; filters and representation controls are query parameters.
- Use the same resource noun consistently across GET, POST, PATCH, and DELETE operations.

## Versioning

URI versioning is enabled with default version `1`. The global `/api` prefix is followed by `/v1`, so clients use `/api/v1/...`. Unversioned resource paths are not supported and return 404.

## Methods

| Method | Meaning |
| --- | --- |
| GET | Read a collection or one resource; no state change |
| POST | Create a resource in a collection |
| PATCH | Partially update the resource identified by the path |
| DELETE | Remove the identified resource; repeating the request has the same result |

Every successful create returns 201 and a `Location` header with the created resource URI. A successful delete returns 204 with no body, including when the resource was already absent.

## Response shapes

- Single-resource GET and POST return one JSON object.
- Collection GETs return a page envelope: `{ "data": [], "total": 14, "limit": 10, "offset": 0 }`. `total` is calculated after filters and before pagination. Dish collection fields can be projected with `fields`.
- PATCH returns the updated order object.
- 204 responses have an empty body.

## Query controls

The reserved query names are `fields`, `sort`, `limit`, and `offset`. Resource filters use other names, including `status`, `area`, and `restaurantId`; unknown names are rejected.

- `sort=field` sorts ascending; `sort=-field` sorts descending. Orders support `id`, `totalSantim`, `restaurantId`, `status`, and `area`.
- Multi-value filters use one comma-separated parameter, for example `status=PENDING,READY` and `area=Bole,Piassa`. Matching any supplied value includes a record.
- Collection pagination defaults to `limit=10` and `offset=0`; `limit` must be from 1 through 100 and `offset` must be non-negative.
- `fields` is supported on `GET /api/v1/dishes`; accepted fields are `id`, `name`, `priceSantim`, and `restaurantId`. For example, `?fields=id,name` omits the other properties.

## Status codes

| Code | Use |
| --- | --- |
| 401 | A protected route has no valid bearer token |
| 403 | The authenticated user's role cannot use the route |
| 200 | Successful GET or PATCH |
| 201 | Resource created by POST; includes `Location` |
| 204 | Resource deleted; empty response body; repeated DELETE is also 204 |
| 400 | Invalid body, unknown query name, or invalid query value |
| 404 | Unknown resource or unsupported/unversioned URI |
| 409 | The resource exists but its current state prevents the requested change |
| 422 | The request is well-formed, but a requested dish does not belong to the selected restaurant |
| 500 | Unexpected server failure; the response contains a generic message |

## Error responses

Every error response uses the same five fields, including framework errors and unexpected failures:

```json
{
  "statusCode": 400,
  "message": "Enter a TeleBirr number as 09xxxxxxxx or +2519xxxxxxxx.",
  "path": "/api/v1/orders",
  "timestamp": "2026-12-06T10:00:00.000Z",
  "requestId": "a-request-id"
}
```

Validation messages identify the field to correct. Nested order-line errors use dotted paths such as `lines.0.dishId`. The API reuses a non-empty `x-request-id` request header or generates a request ID. Unexpected failures return a generic message; diagnostic details are written to the server log and never included in the response.

## Creating orders

`POST /api/v1/orders` accepts `restaurantId`, `customerName`, a delivery `area`, `teleBirrNumber`, and a non-empty `lines` array. Each line has a `dishId` and quantity from 1 through 20. TeleBirr numbers use `09xxxxxxxx` or `+2519xxxxxxxx`; dish santim prices must be whole numbers from 1 through 10,000,000. Each dish may appear once in `lines`; increase its quantity on that line instead.

The service checks that the restaurant exists, is open, and owns each requested dish before computing `totalSantim` from menu prices and saving the order. Restaurant state conflicts return 409, and a dish belonging to another restaurant returns 422. The client cannot supply `totalSantim`. Duplicate dish IDs are a cross-field list rule attached to `lines`, because the client can fix the repeated entries in one place by combining their quantities.

Order access follows the rules in `starter/rules.md`. A customer who requests another customer's order receives 404, so the API does not reveal whether that order exists. A caller with an authenticated but disallowed role receives 403. A customer's attempt to cancel their own non-pending order, or a courier's invalid transition on an assigned order, receives 409 because the resource exists but its state blocks the action.

`GET /api/v1/orders` applies the same ownership boundary to the collection: customers see only their orders, while staff see all orders. Restaurant owners can update dishes only when the dish's restaurant matches their `restaurantId` claim. Local and test startup seed four role fixtures and a second customer; production startup skips these fixtures.

Order status transitions are enforced in the service: `PENDING` can move to `CONFIRMED` or `CANCELLED`; `CONFIRMED` to `PREPARING`; `PREPARING` to `READY`; `READY` to `ON_THE_WAY`; and `ON_THE_WAY` to `DELIVERED`. `DELIVERED` and `CANCELLED` are terminal. A disallowed transition returns 409. Each new order line stores `unitPriceSantim` at creation.

## Logout

`POST /api/v1/auth/logout` requires a bearer token and returns 204. It revokes the stored refresh token. Existing access tokens remain valid until their expiry.
