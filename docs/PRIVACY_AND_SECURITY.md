# CycleSync — Privacy and Security Requirements

**Classification:** Sensitive personal and health-adjacent data.  
**Priority:** Release-blocking requirements.

## 1. Threat model and guiding rule

CycleSync stores intimate cycle and wellbeing information. Assume users may share devices, lose devices, change relationships, or revoke partner access. Design for least privilege and defense in depth.

**A partner must never receive access to the owner's private source records.** Do not rely on the client to hide fields. Firestore rules, Cloud Functions, and schema boundaries must enforce the policy.

## 2. Data classification

| Data                               | Classification     | Owner access                 | Partner access                                                               |
| ---------------------------------- | ------------------ | ---------------------------- | ---------------------------------------------------------------------------- |
| Account identity (email, auth UID) | Account            | Own account                  | Only minimum identity needed to identify a shared profile                    |
| Cycle settings/history             | Sensitive          | Full                         | Only as allowed by projection and permission                                 |
| Period dates                       | Sensitive          | Full                         | CALENDAR and DETAILED                                                        |
| Predictions/phase                  | Sensitive          | Full                         | BASIC gets coarse phase/status; CALENDAR and DETAILED get calendar estimates |
| Mood/symptoms/energy               | Sensitive          | Full                         | DETAILED only, and only fields explicitly marked shareable                   |
| Sleep/exercise                     | Sensitive          | Full                         | Not shared in MVP unless separately approved and specified                   |
| Private notes                      | Highly sensitive   | Owner only                   | Never                                                                        |
| Sexual activity                    | Highly sensitive   | Owner only                   | Never in MVP                                                                 |
| Invitation token                   | Security secret    | Never exposed after creation | Never persisted raw                                                          |
| Notification content               | Sensitive metadata | Neutral by default           | Neutral by default                                                           |

## 3. Authentication and authorization

- Firebase Authentication is the identity provider.
- Every server operation validates authenticated UID.
- Profile ownership is checked server-side.
- A partner may read only the shared projection associated with an active share for their UID.
- Partner writes to owner periods, daily logs, cycle settings, and projections are denied.
- Never trust client-supplied owner IDs, role names, permission levels, or profile IDs without server validation.
- Enforce authorization in Firestore Security Rules and Cloud Functions. Client checks are UX only.
- Default-deny all unrecognized paths and fields.
- Do not expose service-account credentials or privileged SDKs in clients.

### Initial account and cycle profile boundary

- `users/{uid}` stores only the account identity needed by the app (UID, display name, email and photo URL). Only the authenticated owner can read or modify that exact document; collection listing is denied.
- `cycleProfiles/{uid}` stores cycle preferences and the optional last-period start date. Only the authenticated owner can get or modify their own UID-keyed profile; collection listing is denied.
- The profile's owner ID and creation timestamp are immutable. Firestore rules validate allowed fields and cycle/period preference ranges.
- The last-period date is sensitive health data. It is never exposed to a partner by these source documents.
- Period history, daily logs, private notes, sexual activity, invitations and shared projections remain denied until their own milestones define dedicated schemas and rules.

## 4. Data separation and projection model

Firestore cannot safely redact arbitrary fields from a document based on the reader. Therefore:

- Keep owner source data in owner-only collections/documents.
- Create a separate server-generated shared projection containing only fields allowed by the current share permission.
- Partners never query source collections, even if the UI would filter fields.
- Projection generation must be deterministic, idempotent, and permission-aware.
- When permission is downgraded or revoked, remove or rewrite the projection and ensure subsequent reads are denied immediately.
- Consider a per-share projection if different partners have different permission levels. A single profile-wide projection could leak DETAILED data to a BASIC partner.
- Projection reads must check an active share record on every read through rules or a trusted server endpoint. Cached client data must be cleared on revocation/sign-out and must not be treated as authoritative.
- Define deletion and retention behavior for projections, invitations, audit metadata, and backups.

## 5. Invitation security

- Generate tokens using a cryptographically secure random source with sufficient entropy (e.g. at least 32 random bytes).
- Store only a cryptographic hash of the token.
- Expiration: 7 days from creation.
- Single use, with atomic/transactional acceptance.
- Validate token hash, expiry, status, owner authority, and authenticated recipient on the server.
- Reject replay, expired, revoked, malformed, and already-used invitations.
- Prevent a race in which two accounts accept the same invitation. Use a Firestore transaction or equivalent atomic state transition.
- Do not log raw tokens, full invitation URLs, or sensitive query parameters.
- Consider rate limits and abuse controls for invite creation and token attempts.
- Do not expose the token hash in client-readable documents.

