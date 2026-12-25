# Security Specification — Gabut Studio Firestore Rules

## 1. Data Invariants
1. Every catalog document in `/catalogs/{catalogId}` must have a valid `ownerId` matching `request.auth.uid` on creation, and `ownerId` and `createdAt` are immutable on update.
2. Only verified authenticated users (`request.auth.token.email_verified == true`) may create, update, or delete catalogs or games.
3. No PII (email, phone, address) is stored in `/catalogs` or `/catalogs/{catalogId}/games`.
4. Every game document in `/catalogs/{catalogId}/games/{gameId}` must reference an existing parent catalog belonging to `request.auth.uid`.
5. `allowedDomains` is strictly bounded to at most 25 entries, with index 0 validated as a non-empty string if present.
6. All `createdAt` and `updatedAt` fields must equal `request.time` (server timestamps).
7. `list` on `/catalogs` is restricted strictly to `isSignedIn() && resource.data.ownerId == request.auth.uid`. Public clients (e.g., Android app) may read a specific catalog (`get`) or list its `games` subcollection only when the parent catalog explicitly sets `isPublic == true`.
8. Document IDs (`catalogId`, `gameId`) and entity keys are strictly constrained with regex and maxLength limits, rejecting shadow fields via `hasOnly`.

## 2. Dirty Dozen Attack Payloads (All Must Return PERMISSION_DENIED)
1. **Unauthenticated Catalog Create**: `{ "ownerId": "anon", "name": "Hack", ... }` with `auth == null` -> DENIED.
2. **Unverified Email Write**: Valid catalog payload with `auth.token.email_verified == false` -> DENIED.
3. **Owner Spoofing on Create**: User `alice` tries to create `/catalogs/c1` with `ownerId: "bob"` -> DENIED.
4. **Shadow Field Injection on Create**: Valid catalog payload with extra field `isAdmin: true` -> DENIED.
5. **Shadow Field Injection on Update**: Valid owner updates `name` plus extra field `role: "admin"` -> DENIED.
6. **Immutable Field Tampering**: Owner updates `ownerId` or `createdAt` on `/catalogs/c1` -> DENIED.
7. **Forged Client Timestamp**: Create or update with client `Date.now()` instead of `request.time` -> DENIED.
8. **ID Poisoning**: Create `/catalogs/{1500-char-junk}` or `/catalogs/c1/games/INVALID SPACE ID` -> DENIED.
9. **Oversized String Payload**: Game `description` of 1000 chars (> 280 limit) -> DENIED.
10. **Orphaned Game Write**: User `alice` attempts to create a game under `bob`'s catalog `/catalogs/bob-cat/games/evil` -> DENIED.
11. **Unbounded Array Abuse**: Catalog update with `allowedDomains` containing 30 hostnames (> 25 limit) -> DENIED.
12. **Blanket Catalog Scraping**: Unauthenticated user or `alice` queries `collection('catalogs')` without `where('ownerId', '==', uid)` -> DENIED.
