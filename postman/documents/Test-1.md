# Test-1: List restaurants

- **Collection:** Addis Eats API
- **Folder:** (root)
- **Request:** `GET {{base_url}}/api/v1/restaurants`
- **Script type:** afterResponse (Postman test script)
- **Number of tests:** 6

## Latest run result

- **Run date:** 2026-12-13 20:00 UTC
- **Run ID:** 60371909-6b1efb1d6676d56144939f58
- **Environment:** Local
- **HTTP response:** 200 OK
- **Overall:** ✅ PASSED (6 passed, 0 failed)

## Tests

| # | Test name | What it verifies | Latest result | Failure message |
|---|---|---|---|---|
| 1 | Status code is 200 | Asserts the HTTP status code is 200. | ✅ PASS | - |
| 2 | Response is JSON | Asserts the response body is valid JSON (Content-Type is JSON). | ✅ PASS | - |
| 3 | Response time is under 1000ms | Asserts the response arrives within the time limit. | ✅ PASS | - |
| 4 | Restaurants response is a non-empty array | Asserts the response body matches the expected shape/values (see test name). | ✅ PASS | - |
| 5 | Each restaurant has required fields with correct types | Asserts the response body matches the expected shape/values (see test name). | ✅ PASS | - |
| 6 | Restaurant ids are unique | Asserts the response body matches the expected shape/values (see test name). | ✅ PASS | - |

## Notes

Run the request in Postman and open the **Test Results** tab, or run the collection in the Runner.
