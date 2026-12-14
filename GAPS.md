# Known gaps

| Priority | Missing or limited | Reason | Effect / accepted plan |
|---:|---|---|---|
| 1 | Repositories are in memory; there is no database. | Persistence is the next module's scope and repository interfaces isolate storage. | Users, orders, and catalog data reset on restart. |
| 2 | Queue-backed endpoints need Redis. | BullMQ is the chosen job system and requires Redis. | Start the included Redis service before the API; order creation returns an error if enqueueing fails. |
| 3 | Refresh tokens support one active token per user. | The repository stores a single refresh hash. | Signing in again invalidates the previous session; device-level sessions/global logout need a token-session table. |
| 4 | Rate-limit state uses the in-process default storage. | Throttling is configured in Nest without a shared storage adapter. | Limits are per process and multiply across replicas; wire Redis-backed throttler storage before horizontal scaling. |
| 5 | The orphan cleanup scheduler has only local exercise coverage. | No production-sized upload volume or object store is available in this capstone. | Validate retention and throughput with a production-like storage bucket before enabling at scale. |
