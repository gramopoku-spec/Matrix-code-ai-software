# Matrix Code Security Specification

## 1. Data Invariants
1. **Strict Ownership Isolation**: Every `users/{userId}` profile (containing `email` PII) is readable and writable only by its owning verified user (`request.auth.uid == userId`).
2. **Project Ownership**: Every `projects/{projectId}` document must have `ownerId == request.auth.uid`. Cross-user reads, list queries, updates, and deletes are rejected.
3. **Master Gate on Subcollections**: Every `messages/{messageId}` and `fragments/{fragmentId}` document requires its parent `projects/{projectId}` document to exist and belong to `request.auth.uid`.
4. **No Self-Escalation**: Users can initialize their profile only with `plan: 'starter'`, `creditsUsed: 0`, and `creditsLimit: 50`. Updates cannot modify `plan`, `creditsLimit`, `uid`, `email`, or `createdAt`, and `creditsUsed` cannot decrease below its current value or exceed `creditsLimit`.
5. **Strict Timestamps & Immutable IDs**: `createdAt` must equal `request.time` on creation and never change on update. `updatedAt` must equal `request.time` on updates. All document IDs match `^[a-zA-Z0-9_\-]+$` with length <= 128.
6. **Zero Shadow Fields & Bounded Strings**: Every entity enforces `hasAll` + `hasOnly` on create, `affectedKeys().hasOnly(...)` on update, and explicit `.size()` bounds on every string.

## 2. Dirty Dozen Adversarial Payloads
1. **Unauthenticated project read**: `GET /projects/proj_1` with `auth: null` -> DENIED.
2. **Unverified email write**: `POST /projects/proj_1` with `email_verified: false` -> DENIED.
3. **Cross-user PII read**: `GET /users/user_b` as `user_a` -> DENIED.
4. **Self-assigned Pro plan on create**: `POST /users/user_a` with `{ plan: "team", creditsLimit: 99999 }` -> DENIED.
5. **Credit reset attack**: `PATCH /users/user_a` with `{ creditsUsed: 0 }` when current is `10` -> DENIED.
6. **Shadow field injection on project**: `POST /projects/proj_1` with extra `{ isAdmin: true }` -> DENIED.
7. **Owner spoofing on project create**: `POST /projects/proj_1` as `user_a` with `{ ownerId: "user_b" }` -> DENIED.
8. **Owner reassignment on update**: `PATCH /projects/proj_1` with `{ ownerId: "user_b" }` -> DENIED.
9. **Client-forged timestamp**: `POST /projects/proj_1` with `createdAt: "2020-01-01T00:00:00Z"` instead of `request.time` -> DENIED.
10. **ID poisoning attack**: `POST /projects/${"a".repeat(200)}` -> DENIED.
11. **Orphaned message injection**: `POST /projects/nonexistent/messages/msg_1` -> DENIED.
12. **Oversized fragment payload**: `POST /projects/proj_1/fragments/frag_1` with `htmlContent` > 120,000 chars -> DENIED.

## 3. Red Team Audit Checklist
- Default-deny catch-all rule present at root: PASS
- `isValidId` applied to all single-document paths (`get`, `create`, `update`, `delete`), omitted from `list`: PASS
- `isValid[Entity]` wraps every `create` and `update`: PASS
- `allow list` enforces `resource.data.ownerId == request.auth.uid`: PASS
- No `request.resource` used in `read` or `delete`: PASS
- `email_verified == true` required for all authenticated access: PASS
- PII (`users/{userId}.email`) restricted strictly to owning user: PASS
- No `get()` calls needed on `allow list` for `/projects` (uses `resource.data.ownerId`); subcollection `allow list` checks parent owner once per request: PASS
