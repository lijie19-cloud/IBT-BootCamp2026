# Addis Eats API — Design

## 1. Purpose and scope

Addis Eats is a versioned NestJS API for restaurant discovery, menu management, ordering and order tracking in Addis Ababa. Customers browse restaurants and dishes, place and follow orders, and submit support messages; restaurant users manage their menu and images; couriers deliver assigned orders; staff manage order state. Authentication, input validation, queue-backed notifications, real-time events and operational endpoints support that flow.

This capstone deliberately uses in-memory repositories and local image storage; it does not provide durable relational persistence, payments, delivery dispatch, multi-device sessions or production-scale deployment. Redis is required for queued work and support triage. AI classification is optional and falls back to a local classifier. The order and support behavior is a demonstrator, not a production commerce guarantee.

## 2. Data model and invariants

```mermaid
erDiagram
  USER ||--o{ ORDER : places
  USER o|--o{ ORDER : delivers
  USER }o--o| RESTAURANT : assigned_to
  RESTAURANT ||--o{ DISH : offers
  RESTAURANT ||--o{ ORDER : receives
  ORDER ||--o{ ORDER_LINE : contains
  USER {
    string id PK
    string email UK
    string passwordHash
    string[] roles
    int restaurantId FK
    string refreshHash
  }
  RESTAURANT {
    int id PK
    string name
    string area
    boolean isOpen
  }
  DISH {
    int id PK
    int restaurantId FK
    string name
    int priceSantim
  }
  ORDER {
    int id PK
    string customerId FK
    string courierId FK
    int restaurantId FK
    string status
    int totalSantim
  }
  ORDER_LINE {
    int dishId
    string nameSnapshot
    int quantity
    int priceSantimSnapshot
  }
```

`ORDER_LINE` is a value object embedded in an order, not a separate repository; seeded legacy orders may omit lines, while new-order DTOs require at least one. Only restaurant-role users use `USER.restaurantId`. The support record currently has no customer ID or ownership relation.

| Invariant | Enforcement point | Status |
|---|---|---|
| Email is normalized and unique; passwords are stored as Argon2id hashes. | `src/auth/auth.service.ts`, `src/auth/users.repository.ts` | Enforced in the in-memory repository; a database uniqueness constraint is still needed. |
| Roles are one of customer, courier, restaurant or staff. | `src/auth/user.types.ts`, `src/common/guards/roles.guard.ts` | Enforced by types and route guard. |
| A restaurant account may edit only its own restaurant's dishes and images. | `src/dishes/dishes.service.ts`, `src/uploads/image-upload-policy.guard.ts` | Enforced; mismatched ownership is hidden with 404. |
| Dish prices and order totals are positive whole santim amounts; clients cannot set an order total. | `src/common/validators/is-santim-amount.decorator.ts`, `src/orders/orders.service.ts` | DTO validation plus total calculation from menu prices. |
| An order uses a valid TeleBirr number and one of the four delivery areas. | `src/common/validators/is-telebirr-number.decorator.ts`, `src/orders/dto/create-order.dto.ts` | Enforced on order creation; area query filtering is a separate divergence below. |
| An order uses an open restaurant and only that restaurant's dishes; each dish appears once and quantity is 1–20. | `src/orders/dto/create-order.dto.ts`, `src/orders/orders.service.ts` | DTO and service checks. |
| A customer reads/cancels only their own order; a courier advances only their assigned delivery. | `src/orders/order.policy.ts`, `src/orders/order-policy.guard.ts` | Enforced; hidden order access returns 404. Staff may perform any service-allowed transition. |
| A successful order must have its confirmation job queued first. | `src/orders/orders.service.ts`, `src/notifications/notifications.service.ts` | Enforced; enqueue failure removes the in-memory order and returns 503. |
| Support-message reads are limited to the submitter or staff. | `src/support/support.controller.ts` | **Not enforced:** both support routes are public and records have no owner ID. Resolve in Day 73. |
| Restaurant, dish, order and user references remain valid after restart. | Repository implementations in `src/*/*.repository.ts` | **Not durable:** repositories are in memory; database keys and foreign keys are future work. |

The design contract has six directed transitions, enforced by `ALLOWED_TRANSITIONS` in `src/orders/orders.service.ts` and caller checks in `src/orders/order-policy.guard.ts`. The implementation currently has two additional cancellation edges; that mismatch is assigned to Day 72 below.

