# Addis Eats API inventory

| Concern | What exists | Owner |
|---|---|---|
| Resources | Restaurants, dishes, orders, users | `src/restaurants`, `src/dishes`, `src/orders`, `src/auth` |
| Validation | DTOs, strict global pipe, custom santim/phone validators | `src/*/dto`, `src/common/validators`, `src/app.module.ts` |
| Errors | One HTTP exception filter and response shape | `src/common/filters/all-exceptions.filter.ts` |
| Logging | Pino, redaction, request ID, timing interceptor | `src/common/logging`, `src/common/interceptors/logging.interceptor.ts` |
| Docs | Swagger, disabled in production | `src/common/swagger.ts` |
| Authentication | Argon2id, JWT, refresh-token rotation | `src/auth` |
| Authorisation | Roles, ownership policy, order guard | `src/common/guards`, `src/orders/order.policy.ts` |
| Security | Helmet, CORS allowlist, throttling, body limits | `src/common/security-middleware.ts`, `src/common/guards/security-throttler.guard.ts` |
| Storage | Storage contract, local filesystem, Sharp validation | `src/storage`, `src/uploads` |
| Notifications | Mailer contract, templates, queue worker | `src/mail`, `src/notifications` |
| Real-time | Socket.IO gateway, rooms, application events | `src/orders/orders.gateway.ts`, `src/orders/order.events.ts` |
| AI | Provider interface, offline fake, prompt files | `src/ai`, `prompts` |
| Jobs | BullMQ queues, processors, scheduled orphan sweep | `src/queue`, `src/support`, `src/maintenance` |
| Tests | Vitest specs, Postman/Newman collection | `src/**/*.spec.ts`, `test`, `postman` |

The module dependency picture is in [docs/module-graph.md](docs/module-graph.md). It is a source diagram for a hand-drawn copy; the photographed paper drawing still needs to be added by a project contributor.
