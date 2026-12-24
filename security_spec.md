# Security Specification — Lar em Dia

## 1. Data Invariants
1. **Default-Deny Safety Net**: Every document path not explicitly matched is denied for read and write.
2. **Master Gate (Households)**: A bill (`bills`), income (`incomes`), or member (`members`) cannot be read or written unless the parent `households/{householdId}` exists and `request.auth.uid` is the household `ownerId` or has a member document at `households/{householdId}/members/{uid}`.
3. **Immutable Ownership & Timestamps**: `ownerId`, `householdId`, `invitedByUid`, `uid`, and `createdAt` can never be changed after creation. `createdAt` and `updatedAt` must always equal `request.time`.
4. **Verified Auth Required**: All write operations require `request.auth != null && request.auth.token.email_verified == true`.
5. **PII Isolation**: No e-mail addresses are stored on `users`, `households`, `members`, `bills`, or `incomes`. Only `householdInvites` stores `invitedEmail`, strictly readable by the inviter or the verified invited e-mail holder.
6. **Atomic Invite Acceptance**: Accepting a `householdInvite` requires `existsAfter` confirming the partner's `members/{uid}` document is written in the same batch.
7. **Strict Validation & Size Bounds**: Every string checks `.size()` and regex pattern; every number checks safe bounds (`> 0 && <= 10000000` for bills/incomes, `>= 0 && <= 10000000` for savingsGoal). `hasAll` + `hasOnly` on create, `affectedKeys().hasOnly(...)` on update.

## 2. The "Dirty Dozen" Payloads (Expected: PERMISSION_DENIED)
1. **Identity Spoofing on Bill Create**: `{ ownerId: "other-uid", householdId: "user-1", name: "Luz", amount: 150, ... }`
2. **Shadow Field Injection on Household Create**: `{ ownerId: "user-1", name: "Casa", greetingName: "Inho", ..., isAdmin: true }`
3. **Negative / Zero Amount Bill**: `{ amount: -50, name: "Fake", ... }`
4. **ID Poisoning**: Document path `/households/user-1/bills/` + `"a".repeat(200)` or `"bad$id"`
5. **Cross-Household Read / List**: Authenticated user B attempting `list` on `/households/user-A/bills`
6. **Unverified Email Spoof on Invite Accept**: User with `email_verified: false` matching `invitedEmail` trying to update invite status to `accepted`
7. **Terminal State Violation on Invite**: Attempting to change an `accepted` or `revoked` invite back to `pending`
8. **Non-Atomic Invite Accept**: Updating `householdInvites/{id}` to `accepted` without batch-creating `households/{hid}/members/{uid}`
9. **Client Timestamp Forgery**: Creating a bill with `createdAt: Timestamp(2020-01-01)` instead of `serverTimestamp()`
10. **Value Poisoning on Update**: Updating a bill's `amount` to `"100"` (string) or `category` to `"Cripto"` (outside enum)
11. **Partner Privilege Escalation**: Member with `role: "partner"` attempting to delete the household or update their own `role` to `"owner"`
12. **Blanket Invite Scraping**: User C attempting `list` on `/householdInvites` without matching `invitedEmail` or `invitedByUid`
