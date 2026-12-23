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
| Support-message reads are limited to the submitter or staff. | `src/support/support.controller.ts` | **Not enforced:** records have no owner ID. The unguessable ID grants access to a limited projection. See GAPS.md. |
| Restaurant, dish, order and user references remain valid after restart. | Repository implementations in `src/*/*.repository.ts` | **Not durable:** repositories are in memory; database keys and foreign keys are future work. |

The transition contract is implemented in `src/orders/transitions.ts` with caller checks in `src/orders/order-policy.guard.ts`.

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

The HTTP contract, input examples and failure schemas are available in [openapi.json](openapi.json) and at /docs in development.

| Method and path | Access | Success |
|---|---|---|
| GET `/api/v1/health` | Public | 200 |
| GET `/api/v1` | Bearer and route policy | 200 |
| GET `/api/v1/slow` | Bearer and route policy | 200 |
| GET `/api/v1/block/blocking` | Public | 200 |
| GET `/api/v1/block/worker` | Public | 200 |
| POST `/api/v1/auth/register` | Public | 201 |
| POST `/api/v1/auth/login` | Public | 200 |
| POST `/api/v1/auth/refresh` | Public | 200 |
| GET `/api/v1/auth/me` | Bearer and route policy | 200 |
| POST `/api/v1/auth/logout` | Bearer and route policy | 204 |
| GET `/api/v1/restaurants` | Public | 200 |
| GET `/api/v1/dishes` | Bearer and route policy | 200 |
| POST `/api/v1/dishes` | Bearer and route policy | 201 |
| GET `/api/v1/dishes/{id}` | Bearer and route policy | 200 |
| PATCH `/api/v1/dishes/{id}` | Bearer and route policy | 200 |
| GET `/api/v1/restaurants/{id}/dishes` | Public | 200 |
| GET `/api/v1/orders` | Bearer and route policy | 200 |
| POST `/api/v1/orders` | Bearer and route policy | 201 |
| GET `/api/v1/orders/by-area` | Bearer and route policy | 200 |
| GET `/api/v1/restaurants/{id}/orders` | Bearer and route policy | 200 |
| PATCH `/api/v1/orders/{id}` | Bearer and route policy | 200 |
| GET `/api/v1/orders/{id}` | Bearer and route policy | 200 |
| DELETE `/api/v1/orders/{id}` | Bearer and route policy | 204 |
| POST `/api/v1/restaurants/{id}/image` | Bearer and route policy | 201 |
| POST `/api/v1/dishes/{id}/image` | Bearer and route policy | 201 |
| POST `/api/v1/support-messages` | Public | 201 |
| GET `/api/v1/support-messages/{id}` | Public | 200 |

The Socket.IO /orders namespace uses a JWT handshake and the watchOrder policy. The local static clients and /docs are outside the versioned HTTP API.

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