## 6. Revocation and permission changes

- Revocation must be effective for future reads immediately after the server-side state change.
- Downgrading DETAILED to CALENDAR/BASIC must remove data from the corresponding projection, not merely change a UI flag.
- Pending invitations can be revoked and invalidated.
- Use server-side authorization checks against current share state; do not rely on stale claims in long-lived ID tokens.
- Document realistic behavior for data already viewed, screenshotted, exported, or cached by a partner. Revocation cannot erase a person's memory or screenshots; minimize local persistence and clear app-managed caches.

## 7. Logging, analytics, and notifications

- No ads, third-party behavioural analytics, or sale of personal data.
- Do not log period dates, symptoms, notes, sexual activity, invite tokens, or sensitive payloads.
- Use generic error messages and structured operational logs with opaque IDs where possible.
- Avoid sensitive content in crash reports and analytics. If crash reporting is later introduced, assess redaction and consent first.
- Notifications use neutral content by default; never put period, fertility, symptom, or sexual details on lock screens unless the user explicitly opts into a clearly explained setting.
- Keep push tokens separate from health records and protect them as account data.

## 8. Account deletion and data lifecycle

- Provide an authenticated deletion workflow with reauthentication where required.
- Delete or de-identify the user's own account, profile, periods, logs, projections, invitations, and related records according to a documented retention policy.
- Remove the deleted account's partner memberships and access.
- If a partner deletes their account, remove their shares/memberships but do not delete the profile or source data owned by another person.
- Write a server-only account-deletion job marker before cleanup. Firestore rules must deny affected share/projection reads while the marker exists, even if asynchronous cleanup has not finished.
- Retain the deletion marker until the Firebase Auth identity has been deleted (or is already absent). If Auth deletion fails transiently, keep the marker fail-closed so the caller can retry without reopening partner projection access.
- Delete projections while the corresponding share records remain queryable, then delete the share records. This ordering lets retries rediscover projection IDs after partial failure and avoids orphaned projection documents.
- Handle asynchronous cleanup safely and idempotently; prevent orphaned access during cleanup.
- Data export must be authenticated and owner-scoped.
- Document backup retention and any data that cannot be immediately purged from backups.

## 9. Security verification (mandatory)

Use Firebase Emulator Suite tests to verify:

- Unauthenticated access is denied.
- Owner can read/write only their own source records.
- Partner cannot read owner source collections directly.
- BASIC/CALENDAR/DETAILED projections expose exactly the permitted fields.
- Private notes and sexual activity are inaccessible at every permission level.
- Partner cannot write source or projection records.
- Expired/revoked/used invitations cannot be accepted.
- Invitation replay and concurrent acceptance are rejected.
- Permission downgrade removes formerly visible fields.
- Revocation blocks future reads.
- Cross-profile and cross-user ID substitution attempts fail.
- Account deletion by a partner does not delete the owner's profile.
- Unknown fields and paths default to denied.

**Do not pass the partner-sharing milestone if any security test fails.** Do not describe rules as secure until emulator tests have run and evidence is recorded.

## 10. Milestone 6 implementation notes

- Notification preferences are stored in owner-only `privacySettings/{uid}` documents. Daily check-in, predicted-period and estimated fertile-window reminders are all opt-in and default off.
- Reminders are scheduled locally on iOS/Android. CycleSync cancels only notifications tagged with its own reminder kinds; it does not cancel unrelated app notifications. Web records preferences but does not claim local reminder support.
- Notification content is neutral by default. Cycle-specific period/fertile wording is used only when the user explicitly disables neutral notification content. No push token or notification payload is stored server-side.
- Daily check-in reminder time and cycle-reminder time are separate owner-only preferences. Period and estimated fertile-window reminders share a configurable local device time (default 09:00); no server-side push scheduling or notification payload is introduced.
- Data export is an authenticated callable scoped to the caller. It includes the caller's own source data (including their private notes/sexual-activity details), safe sharing/invitation metadata without token hashes, and active shared projections the caller is entitled to view.
- Account deletion requires a recent sign-in (five-minute auth-time window). It creates a server-only `accountDeletionJobs/{uid}` marker; rules immediately block share/projection reads for the deleting account and affected partners. It removes projections while share documents are still present, then deletes the share documents, invitations and caller-owned source records before deleting the Firebase Auth identity. This makes retries able to rediscover remaining share IDs after partial cleanup. A partner's deletion removes their membership/projection only; it never deletes another owner's profile or source records.
- Firebase-managed backup retention and production data-retention policy remain to be configured/documented before production deployment.
