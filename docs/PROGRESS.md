# CycleSync — Progress and Checkpoint Status

**Last updated:** 2026-12-24
**Current phase:** Milestones 0–11 are merged. M12a account-deletion hardening is merged via PR #16; M12b configurable cycle reminder timing is in PR #15 and being revalidated after syncing the branch with the merge. Milestones are progress reports, not approval gates.

## Milestone status

- **Milestone 0 — Foundation:** Merged to `main` via PR #1. Foundation head: `5f56cfd320f9ffa3390f56e2b6f56aec0dbc62bd`; squash merge: `159698404f9713073ad2a3ff5911edbb9cf71e3d`.
- **Milestone 1 — Authentication:** Merged to `main` via PR #4 at merge commit `5fe5c02cc4b8fb376026738d9a63a83261959414`. Web/native Google sign-in, persistent sessions, sign-out, protected routes, Auth Emulator wiring and tests are implemented. Live Google OAuth, Auth Emulator smoke test and native device verification remain unperformed because no development Firebase project/OAuth client IDs or device environment are configured.
- **Milestone 2 — User profile and onboarding:** Merged to `main` via PR #5 at merge commit `947f52578135f1be64679c13157efad48899e65d`. Owner-scoped profile persistence, onboarding/settings UI, routing, validation and Firestore rules emulator tests are included.
- **Milestone 3 — Cycle calculation engine:** Merged to `main` via PR #6 at merge commit `682993ca3d1411a58b4c0253f7c6c0c971f52ad3`. Final push and PR workflows passed: 16 Jest suites / 80 tests, 97.5% statements, 95.23% branches, 98.43% functions, 98.83% lines, plus 9/9 Firestore rules tests, Expo prebuild, lint, format, typecheck and web export.
- **Milestone 4 — Calendar and daily tracking:** Merged to `main` via PR #7 at merge commit `2aba3c4fac8764cdb1df5a799cea97cf61df197f`. Automated validation passed (19 Jest suites / 105 tests, 15 Firestore Emulator rules tests, Expo prebuild, lint, format, typecheck and web export). Manual browser/device checks remain unperformed.
- **Milestone 5 — Partner sharing:** Merged to `main` via PR #8 on 2026-12-23 (merge commit `389d8a8459e24453c7d0622cbfd8d9d0ed4c7ba1`). Automated validation passed; callable lifecycle emulator end-to-end checks and manual platform testing remain outstanding.
- **Milestone 6 — Notifications and privacy lifecycle:** Merged to `main` via PR #9 at merge commit `31396d05b547832c27afe4a9d8efca5f265df2ba`. Final push CI [#51265518758](https://github.com/davyuu/cyclesync/actions/runs/51265518758) and PR CI [#51266188027](https://github.com/davyuu/cyclesync/actions/runs/51266188027) passed: Cloud Functions build/tests, Expo compatibility/config/native prebuild, formatting, lint, typecheck, 25 Jest suites / 136 tests (96.91% statements, 91.65% branches, 98.43% functions, 98.67% lines), 20 Firestore Emulator rules tests and web export. The workflow uses Node 22 and read-only contents permission with no self-formatting commits. Manual browser/device, live OAuth, callable Functions emulator integration and production Firebase checks remain outstanding.
- **Milestone 7 — Full QA and CI hardening:** Merged via PR #10 at `9ba957d523aa6144b3cc59f094923af671933be9`. Reproducible Playwright installation, read-only CI permissions, signed-out route E2E coverage, Expo route registration and deep-link hosting fallbacks are included.
- **Milestone 8 — Sharing lifecycle integration hardening:** Merged via PR #11 at `92a1b23fc2a54a1268f910bdc1457086db8eeb8f`. Auth + Functions + Firestore Emulator integration covers invitation identity/token hashing, invite acceptance, detailed projection privacy, cycle-profile projection refresh, permission downgrade, revocation, export completeness and partner account deletion isolation.
- **Milestone 9 — UX resilience and accessibility:** Merged via PR #12 at `41c3d9e5cd46c6b0fe0d31231191117d01aac7c8`. Clean final-head CI [#51428101296](https://github.com/davyuu/cyclesync/actions/runs/51428101296) passed on `ee1f043808f5b79086cc613617a065273a2db166`: 26 Jest suites / 146 tests, 20 Firestore rules tests, one Auth + Functions + Firestore Emulator lifecycle suite, 8 Playwright Chromium tests, Functions build/tests, Expo compatibility/config/native prebuild, Prettier, ESLint, TypeScript and web export.
- **Milestone 10 — Dependency security remediation:** Merged via PR #13 at `04d56e3c06d160777ef61b111b53bfc5d212ecaf`. Clean PR CI [#51442486071](https://github.com/davyuu/cyclesync/actions/runs/51442486071) and post-merge main CI [#51443445577](https://github.com/davyuu/cyclesync/actions/runs/51443445577) passed. Functions production dependencies now audit to 0 vulnerabilities after updating to Admin 14.7.0 / Functions 7.4.1 and committing the exact lockfile. Root production dependencies retain 3 moderate advisories, with no high/critical findings; full root audit reports 4 high / 20 moderate (dev/test and transitive packages). CI fails on high/critical production advisories. Node 22 engine warnings remain for four transitive `@firebase/*` packages requiring Node >=24.12.0; Functions emulator integration passed on Node 22, but no Firebase runtime upgrade is made.
- **Milestone 11 — Authenticated browser E2E:** In progress on `milestone/11-authenticated-e2e-v2`, branched from the M10-merged `main`. Added an emulator-aware Firestore client wrapper and a development-only Auth emulator sign-in hook guarded by `__DEV__` and `EXPO_PUBLIC_E2E_AUTH=true`. Added a separate Playwright config and an authenticated browser scenario for onboarding, period create/edit/delete and daily check-in create/delete, running against Auth and Firestore emulators. CI is being validated; no successful authenticated E2E run is claimed yet.
- **Milestone 10 — Dependency security remediation:** In progress on `milestone/10-dependency-security`. The current manifests and committed lockfiles retain the known advisory-bearing SDK versions. A prior ephemeral candidate (`firebase-admin@14.7.0`, `firebase-functions@7.4.0`) passed build and emulator tests and cleared the Functions advisories, but its generated lockfile was not committed. Do not claim remediation until the matching lockfile and clean reproducible CI are committed. Current blocker: the available GitHub editing interface cannot safely generate/commit npm lockfiles; CI must remain read-only and use `npm ci` per D-017.

