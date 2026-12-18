# Security Specification (`security_spec.md`)

## 1. Data Invariants
1. **Default Deny**: Unmatched Firestore paths are denied by default (`match /{document=**}`).
2. **Site Configuration (`siteConfig/{configId}`)**: Only verified admins (`isAdmin()`) may create or update global site configuration (`main`). Public visitors may `get` `siteConfig/main` only; `list` and `delete` are forbidden.
3. **Folders (`folders/{folderId}`)**: Public visitors can read folders; only verified admins (`isAdmin()`) can create, update, or delete folders.
4. **APK Packages (`apks/{apkId}` & `apkSecrets/{apkId}`)**:
   - Public visitors can only `get` or `list` `/apks` where `isPublished == true`.
   - Premium APK `downloadUrl` on public `/apks/{apkId}` is kept empty (`""`), while the real URL lives in `/apkSecrets/{apkId}` readable and writable exclusively by `isAdmin()`.
   - `whatsInside` is bounded to `<= 12` strings; `screenshots` is bounded to `<= 4` strings.
   - `ownerId` and `createdAt` are immutable after creation; `createdAt` and `updatedAt` must equal `request.time`.
5. **Prompt Templates (`prompts/{promptId}` & `promptSecrets/{promptId}`)**:
   - Public visitors can only `get` or `list` `/prompts` where `isPublished == true`.
   - Premium prompt body on `/prompts/{promptId}` is masked, while the real `promptText` lives in `/promptSecrets/{promptId}` readable and writable exclusively by `isAdmin()`.
6. **User Requests (`requests/{requestId}`)**:
   - Requests may contain optional `contact` PII, so `get`, `list`, `update`, and `delete` are strictly restricted to `isAdmin()`.
   - Verified signed-in users (`isVerifiedUser()`) may create a bounded `pending` request with `createdAt == request.time && updatedAt == request.time` (no blanket unauthenticated writes).
7. **Admins (`admins/{adminId}`)**:
   - Bootstrapped owner (`abdulalsiyam@gmail.com` with `email_verified == true`) and verified entries in `/admins/{uid}` have `isAdmin()`.

## 2. Dirty Dozen Adversarial Payloads (Must Return `PERMISSION_DENIED`)
1. Unauthenticated write to `/siteConfig/main` attempting to change `appName`.
2. Signed-in non-admin user attempting to write `/admins/{uid}` with `role: "owner"`.
3. Spoofed email (`abdulalsiyam@gmail.com`) with `email_verified: false` attempting to create an APK.
4. Admin sending a Shadow Update with an undeclared ghost field (`isVerified: true`) on `/apks/{apkId}`.
5. Unauthenticated user attempting `list` query on `/apks` without `where('isPublished', '==', true)`.
6. Unauthenticated user attempting `get` on an unpublished `/apks/{apkId}` (`isPublished: false`).
7. Creating `/apks/{longId}` with a 200-character document ID containing invalid characters (`../bad`).
8. Creating `/apks/{id}` with `whatsInside` exceeding 12 items or `screenshots` exceeding 4 items.
9. Creating `/apks/{id}` with client-forged `createdAt` not equal to `request.time`.
10. Non-admin reading `/apkSecrets/{id}` or `/promptSecrets/{id}` to extract premium URLs/prompts.
11. Non-admin reading `/requests` list to scrape visitor `contact` PII.
12. Creating `/requests/{id}` with pre-marked `status: "done"`.
