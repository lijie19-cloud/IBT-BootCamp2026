# Slide 16 authorization rules

| # | Rule | Role | Owner check | State check | Denial |
| --- | --- | --- | --- | --- | --- |
| 1 | Staff may read any order. | staff | No | No | Other roles are not granted staff access. |
| 2 | A customer reads their own order. | customer | `order.customerId === user.id` | No | A different customer's order is 404. |
| 3 | A customer cancels their own order only while it is `PENDING`. | customer | `order.customerId === user.id` | `status === PENDING` | Stranger is 404; own order in another state is 409. |
| 4 | A courier updates status only on an order assigned to them. | courier | `order.courierId === user.id` | No | An unassigned order is 404. |
| 5 | A courier may only move `ON_THE_WAY` to `DELIVERED`. | courier | `order.courierId === user.id` | Exact transition | Assigned order in another state is 409. |
| 6 | A restaurant edits dishes only on its own menu. | restaurant | `dish.restaurantId === user.restaurantId` | No | Another restaurant's dish is 404. |

Roles are checked before policies. The `staff` bypass applies to the three
`OrderPolicy` actions. It does not grant a restaurant role or bypass order
state-machine validation.
