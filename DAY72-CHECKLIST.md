# Day 72 checklist

- [x] Prioritize fourteen items and remove priority rows 5 and 6.
- [x] Add the restaurant menu route, dish policy and logout.
- [x] Capture order unit prices and enforce restaurant membership.
- [x] Centralize transitions and cover 25 cases.
- [x] Return paginated collections and name monetary units.
- [x] Verify the full Newman collection.

## Verification

- Nest build passed.
- Vitest passed all 64 tests across 12 files.
- Newman passed against the running API and isolated Redis with 96 requests and 192 assertions.
- The transition table has six allowed edges. Its 25 candidate cases cover active states, and terminal states are checked separately.
- Logout revokes the stored refresh token. Existing access tokens remain valid until expiry.
