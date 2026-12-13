# Test-4: Refresh token

- **Collection:** Addis Eats API
- **Folder:** Auth
- **Request:** `POST {{base_url}}/api/v1/auth/refresh`
- **Script type:** afterResponse (Postman test script)
- **Number of tests:** 5

## Latest run result

- **Run date:** 2026-12-13 20:00 UTC
- **Run ID:** 60371909-6b1efb1d6676d56144939f58
- **Environment:** Local
- **HTTP response:** 200 OK
- **Overall:** ✅ PASSED (5 passed, 0 failed)

## Tests

| # | Test name | What it verifies | Latest result | Failure message |
|---|---|---|---|---|
| 1 | Status code is 200 or 201 | Asserts the HTTP status code is 200 or 201. | ✅ PASS | - |
| 2 | Response is JSON | Asserts the response body is valid JSON (Content-Type is JSON). | ✅ PASS | - |
| 3 | Response time is under 2000ms | Asserts the response arrives within the time limit. | ✅ PASS | - |
| 4 | Response has a new access token | Asserts the response body matches the expected shape/values (see test name). | ✅ PASS | - |
| 5 | Access token is saved to the environment | Asserts the script stored the token(s) from the response into the active environment. | ✅ PASS | - |

## Notes

Run the request in Postman and open the **Test Results** tab, or run the collection in the Runner.
