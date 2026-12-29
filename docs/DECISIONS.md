# CycleSync — Decision Log

## D-001 — Privacy-first architecture

Keep owner source records private. Partner access must use per-share, server-generated projections rather than direct reads from owner collections.

## D-002 — Firebase platform

Use Firebase Authentication, Cloud Firestore, Cloud Functions and Security Rules for the first implementation. Validate every permission on the backend.

## D-003 — Date-only cycle values

Represent period dates and daily-log dates as ISO calendar-date strings (`YYYY-MM-DD`), not UTC timestamps, to avoid timezone shifts.

## D-004 — Predictions are estimates

Use deterministic, documented calculations and confidence metadata. Never present fertile-window estimates as contraception or medical advice.

## D-005 — Milestone checkpoints are reporting units

Milestones organize work and give the owner durable progress visibility; they are not approval gates. Continue implementation autonomously unless a genuine technical/security blocker or an externally consequential action requiring authorization is encountered.

## D-006 — Cross-platform Google authentication

Use Firebase Auth for identity on all platforms. Web uses Firebase's popup provider; iOS/Android use Expo AuthSession's Google ID-token flow followed by Firebase `signInWithCredential`. Persist native auth with AsyncStorage and browser auth with Firebase's browser persistence. Platform OAuth client IDs are environment configuration, never secrets committed to the repository.

## D-007 — Separate account and cycle profile documents

Store minimum account identity in `users/{uid}` and cycle preferences in a separate `cycleProfiles/{uid}` document. Keep the last-period date with the cycle profile. Both documents are owner-only; the initial MVP uses the Firebase UID as the cycle profile document ID and denies collection listing. Partner access will use a future per-share projection, never these source documents.

## D-008 — Onboarding defaults and validation

New profiles default to a 28-day cycle and 5-day period. Accept cycle preferences from 15–60 days and period duration from 1–15 days, with period duration no longer than the cycle. The last-period start date is optional, date-only, valid-calendar-date checked and cannot be in the future.

## D-009 — Firestore owner profile rules

Allow only exact-document owner access to `users/{uid}` and `cycleProfiles/{uid}`; deny collection listing, cross-UID access, unknown fields and all other collections until their own milestones define and test them. Owner IDs and creation timestamps are immutable.

## D-010 — Deterministic cycle estimate algorithm

Use date-only UTC calendar arithmetic and an explicit `asOfDate` for deterministic results. Derive up to six recent plausible cycle intervals (15–60 days), use the median for typical cycle length, and apply a conservative median-deviation outlier filter when at least three intervals exist. Use completed period durations for the median period length; use configured preferences when observed data is unavailable. A single onboarding last-period date is only an anchor and keeps confidence low. Estimate ovulation 14 days before the next predicted period and the fertile window from five days before through one day after that estimate. Return uncertainty range and human-readable confidence reasons. Never merge predictions into actual records or present estimates as contraception.

## D-011 — Separate private daily details from shareable tracking data

Store date, flow, mood, symptoms, energy, sleep and exercise in owner-only `dailyLogs`. Store private notes and sexual activity in a separate owner-only `privateDailyDetails` document keyed to the daily log. Partner sharing must never read either source collection; future sharing uses explicit server-generated projections only. Periods and logs use date-only strings, and owner/profile IDs are validated in Firestore rules.

## D-012 — Owner-scoped optional daily detail reads

Daily log and private-detail documents use deterministic `{uid}_{YYYY-MM-DD}` IDs. Firestore permits an owner to `get` a missing document only when its ID is owner-prefixed, enabling first-save transactions without allowing existence probing of another user's records. Existing documents still require matching `ownerId` and `profileId`. Emulator tests cover owner access and cross-user denial.

## D-013 — Partner sharing through server-generated per-share projections

Partner access is read-only and never grants direct access to owner source collections. Invitations are created by callable Cloud Functions using 256-bit random URL-safe tokens; only SHA-256 hashes are stored, links expire after seven days, and acceptance is transactional and bound to the recipient's verified account email. Share documents are server-managed. BASIC exposes only coarse cycle status; CALENDAR adds cycle estimates and period/calendar events; DETAILED adds only mood, symptoms and energy. Private notes, sexual activity, sleep and exercise remain private. Cloud Functions maintain one projection per share. Firestore rules consult the current share status and permission level on every projection read, so revoked or stale-permission projections are denied even before asynchronous cleanup finishes. Callable lifecycle end-to-end tests against Firebase emulators remain a required follow-up before production deployment.

## D-014 — Local reminders are opt-in and neutral by default

