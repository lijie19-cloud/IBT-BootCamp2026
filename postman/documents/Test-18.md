# Test-18: List restaurant orders

- **Collection:** Addis Eats API
- **Folder:** Restaurants
- **Request:** `GET {{base_url}}/api/v1/restaurants/:id/orders`
- **Script type:** afterResponse (Postman test script)
- **Number of tests:** 4

## Latest run result

- **Run date:** 2026-12-13 20:00 UTC
- **Run ID:** 60371909-6b1efb1d6676d56144939f58
- **Environment:** Local
- **HTTP response:** 200 OK
- **Overall:** ✅ PASSED (4 passed, 0 failed)

## Tests

| # | Test name | What it verifies | Latest result | Failure message |
|---|---|---|---|---|
| 1 | Status code is 200 | Asserts the HTTP status code is 200. | ✅ PASS | - |
| 2 | Response is JSON | Asserts the response body is valid JSON (Content-Type is JSON). | ✅ PASS | - |
| 3 | Response time is under 2000ms | Asserts the response arrives within the time limit. | ✅ PASS | - |
| 4 | Restaurant orders are returned as a list | Asserts the response body matches the expected shape/values (see test name). | ✅ PASS | - |

## Notes

Run the request in Postman and open the **Test Results** tab, or run the collection in the Runner.
