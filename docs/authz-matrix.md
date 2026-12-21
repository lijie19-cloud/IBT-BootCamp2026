# Authorization matrix

With Redis running, execute `npm run test:e2e -- test/authz-matrix.e2e-spec.ts test/all-routes-authz.e2e-spec.ts`.
On Bash, `bash scripts/authz-matrix.sh` runs both matrices.

The first matrix checks 45 representative cells. The second covers all 27
controller routes for anonymous, customer, staff, courier and restaurant
actors, for 135 cells. Expected HTTP statuses are explicit in the tests.
[Route policies](route-policies.md) describe role and resource checks.

The exhaustive matrix uses invalid bodies on write routes to exercise
authorization before validation. Resource ownership and valid transitions
have separate tests. The matrix disables throttling and mocks the slow and
worker execution paths to isolate authorization. The security suite tests
throttling separately. The worker path requires a compiled worker in a
production build.