| From | To | Actor and rule |
|---|---|---|
| PENDING | CONFIRMED | Staff |
| PENDING | CANCELLED | Owning customer or staff |
| CONFIRMED | PREPARING | Staff |
| PREPARING | READY | Staff |
| READY | ON_THE_WAY | Staff |
| ON_THE_WAY | DELIVERED | Assigned courier or staff |

`DELIVERED` and `CANCELLED` are terminal. Staff cancellation from `CONFIRMED` and `PREPARING` is not part of this six-transition contract.

## 3. HTTP and WebSocket routes

Controller paths are relative to `/api/v1`; static and generated docs paths are root-level, and the WebSocket namespace is separate. Unmarked controller routes require a valid bearer token; the global role guard applies where a role is listed. This lists 25 controller handlers, the static client, generated local docs, and the WebSocket event. The “standard” column checks `docs/api-standard.md`.

| Method and path | Access | Success | Standard check | Finding |
|---|---|---|---|---|
| GET `/health` | Public; throttle skipped | 200 status object | System probe | Excluded from Swagger. |
| GET `/` | Bearer | 200 plain string | Not a resource representation | Sample endpoint; out-of-contract. |
| GET `/slow` | Bearer | 200 plain string; timeout 408 | Utility, not a resource | 408 missing from standard's status table. |
| POST `/auth/register` | Public; 5/min | 201 user and tokens | Create; object | Missing `Location`. |
| POST `/auth/login` | Public; 5/min | 200 tokens | Auth protocol action | Verb path is a deliberate standard exception. |
| POST `/auth/refresh` | Public; 5/min | 200 rotated tokens | Auth protocol action | Verb path is a deliberate standard exception. |
| GET `/auth/me` | Bearer | 200 safe user | Single object | Conforms. |
| GET `/restaurants` | Public; 500/min | 200 array | Collection array | Conforms. |
| GET `/dishes` | Bearer | 200 array/projection | Collection array; `fields` projection | Conforms. |
| GET `/dishes/:id` | Bearer | 200 dish | Single object | Conforms. |
| POST `/dishes` | Restaurant | 201 dish + `Location` | Create | Conforms. |
| PATCH `/dishes/:id` | Restaurant; owner checked | 200 dish | Partial update | Conforms. |
| GET `/orders` | Customer, staff | 200 page | Filtered page envelope | Owner-scoped; `area` values are not checked against the four supported delivery areas. |
| GET `/orders/by-area` | Customer, staff | 200 page | Collection filter | Redundant filter path; its pipe accepts only Bole although the contract defines four areas. |
| POST `/orders` | Customer | 201 order + `Location` | Create | Enqueue failure is 503; status absent from standard table. |
| GET `/restaurants/:id/orders` | Customer, staff | 200 page | Parent-scoped collection | Conforms; customer rows remain owner-scoped. |
| PATCH `/orders/:id` | Customer, courier, staff; policy checked | 200 order | Partial update | 409 for invalid state; conforms. |
| GET `/orders/:id` | Customer, staff; owner policy | 200 order | Single object; hidden access 404 | Conforms. |
| DELETE `/orders/:id` | Staff | 204 empty | Idempotent delete | Repeated delete is 204; conforms. |
| POST `/restaurants/:id/image` | Restaurant; owner checked | 201 image metadata | Create child resource | Missing `Location`. |
| POST `/dishes/:id/image` | Restaurant; owner checked | 201 image metadata | Create child resource | Missing `Location`. |
| POST `/support-messages` | Public | 201 ID, pending result | Create | Missing `Location`; Redis/queue required. |
| GET `/support-messages/:id` | Public | 200 status and triage | Single object | No owner authorization; flagged invariant above. |
| GET `/block/blocking` | Public | 200 elapsed-time object | Diagnostic utility | Excluded from Swagger; not a resource. |
| GET `/block/worker` | Public | 200 elapsed-time object | Diagnostic utility | Excluded from Swagger; not a resource. |
| GET `/live.html` | Public static file | 200 HTML client | Demo UI, outside API contract | Served from `starter/public`. |
| GET `/docs`, `/docs-json` | Public; dev/test only | Swagger UI and OpenAPI JSON | Documentation surface | Disabled in production. |
| WS `/orders` — `watchOrder` | JWT in handshake; order policy | Ack or `Order not found` | Socket event, outside HTTP standard | Authenticated sockets join account rooms. |

## 4. Layers and modules