## Milestone 1 automated validation

Final authentication validation passed on commit `a58a71b3fb02b35bc1ed20450f8ef0dbd317e1a0`:

- `npm ci`, Expo compatibility/config/prebuild, Prettier, ESLint, TypeScript
- Jest: 10 suites / 29 tests
- Coverage: 96.92% statements, 93.05% branches, 95.45% functions, 99.2% lines
- Expo web static export succeeds, including sign-in route.
- Full npm audit reports 15 high, 19 moderate, zero critical; residual findings are documented in D-016.

## Milestone 2 implementation

- Account data is stored separately at `users/{uid}`; cycle preferences are stored at `cycleProfiles/{uid}`.
- New users enter onboarding; users with a completed cycle profile return to the dashboard.
- Onboarding collects display name, typical cycle length (default 28 days), period duration (default 5 days), and an optional last-period date.
- Settings reuses the same validated form to edit preferences.
- Firestore rules allow only the authenticated owner to read/write their account and cycle profile. The owner ID and creation timestamps are immutable.
- All period, daily log, private detail, invite and shared projection collections remain denied.
- The profile write uses one Firestore transaction to create/update both documents.
- Firestore rules emulator tests are being wired into CI using `@firebase/rules-unit-testing`.

## Milestone 5 — Partner sharing (merged; post-merge validation limits documented)

- Added callable Cloud Functions for invite creation, preview, verified-email acceptance, decline, invite revocation, permission changes, share revocation and partner leave.
- Invitations use 256-bit cryptographically random URL-safe tokens, store SHA-256 hashes only, expire after seven days and are single-use through a Firestore transaction on acceptance.
- Share records are created server-side. Owners and invited partners can list only their own share metadata; invitation records remain server-only.
- Added BASIC, CALENDAR and DETAILED permission levels with per-share projection documents generated by Cloud Functions. DETAILED shares only mood, symptoms and energy; private notes, sexual activity, sleep and exercise are excluded.
- Added projection refresh triggers for share, account, cycle profile, period and daily-log changes. Revocation deletes projections; Firestore rules check active share status and exact permission-level match at read time so stale projections are denied after revocation or downgrade.
- Added invitation deep-link/sign-in continuation, partner management UI, permission controls, shared-profile read-only screen and owner/partner route handling.
- Security rules deny direct invite/source writes and protect shared projection reads. Firestore Emulator tests include share/invite metadata, owner/partner isolation, permission downgrade, revocation and projection field restrictions.
- Push CI passed on `cf90f81863650bcd17bbf9389ec23ba9dabd0563`: 21 Jest suites / 114 tests; 96.66% statements, 91.75% branches, 98.23% functions, 98.50% lines; 18 Firestore Emulator security tests; Cloud Functions build/tests; Expo compatibility/config/prebuild; Prettier, ESLint, TypeScript and web export.
- No live Firebase project deployment, real Auth/Functions emulator integration, manual browser/device interaction, native simulator/device launch or live OAuth test has been performed. Cloud Functions callable lifecycle is therefore not claimed as end-to-end verified. Full npm audit continues to report previously documented high/moderate findings (D-016); the critical audit gate passes.

