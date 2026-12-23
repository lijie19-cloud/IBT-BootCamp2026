# Rehearsal results

On 2026-12-23, two prepared-environment runs of
`scripts/rehearse.ps1 -Runs 2` passed. Dependency installation and Redis
startup were outside the timed interval. The local verification used Redis
5.0.14.1 on loopback because Docker was unavailable. BullMQ recommends Redis
6.2 or newer. Use the Compose service for normal development.

| Run | Elapsed | Unit tests | End-to-end tests | Correlated lines |
|---|---:|---:|---:|---:|
| 1 | 242.30 seconds | 66 passed | 217 passed | 6 |
| 2 | 252.44 seconds | 66 passed | 217 passed | 6 |

The second run took 4 minutes 12 seconds. The contract check covered 27
operations. The API log scan found no bearer strings, email addresses or IPv4
addresses. The scan is a pattern check and does not prove every possible
secret is absent.

The second run used request ID `b8f8873e-030f-4acc-8b6c-65191ee5fe70`.
Its six messages were Order created, Order confirmation queued, Request
completed, Order confirmation started, Order confirmation sent and Queue job
completed.

The independent classmate test remains pending. Record it using
[the observer protocol](../starter/readme-observer.md).
