# ToggleNest Security Review

**Assessment status:** This report records findings observed during source-code review. It is an assessment finding, not proof that any vulnerability or remediation is deployed or has been remediated.

**Scope:** Backend routes, middleware, controllers, and models. The review is read-only; no application code was modified.

## Finding Status Summary

- **CONFIRMED:** The vulnerable behavior is present in the current source.
- **PARTIALLY FIXED:** A previous concern has been addressed in part, but a remaining behavior is confirmed.
- **ALREADY FIXED:** The stated behavior is absent or prevented in the current source.

## Findings

### 1. Arbitrary user modification and deletion

- **Status:** CONFIRMED
- **Severity:** HIGH
- **Affected files:** `backend/routes/userRoutes.js:11-13`, `backend/controllers/userController.js:20-34`, `backend/controllers/userController.js:42-52`
- **Impact:** Any authenticated user can call `PUT /api/users/:id` or `DELETE /api/users/:id`. `updateUser` passes `req.body` directly to `findByIdAndUpdate`, allowing role or other field changes, and `deleteUser` deletes the supplied user ID without checking caller authority. Password values submitted to the mass-update path can also bypass normal password hashing.
- **Smallest safe remediation:** Protect update and delete operations with an admin or authorized-team-owner check. Allow-list editable fields, reject password changes in this endpoint, and place password changes in a dedicated password-change flow.

### 2. Invitation disclosure and unrestricted team administration

- **Status:** CONFIRMED
- **Severity:** HIGH
- **Affected files:** `backend/routes/teamRoutes.js:12-16`, `backend/controllers/teamController.js:34-40`, `backend/controllers/teamController.js:47-110`, `backend/controllers/teamController.js:117-123`, `backend/models/Invitation.js:3-11`
- **Impact:** All authentication-only team routes are available to every authenticated user. `getInvitations` returns complete pending invitation documents, including usable `token` values. A caller can use a disclosed token or delete arbitrary users through `/api/team/member/:id`. Sending invitations also accepts caller-supplied email and role values without owner/admin authorization or role validation.
- **Smallest safe remediation:** Require owner/admin authorization for team management routes, omit `token` and internal fields from invitation-list responses, validate email and role values, and add team scope to member operations. Revoke invitations that may already have been exposed.

### 3. Sprint deletion is an ownership IDOR

- **Status:** CONFIRMED
- **Severity:** HIGH
- **Affected files:** `backend/routes/sprintRoutes.js:18`, `backend/controllers/SprintController.js:47-52`
- **Impact:** `DELETE /api/sprints/:id` authenticates the caller but `deleteSprint` calls `Sprint.findByIdAndDelete(req.params.id)`. An authenticated user who knows another user's sprint ID can delete that sprint.
- **Smallest safe remediation:** Delete only where both `_id: req.params.id` and `createdBy: req.user.id` match. Return a not-found response when no owned sprint matches.

### 4. Deleted users retain valid JWT access

- **Status:** CONFIRMED
- **Severity:** MEDIUM
- **Affected files:** `backend/middleware/auth.middleware.js:23-27`, `backend/controllers/authController.js:99-101`, `backend/controllers/userController.js:42-52`
- **Impact:** Authentication verifies the JWT signature and embeds the subject ID in `req.user`; it does not confirm that the account still exists. Access tokens expire after seven days, and user deletion does not revoke previously issued tokens. A deleted account's retained token can continue to reach routes that rely only on `req.user.id`.
- **Smallest safe remediation:** Resolve the JWT subject to a current user in authentication middleware and reject missing or disabled accounts. If stronger revocation is required, use short-lived access tokens and server-side refresh/logout revocation.

### 5. Invitation acceptance does not establish workspace membership

- **Status:** PARTIALLY FIXED
- **Severity:** MEDIUM
- **Affected files:** `backend/routes/teamRoutes.js:18-19`, `backend/controllers/teamController.js:190-218`, `backend/controllers/teamController.js:220-271`, `backend/models/Invitation.js:3-11`, `backend/models/Workspace.js:3-11`
- **Impact:** Existing-account acceptance now checks authentication and requires the authenticated user's email to match the invited email. New-user acceptance requires a password and atomically claims the invitation. These fixes do not add the accepted user to any workspace or team: the invitation model has no workspace/team reference, and acceptance only creates/finds the user and sets `acceptedBy`.
- **Smallest safe remediation:** Associate each invitation with the intended workspace/team and add the verified accepted user to that workspace's `members` while completing acceptance. Preserve the existing email and password checks.

### 6. Project deletion can leave dangling tasks

- **Status:** PARTIALLY FIXED
- **Severity:** MEDIUM
- **Affected files:** `backend/routes/projectRoutes.js:18`, `backend/controllers/projectController.js:47-62`, `backend/models/Task.js:3-13`
- **Impact:** Owner-scoped project deletion is now present: `Project.findOneAndDelete({ _id: req.params.id, owner: req.user.id })` prevents one owner from deleting another owner's project. The deletion still removes only the project document. Tasks continue to reference the deleted project through `Task.projectId`, leaving dangling references.
- **Smallest safe remediation:** After verifying project ownership, delete or detach associated tasks in a transaction with project deletion.

### 7. Weak public registration password policy

- **Status:** CONFIRMED
- **Severity:** MEDIUM
- **Affected files:** `backend/routes/authRoutes.js:11`, `backend/controllers/authController.js:20-48`
- **Impact:** Public registration accepts any non-empty string and hashes it without a meaningful minimum length or maximum UTF-8 byte-length check. A password such as `a` is accepted, although invitation account creation applies stronger password-length checks.
- **Smallest safe remediation:** Apply a shared minimum-length and maximum-byte-length policy to both public registration and invitation account creation.

### 8. Inconsistent API input validation and update handling

- **Status:** CONFIRMED
- **Severity:** LOW
- **Affected files:** `backend/controllers/taskController.js:99-113`, `backend/models/Task.js:3-13`, `backend/controllers/projectController.js:47-64`, `backend/controllers/SprintController.js:47-52`, `backend/controllers/workspaceController.js:83-165`
- **Impact:** Task status updates do not use `runValidators: true`, so the schema enum is not reliably enforced through `findOneAndUpdate`. Malformed project or sprint IDs and invalid task/status data can produce inconsistent 400/500 responses. Some workspace and task handlers return raw internal error messages.
- **Smallest safe remediation:** Validate ObjectIds and allowed enum values before database calls, use `runValidators: true` for updates, and return consistent 400/404/403 responses while keeping internal exception details out of API responses.

## Already Fixed Aspects

The following aspects of earlier findings are already addressed in the current source and should not be reported as still vulnerable:

- **Project owner-scoped deletion:** `backend/controllers/projectController.js:53-56` requires both the project ID and `owner: req.user.id`.
- **Existing-account invitation matching:** `backend/controllers/teamController.js:190-218` requires authentication and matching email for existing accounts. The duplicate-account race repeats this check at `260-264`.
- **New-user invitation password setup:** `backend/controllers/teamController.js:220-228` requires an invitation-based password of at least eight characters and no more than 72 UTF-8 bytes.
- **Concurrent invitation claim:** `backend/controllers/teamController.js:231-239` uses an atomic `Invitation.updateOne` claim, with a release path for post-claim failures at `285-290`.
