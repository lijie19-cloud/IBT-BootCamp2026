# Day 53: Strict TypeScript orders

The orders module lives in `src/orders/`; `main.ts` imports it through the
`src/orders` barrel. The scratch data uses prices and totals in santim.

Run the strict TypeScript compiler in watch mode from this directory:

```sh
tsc --watch
```

The root config extends the provided strict config in `starter/tsconfig.json`.
For a one-time check, run:

```sh
tsc --noEmit
```
