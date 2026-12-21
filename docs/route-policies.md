# HTTP authorization policies

Generated from controller decorators by `node scripts/route-policies.mjs`. Global JWT authentication applies unless Public is declared. Role checks run before resource policies. Allow means the authorization layer permits the request, subject to validation and business rules. Policy requires the resource checks in the last column. Staff bypasses OrderPolicy ownership checks, while transitions still apply.

| Route | Anonymous | Customer | Staff | Courier | Restaurant | Resource policy |
|---|---|---|---|---|---|---|
| DELETE /api/v1/orders/:id | 401 | 403 | Allow | 403 | 403 | Authenticated; no additional route policy |
| GET /api/v1 | 401 | Allow | Allow | Allow | Allow | Authenticated; no additional route policy |
| GET /api/v1/auth/me | 401 | Allow | Allow | Allow | Allow | Authenticated; no additional route policy |
| GET /api/v1/block/blocking | Public | Public | Public | Public | Public | Public route |
| GET /api/v1/block/worker | Public | Public | Public | Public | Public | Public route |
| GET /api/v1/dishes | 401 | Allow | Allow | Allow | Allow | Authenticated; no additional route policy |
| GET /api/v1/dishes/:id | 401 | Allow | Allow | Allow | Allow | Authenticated; no additional route policy |
| GET /api/v1/health | Public | Public | Public | Public | Public | Public route |
| GET /api/v1/orders | 401 | Allow | Allow | 403 | 403 | Authenticated; no additional route policy |
| GET /api/v1/orders/:id | 401 | Policy | Policy | 403 | 403 | OrderPolicy read |
| GET /api/v1/orders/by-area | 401 | Allow | Allow | 403 | 403 | Authenticated; no additional route policy |
| GET /api/v1/restaurants | Public | Public | Public | Public | Public | Public route |
| GET /api/v1/restaurants/:id/dishes | Public | Public | Public | Public | Public | Public route |
| GET /api/v1/restaurants/:id/orders | 401 | Allow | Allow | 403 | 403 | Authenticated; no additional route policy |
| GET /api/v1/slow | 401 | Allow | Allow | Allow | Allow | Authenticated; no additional route policy |
| GET /api/v1/support-messages/:id | Public | Public | Public | Public | Public | Public route |
| PATCH /api/v1/dishes/:id | 401 | 403 | 403 | 403 | Policy | DishPolicy: same restaurant |
| PATCH /api/v1/orders/:id | 401 | Policy | Policy | Policy | 403 | OrderPolicy updateStatus |
| POST /api/v1/auth/login | Public | Public | Public | Public | Public | Public route |
| POST /api/v1/auth/logout | 401 | Allow | Allow | Allow | Allow | Authenticated; no additional route policy |
| POST /api/v1/auth/refresh | Public | Public | Public | Public | Public | Public route |
| POST /api/v1/auth/register | Public | Public | Public | Public | Public | Public route |
| POST /api/v1/dishes | 401 | 403 | 403 | 403 | Allow | Authenticated; no additional route policy |
| POST /api/v1/dishes/:id/image | 401 | 403 | 403 | 403 | Policy | ImageUploadPolicyGuard: same restaurant |
| POST /api/v1/orders | 401 | Allow | 403 | 403 | 403 | Authenticated; no additional route policy |
| POST /api/v1/restaurants/:id/image | 401 | 403 | 403 | 403 | Policy | ImageUploadPolicyGuard: same restaurant |
| POST /api/v1/support-messages | Public | Public | Public | Public | Public | Public route |

WebSocket /orders authenticates the handshake. Restaurant rooms are joined using the verified restaurant ID. watchOrder checks OrderPolicy read before joining.