## Milestone 6 — Notifications and privacy lifecycle (implementation and automated validation complete)

- Added owner-only `privacySettings/{uid}` persistence for daily check-in, predicted-period and estimated fertile-window reminders. All are disabled by default; neutral lock-screen copy is the default.
- Added local iOS/Android scheduling, Android notification channel setup, permission-denied handling, optional explicit cycle-specific wording, no-prompt restore behavior and scoped cancellation that preserves unrelated notifications. Web stores preferences but reports local reminders as unsupported.
- Settings derives cycle reminder dates from the cycle engine and actual period history. Predicted-period reminders are scheduled one day before the estimated next period; fertile-window reminders are scheduled for the estimated window start.
- Added authenticated callable export and deletion. Export includes only the caller's own source data, safe invite metadata (never token hashes), owned/joined share metadata and projections the caller may view. Deletion requires recent authentication and removes both owned and joined share relationships without deleting another owner's source records.
- Hardened partial-failure cleanup: an `accountDeletionJobs/{uid}` marker is written first; Firestore rules immediately block share/projection reads for the deleting account and affected partners. Projections are deleted while share IDs remain queryable, then share documents are removed, so retries can finish cleanup without orphaning projections. Owners retain access to their own share metadata when a partner is deleting.
- Final CI run [#51264077716](https://github.com/davyuu/cyclesync/actions/runs/51264077716) passed: 25 Jest suites / 136 tests; 96.91% statements, 91.65% branches, 98.43% functions, 98.67% lines; 20 Firestore Emulator rules tests; Cloud Functions build/domain tests; Expo compatibility/config/prebuild; Prettier, ESLint, TypeScript and web export. The final workflow cleanup commit restores read-only `contents` permissions and removes all CI auto-commit steps.
- No manual browser interaction, iOS/Android simulator/device launch, live OAuth, live Firebase deployment or callable Functions emulator lifecycle integration test has been performed. Firebase backup retention and production data-retention policy still require configuration before production.

## Milestone 7 — Full QA and hardening (in progress)

- Created `milestone/07-final-qa` from merged main commit `31396d05b547832c27afe4a9d8efca5f265df2ba`.
- Starting audit against `docs/PRODUCT_SPEC.md`, `docs/PRIVACY_AND_SECURITY.md` and the current route/service/rules implementation. Existing automated CI is green, but manual browser interaction, native device launch, live OAuth and callable lifecycle emulator integration remain unverified.
- Planned QA additions: browser E2E smoke tests for unauthenticated routing, public sign-in route, protected-route behavior in mock mode, and core navigation; audit accessibility labels and non-colour calendar cues; verify responsive and error states where automated coverage is feasible.

## Security and testing status

- M1 automated CI is green; live OAuth and device checks are pending external development setup.
- M2 validation tests cover date-only input, leap days, cycle/period ranges, profile writes, provider loading and form behavior.
- Firestore rules tests assert owner access, cross-user denial, owner spoofing denial, invalid values and deny-by-default behavior for future collections.
- M2 final push and PR workflows passed, including the Firestore Emulator suite (9/9 rules tests) and web export. PR #5 was merged to `main`.
- No production Firebase project, real health data, paid resources or deployment are used.

## Next implementation work

1. Complete Milestone 7 automated web E2E coverage and final product/security audit; fix any regressions.
2. Review accessibility, responsive behavior, loading/error/empty states and generated native build configuration.
3. Keep external checks visible: live OAuth, callable Functions emulator integration, manual browser interaction, native simulator/device launch, backup-retention configuration and production deployment.

## Milestone 3 — Cycle calculation engine (merged)

- Added pure date-only calendar arithmetic using UTC calendar-day operations, avoiding local timezone shifts.
- Added deterministic insight calculation for recent observed cycle intervals, median cycle/period lengths, preference fallback, next-period estimate/range, estimated ovulation, fertile window, cycle day, phase and confidence reasons.
- Invalid dates and period ranges are excluded; duplicate period start dates are de-duplicated; implausible 15–60-day cycle intervals are excluded from cycle-length estimates.
- Uses up to six recent intervals, a median estimator and a conservative outlier filter. Predictions are separate from the actual period records returned by the engine.
- No period history is persisted yet; M4 owns period CRUD. M3 can consume period records when supplied and uses the optional onboarding last-period date only as a low-confidence anchor.
- Tests cover leap days, year boundaries, date-only arithmetic, missing history, preference fallback, ongoing/completed periods, duplicate/invalid records, outliers, irregularity, phase, and input validation.
- Implementation branch: `milestone/03-cycle-engine`; merged via PR #6. Final PR and push workflows passed.

## Milestone 4 — Calendar and daily tracking (implementation and automated validation complete)

- Added owner-scoped period CRUD service with overlap and date-range validation.
- Added daily log CRUD service. Flow, mood, symptoms, energy, sleep and exercise are stored in `dailyLogs`; private notes and sexual activity are stored separately in `privateDailyDetails`.
- Added strict owner/profile-scoped Firestore rules for periods, daily logs and private details. Optional daily-detail documents can be checked only through owner-prefixed IDs; partners cannot read source records.
- Added explicit composite indexes for owner/profile/date queries.
- Added month-grid and marker utilities for actual periods, predicted periods, fertile-window estimates, ovulation and daily logs.
- Replaced Calendar and Tracking placeholders with initial calendar/period-management and daily check-in experiences; dashboard now surfaces cycle estimates and quick actions.
- Validation on commit `a8f39ba08fa6de8000bd574bb6e9833e4a13c045`: 19 Jest suites / 105 unit tests passed; coverage 97.22% statements, 93.2% branches, 97.82% functions, 98.52% lines; 15 Firestore Emulator security tests passed; Expo compatibility/config/prebuild, Prettier, ESLint, TypeScript and web export all passed. Full npm audit still reports 15 high / 19 moderate / zero critical advisories; see D-016.\n- No manual browser tapping, responsive visual review, native simulator/device launch, live OAuth, or production Firebase test has been performed. These are external/manual checks, not claimed as complete.

## Milestone 5 — Partner sharing (implementation and automated validation complete)

- Added secure invitation creation, preview, acceptance and decline. Invitation tokens contain 32 cryptographically random bytes; only SHA-256 hashes are stored. Invitations expire after seven days and are single-use.
- Invitation creation performs duplicate and pending-invite-limit checks inside a Firestore transaction. Acceptance atomically validates recipient identity and expiry, rejects replay, checks for an existing active share, creates the share and marks the invite accepted.
- Added verified-email checks for invitation creation, discovery, preview, acceptance and decline.
- Added BASIC, CALENDAR and DETAILED share permissions. The server builds per-share projections; DETAILED includes only mood, symptoms and energy from daily logs. Private notes, sexual activity, sleep and exercise details are never projected.
- Added backend permission changes, invitation revocation, share revocation and partner leave actions.
- Added Cloud Functions triggers to refresh projections when share metadata, cycle profile, periods, daily logs or account display name change. Inactive shares have their projections deleted.
- Added read-only partner profile and invitation screens, a share-management UI, invitation preview and navigation into shared profiles.
- Firestore rules keep invitation records server-only, deny client writes to share metadata and projections, and permit partner projection reads only while the share is active and the stored projection permission matches the current share permission. Tests cover stale projection denial after revocation/downgrade and private-field exclusion.
- Latest full CI run: [run 51216377547](https://github.com/davyuu/cyclesync/actions/runs/51216377547) passed Cloud Functions build/domain tests, Expo compatibility/config/prebuild, Prettier, ESLint, TypeScript, 21 Jest suites / 114 tests, 18 Firestore Emulator rules tests and Expo web export.
- Full dependency audit still reports 15 high and 19 moderate advisories, with zero critical; see D-016. No production Firebase project, live OAuth, manual browser interaction, native simulator/device launch or deployment has been tested.
- Merged via PR #8 at `389d8a8459e24453c7d0622cbfd8d9d0ed4c7ba1`. No live Firebase project deployment, real Auth/Functions emulator integration, manual browser/device interaction, native simulator/device launch or live OAuth test has been performed. Cloud Functions callable lifecycle is therefore not claimed as end-to-end verified.

## Milestone 7 — Full QA and hardening (active branch; CI green)

**Branch:** `milestone/07-final-qa`
**Latest validated commit:** `7d76b301d29c078d9d0b1bbd7a62be93fcbf3e80`
**CI:** [Quality checks run #51406817223](https://github.com/davyuu/cyclesync/actions/runs/51406817223) — completed successfully on 2026-12-23.

Implemented during this QA pass:

- Jest now excludes `tests/e2e/`; Playwright tests are run only by the Playwright runner. This fixes the prior CI failure where Jest attempted to execute Playwright's test DSL.
- Playwright dependency is declared in `package.json` and the matching root `package-lock.json` is committed. `npm ci` succeeds without a CI-time lockfile mutation.
- GitHub Actions now has `contents: read` permissions. Removed both self-mutating workflow steps that installed/committed a lockfile or formatted/committed documentation.
- Fixed the Expo Router root-stack declaration that emitted missing `(auth)` route warnings by registering `(auth)/sign-in` explicitly.
- Added a static-hosting fallback for dynamic shared-profile URLs and Firebase Hosting rewrites so invitation/shared deep links resolve to the web app entry point.
- CI root app checks use Node 24.12.0 to meet Firebase JS SDK engine requirements; Cloud Functions install/build/test use Node 22 to match the deployed Functions runtime.
- Existing Playwright signed-out smoke tests verify public sign-in content and protection of dashboard, calendar and daily tracking routes.

Exact automated validation from run #51403309084:

- `npm ci` — passed.
- Cloud Functions `npm ci --prefix functions --ignore-scripts`, critical audit gate, build and domain tests — passed.
- Full dependency audit reporting — 4 high, 20 moderate, 0 critical advisories (latest observed scan; see D-016).
- Expo dependency compatibility, public config and iOS/Android native prebuild — passed.
- Prettier, ESLint and TypeScript — passed.
- Jest — 25 suites / 136 tests passed; coverage 96.91% statements, 91.65% branches, 98.43% functions, 98.67% lines.
- Firestore Emulator security rules — 20 tests passed.
- Expo web static export — passed.
- Playwright Chromium E2E — 6 tests passed (signed-out landing, dashboard/calendar/tracking/partner/settings guards, shared-profile sign-in prompt and Expo Router route-warning regression).
- CI workflow uses read-only repository permissions and no longer writes commits to its branch.

Commits in the QA fix series:

- `8f69d990452bfeab9e3a4e0024252e64d9a46c1f` — exclude Playwright specs from Jest.
- `39a598690d2a9f4098a3b110454bc6b80a02609b` — read-only workflow permissions and dependency installation from committed lockfile.
- `982b84ccbfa8e223c8a7296c487b55bcdfc49c13` — remove self-mutating formatting bootstrap.

Remaining M7 work: open PR, validate its PR-triggered checks and merge only when green; broaden browser coverage where possible; audit accessibility/responsive/error/offline states and all defined requirements; review and remediate dependency advisories without destabilizing the Expo SDK. No manual browser UX review, live OAuth, native simulator/device launch, live Firebase, or callable export/deletion lifecycle integration was performed. CI browser tests are headless Chromium automation only. The latest successful run #51406817223 preceded the final CI-only Node version split; revalidate the current head before merge.

## Milestone 7 — Full QA and hardening (merged)

**PR:** [#10](https://github.com/davyuu/cyclesync/pull/10)
**Merge commit:** `9ba957d523aa6144b3cc59f094923af671933be9`
**PR CI:** [run #51407515755](https://github.com/davyuu/cyclesync/actions/runs/51407515755) — passed.
**Main CI:** [run #51408191405](https://github.com/davyuu/cyclesync/actions/runs/51408191405) — passed.

M7 includes the Jest/Playwright isolation fix, committed Playwright lockfile, read-only CI permissions, removal of workflow self-mutation, explicit auth route registration, static web deep-link fallback, Firebase Hosting rewrite, and six signed-out Playwright browser tests. The exact automated test counts are 136 Jest tests, 20 Firestore rules tests and 6 Playwright Chromium tests. No live OAuth, deployed Firebase, manual device, or native simulator testing is claimed.

## Milestone 8 — Integration hardening (active)

**Branch:** `milestone/08-integration-hardening`

Initial security/code audit found a projection refresh defect: cycle-profile documents contain `ownerId` but no `profileId` field, while the shared helper required both fields. As a result, edits to cycle settings did not refresh partner projections. Fixed by resolving the profile ID from the Firestore trigger document path, with a pure helper and unit coverage.

Added a Firebase Auth + Firestore + Functions emulator integration test covering:

- verified owner/partner/intruder identities and callable authentication;
- invite token hashing and recipient-email binding;
- invitation preview and acceptance;
- DETAILED projection fields and exclusion of private notes/sexual activity;
- cycle-profile edits refreshing the projection;
- permission downgrade removing detailed fields;
- revocation deleting the shared projection;
- partner account deletion preserving the owner's source data.

The integration suite and CI wiring are complete and passed in [run #51415393969](https://github.com/davyuu/cyclesync/actions/runs/51415393969). Exact checks: 25 Jest suites / 136 tests; 20 Firestore rules tests; 1 Firebase Auth + Functions + Firestore emulator integration scenario; 6 Playwright Chromium tests; Functions build/tests; Expo config/prebuild; Prettier, ESLint, TypeScript and web export all passed. M8 now reports production dependency advisories by filtering the committed lockfiles' dev flags. Current production graph: root app 3 moderate packages (`expo`, `@expo/fingerprint`, `minimatch`), Functions 9 moderate packages in the `firebase-admin` / Google Cloud / `uuid <11.1.1` chain (GHSA-w5hq-g745-h8pq). No production high or critical advisories were found. The full root audit still reports 4 high and 20 moderate overall; the high findings are in test tooling (`jsdom` / `parse5`) rather than the production graph. M9 still needs accessibility/offline/error-state review and callable export/deletion partial-failure coverage.

## Milestone 9 — UX resilience and accessibility (active branch)

**Branch:** `milestone/09-ux-resilience`
**Base:** `main` at `92a1b23fc2a54a1268f910bdc1457086db8eeb8f`. The branch is 35 commits ahead of main before final formatting and documentation updates.

Implemented:

- Added WCAG AA contrast assertions for theme text and key foreground/background pairs; adjusted muted/secondary and period-marker text colors.
- Added keyboard-focus and 320px viewport checks for the public sign-in screen.
- Added accessible headings, button labels, tab labels and improved minimum touch targets for partner actions and period-history controls.
- Added retryable profile/calendar/tracking loading errors and explicit loading accessibility labels.
- Reworked dashboard/calendar/tracking data loading to asynchronous effect callbacks with cleanup, avoiding synchronous state updates inside effects.
- Made Settings scrollable for its long preferences page and added accessible section headings.
- Improved calendar day labels and selection semantics while keeping actual and predicted events distinct.

Validation evidence: [Quality checks run #51421187867](https://github.com/davyuu/cyclesync/actions/runs/51421187867) completed successfully on commit `395b606c1fd295721f65dffb9391c90a98ea2bf0`. It ran 26 Jest suites / 146 tests; 20 Firestore Emulator rules tests; one Auth + Functions + Firestore Emulator lifecycle suite; 8 Playwright Chromium tests; Cloud Functions install/audit/build/tests; Expo compatibility/config/iOS+Android prebuild; Prettier, ESLint, TypeScript and Expo web export. Production dependency audit: 3 moderate root runtime packages and 9 moderate Functions runtime packages; no production high/critical findings. Full root audit remains 4 high / 20 moderate / 0 critical.

The green run included a temporary runner-only Prettier diagnostic that formatted source before the formatting check. That diagnostic has been removed from the committed workflow; the resulting formatting changes have now been committed to `app/(tabs)/_layout.tsx` and `app/(tabs)/calendar.tsx`. The final branch head still requires a clean full CI run without any formatting bootstrap before PR merge. GitHub API-authored commits did not produce a new push workflow run in this session; do not claim the final head is CI-verified yet.

Remaining: finish M11 authenticated browser E2E and add partner invite/accept/revoke coverage; complete broader screen-reader and responsive visual review on real iOS/Android devices; resolve or explicitly accept the remaining root production moderate advisories and transitive Node 22 engine warnings before release. Live Google OAuth, deployed Firebase, native device launch, manual UX review, backup-retention configuration and production deployment remain outstanding.

## Milestone 9 — UX resilience and accessibility (merged)

- Merged PR #12 to `main` at `41c3d9e5cd46c6b0fe0d31231191117d01aac7c8`.
- Clean final-head CI [#51428101296](https://github.com/davyuu/cyclesync/actions/runs/51428101296) passed on `ee1f043808f5b79086cc613617a065273a2db166`: 26 Jest suites / 146 tests; 20 Firestore Emulator rules tests; one Auth + Functions + Firestore Emulator lifecycle suite; 8 Playwright Chromium tests; Cloud Functions build/tests; Expo compatibility/config/iOS+Android prebuild; Prettier, ESLint, TypeScript and web export.
- Accessibility work includes WCAG AA shared-theme contrast assertions, keyboard-focus and 320px sign-in checks, semantic labels/headings, larger touch targets, retryable load errors, cleanup-safe async effects and accessible calendar date semantics.
- The final clean workflow passed without the temporary formatter diagnostic. Main post-merge CI [#51430002814](https://github.com/davyuu/cyclesync/actions/runs/51430002814) was still running at this checkpoint.

## Milestone 10 — Dependency security remediation (active)

- Started `milestone/10-dependency-security` from the M9 merge commit `41c3d9e5cd46c6b0fe0d31231191117d01aac7c8`.
- Updated `functions/package.json` to `firebase-admin@^14.7.0` and `firebase-functions@^7.4.0`; committed the exact generated `functions/package-lock.json` (resolves Admin 14.7.0 and Functions 7.4.1).
- Clean Functions `npm ci`, build/domain tests and production audit passed; Functions audit reports 0 vulnerabilities. Auth + Functions + Firestore Emulator lifecycle integration passed on Node 22.
- Added CI gates: `npm audit --omit=dev --audit-level=high` and `npm --prefix functions audit --omit=dev --audit-level=high`. Both pass. The root production graph still reports 3 moderate advisories; the full root audit reports 4 high / 20 moderate / 0 critical. Do not claim the whole repository is advisory-free.
- Node 22 Functions install emits `EBADENGINE` warnings for `@firebase/component@0.7.6`, `@firebase/database@1.1.8`, `@firebase/database-compat@2.1.10` and `@firebase/util@1.15.4`, each declaring Node >=24.12.0. Firebase Admin 14.7 documents support for Node 22+, while Firebase Functions' runtime guide currently lists Node 22 and 20; emulator tests passed on Node 22. Keep the warning visible; do not change runtime or deploy without verifying Firebase's supported runtime matrix.
- Clean full CI [#51441386079](https://github.com/davyuu/cyclesync/actions/runs/51441386079) passed on `eb3f1b099cecc3c7db428c3059e4e202a250a1d5`: root and Functions clean installs; Functions audit/build/tests; production audit gates; Expo compatibility/config/native prebuild; Prettier, ESLint, TypeScript; 26 Jest suites / 146 tests; 20 Firestore rules tests; one Auth + Functions + Firestore Emulator integration suite; web export; 8 Playwright Chromium tests.
- Next: open PR #13, wait for PR-triggered checks and merge only when green. Continue authenticated browser E2E in M11. Resolve or explicitly accept the root production moderate advisories and engine warnings before production release.

## Milestone 11 — Authenticated browser E2E (complete)

- Merged PR #14 to `main` at `da3360e778d9bdd8268258fece0d2a2800146a2a`.
- Clean CI [#51480260049](https://github.com/davyuu/cyclesync/actions/runs/51480260049) passed: 27 Jest suites / 149 tests, 20 Firestore rules tests, Auth + Functions + Firestore Emulator lifecycle integration, 8 signed-out Playwright tests and 2 authenticated owner/partner browser workflows.
- Authenticated coverage includes onboarding, period create/edit/delete, daily check-in create/delete, partner invitation, acceptance, shared-profile access and revocation.
- Share listing now uses a deletion-aware authenticated callable; partner revocation uses an accessible inline confirmation.
- The browser-only E2E sign-in hook is guarded by `__DEV__` and explicit `EXPO_PUBLIC_E2E_AUTH=true`. No live OAuth or device QA is claimed.

## Milestone 12a — Account-deletion recovery hardening (complete)

- Merged PR #16 to main at fd60d253bcb0448c2d0ec6eb405f42ec1b03a8bc.
- Kept the server-only accountDeletionJobs/{uid} marker until Firebase Auth deletion succeeds (or the Auth identity is already absent). A transient Auth deletion failure retains the fail-closed marker so the caller can retry.
- Extended Functions Auth/Firestore/Functions Emulator lifecycle assertions for both partner and owner deletion, verifying the marker is removed only after the Auth identity is gone.
- Full PR CI [#51673443562](https://github.com/davyuu/cyclesync/actions/runs/51673443562) passed. No live production Firebase or device testing is claimed.

## Milestone 12b — Configurable cycle reminder timing (PR #15)

- Branch: milestone/12-cycle-reminder-timing; pre-sync head: 221c955bb323755dc65333278d99a6766507225d.
- Added separate owner-only cycle reminder hour/minute preferences, default 09:00 local device time; daily check-in reminder time remains independent.
- Period and estimated fertile-window reminders schedule at the configured local time. Existing privacy settings documents missing the new fields normalize to defaults.
- Added client validation, Firestore rules validation, and unit/service/scheduling/rules tests.
- Push CI [#51673547047](https://github.com/davyuu/cyclesync/actions/runs/51673547047) and pre-sync PR CI [#51673557033](https://github.com/davyuu/cyclesync/actions/runs/51673557033) passed on the pre-sync head. The branch is synced with PR #16 using merge commit 97f1e6e19e6b79164c017e977d214af5d74029eb; fresh push and PR CI are running on that final head.
- No live iOS/Android notification delivery, daylight-saving, or timezone transition testing is claimed. Web does not claim local reminder support.

## Milestone 13 — Historical cycle insights (merged via PR #17)

- Branch: milestone/13-cycle-history-insights; synced with M12 main using merge commit e6c0c8bb4a1bb7967eeb8b86f4a0d77646b3cf36.
- Extended the cycle engine with date-associated observed cycle intervals and completed-period durations while preserving the existing observed-length arrays and calculation behavior.
- Added engine assertions for empty history, normal intervals/durations, and invalid short gaps.
- Added a Recorded cycle history card to the calendar with median typical cycle and period durations, recent recorded intervals, recent completed periods, and a recent observed cycle-length range.
- Empty states explicitly explain that two recorded period starts are needed for an interval and a recorded end date is needed for period duration. Future estimates are excluded from history.
- Push CI [#51677370048](https://github.com/davyuu/cyclesync/actions/runs/51677370048) and PR validation CI [#51710891691](https://github.com/davyuu/cyclesync/actions/runs/51710891691) passed. PR #17 was squash-merged to main at `8e471120012c0cb5e38a7e6f6b1e1d246111f4ae`.
- No manual visual, accessibility, device or live notification testing is claimed.

## Milestone 14 — Daily check-in edit-flow hardening (complete)

- Branch: `milestone/14-daily-log-edit-flow`, based on M13 merge commit
  `8e471120012c0cb5e38a7e6f6b1e1d246111f4ae`.
- Added explicit edit mode and an update action to the daily check-in form, with a cancel-edit path.
- The date is locked while editing because daily logs use deterministic owner/date document IDs;
  this prevents a date change from accidentally creating a new document and leaving the original
  entry behind.
- Authenticated browser E2E now covers updating mood and separately stored private notes, verifying
  the updated summary and persisted private note, cancelling edit mode, and deleting the entry.
- PR #18 merged at `44a48e2cf78eadf3469f9fd1eeb926fba0b7a613`. Push CI [#52039859252](https://github.com/davyuu/cyclesync/actions/runs/52039859252), PR CI [#52040694403](https://github.com/davyuu/cyclesync/actions/runs/52040694403), and main CI [#52041932412](https://github.com/davyuu/cyclesync/actions/runs/52041932412) passed.
- No native-device or manual accessibility validation is claimed.

## Milestone 16 — Node-forge security remediation (validation pending)

- M15 release-evidence PR #19 merged at `9d6263376b90f557c01f1597196d724d7ed44ddc`.
  Post-merge [main CI #52423485566](https://github.com/davyuu/cyclesync/actions/runs/52423485566)
  failed the production high-severity dependency gate after new node-forge certificate-validation advisories.
- Branch: `milestone/16-node-forge-security`. Generated the root lockfile with Node 24.24.0 / npm
  11.21.3 using `npm update node-forge --package-lock-only --ignore-scripts --no-audit --no-fund`.
  The only package version change is node-forge 1.4.5 to 1.6.0, compatible with both existing Expo
  consumers' ^1.4.0 ranges. npm also recalculated optional-package development flags.
- Local lockfile audit (`npm audit --omit=dev --audit-level=high --json`) exited 0; no high or
  critical findings, and the three previously tracked moderate production package paths remain.
  Full clean-install, push and PR CI validation is required before merge. No change to CI gates,
  workflows, app manifests or Functions runtime.

## Milestone 17 — Functions runtime compatibility (validation pending)

- M16 security hotfix merged via [PR #20](https://github.com/davyuu/cyclesync/pull/20) at
  `a6fa3d26f15c455b3c45ab7af86d8adb446d8e3c`. Full push CI [#52433181807](https://github.com/davyuu/cyclesync/actions/runs/52433181807)
  and PR CI [#52433242961](https://github.com/davyuu/cyclesync/actions/runs/52433242961) passed,
  including the unchanged production audit gate. Post-merge [main CI #52433837730](https://github.com/davyuu/cyclesync/actions/runs/52433837730)
  passed all checks, including the original failing production audit gate.
- Branch: `milestone/17-functions-node22-compatibility`. Keep the configured Firebase Functions
  Node 22 runtime and existing Admin/Functions SDK versions. Pin only the Admin SDK's transitive
  database-compat dependency to 2.1.7 (within its ^2.1.4 range); 2.1.8 and later require Node >=24.12.0.
  The corresponding database, component and util versions all declare Node >=20.0.0.
- Generated the Functions manifest and lockfile together with npm. On Node 22.24.0,
  `npm ci --ignore-scripts --engine-strict --no-audit --no-fund` passed, production
  audit found zero vulnerabilities, and `npm test` built and passed all seven domain tests.
- Add `--engine-strict` to Functions CI clean install so incompatible future lockfile updates fail.
  Full push/PR and emulator/browser integration tests remain required before merge. Live deployed
  runtime verification remains outstanding; no production or paid resource changes.
