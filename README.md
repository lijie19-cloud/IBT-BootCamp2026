# Addis Eats API – Day 55

A NestJS REST API exercise implementing the Dishes resource using TypeScript, dependency injection, the repository pattern, DTO validation, and in-memory storage.

## Features

- Retrieve all dishes.
- Retrieve a dish by ID.
- Filter dishes by restaurant ID.
- Create dishes using DTO validation.
- Validate restaurant existence before creation.
- Return 404 for missing dishes and restaurants.
- Store prices as integer santim values.
- Use repository interfaces and dependency injection.

## Technology

- Node.js
- NestJS
- TypeScript
- class-validator
- class-transformer

## Installation

```bash
npm install
npm install class-validator class-transformer
```

## Run

```bash
npm run start:dev
```

API base URL:

`http://localhost:3000/api`

## Endpoints

| Method | Endpoint                   | Description          |
| ------ | -------------------------- | -------------------- |
| GET    | /api/dishes                | Get all dishes       |
| GET    | /api/dishes/:id            | Get dish by ID       |
| GET    | /api/dishes?restaurantId=1 | Filter by restaurant |
| POST   | /api/dishes                | Create a dish        |

## HTTP Status Codes

- 200: Successful GET.
- 201: Dish created.
- 400: Invalid request.
- 404: Dish or restaurant not found.
- 500: Unexpected server error.

## Price Format

Prices are stored as integer santim values.

Example: 45000 santim = 450 ETB.

## Storage

This exercise uses in-memory repositories. Data is reset when the application restarts.

## Validation

The CreateDishDto validates:

- Required dish name.
- Integer priceSantim of at least 1.
- Required integer restaurantId of at least 1.

## Architecture

Controller → Service → Repository Interface → In-memory Repository.

The service does not depend on NestJS HTTP classes.

## Run the tests

Open `requests.http` in VS Code and execute all five requests.

## Acceptance Criteria

- [ ] All five HTTP requests work.
- [ ] Eight dishes are seeded.
- [ ] Missing dishes return 404.
- [ ] Missing restaurants are rejected.
- [ ] No explicit `any`.
- [ ] TypeScript strict compilation succeeds.
- [ ] Service has no `@nestjs/common` imports.
