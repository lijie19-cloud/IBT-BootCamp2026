# Route naming audit

The nine routes below are the routes present before this redesign. The final column records each rename; unchanged routes passed the naming rules in `api-standard.md`.

| # | Original route | Naming result | Final route |
| --- | --- | --- | --- |
| 1 | `GET /dishes` | Pass: plural collection noun | `GET /api/v1/dishes` |
| 2 | `GET /dishes/:id` | Pass: collection noun plus identifier | `GET /api/v1/dishes/:id` |
| 3 | `POST /dishes` | Pass: create in a plural collection | `POST /api/v1/dishes` |
| 4 | `GET /orders` | Pass: plural collection noun | `GET /api/v1/orders` |
| 5 | `GET /orders/pending` | Rename: pending is a changing state, so express it as a filter | `GET /api/v1/orders?status=PENDING` |
| 6 | `GET /restaurants/:id/orders` | Pass: nested collection scoped by its parent | `GET /api/v1/restaurants/:id/orders` |
| 7 | `PATCH /orders/:id/status` | Rename: status is a field of the order representation, not an action path | `PATCH /api/v1/orders/:id` |
| 8 | `GET /orders/:id` | Pass: collection noun plus identifier | `GET /api/v1/orders/:id` |
| 9 | `DELETE /orders/:id` | Pass: delete the identified resource | `DELETE /api/v1/orders/:id` |

`GET /api/v1/restaurants` was added to expose the collection used by the versioning acceptance check; it follows the same plural collection naming rule.
