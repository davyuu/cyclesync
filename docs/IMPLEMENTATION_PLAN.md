# CycleSync — Implementation Plan

Work in small, independently reviewable milestones. Each milestone is a separate branch/PR against the latest implementation checkpoint. Milestones are progress reporting units, **not owner approval gates**. Continue automatically through the sequence unless a real technical, security, product, or access blocker prevents safe progress.

## Workflow for every milestone

1. Read README, product spec, architecture, privacy/security, progress, and decision log.
2. Inspect the actual repository and current branch/commit. Never assume the plan describes implemented code.
3. Create a milestone branch from the latest implementation checkpoint.
4. Implement only the milestone scope; avoid unrelated refactors.
5. Add tests alongside implementation.
6. Run checks, fix failures, and rerun affected and regression suites.
7. Update docs/PROGRESS.md, docs/DECISIONS.md, and relevant architecture notes.
8. Commit and push the branch. Report branch, commit SHA, changed files, tests run/results, unrun tests, known issues, and next step.
9. Open/update a PR. Keep changes reviewable. Do not deploy, publish, or incur paid cloud resources without explicit authorization.

## Milestone 0 — Foundation and project skeleton

**Branch:** `milestone/00-foundation`
**Status:** Merged to `main` via PR #1 (squash merge `159698404f9713073ad2a3ff5911edbb9cf71e3d`). Manual device/browser checks remain separately documented.

Deliver Expo + React Native + React Native Web + TypeScript + Expo Router skeleton; responsive navigation; design tokens; test/lint/format/typecheck infrastructure; Firebase client scaffolding; explicit development-only mock mode; deny-all Firestore rules; .env example; committed lockfile; working web export and valid iOS/Android prebuild.

Automated evidence: clean `npm ci`, Expo compatibility/config/prebuild, Prettier, ESLint, TypeScript, 5 Jest suites / 13 tests with enforced coverage, and 12-route web export. Full audit reports 15 high / 19 moderate, zero critical; residual high findings are documented in D-016. No native build, simulator/device launch or manual browser tapping was performed.

## Milestone 1 — Authentication

**Branch:** `milestone/01-authentication`
**Status:** Merged to `main` via PR #4 (merge commit `5fe5c02cc4b8fb376026738d9a63a83261959414`). Source implementation and automated CI are complete; live OAuth, Auth Emulator smoke test and native device verification remain external manual checks.

Deliver Google sign-in with Firebase Auth on web and native, persistent session, logout, authenticated route protection, and useful failure states. New-vs-returning routing depends on the user profile created in Milestone 2 and is completed there.

Automated evidence: 10 Jest suites / 29 tests; 96.92% statements, 93.05% branches, 95.45% functions, 99.2% lines; Expo compatibility/config/prebuild, format, lint, typecheck and web export pass. No development Firebase project/client IDs or simulator/device access are configured.

## Milestone 2 — User profile and onboarding

**Branch:** `milestone/02-onboarding-mainline`
**Status:** Merged to `main` via PR #5 at merge commit `947f52578135f1be64679c13157efad48899e65d`. Final push and PR workflows passed including 14 Jest suites / 61 tests, 9 Firestore Emulator security tests, Expo prebuild, lint, format, typecheck and web export. Live OAuth and native device checks remain external.

Deliver identity/profile separation, onboarding, cycle preferences, optional last period start and optional history, profile edit/read persistence, and new-vs-returning/incomplete-onboarding routing.

Acceptance:

- Skippable optional last-period date and validation work.
- Defaults are 28-day cycle and 5-day period, editable.
- User cannot read or update another user's profile; rules are verified in emulator tests.
- Data persists after app restart.
- Incomplete onboarding has a clear resume path.
- New users enter onboarding; returning users with completed onboarding enter the dashboard.

## Milestone 3 — Cycle calculation engine

**Branch:** `milestone/03-cycle-engine`

Deliver pure TypeScript calculation utilities, history summaries, phase/day, next-period estimate, ovulation and fertile-window estimate, quality/confidence metadata.

Acceptance:

- Fixed-date deterministic unit tests.
- Cover leap years, month/year boundaries, date-only/time-zone handling, missing history, ongoing/incomplete periods, short/long/irregular cycles, outliers, and no-history fallback.
- Actual and predicted events remain distinct.
- Safety language is present; no contraceptive claims.
- Tests pass before UI integration.

## Milestone 4 — Calendar and daily tracking

**Branch:** `milestone/04-calendar`
**Status:** Merged to `main` via PR #7 (merge commit `2aba3c4fac8764cdb1df5a799cea97cf61df197f`). Manual browser/device checks remain external.

