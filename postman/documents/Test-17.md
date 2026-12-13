# Test-17: Upload restaurant image

- **Collection:** Addis Eats API
- **Folder:** Restaurants
- **Request:** `POST {{base_url}}/api/v1/restaurants/:id/image`
- **Script type:** afterResponse (Postman test script)
- **Number of tests:** 4

## Latest run result

- **Run date:** 2026-12-13 20:00 UTC
- **Run ID:** 60371909-6b1efb1d6676d56144939f58
- **Environment:** Local
- **HTTP response:** 403 Forbidden
- **Overall:** ❌ FAILED (3 passed, 1 failed)

## Tests

| # | Test name | What it verifies | Latest result | Failure message |
|---|---|---|---|---|
| 1 | Status code is 200 or 201 | Asserts the HTTP status code is 200 or 201. | ❌ FAIL | expected 403 to be one of [ 200, 201 ] |
| 2 | Response is JSON | Asserts the response body is valid JSON (Content-Type is JSON). | ✅ PASS | - |
| 3 | Response time is under 5000ms | Asserts the response arrives within the time limit. | ✅ PASS | - |
| 4 | Response is an object | Asserts the response body matches the expected shape/values (see test name). | ✅ PASS | - |

## Notes

Run the request in Postman and open the **Test Results** tab, or run the collection in the Runner.
