# Test-20: Hello

- **Collection:** Addis Eats API
- **Folder:** System
- **Request:** `GET {{base_url}}/api/v1`
- **Script type:** afterResponse (Postman test script)
- **Number of tests:** 3

## Latest run result

- **Run date:** 2026-12-13 20:00 UTC
- **Run ID:** 60371909-6b1efb1d6676d56144939f58
- **Environment:** Local
- **HTTP response:** 401 Unauthorized
- **Overall:** ❌ FAILED (2 passed, 1 failed)

## Tests

| # | Test name | What it verifies | Latest result | Failure message |
|---|---|---|---|---|
| 1 | Status code is 200 | Asserts the HTTP status code is 200. | ❌ FAIL | expected response to have status code 200 but got 401 |
| 2 | Response time is under 2000ms | Asserts the response arrives within the time limit. | ✅ PASS | - |
| 3 | Response has a body | Asserts the response body matches the expected shape/values (see test name). | ✅ PASS | - |

## Notes

Run the request in Postman and open the **Test Results** tab, or run the collection in the Runner.