```mermaid
flowchart LR
  A[Clients: REST and Socket.IO] --> B[Interface: controllers, gateway, DTOs, guards]
  B --> C[Application: services, policies, events]
  C --> D[Adapters: repositories, Redis/BullMQ, local storage, mail and AI]
```

Module imports follow the Day 70 graph: arrows point to dependencies. Feature modules do not import `AppModule`.

```mermaid
flowchart TD
  App[AppModule] --> Config[Config]
  App --> Auth[Auth]
  App --> Restaurants[Restaurants]
  App --> Dishes[Dishes]
  App --> Orders[Orders]
  App --> Uploads[Uploads]
  App --> Support[Support]
  App --> Maintenance[Maintenance]
  App --> Infra[Logger, Redis, Events, BullMQ, Schedule, Throttler]
  Dishes --> Restaurants
  Orders --> Restaurants
  Orders --> Dishes
  Orders --> Auth
  Orders --> Notifications[Notifications]
  Notifications --> Auth
  Notifications --> Restaurants
  Notifications --> Mail[Mail]
  Support --> AI[AI]
  Uploads --> Restaurants
  Uploads --> Dishes
  Maintenance --> Restaurants
  Maintenance --> Dishes
```

## 5. Cross-cutting request path

1. **Throttle** — `SecurityThrottlerGuard` refuses floods first.
2. **Authenticate** — `JwtAuthGuard` establishes the caller; `@Public` opts out.
3. **Authorize role** — `RolesGuard` checks route roles.
4. **Authorize order** — `OrderPolicyGuard` checks ownership and state.
5. **Log** — `LoggingInterceptor` records redacted request data and duration.
6. **Bound time** — `TimeoutInterceptor` caps HTTP work at five seconds.
7. **Normalize failures** — `AllExceptionsFilter` returns the shared five-field shape.
8. **Validate input** — global `ValidationPipe` transforms, whitelists and rejects unknown fields.

## 6. Decision records

| ADR | Decision and reason | Consequence |
|---|---|---|
| 01 — Money | Store integer santim to avoid decimal currency arithmetic. | Clients and integrations must send whole santim values; display formatting uses one helper. |
| 02 — Hidden ownership | Return 404 for another user's order so existence is not disclosed. | Clients cannot distinguish an absent order from a forbidden one. |
| 03 — Repository boundary | Keep persistence behind repository interfaces for the in-memory capstone. | Fast demos and easy storage replacement; all data resets on restart. |
| 04 — Queue before success | Persist the confirmation job before returning a created order. | Redis outage rejects order creation with 503 instead of silently losing notification work. |
| 05 — Offline AI default | Use a local fake unless an AI provider token is configured. | Local runs need no external call; classification quality is illustrative. |

## 7. Divergences and planned resolution

| Divergence found | Plan day | Resolution to make and verify |
|---|---|---|
| `/orders/by-area` duplicates the query-filter design and accepts only Bole; `/orders?area=` accepts unvalidated values. Several 201 routes lack `Location` (`/auth/register`, both image uploads and `/support-messages`). | Day 72 | Replace the filter alias, validate area values, and add/test `Location` on created resources. |
| `GET /slow` can return 408 and order creation can return 503, but neither code appears in the standard status table. | Day 74 | Add both status definitions and examples to `docs/api-standard.md` and OpenAPI. |
| ~~The implementation allows `CONFIRMED -> CANCELLED` and `PREPARING -> CANCELLED`, beyond the six-transition contract.~~ | Day 72 | ~~Closed with `src/orders/transitions.ts` and its 25-case spec.~~ |
| Register, login and refresh use action paths; root/slow/block routes and `/live.html` are diagnostics outside the resource model. | Day 74 | Record explicit protocol/diagnostic exceptions or remove sample routes from the public API surface. |
| Support-message reads are public and have no owner relation. | Day 73 | Decide whether the UUID is an intentional capability or add owner authentication and authorization. |


### Day 72 closures

| Divergence found | Plan day | Resolution verified in code |
|---|---|---|
| ~~Restaurant menu lacked a scoped read route.~~ | Day 72 | ~~Added `GET /restaurants/:id/dishes`.~~ |
| ~~Dish ownership was embedded in the service.~~ | Day 72 | ~~Added `DishPolicy` and 12 policy cases.~~ |
| ~~Catalog collections returned bare arrays.~~ | Day 72 | ~~Added shared pagination and page envelopes.~~ |
