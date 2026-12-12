# Webixo Firestore Security Specification

## 1. Data Invariants
1. **User Isolation & RBAC**: Every `/users/{userId}` document contains PII (`email`) and is readable only by its owner (`request.auth.uid == userId`) or a verified super admin. Users can never self-assign `role: "admin"` or `plan: "pro"`.
2. **Site Ownership & Suspension Lock**: A `/sites/{siteId}` document must have `ownerId == request.auth.uid` on creation and immutable `ownerId` + `createdAt` on update. If a site is `suspended` by a Super Admin, the owner cannot change its `status` back to `published`. Only a Super Admin can upgrade a site's `plan` to `"pro"`.
3. **Subcollection Master Gate**: An enquiry at `/sites/{siteId}/enquiries/{enquiryId}` can only be created if parent `/sites/{siteId}` exists and is `"published"`. Enquiries contain visitor PII (`senderEmail`) and are readable/updatable/deletable strictly by the parent site's `ownerId` or a verified Super Admin.
4. **Global Footer & Backlink Protection**: `/platformConfig/global` is readable by anyone to render the footer and promo bar, but writable strictly by a verified Super Admin.
5. **Bounded Arrays & Strings**: Every string has an explicit `.size()` bound, every array has a maximum length (`items <= 24`, `testimonials <= 10`, `anchorVariations <= 10`), and document IDs match `^[a-zA-Z0-9_\-]+$`.
6. **Temporal Integrity**: `createdAt` and `updatedAt` are validated against `request.time`.

## 2. The "Dirty Dozen" Adversarial Payloads
1. **Self-Admin Registration**: Creating `/users/{uid}` with `role: "admin"` as a regular user -> `PERMISSION_DENIED`.
2. **Self-Pro Upgrade**: Updating `/users/{uid}` or `/sites/{siteId}` to `plan: "pro"` as a regular owner -> `PERMISSION_DENIED`.
3. **Shadow Field Injection**: Updating `/sites/{siteId}` with an undeclared ghost key `isVerified: true` -> `PERMISSION_DENIED`.
4. **Email Spoofing Admin Bypass**: Accessing `/platformConfig/global` write with admin email when `email_verified == false` -> `PERMISSION_DENIED`.
5. **Cross-User PII Scrape**: Reading `/users/{otherUid}` or `/sites/{otherSite}/enquiries/{id}` as another authenticated user -> `PERMISSION_DENIED`.
6. **Suspension Bypass**: Owner attempting to change `/sites/{siteId}.status` from `"suspended"` back to `"published"` -> `PERMISSION_DENIED`.
7. **Owner Identity Spoofing**: Creating `/sites/{siteId}` with `ownerId` set to another user's UID -> `PERMISSION_DENIED`.
8. **Orphaned Enquiry Creation**: Creating `/sites/nonexistent/enquiries/e1` or targeting a `"draft"` site -> `PERMISSION_DENIED`.
9. **Resource Poisoning ID**: Writing a document with a 500-character or slash-injected document ID -> `PERMISSION_DENIED`.
10. **Unbounded Array / Payload Bloat**: Submitting `items` with 100 entries or a 20KB `metaTitle` -> `PERMISSION_DENIED`.
11. **Immutable Timestamp Forgery**: Setting `createdAt` to a past timestamp instead of `request.time` or mutating `createdAt` on update -> `PERMISSION_DENIED`.
12. **Analytics Tampering**: Incrementing `pageViews` by `+5000` in a single public update instead of `+1` -> `PERMISSION_DENIED`.
