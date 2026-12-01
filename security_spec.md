# GonzaloGalanMotos — Firestore Security Specification

## 1. Data Invariants
1. **Zero Public Writes**: Only verified dealership administrators (`isAdmin()`, requiring `request.auth != null && request.auth.token.email_verified == true` and either the bootstrapped dealership owner email `bautomaradona2008@gmail.com` or an existing `/admins/{uid}` record) may create, update, or delete documents in `/motorcycles/{motorcycleId}`.
2. **Public Catalog Scoping**: Unauthenticated visitors may `get` or `list` `/motorcycles/{motorcycleId}` ONLY when `resource.data.published == true`. Unpublished drafts are strictly readable only by `isAdmin()`.
3. **No Public Prices or PII**: `/motorcycles/{motorcycleId}` contains strictly defined allowlisted vehicle specification fields (`brand`, `model`, `year`, `km`, `engineCc`, `category`, `condition`, `transmission`, `fuel`, `color`, `description`, `photos`, `status`, `featured`, `published`, `createdBy`, `createdAt`, `updatedAt`). No shadow fields (such as `price`, `isAdmin`, `email`, or `phone`) are permitted.
4. **Immutable Audit Fields & Server Timestamps**: `createdBy` must match `request.auth.uid` on create and remain unchanged on update. `createdAt` must equal `request.time` on create and remain unchanged on update. `updatedAt` must equal `request.time` on both create and update.
5. **Bounded Media Array & ID Hardening**: Document IDs must match `^[a-zA-Z0-9_\-]+$` (`<= 128` chars). `photos` must be a list of 1 to 4 non-empty strings, each checked individually up to index 3 and bounded to `<= 240000` characters to stay safely within Firestore's 1MB limit.
6. **RBAC Isolation**: `/admins/{adminUid}` cannot be self-created or modified by arbitrary users; only the bootstrapped owner can grant/revoke additional admin documents.

## 2. The "Dirty Dozen" Attack Payloads (All Must Fail with PERMISSION_DENIED)
1. **Unauthenticated Create**: Anonymous client attempts `create` on `/motorcycles/moto-1` with a valid motorcycle payload.
2. **Non-Admin Create**: Authenticated non-owner user (`user@example.com`, `email_verified: true`) attempts `create` on `/motorcycles/moto-2`.
3. **Email Spoofing (Unverified Owner Email)**: Authenticated user with `email: "bautomaradona2008@gmail.com"` and `email_verified: false` attempts `create` on `/motorcycles/moto-3`.
4. **Shadow Field Injection (Ghost Key)**: Verified admin attempts `create` with all valid fields plus an extra unauthorized key `price: 5000` or `isVerified: true`.
5. **Identity Spoofing on Create**: Verified admin attempts `create` setting `createdBy: "someone-else-uid"` instead of `request.auth.uid`.
6. **Client Timestamp Forgery**: Verified admin attempts `create` with a forged past `createdAt` not equal to `request.time`.
7. **Immutable Field Tampering on Update**: Verified admin attempts `update` changing `createdAt` or `createdBy`.
8. **Value Poisoning on Update**: Verified admin attempts `update` setting `year: "2024"` (wrong type) or `km: -50` (out of range) or `brand` > 60 chars.
9. **Array Overflow & Element Type Poisoning**: Verified admin attempts `create` with `photos` containing 5 items, or `photos: ["https://ok.jpg", 12345]`.
10. **Path Variable ID Poisoning**: Verified admin attempts `create` with document ID containing illegal characters (`moto/../../evil`) or > 128 characters.
11. **Unpublished Draft Scraping**: Unauthenticated visitor attempts `get` or `list` on a motorcycle where `published == false`.
12. **Self-Assigned Admin Escalation**: Authenticated non-admin user attempts `create` on `/admins/{theirUid}` with `{ role: "admin", addedAt: request.time }`.