Daily check-in, predicted-period and estimated fertile-window reminders are disabled by default and scheduled locally on iOS/Android only. The app requests notification permission only when the user saves an enabled reminder. Cycle-specific notification wording requires an explicit opt-in by turning off neutral notification content. Reminder cancellation is scoped to CycleSync notification identifiers and must not cancel notifications owned by other features. Restoring saved reminders must not prompt for permission; permission is requested only when the user saves enabled reminders. No push token or notification content is uploaded to the backend.

## D-015 — Owner-scoped export and account deletion

Data export is an authenticated callable and returns only the caller's account, cycle profile, period history, daily logs, private daily details, privacy settings, sharing metadata, safe invitation metadata (never token hashes), and active partner projections available to that caller. Account deletion requires a recent authentication time (five minutes). It creates an `accountDeletionJobs/{uid}` marker before cleanup; Firestore rules immediately block the deleting account and partners from reading affected share metadata/projections. Projection documents are removed while share records remain queryable, then share records are deleted, allowing a retry after partial failure to rediscover and finish any remaining cleanup. The caller's own source records and Firebase Auth identity are deleted; another owner's source profile is never deleted when a partner leaves. Managed backup retention must be documented before production.

## D-016 — Dependency audit residual risk

The M10 full root npm audit on 2026-12-23 (CI run #51441386079) reports 4 high, 20 moderate and zero critical advisories across the complete development tree. The root production graph has 3 moderate advisories (Expo / @expo/fingerprint / minimatch) and no high/critical findings. These remaining root advisories are not yet patched; npm's suggested forced Expo downgrade would cross the project's Expo SDK major and is not acceptable without a compatible upgrade path. Do not use `npm audit fix --force` across the Expo/React Native graph.

The Functions production graph now reports zero vulnerabilities after updating to `firebase-admin@14.7.0` and `firebase-functions@7.4.1` (manifest ranges `^14.7.0` and `^7.4.0`). This removes the previous transitive GHSA-w5hq-g745-h8pq uuid advisory chain. The exact generated `functions/package-lock.json` is committed and validated with clean `npm ci`, Functions build/domain tests and Auth + Functions + Firestore Emulator lifecycle tests. Full CI run [#51441386079](https://github.com/davyuu/cyclesync/actions/runs/51441386079) passed on the M10 branch head. CI now gates high/critical production advisories in both root and Functions graphs using `npm audit --omit=dev --audit-level=high` and `npm --prefix functions audit --omit=dev --audit-level=high`; this does not claim the root graph is free of moderate advisories.

Functions install on Node 22 emits `EBADENGINE` warnings for transitive `@firebase/component@0.7.6`, `@firebase/database@1.1.8`, `@firebase/database-compat@2.1.10` and `@firebase/util@1.15.4`, each declaring Node `>=24.12.0`. Firebase Admin 14.7's npm documentation lists Node 22 and higher as supported, while the Firebase Functions runtime guide currently lists Node 22 and 20. The Auth/Functions/Firestore emulator integration passes on Node 22, but the declared transitive engine mismatch remains a release caveat. Do not silently change the Functions runtime or deploy until Firebase's supported runtime matrix and the transitive engine requirements are reconciled.

Root production moderate advisories and the Functions Node engine warnings remain tracked release risks. No production deployment, live OAuth or real health-data testing has been performed.

## D-017 — CI is read-only and dependency installation is reproducible

GitHub Actions quality workflows use least-privilege `contents: read` permissions. CI must consume committed lockfiles using `npm ci`; it must never mutate package manifests/lockfiles, format source files, commit, or push changes back to the branch. Repository changes are authored and reviewed through normal commits and pull requests. Playwright is a declared development dependency and its root lockfile is committed. Root application checks use Node 24.12.0 to satisfy the Firebase JS SDK engine requirement; Cloud Functions dependency installation and build/tests use Node 22 to match the configured `nodejs22` runtime.

## D-018 — Derive cycle profile identity from its Firestore document path

Cycle profile documents are keyed by the owner/profile UID and do not contain a redundant `profileId` field. Firestore write triggers must use `event.params.profileId` as the fallback profile identity, while validating `ownerId` from the document data. Requiring both fields silently skipped projection refreshes when a user edited cycle preferences. The pure resolver is unit-tested and the emulator lifecycle test verifies a profile preference edit updates the partner projection.

## D-019 — Accessible feedback and recoverable loading states

Use semantic accessibility roles and explicit labels for navigation, headings, actions and date controls. Maintain at least 44-point interactive targets for secondary actions. Theme text combinations used for normal-sized text must meet WCAG AA contrast (4.5:1), enforced with automated tests for shared design tokens. Dashboard, calendar and tracking reads must expose loading and recoverable error states, with cleanup-safe asynchronous effects. Actual and predicted calendar dates must remain distinguishable through labels/semantics and not colour alone.

## D-020 — Dependency remediation must preserve reproducible installs

Dependency upgrades are accepted only when the manifest and exact npm lockfile are generated and committed together, and a clean CI `npm ci` validates the committed pair. Do not loosen CI's read-only GitHub permissions or let CI mutate repository state to create lockfiles. Avoid `npm audit fix --force` across the Expo/React Native graph. Assess direct and transitive advisory paths, SDK compatibility and configured Node runtime separately; record any unpatched production advisory and its release risk. A successful ephemeral install/build is evidence for a candidate only, not proof that the repository has adopted or remediated it.

## D-021 — Production dependency gates and residual risk

CI must fail when the root or Cloud Functions production dependency graph contains high or critical npm advisories. Moderate advisories remain visible in reports and must be documented with affected paths and release impact; a passing high-severity gate is not a clean audit. Keep Firebase Functions on the currently configured Node 22 runtime until Firebase's official supported runtime matrix and all transitive dependency engine declarations are compatible. Emulator success is useful evidence, but does not substitute for live deployment/runtime verification.

## D-022 — Keep account-deletion access lock until Auth deletion succeeds

The server-only accountDeletionJobs/{uid} marker must remain present until the Firebase Auth identity has been deleted. Removing the marker before the Auth operation can reopen the app after a transient Auth deletion failure, even though the user's data has already been removed. Keep the marker fail-closed through the Auth deletion attempt; clear it only after success (or an already-missing Auth identity). If Auth deletion fails, retain the marker so the operation can be retried without restoring partner projection access. Emulator integration tests assert that successful owner and partner deletion removes the marker after the Auth identity is gone.

## D-023 — List partner shares through a deletion-aware callable

The client must not list share documents with direct Firestore collection queries when authorization depends on dynamic account-deletion markers. Firestore query authorization cannot safely express the per-owner deletion-state lookup for every result. Use the authenticated listShares callable instead: it checks the caller's deletion marker, filters shares belonging to owners with an active deletion marker, and returns a minimal share-metadata DTO. This preserves fail-closed partner access without broadening client Firestore read rules.

## D-024 — Keep daily and cycle reminder timing independent

Daily check-in reminders retain their own owner-only hour/minute settings. Predicted-period and estimated fertile-window reminders share a separate owner-only local device time, defaulting to 09:00. These reminders are scheduled locally on iOS/Android; web does not claim local notification support and no server-side push scheduling or notification payload is introduced. Older privacy-settings documents missing the new cycle-time fields normalize to the defaults and gain the fields on the next save.

## D-025 — Keep daily check-in identity fixed during editing

Daily check-in editing keeps the owner/date document identity fixed. The explicit update and cancel actions preserve the existing transactional write path and separate private details. Browser tests verify read-only date behavior, persisted notes after reload, cancellation without saving, and deletion. PR #18 merged after push and PR CI passed; native-device behavior remains unverified.

## D-026 — Remediate newly disclosed node-forge advisories without weakening gates

Post-M15 main CI failed on a high-severity advisory affecting transitive node-forge 1.4.5.
Update the root lockfile using npm's targeted transitive update to 1.6.0, which satisfies the
existing Expo dependency ranges; no force audit fix, SDK downgrade, or security-gate exception.
The production high/critical gate continues to apply to both the root and Functions graphs.
Only merge after clean full CI on the exact push and PR head; rerun on main after merge. Moderate
advisories and the Functions Node runtime mismatch remain separate release risks.

## D-027 — Enforce the configured Functions Node runtime at dependency install

Keep Firebase Functions on Node 22 rather than selecting an unapproved runtime. Pin the transitive
`@firebase/database-compat` dependency to the latest Node-22-compatible version identified,
2.1.7, which satisfies firebase-admin 14.7.0's ^2.1.4 range. The associated transitive packages use
compatible Node engines and the Functions audit has zero findings. This is a targeted compatibility
pin, not a direct SDK downgrade. Generate and commit the manifest and lockfile together and use
`npm ci --prefix functions --ignore-scripts --engine-strict` in CI to guard against recurrence.
Reassess/remove the override when Firebase's supported runtime and package engine requirements align;
never bypass the production audit or deploy without approval. Require full CI and emulator evidence.
