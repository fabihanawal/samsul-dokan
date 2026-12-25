# Security Specification — Samsul's Grocery (Firestore)

## 1. Data Invariants
1. **Admin Authority**: Only the bootstrapped verified admin (`tayebkjl@gmail.com` with `email_verified == true`) or a UID present in `/admins/{uid}` may mutate catalog collections (`products`, `slides`, `coupons`, `config`, `admins`), approve/delete reviews, or mark orders as `Processing` / `Delivered`.
2. **PII Isolation**: `/users/{userId}`, `/users/{userId}/addresses/{addressId}`, and `/orders/{orderId}` contain PII (`email`, `phone`, `address`). Reads (`get` and `list`) are restricted to the owner (`request.auth.uid == userId` / `resource.data.userId`) or an admin.
3. **Master Gate on Subcollections**: `/users/{userId}/addresses/{addressId}` verifies that the parent `/users/{userId}` document exists and that `request.auth.uid == userId` (or admin).
4. **Immutable Ownership & Timestamps**: `uid`, `userId`, and `createdAt` cannot be modified after creation. Write timestamps (`createdAt`, `updatedAt`, `addedAt`) must equal `request.time`.
5. **Terminal State Locking**: Once an order reaches `Delivered` or `Cancelled`, non-admin users cannot modify it. Customers may only transition their own `Pending` order to `Cancelled`.
6. **Bounded Payloads**: Every string field enforces `.size()` limits matching `firebase-blueprint.json`, every document ID matches `^[a-zA-Z0-9_\-]+$` (<= 128 chars), and order `items` is bounded (`1..50`).
7. **Review Moderation**: Verified signed-in customers can create a review ONLY with `isApproved == false` and `userId == request.auth.uid`. Only admins can approve, edit, or delete reviews.
8. **Guest Checkout Isolation**: Unauthenticated shoppers may create a strictly validated `/orders/{orderId}` document with `isGuest == true`, no `userId`, `status == 'Pending'`, `paymentMethod == 'COD'`, and server timestamps. Guests can NEVER `get`, `list`, `update`, or `delete` any order document. Signed-in orders must set `isGuest == false` and `userId == request.auth.uid`.
9. **Immutable Media Assets**: `/media/{mediaId}` stores compressed fallback images separately from catalog docs so products/slides stay lightweight (`media:<id>` pointers). Public `get` by exact ID is allowed; `list`, `create`, and `delete` are strictly admin-only, `update` is forbidden, MIME prefix is verified, and payloads are bounded (`<= 350000` chars / `<= 260000` bytes).

## 2. The "Dirty Dozen" Adversarial Payloads
1. **Identity Spoofing on Order**: Authenticated user A writes `/orders/ord1` with `userId: "userB"`. -> `PERMISSION_DENIED`
2. **Shadow Field Privilege Escalation**: User creates `/users/userA` with `{ uid: "userA", ..., isAdmin: true }`. -> `PERMISSION_DENIED`
3. **Unverified Admin Email Spoof**: Caller token has `email: "tayebkjl@gmail.com"` and `email_verified: false` deleting `/products/p1`. -> `PERMISSION_DENIED`
4. **PII Cross-User Get**: Authenticated user A reads `/users/userB` or `/orders/ordOfUserB`. -> `PERMISSION_DENIED`
5. **Unscoped List Scraping**: Authenticated user A lists `/orders` without `where('userId', '==', 'userA')`. -> `PERMISSION_DENIED`
6. **State Shortcutting on Order**: Owner updates their `Pending` order directly to `status: "Delivered"`. -> `PERMISSION_DENIED`
7. **Terminal State Reopen**: Owner updates a `Cancelled` order back to `Pending`. -> `PERMISSION_DENIED`
8. **Value Poisoning on Product Price**: Attacker writes `/products/p1` with `price: -500` or string `"free"`. -> `PERMISSION_DENIED`
9. **ID Poisoning**: Write to `/products/` with a 300-character ID containing invalid characters (`bad id!@#`). -> `PERMISSION_DENIED`
10. **Client-Forged Timestamp**: Create `/orders/ord2` with `createdAt` set to a past client date instead of `request.time`. -> `PERMISSION_DENIED`
11. **Self-Approved Review**: Regular user creates `/reviews/r1` with `isApproved: true`. -> `PERMISSION_DENIED`
12. **Orphaned Address Write**: Write to `/users/nonExistent/addresses/a1` when parent `/users/nonExistent` does not exist. -> `PERMISSION_DENIED`

## 3. Verification Matrix
All 12 payloads are blocked by `firestore.rules` via explicit helper guards (`isValidId`, `isValid[Entity]`, `isAdmin`, `isOwner`, `affectedKeys().hasOnly(...)`, `== request.time`).
