# Security Specification

## 1. Data Invariants
1. Every document under `/users/{userId}` and its subcollections (`books`, `lessons`, `words`, `dailyLogs`) belongs strictly to `userId`.
2. `ownerId` must equal `request.auth.uid` on creation and remain immutable on update.
3. No unauthenticated or cross-user read, list, create, update, or delete is permitted.
4. `email` (PII) is isolated in `/users/{userId}` and readable only by `request.auth.uid == userId`.
5. All string fields enforce explicit `.size()` bounds; all IDs match `^[a-zA-Z0-9_\-]+$`; `dateKey` matches `^[0-9]{4}-[0-9]{2}-[0-9]{2}$`.
6. Every `create` verifies `keys().hasAll(...) && keys().hasOnly(...)`; every `update` runs the entity validator and checks `affectedKeys().hasOnly(...)`.
7. `createdAt` is immutable on update and equals `request.time` on create; `updatedAt` equals `request.time` on create and update.
8. Numeric bounds prevent negative counts or runaway values (`dailyGoal` 1..1000, timers 3..120, `wordsPerSession` 1..100).

## 2. Dirty Dozen Payloads (All Rejected with PERMISSION_DENIED)
1. Cross-user read: User B attempts `get /users/userA/books/book1`.
2. Cross-user write: User A writes `/users/userA/books/book1` with `ownerId: "userB"`.
3. Shadow field injection: Creating a book with extra field `isAdmin: true`.
4. ID poisoning: Creating a book with a 200-char ID or invalid characters `book/../../x`.
5. Oversized string DoW: Creating a word with `english` of 5,000 characters.
6. Invalid mastery enum: Updating word `mastery: "godmode"`.
7. Immutable `ownerId` hijack: Updating a word to change `ownerId`.
8. Immutable `createdAt` tamper: Updating a book with modified `createdAt`.
9. Client timestamp spoof: Creating a dailyLog with `updatedAt: 2099-01-01`.
10. Unverified write attempt: Writing to `/users/{uid}` when `request.auth.token.email_verified != true`.
11. Negative stat tampering: Updating dailyLog with `wordsStudied: -50`.
12. Bad `dateKey` format: Writing `/users/{uid}/dailyLogs/not-a-date`.
