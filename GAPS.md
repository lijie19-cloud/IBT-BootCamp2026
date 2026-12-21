# Known gaps

This capstone includes HTTP authorization, local queues and single-process
WebSocket delivery. The following exclusions remain.

| Exclusion | Reason | Effect and next step |
|---|---|---|
| Durable application data | Repository implementations use memory for the capstone. | Restart resets users, orders and menus. Add a database and migrations before deployment. |
| Distributed event delivery | The event emitter and Socket.IO rooms live in one process. | Other replicas do not receive broadcasts. Add a shared adapter and cross-instance tests. |
| Guaranteed status delivery | Status events are emitted after an in-memory save and the queue listener enqueues asynchronously. | A crash or enqueue failure can lose an event. Use a transactional outbox with retries and deduplication. |
| Multiple refresh sessions | Each user stores one refresh hash. | A new login replaces the previous refresh session. Add a session store for per-device revocation. |
| Shared throttling | The default throttle storage is local to each process. | Limits multiply across replicas. Configure shared storage before scaling. |
| Production mail and AI | Local mail previews and a fake classifier support offline development. | Configure and validate production providers before sending real mail or relying on classification. |
| Support ownership | Support reads use an unguessable UUID as a capability and return a limited projection. | Anyone with the ID can read the result. Add authenticated ownership and expiry for private support. |
| Diagnostic endpoints | Blocking and slow routes exist for local performance exercises. | Restrict or remove diagnostics in production. |
| Upload cleanup at scale | The scheduler has local exercise coverage only. | Validate retention and throughput against production storage. |
| Browser verification | Automated proof uses two authenticated Socket.IO clients. The local desktop browser demonstration was interrupted by an input access denial. | Use /restaurant-room.html with two local restaurant accounts to repeat in separate browsers. |
