# REST route naming checklist

| # | Naming rule | Result against the nine original routes | Evidence or correction |
| --- | --- | --- | --- |
| 1 | Use lowercase path segments and hyphens between words. | Pass | All nine original paths use lowercase segments. |
| 2 | Name collections with plural nouns. | Pass | `/dishes`, `/orders`, and `/restaurants/:id/orders` use plural collection names. |
| 3 | Address one resource with its collection and identifier. | Pass | `/dishes/:id` and `/orders/:id` follow this pattern. |
| 4 | Keep paths noun-based; do not encode HTTP operations as verbs. | Pass | The routes use GET, POST, PATCH, and DELETE methods for operations. |
| 5 | Nest a collection only when the parent scopes its members. | Pass | `/restaurants/:id/orders` scopes orders to a restaurant. |
| 6 | Put changing collection filters in query parameters. | Rename | `/orders/pending` became `/orders?status=PENDING`; pending is a filter value. |
| 7 | Keep resource fields out of action-like path suffixes. | Rename | `/orders/:id/status` became `/orders/:id`; status is patched as a representation field. |
| 8 | Use camelCase for multiword query and JSON names. | Pass | Names include `restaurantId`, `priceSantim`, and `totalSantim`. |
| 9 | Keep the resource noun consistent across methods. | Pass | Reads, creates, updates, and deletes use `dishes` or `orders`. |

The complete route-by-route mapping and one-sentence rename reasons are in [api-route-audit.md](../docs/api-route-audit.md).