Deliver monthly calendar, actual/predicted period visualization, fertile window and estimated ovulation, daily log markers, month navigation, period CRUD, daily log CRUD, dashboard summaries and quick logging.

Daily fields: flow, mood, symptoms/custom symptoms, energy, sleep, exercise, private notes, optional sexual activity (private-only). Keep private details in separately protected storage.

Acceptance:

- CRUD and validation tests for period/log data.
- Calendar distinguishes actual vs predicted with accessible non-colour cues.
- Mobile and web responsive behavior checked.
- Empty/loading/error/incomplete-data states covered.
- Private details remain owner-only in schema and rules.

## Milestone 5 — Partner sharing (security gate)

**Branch:** `milestone/05-partner-sharing`
**Status:** Merged to `main` via PR #8 (merge commit `389d8a8459e24453c7d0622cbfd8d9d0ed4c7ba1`). Automated CI passed 114 Jest tests and 18 Firestore Emulator rules tests, plus Functions build, Expo prebuild, lint, format, typecheck and web export. Callable lifecycle end-to-end emulator tests and manual device checks remain external.

Deliver invitations, acceptance, read-only partner view, per-share projections, BASIC/CALENDAR/DETAILED permission levels, permission changes, revocation, pending invite management, and multiple profile/share schema support.

Acceptance:

- 7-day expiry, secure random token, stored hash only, single use.
- Atomic acceptance prevents replay/concurrent acceptance.
- Backend validates all ownership, identity, expiry and permission state.
- Per-share projection exposes exactly allowed fields.
- Private notes and sexual activity never shared.
- Emulator tests prove direct source reads/writes are denied and revocation/downgrade blocks future reads.
- **Any failed security test blocks milestone completion.**

## Milestone 6 — Notifications and privacy lifecycle

**Branch:** `milestone/06-notifications`
**Status:** Merged to `main` via PR #9 (squash merge `31396d05b547832c27afe4a9d8efca5f265df2ba`). Push and PR CI passed Cloud Functions build/tests, Expo compatibility/config/prebuild, Prettier, ESLint, TypeScript, 25 Jest suites / 136 tests (96.91% statements, 91.65% branches, 98.43% functions, 98.67% lines), 20 Firestore Emulator rules tests and web export. Final workflow is read-only (`contents: read`) and has no self-mutating formatter steps. Manual browser/device, live OAuth and callable Functions emulator lifecycle checks remain external.

Deliver opt-in reminders, privacy settings, data export, account deletion and relationship cleanup.

Acceptance:

- Neutral lock-screen copy by default.
- Notification preferences and platform support documented and tested.
- Export is owner-scoped.
- Deletion is authenticated, requires recent sign-in, and is tested for owner/partner relationship cleanup boundaries.
- Deleting a partner account never deletes another owner's profile.
- A deletion-job marker blocks share/projection reads immediately; projection cleanup occurs before share records are deleted so retries can finish cleanup safely.

## Milestone 7 — Full QA, hardening and deployment readiness

**Branch:** `milestone/07-final-qa`
**Status:** Merged to main via PR #10. CI hardening and signed-out Playwright smoke tests are complete; remaining manual/device QA is tracked separately.

Audit the complete product spec; do not assume previous work is correct.

Acceptance:

- Full unit, component, integration, security, and web E2E suites pass.
- Lint, format, typecheck, web export, and iOS/Android build checks pass.
- Security review confirms deny-by-default rules and projection boundaries.
- Accessibility and responsive behavior reviewed.
- Bugs fixed and regression tests added.
- Final report separates tested, untested, and unavailable device/platform checks.
- Deployment configuration documented; production deploy or app-store submission only with explicit authorization.

## Checkpoint policy

- Milestones are progress markers, not approval gates. Continue through the implementation plan without waiting for owner sign-off between milestones.
- Keep changes on milestone branches and PRs so work remains reviewable and recoverable.
- Keep PROGRESS.md as the canonical status record and update it at meaningful checkpoints.
- Do not force-push or overwrite other work.
- A generated implementation is not “done” until acceptance criteria and tests have evidence.
- Genuine blockers (missing credentials, unavailable external services, security failures, or required paid actions) must be documented; continue with independent work that does not depend on them.
- Production deployment, paid resources, app-store submission and other externally consequential actions still require explicit authorization.

## Milestone 7 — Full QA and hardening

**Branch:** `milestone/07-final-qa`
**Status:** QA fixes implemented; full CI is green on commit `982b84ccbfa8e223c8a7296c487b55bcdfc49c13`. PR and merge are pending.

