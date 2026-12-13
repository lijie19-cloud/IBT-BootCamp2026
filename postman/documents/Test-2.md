# Test-2: Register

- **Collection:** Addis Eats API
- **Folder:** Auth
- **Request:** `POST {{base_url}}/api/v1/auth/register`
- **Script type:** afterResponse (Postman test script)
- **Number of tests:** 4

## Latest run result

- **Run date:** 2026-12-13 20:00 UTC
- **Run ID:** 60371909-6b1efb1d6676d56144939f58
- **Environment:** Local
- **HTTP response:** 409 Conflict
- **Overall:** ❌ FAILED (2 passed, 2 failed)

## Tests

| # | Test name | What it verifies | Latest result | Failure message |
|---|---|---|---|---|
| 1 | Status code is 201 | Asserts the HTTP status code is 201. | ❌ FAIL | expected response to have status code 201 but got 409 |
| 2 | Response is JSON | Asserts the response body is valid JSON (Content-Type is JSON). | ✅ PASS | - |
| 3 | Response time is under 2000ms | Asserts the response arrives within the time limit. | ✅ PASS | - |
| 4 | Response contains the new user | Asserts the response body matches the expected shape/values (see test name). | ❌ FAIL | expected undefined to exist |

## Notes

Run the request in Postman and open the **Test Results** tab, or run the collection in the Runner.
