# Integration audit

Counts are matching source lines from the original Day 70 working tree (`Before`) and this integration (`After`). `starter/audit.sh` reruns the source searches. The three review rows are manual checks; their non-zero values are findings, and each is explained below.

| Check | Before | After | Note |
|---|---:|---:|---|
| `process.env` outside config | 21 | 0 | Before: env reads were spread through modules; after: `src/config/configuration.ts` is the sole reader. |
| `localhost` in src | 4 | 3 | Two configured local CORS defaults live in the config module; one test asserts the example local URL. |
| TODO / FIXME / XXX | 0 | 0 | No marker comments found. |
| `console.log` in src | 1 | 0 | Removed the test score's direct console output; Vitest reports assertion results. |
| `ApiKeyGuard` | 0 | 0 | No guard by that name exists. |
| Forbidden/NotFound exception sites | 10 | 10 | Kept deliberate role refusals and indistinguishable 404 ownership responses. |
| `HttpException` outside filters | 2 | 2 | Kept the rate-limit 429 and its shared safe response handling. |
| Santim formatting candidates | 6 | 6 | Occurrences describe integer santim input/output; `formatEtb` remains the single currency conversion helper. |
| `forwardRef` | 0 | 0 | No module cycle workaround is present. |
| Route auth review findings | 0 | 0 | Reviewed registered controllers: public routes are explicit and all other routes inherit JWT authentication. |
| DTO validation review findings | 0 | 0 | Global whitelist and rejection of unknown fields are enabled; request DTO fields use validators. |
| API consistency review findings | 0 | 0 | Postman expectations and `docs/api-standard.md` use consistent paging, money, and refusal rules. |

The first audit snapshot was taken before editing. `starter/audit.sh` prints all twelve current counts in one run; the three manual values are also available as environment overrides for future audits.
