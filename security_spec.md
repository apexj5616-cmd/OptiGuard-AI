# OptiGuard AI Firestore Security Specification

## 1. Data Invariants
1. Every document in `users/{userId}` can only be read, created, updated, or deleted by the verified user whose `request.auth.uid == userId`. No collection-wide `list` queries on `users` are permitted to prevent PII leakage.
2. Every document in `blinkSessions`, `assessments`, `challenges`, and `chatThreads` MUST carry `userId == request.auth.uid` on creation and cannot be reassigned to another user on update.
3. All `list` queries MUST enforce `resource.data.userId == request.auth.uid` at the rule layer.
4. All `createdAt` and `updatedAt` timestamps MUST match `request.time` on creation, and `createdAt` is immutable forever.
5. Completed challenges (`existing().completed == true`) are terminal-locked against further mutation.
6. Every string field is bounded by `.size()` and every ID matches `^[a-zA-Z0-9_\-]+$`.

## 2. Dirty Dozen Adversarial Payloads
1. **Unverified email write**: Verified flag `email_verified: false` creating `users/{uid}` -> DENIED.
2. **Cross-user impersonation**: User A creating `blinkSessions/{id}` with `userId: "userB"` -> DENIED.
3. **User directory scraping**: Authenticated user running `list` on `/users` -> DENIED.
4. **Shadow field injection**: Creating `users/{uid}` with extra field `isAdmin: true` -> DENIED by `hasOnly`.
5. **Immutable UID tamper**: Updating `users/{uid}` changing `uid` -> DENIED.
6. **Client timestamp forgery**: Creating `assessments/{id}` with backdated `createdAt` != `request.time` -> DENIED.
7. **Terminal challenge mutation**: Updating a `challenges/{id}` where `completed == true` -> DENIED.
8. **Type poisoning on recommendations**: Passing `[12345]` instead of `string[]` in `assessments.recommendations` -> DENIED.
9. **Array bloat / Denial of Wallet**: Passing 50 items in `assessments.recommendations` -> DENIED (`size() <= 8`).
10. **Oversized ID poisoning**: Writing document with 300-char ID or invalid characters (`../`) -> DENIED by `isValidId`.
11. **Oversized string payload**: Sending 10KB string into `blinkSessions.notes` -> DENIED (`size() <= 500`).
12. **Unfiltered list query**: User A querying `blinkSessions` without `where('userId', '==', uid)` -> DENIED.
