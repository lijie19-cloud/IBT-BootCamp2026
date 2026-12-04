# Day 54: Orders API in Nest

The Day 53 `OrderService` and order types are in `src/orders/`. The Nest module
provides the in-memory repository using the `ORDER_REPOSITORY` token and serves
the seeded orders at `/api/orders`.

Install dependencies and run the API:

```sh
npm install
npm run start:dev
```

Use `src/orders/requests.http` for the list, find, and create requests. The
global validation pipe rejects invalid DTO values and strips unknown fields.

Nest CLI generators for these files:

```sh
npx nest g module orders
npx nest g controller orders
npx nest g service orders
```
