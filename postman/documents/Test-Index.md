# Test Documentation Index

Latest run: 2026-12-13 20:00 UTC (run ID 60371909-6b1efb1d6676d56144939f58, environment Local). **67 passed, 19 failed** of 86 tests.

| Doc | Request | Folder | Tests | HTTP | Passed |
|---|---|---|---|---|---|
| Test-1 | GET List restaurants | (root) | 6 | 200 OK | ✅ 6/6 |
| Test-2 | POST Register | Auth | 4 | 409 Conflict | ❌ 2/4 |
| Test-3 | POST Login | Auth | 5 | 200 OK | ✅ 5/5 |
| Test-4 | POST Refresh token | Auth | 5 | 200 OK | ✅ 5/5 |
| Test-5 | GET Get current user | Auth | 4 | 200 OK | ✅ 4/4 |
| Test-6 | GET List dishes | Dishes | 4 | 401 Unauthorized | ❌ 2/4 |
| Test-7 | GET Get dish | Dishes | 4 | 401 Unauthorized | ❌ 2/4 |
| Test-8 | POST Create dish | Dishes | 4 | 403 Forbidden | ❌ 2/4 |
| Test-9 | PATCH Update dish | Dishes | 4 | 403 Forbidden | ❌ 2/4 |
| Test-10 | POST Upload dish image | Dishes | 4 | 403 Forbidden | ❌ 3/4 |
| Test-11 | GET List orders | Orders | 5 | 200 OK | ✅ 5/5 |
| Test-12 | GET List orders by area | Orders | 6 | 200 OK | ✅ 6/6 |
| Test-13 | POST Create order | Orders | 4 | 201 Created | ✅ 4/4 |
| Test-14 | GET Get order | Orders | 4 | 404 Not Found | ❌ 2/4 |
| Test-15 | PATCH Update order status | Orders | 4 | 404 Not Found | ❌ 2/4 |
| Test-16 | DELETE Delete order | Orders | 2 | 403 Forbidden | ❌ 1/2 |
| Test-17 | POST Upload restaurant image | Restaurants | 4 | 403 Forbidden | ❌ 3/4 |
| Test-18 | GET List restaurant orders | Restaurants | 4 | 200 OK | ✅ 4/4 |
| Test-19 | GET Health | System | 4 | 200 OK | ✅ 4/4 |
| Test-20 | GET Hello | System | 3 | 401 Unauthorized | ❌ 2/3 |
| Test-21 | GET Slow | System | 2 | 401 Unauthorized | ❌ 1/2 |
