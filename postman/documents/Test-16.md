# Test-16: Delete order

- **Collection:** Addis Eats API
- **Folder:** Orders
- **Request:** `DELETE {{base_url}}/api/v1/orders/:id`
- **Script type:** afterResponse (Postman test script)
- **Number of tests:** 2

## Latest run result

- **Run date:** 2026-12-13 20:00 UTC
- **Run ID:** 60371909-6b1efb1d6676d56144939f58
- **Environment:** Local
- **HTTP response:** 403 Forbidden
- **Overall:** ❌ FAILED (1 passed, 1 failed)

## Tests

| # | Test name | What it verifies | Latest result | Failure message |
|---|---|---|---|---|
| 1 | Status code is 200 or 204 | Asserts the HTTP status code is 200 or 204. | ❌ FAIL | expected 403 to be one of [ 200, 204 ] |
| 2 | Response time is under 2000ms | Asserts the response arrives within the time limit. | ✅ PASS | - |

## Notes

Run the request in Postman and open the **Test Results** tab, or run the collection in the Runner.
