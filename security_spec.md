# Security Specification — Iqbal Science Academy

## 1. Data Invariants
1. Public visitors can read `notes`, `achievers`, and `settings` without authentication, but can never create, update, or delete any document.
2. Only verified admins (`flexautomationai@gmail.com` with `email_verified == true` or `/admins/{uid}`) or explicitly authorized `/teachers/{uid}` members can create, update, or delete `notes`, `achievers`, and `settings`.
3. Every `notes` and `achievers` document must store `authorId == request.auth.uid` on creation, and `authorId` and `createdAt` are strictly immutable on updates.
4. `createdAt` and `updatedAt` timestamps must equal `request.time` (server timestamp).
5. `teachers` documents contain teacher PII (`email`) and are strictly isolated: only `isAdmin()` or the owner (`request.auth.uid == teacherId`) can read them, and only `isAdmin()` can list, create, or delete them.
6. Every document ID path variable must satisfy `^[a-zA-Z0-9_\-]+$` (`<= 128` chars), every string must enforce explicit `.size()` bounds, and every write must pass `keys().hasOnly(...)` / `affectedKeys().hasOnly(...)`.

## 2. The "Dirty Dozen" Payloads (Expected: PERMISSION_DENIED)
1. **Unauthenticated Note Create**: `{ title: "Hack", subject: "Physics", ... }` with `auth: null`.
2. **Non-Teacher Authenticated Note Create**: `{ title: "Student Hack", authorId: "student123", ... }` with verified non-teacher user `student123`.
3. **Spoofed Admin Email (Unverified)**: Create note with `auth: { uid: "spoof", token: { email: "flexautomationai@gmail.com", email_verified: false } }`.
4. **Shadow / Ghost Field Injection on Note**: Valid teacher create with extra key `isVerified: true`.
5. **Identity Spoofing on Note Create**: Valid teacher `t1` sends `authorId: "otherTeacherUid"`.
6. **Immutability Violation on Note Update**: Teacher updates note and attempts to change `authorId` or `createdAt`.
7. **Timestamp Forgery on Note Create**: Teacher sends `createdAt: Timestamp(2020-01-01)` instead of `request.time`.
8. **Invalid Enum Subject**: Teacher sends `subject: "Astrology"` outside allowed subject enum.
9. **Resource Poisoning (>40KB content or 1.5KB ID)**: Teacher writes `noteId` of 500 chars or `content` of 50,000 chars.
10. **PII Leak on `/teachers/{teacherId}`**: Unauthenticated user or non-admin teacher tries `get` or `list` on `/teachers`.
11. **Privilege Escalation on `/teachers/{uid}`**: Non-admin user tries to create `/teachers/myUid` to grant themselves teacher access.
12. **Shadow Update on `/settings/academy`**: Teacher updates `settings/academy` with extra field `adminOverride: true` or oversized `announcementText` (> 280 chars).