Completed in the current QA pass:

- Jest and Playwright test discovery are isolated.
- Root lockfile includes Playwright; clean `npm ci` succeeds.
- CI has read-only contents permission and no self-modifying commits.
- Signed-out browser tests cover the public sign-in experience and protected dashboard/calendar/tracking routes.
- Latest CI run [#51403309084](https://github.com/davyuu/cyclesync/actions/runs/51403309084) passed: 25 Jest suites / 136 tests, 20 Firestore rules tests, 3 Playwright Chromium tests, Functions build/tests, Expo dependency/config/native prebuild, formatting, lint, typecheck and web export.

Still required before calling Milestone 7 complete:

- Open and merge a PR only after PR-triggered checks pass.
- Expand browser tests for authenticated/onboarding/tracking/sharing flows where a safe emulator-backed setup is available.
- Complete accessibility, responsive layout, keyboard/screen-reader, contrast, offline/network failure and error/empty/loading-state audits.
- Complete callable Functions integration tests for invite lifecycle and export/deletion using emulators.
- Review and remediate the current dependency audit (4 high / 20 moderate / 0 critical on 2026-12-23) with production-only audit distinction.
- Record any manual testing requiring a configured Firebase project, OAuth clients, native simulator or physical device.

No production deployment, live OAuth, live Firebase integration, native device launch or manual visual QA is claimed.

## Milestone 8 — Integration hardening and production readiness

**Branch:** `milestone/08-integration-hardening`
**Status:** In progress.

- Fix shared-projection refresh when a cycle profile changes. The profile's ID is its Firestore document path, not a `profileId` field; the trigger now uses the event path as fallback.
- Add a unit test for owner/profile resolution.
- Add emulator integration coverage for Auth, callable Functions, Firestore, invitation identity, sharing projections, permission downgrade, revocation, and account-deletion isolation.
- Pin Firebase CLI version in emulator scripts and wire integration tests into CI.
- Completed: emulator integration suite passed; production dependency graph audit is now reported from lockfile dev flags. Root runtime graph has 3 moderate packages (`expo`, `@expo/fingerprint`, `minimatch`); Functions runtime graph has 9 moderate packages in the `firebase-admin` / Google Cloud / `uuid <11.1.1` chain (GHSA-w5hq-g745-h8pq); no production high or critical findings. Full root audit reports 4 high / 20 moderate, with high findings in dev/test-only `jsdom` / `parse5` packages.
- Remaining: assess and patch moderate production advisories; broaden callable export/deletion partial-failure tests; finish accessibility, responsive, offline and error-state audits. An ephemeral candidate using `firebase-admin@14.7.0` and `firebase-functions@7.4.0` passed build and emulator tests and showed zero Functions advisories, but its generated lockfile was not committed; the branch intentionally retains the prior SDKs until the matching lockfile is committed through the normal workflow.

## Milestone 8 — Sharing lifecycle integration hardening

**Branch:** `milestone/08-integration-hardening`
**Status:** Merged via PR #11 at `92a1b23fc2a54a1268f910bdc1457086db8eeb8f`.

Acceptance evidence includes the Auth + Functions + Firestore Emulator lifecycle suite for invite identity/token hashing, acceptance, projection privacy/refresh, permission downgrade, revocation, export completeness and account deletion isolation. CI also reports production-only dependency advisories. No live OAuth or deployed Firebase test is claimed.

## Milestone 9 — UX resilience and accessibility

**Branch:** `milestone/09-ux-resilience`
**Status:** Merged via PR #12 at `41c3d9e5cd46c6b0fe0d31231191117d01aac7c8`.

Scope: improve screen-reader semantics, keyboard operation, minimum touch targets and text contrast; make dashboard/calendar/tracking loading failures recoverable; avoid synchronous state updates inside effects; verify sign-in usability at narrow mobile widths; improve accessible calendar day labels and actual/predicted distinctions.

Clean final-head acceptance evidence from [CI run #51428101296](https://github.com/davyuu/cyclesync/actions/runs/51428101296): 26 Jest suites / 146 tests, 20 Firestore rules tests, one Auth/Functions/Firestore emulator lifecycle suite, 8 Playwright Chromium tests, Functions build/tests, Expo compatibility/config/native prebuild, formatting, lint, typecheck and web export. No formatting bootstrap was used.

Further acceptance work: add signed-in E2E for onboarding, period CRUD, daily tracking and partner sharing with emulator-backed auth; complete manual screen-reader/visual responsive checks on iOS and Android; assess and remediate production dependency advisories with committed lockfiles; keep live OAuth, Firebase deployment, device launch, backup retention and production deployment as external checks.

## Milestone 9 — UX resilience and accessibility

**Branch:** `milestone/09-ux-resilience`
**Status:** Merged via PR #12 at `41c3d9e5cd46c6b0fe0d31231191117d01aac7c8`. Clean final-head CI [#51428101296](https://github.com/davyuu/cyclesync/actions/runs/51428101296) passed: 26 Jest suites / 146 tests, 20 Firestore rules tests, one Auth/Functions/Firestore emulator lifecycle suite, 8 Playwright Chromium tests, Functions build/tests, Expo compatibility/config/native prebuild, format, lint, typecheck and web export.

Deliver accessible semantics, keyboard navigation, WCAG AA text contrast, minimum touch targets, recoverable loading errors, cleanup-safe async effects, narrow viewport support and distinguishable actual/predicted calendar events. Live screen-reader and device QA remain external.

## Milestone 10 — Dependency security remediation

**Branch:** `milestone/10-dependency-security`
**Status:** Merged via PR #13 at `04d56e3c06d160777ef61b111b53bfc5d212ecaf`. PR CI [#51442486071](https://github.com/davyuu/cyclesync/actions/runs/51442486071) and post-merge main CI [#51443445577](https://github.com/davyuu/cyclesync/actions/runs/51443445577) passed. Functions production audit is clean (0 vulnerabilities); root production retains 3 moderate advisories, with no high/critical findings. Four transitive Firebase packages still declare Node >=24.12.0 while the Functions runtime is Node 22. See D-016.

Acceptance:

- Review every production advisory and affected dependency path; prioritize known security advisories and supported upstream patches.
- Keep root Expo/React Native package compatibility intact; do not apply blanket `npm audit fix --force`.
- Upgrade to `firebase-admin@14.7.0` and `firebase-functions@7.4.1`; exact manifest and lockfile are committed together.
- Clean Functions `npm ci`, production audit (0 vulnerabilities), build/domain tests and Auth + Functions + Firestore Emulator lifecycle tests pass.
- Add high/critical production advisory gates for root and Functions. Full root audit remains 4 high / 20 moderate / 0 critical; root production graph remains 3 moderate.
- Node 22 install warns for four transitive `@firebase/*` packages declaring Node >=24.12.0. Emulator tests pass on Node 22, but this engine mismatch remains a release caveat; no runtime upgrade is made.
- Full CI [#51441386079](https://github.com/davyuu/cyclesync/actions/runs/51441386079) passed: 26 Jest suites / 146 tests, 20 Firestore rules tests, one Functions emulator lifecycle suite, 8 Playwright Chromium tests, Functions build/audit, Expo prebuild, lint, typecheck, format and web export.
- Keep root moderate advisories and Node engine warnings documented; do not describe the whole repository as vulnerability-free.
- No production deployment or runtime upgrade without explicit approval.

## Milestone 11 — Authenticated browser E2E

**Branch:** `milestone/11-authenticated-e2e-v2`
**Status:** Complete; merged via PR #14 to `main` at `da3360e778d9bdd8268258fece0d2a2800146a2a`.

- Centralize emulator-aware Firebase client access and add a browser-only sign-in hook guarded by both `__DEV__` and explicit `EXPO_PUBLIC_E2E_AUTH=true`.
- Add authenticated browser coverage for onboarding, period create/edit/delete and daily check-in create/delete.
- Add partner invitation, acceptance, shared-profile access and revocation coverage against Auth, Firestore and Functions emulators.
- Move share listing to the authenticated `listShares` callable. It checks account-deletion markers and returns only the metadata required by the client.
- Replace browser-dependent revoke alerts with an accessible inline confirmation.

Acceptance met: clean PR CI [#51480260049](https://github.com/davyuu/cyclesync/actions/runs/51480260049) passed on `20d9d60ab2da0e32d2ada33ab12cb5a1afabfd94`: 27 Jest suites / 149 tests, 20 Firestore rules tests, Auth + Functions + Firestore Emulator lifecycle integration, 8 signed-out Playwright tests and 2 authenticated browser workflows. Functions audit/build, Expo validation/prebuild, Prettier, ESLint, TypeScript and web export passed. No live OAuth, native-device or production Firebase verification is claimed.

## Milestone 12 — Production readiness and lifecycle hardening

**Branch:** milestone/12-production-readiness-final
**Status:** Account-deletion recovery hardening merged via PR #16 at fd60d253bcb0448c2d0ec6eb405f42ec1b03a8bc. Full PR CI [#51673443562](https://github.com/davyuu/cyclesync/actions/runs/51673443562) passed.

- Keep the server-only account-deletion marker until Firebase Auth deletion succeeds. If Auth deletion fails, leave the marker in place to fail closed and allow a retry.
- Extend Functions emulator lifecycle assertions to verify the marker is cleared only after the Auth identity is absent for both owner and partner deletion.
- Add docs/RELEASE_READINESS.md to separate automated emulator evidence from live OAuth, Firebase operations, backup retention and native-device release checks.
- Do not deploy, switch the Functions runtime, or configure paid infrastructure without explicit approval.

## Milestone 12 — Configurable cycle reminder timing

**Branch:** milestone/12-cycle-reminder-timing
**Status:** Merged via PR #15 at `4dc5df404ca6c0d8c264e5a6a6fee1bad5badc1e`. Final push CI [#51675486753](https://github.com/davyuu/cyclesync/actions/runs/51675486753) and PR CI [#51675494147](https://github.com/davyuu/cyclesync/actions/runs/51675494147) passed.

- Add owner-configurable cycleReminderHour and cycleReminderMinute, defaulting to 09:00 local device time. Daily check-in reminder timing remains independent.
- Schedule predicted-period and estimated fertile-window reminders at the selected local time.
- Normalize older privacy settings documents that do not yet contain the new fields; persist the defaults on the next save.
- Validate hour (0–23) and minute (0–59) in client code and Firestore rules.
- Keep notifications local to iOS/Android. Web does not claim local notification support; no push token or server-side notification scheduling is added.

## Milestone 13 — Historical cycle insights

**Branch:** milestone/13-cycle-history-insights
**Status:** Merged via PR #17 at `8e471120012c0cb5e38a7e6f6b1e1d246111f4ae`. Push CI [#51677370048](https://github.com/davyuu/cyclesync/actions/runs/51677370048) and PR validation CI [#51710891691](https://github.com/davyuu/cyclesync/actions/runs/51710891691) passed.

- Expose date-associated observed cycle intervals from the existing validated period records, preserving the current observedCycleLengths output and prediction calculations.
- Expose date-associated completed-period durations, preserving the current observedPeriodLengths output and excluding ongoing or invalid durations.
- Add a calendar history card with typical observed cycle length and completed-period duration, recent recorded intervals and durations, and a transparent observed range for recent cycles.
- Keep recorded history separate from future estimates and configured preference fallbacks. Do not show a typical measured value when there is no observed data.
- Provide clear empty states for no intervals and no completed periods; avoid interpreting a single interval as a trend.
- Test empty history, normal history, invalid short gaps, outlier behavior, and completed versus ongoing period records.
- Complete responsive and accessibility review; do not claim device or screen-reader validation unless actually performed.

## Milestone 14 — Daily check-in edit-flow hardening

**Branch:** `milestone/14-daily-log-edit-flow`
**Status:** Merged via PR #18 at `44a48e2cf78eadf3469f9fd1eeb926fba0b7a613`. Push CI [#52039859252](https://github.com/davyuu/cyclesync/actions/runs/52039859252), PR CI [#52040694403](https://github.com/davyuu/cyclesync/actions/runs/52040694403), and main CI [#52041932412](https://github.com/davyuu/cyclesync/actions/runs/52041932412) passed.

- Make the daily check-in form explicitly distinguish create from edit mode, with a clear update
  action and cancel-edit path.
- Keep the date fixed while editing because daily log documents use deterministic owner/date IDs;
  this avoids silently creating a second record while leaving the original behind.
- Verify that editing updates shared daily-log fields and separately stored private details, and that
  cancel exits edit mode without saving.
- Extend authenticated browser E2E to cover update, private-note persistence, cancel, and delete
  after editing.
- Preserve owner-only private detail storage and the existing transaction-based write path. Do not
  weaken Firestore rules.
- Run the complete CI workflow and emulator-backed authenticated E2E before merge; no manual
  device validation is claimed.

## Milestone 17 — Functions Node 22 dependency compatibility

**Branch:** `milestone/17-functions-node22-compatibility`
**Status:** Candidate implementation; full CI validation required.

- Retain the configured Node 22 Functions runtime and existing Firebase Admin/Functions SDKs.
- Pin the transitive database-compat version within the current Admin SDK range to a release whose
  dependency engines support Node 22; regenerate and commit the exact Functions lockfile.
- Enforce engine compatibility on clean Functions CI installs and retain all audit gates.
- Run the full push and PR CI, including emulator integration; confirm main after merge.
- Keep live project and native-device verification, production deployment approval and root moderate
  advisories separate from this automated compatibility checkpoint.
