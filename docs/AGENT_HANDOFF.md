# CycleSync — Agent Handoff (Read This First)

This document is the durable handoff for any new ChatGPT/Codex agent. It is intended to make work continue without access to the original planning conversation.

## Your role

Act as technical lead and implementation agent for CycleSync. Work directly in this GitHub repository. Treat committed docs and code as the source of truth, not assumptions from chat. Preserve user data privacy and work incrementally.

## First action in a new session

1. Inspect repository status, default branch, recent commits, open PRs, workflow runs, and all project docs.
2. Read README.md, PRODUCT_SPEC.md, PRIVACY_AND_SECURITY.md, TECHNICAL_ARCHITECTURE.md, IMPLEMENTATION_PLAN.md, PROGRESS.md, and DECISIONS.md.
3. Compare actual code/tests with progress log. If they disagree, actual repository evidence wins; reconcile docs.
4. Identify the first incomplete milestone in PROGRESS.md.
5. Continue implementation without asking for milestone approval. Ask only when a material product decision genuinely blocks safe implementation; otherwise follow documented decisions and record assumptions.

## Product summary

CycleSync is a private menstrual cycle tracker for iOS, Android, and web. Users record periods and daily wellbeing, view cycle estimates and a calendar, and may invite a partner to a read-only shared view with explicit BASIC, CALENDAR, or DETAILED permissions.

Key non-negotiables:

- Private notes are owner-only, never shared.
- Sexual activity is owner-only, never shared in MVP.
- Partner cannot read source collections or write owner data.
- Sharing uses separate per-share server-generated projections.
- Permissions are enforced server-side and in Firestore rules, not merely in UI.
- Revoke/downgrade must block future reads immediately.
- Predictions are estimates, not medical advice or contraception.
- No ads, data sale, or third-party behavioural analytics.
- No secrets or real health data in Git.

## Technical baseline

The foundation targets Expo SDK 58 / React Native 0.88, React 19.3, React Native Web 0.21, TypeScript and Expo Router. Firebase JS SDK 13.5.1, Expo AuthSession, Expo WebBrowser and AsyncStorage are used for authentication. Keep dependencies aligned with `npx expo install --check`. Backend plan remains Firebase Auth, Firestore, Cloud Functions and Security Rules.

## How to work

- Continue through milestones autonomously; milestones are status checkpoints, not approval gates.
- Work on milestone branches and keep changes reviewable in PRs.
- Inspect existing work before editing; never replace existing implementation wholesale.
- Keep changes scoped, typed, accessible, and testable.
- Prefer pure functions for cycle logic and explicit service boundaries for data access.
- Add tests for new behavior and security boundaries.
- Run tests, fix failures, rerun, and report exact commands/results.
- Do not claim iOS/Android device testing unless it actually happened.
- Update PROGRESS.md and DECISIONS.md before finishing.
- Do not deploy production, publish builds, or incur paid cloud resources without explicit approval.

## Current checkpoint

Milestone 0 is merged to `main` via PR #1 (merge commit `159698404f9713073ad2a3ff5911edbb9cf71e3d`).

Milestone 1 is merged to `main` via PR #4 (merge commit `5fe5c02cc4b8fb376026738d9a63a83261959414`). Google sign-in, persistence, sign-out, protected routes and tests are implemented. Live OAuth, Auth Emulator smoke test and native device verification remain external manual checks because no development Firebase project/OAuth client IDs or device environment are configured.

Milestone 2 is merged to `main` via PR #5 at merge commit `947f52578135f1be64679c13157efad48899e65d`. Push and PR workflows passed unit tests (14 suites / 61 tests), Firestore Emulator security tests (9/9), format, lint, typecheck, Expo compatibility/config/prebuild and web export. M2 includes:

- Separate owner account and cycle profile documents.
- Onboarding for display name, cycle length, period duration and optional last-period date.
- Returning-user routing based on persisted onboarding completion.
- Editable cycle preferences in Settings.
- Firestore owner-only rules; all other collections remain denied.
- Unit/component/service tests and Firestore Emulator security tests.
- CI and emulator validation passed; live OAuth/device checks remain external.

## Required final report after each checkpoint

Include milestone and branch, commit SHA and PR URL, files changed, implemented features, exact checks/results, checks not run and why, security implications, known issues, and next work. Keep progress updates durable in docs/PROGRESS.md so a new session can resume without repeating discovery.

## Current implementation checkpoints

Milestone 3 is merged via PR #6 at merge commit `682993ca3d1411a58b4c0253f7c6c0c971f52ad3`. The cycle engine uses strict date-only UTC arithmetic, up to six recent plausible intervals, median estimates, conservative outlier handling, preference fallback, phase/day estimates, ovulation/fertile-window estimates, uncertainty ranges and confidence metadata. CI passed 16 suites / 80 tests.

Milestone 4 is merged via PR #7 at merge commit `2aba3c4fac8764cdb1df5a799cea97cf61df197f`. It adds owner-scoped period and daily-log CRUD, separate private detail documents, strict owner-only rules, indexes, calendar utilities and Calendar/Tracking/dashboard screens. Automated validation passed 19 Jest suites / 105 tests, 15 Firestore Emulator security tests, Expo prebuild, lint, format, typecheck and web export. Manual browser/device checks remain unperformed.

Milestone 5 is merged to `main` via PR #8 (merge commit `389d8a8459e24453c7d0622cbfd8d9d0ed4c7ba1`); implementation commit was `cf90f81863650bcd17bbf9389ec23ba9dabd0563`. Implementation includes:

- Callable Cloud Functions for invitation create/list/preview/accept/decline/revoke, permission changes, share revoke and partner leave.
- Seven-day invitations with 256-bit random URL-safe tokens, SHA-256 hash storage and transactional single-use acceptance bound to a verified email.
- BASIC, CALENDAR and DETAILED per-share server-generated projections. DETAILED includes only mood, symptoms and energy; private notes, sexual activity, sleep and exercise are never projected.
- Projection refresh triggers for share, user, cycle profile, period and daily log writes. Revoked or permission-mismatched projections are blocked by Firestore rules.
- Partner management, invitation deep-link/sign-in continuation, permission controls and read-only shared-profile UI.

Push CI passed on `cf90f81863650bcd17bbf9389ec23ba9dabd0563`: 21 Jest suites / 114 tests; 96.66% statements, 91.75% branches, 98.23% functions, 98.50% lines; 18 Firestore Emulator security tests; Cloud Functions build/tests; Expo compatibility/config/prebuild; Prettier, ESLint, TypeScript and web export. PR #8 is merged to `main` at `389d8a8459e24453c7d0622cbfd8d9d0ed4c7ba1`.

Important M5 validation limits: no live Firebase project deployment, no Auth/Functions emulator end-to-end exercise of callable invitation lifecycle, no manual browser/device interaction, no native simulator/device launch and no live OAuth test. Domain logic, client call wiring, Firestore rules and Functions compilation/tests are automated, but do not claim end-to-end callable verification. Full npm audit continues to report previously documented high/moderate advisories (D-016); the critical audit gate passes.

## Milestone 6 — Notifications and privacy lifecycle

Milestone 6 is merged to `main` via PR #9 at squash merge commit `31396d05b547832c27afe4a9d8efca5f265df2ba`. Push CI [#51265518758](https://github.com/davyuu/cyclesync/actions/runs/51265518758) and PR CI [#51266188027](https://github.com/davyuu/cyclesync/actions/runs/51266188027) passed:

- 25 Jest suites / 136 tests; 96.91% statements, 91.65% branches, 98.43% functions, 98.67% lines.
- 20 Firestore Emulator security rules tests.
- Cloud Functions build/domain tests, Expo dependency compatibility/config/native prebuild, Prettier, ESLint, TypeScript and Expo web export.
- CI uses Node 22, read-only `contents: read`, and no self-formatting/self-pushing steps.

M6 includes opt-in local daily/period/fertile-window reminders, owner-only privacy settings, neutral notification copy by default, authenticated owner-scoped data export, and account deletion. Account deletion writes a server-only deletion-job marker; Firestore rules immediately block affected share/projection reads. Projections are removed before share records so retries can finish partial cleanup. Partner deletion never deletes another owner's source profile.

External M6 validation still outstanding: no manual browser interaction, native simulator/device launch, live OAuth, deployed Firebase project, or callable Functions export/deletion lifecycle integration against Auth/Functions emulators. Firebase backup retention and production data-retention policy remain to be configured before production.

## Milestone 7 — Full QA and hardening

Current branch: `milestone/07-final-qa`, created from merged main commit `31396d05b547832c27afe4a9d8efca5f265df2ba`.

Next work:

1. Audit every Product Spec requirement against current routes, screens, services, Firestore rules and Functions.
2. Add browser E2E smoke coverage and verify protected/public routes and navigation in web mock mode.
3. Review accessibility semantics, calendar actual-vs-predicted cues, responsive layouts, and loading/empty/error states.
4. Re-run complete CI after fixes; distinguish automated evidence from manual/device/external checks.
5. Update README, progress, plan and handoff, then open PR #10.

Do not deploy Firebase, configure paid services, or submit apps to stores without explicit authorization.

## Latest handoff checkpoint — 2026-12-23

Current working branch: `milestone/07-final-qa`
Latest validated commit: `982b84ccbfa8e223c8a7296c487b55bcdfc49c13`
Latest green full CI before the final Node-version split: [Quality checks run #51406817223](https://github.com/davyuu/cyclesync/actions/runs/51406817223). Current branch includes a further CI refinement to run app checks on Node 24.12.0 and Functions checks on Node 22; that new head must pass before merge.

The earlier CI failure was not a formatting failure after all: after the temporary formatting step, Prettier, lint and typecheck passed, but Jest discovered `tests/e2e/routing.spec.ts` and failed because Playwright's runner was invoked inside Jest. Fixed by excluding `/tests/e2e/` in `jest.config.js`.

Also removed temporary CI self-mutation:

- Root `package-lock.json` now includes the declared `@playwright/test` dependency.
- CI uses `npm ci` from the committed lockfile.
- `.github/workflows/quality.yml` sets `permissions: contents: read`.
- Removed lockfile bootstrap, formatting bootstrap and both workflow git push steps.

Latest successful CI evidence:

- Functions dependency install, critical audit gate, build/domain tests — pass.
- Expo dependency compatibility, public config and iOS/Android prebuild — pass.
- Prettier, ESLint, TypeScript — pass.
- Jest: 25 suites / 136 tests passed; 96.91% statements, 91.65% branches, 98.43% functions, 98.67% lines.
- Firestore Emulator rules: 20 tests passed.
- Expo web export — pass.
- Playwright Chromium: 6 signed-out smoke tests passed (landing/sign-in, dashboard/calendar/tracking/partner/settings protection, shared-profile sign-in prompt, and no missing Expo Router route warnings).
- Full npm audit reports 4 high, 20 moderate, zero critical advisories. See D-016; this aggregate includes development/test dependencies and is not a production-only audit.

Additional M7 changes include an explicit `(auth)/sign-in` root-stack registration, static deep-link fallback for the local web server, Firebase Hosting rewrites to `/index.html`, and a Node 24.12 / Node 22 CI runtime split.

QA fix commits:

- `8f69d990452bfeab9e3a4e0024252e64d9a46c1f`
- `39a598690d2a9f4098a3b110454bc6b80a02609b`
- `982b84ccbfa8e223c8a7296c487b55bcdfc49c13`

Next agent actions:

1. PR #10 is open from `milestone/07-final-qa` to `main`; wait for current PR checks and merge only if green.
2. Continue the Product Spec audit; signed-in E2E and callable lifecycle emulator integration are not yet covered end-to-end.
3. Review accessibility, keyboard/screen-reader behavior, responsive layouts, actual-vs-predicted calendar cues, and loading/empty/error/offline states.
4. Run `npm audit --omit=dev` and assess all advisories; do not assume the zero-critical gate means production-safe.
5. Update README, PROGRESS, IMPLEMENTATION_PLAN and this handoff after each material checkpoint.

Not performed: live Google OAuth, live/deployed Firebase, manual visual/browser UX review, native simulator/device launch, callable invitation/export/deletion end-to-end emulator integration, production deployment or store submission. Do not claim these were tested. Do not deploy or incur paid infrastructure without explicit authorization.

## Latest handoff checkpoint — Milestone 8 (2026-12-23)

M7 is merged into `main` at `9ba957d523aa6144b3cc59f094923af671933be9`. PR #10 and main CI passed.

Current M8 branch: `milestone/08-integration-hardening`.

Important code defect found and fixed:

- Cycle profile documents contain `ownerId` but do not store a `profileId` field.
- `refreshProjectionForCycleProfile` previously used a helper that required both fields, so changing cycle preferences never refreshed partner projections.
- Added `resolveSourceOwnerAndProfile(data, fallbackProfileId)`, passed `event.params.profileId` from the trigger, and added unit coverage.

Added `functions/src/integration.test.ts` for Auth/Functions/Firestore emulator lifecycle coverage. It exercises invite identity/token hashing, preview/accept, detailed projection privacy, cycle-profile refresh, permission downgrade, revoke, and deletion of the partner account without deleting the owner's source data. Added `test:integration:run` and root `test:functions:integration` scripts using pinned Firebase CLI 16.0.1. CI now runs this emulator integration suite after Firestore rules tests.

Latest successful M8 CI: [run #51415393969](https://github.com/davyuu/cyclesync/actions/runs/51415393969). It passed 25 Jest suites / 136 tests, 20 Firestore rules tests, one Auth+Functions+Firestore emulator lifecycle scenario, 6 Playwright Chromium tests, Functions build/tests, Expo config/prebuild, lint/typecheck/format and web export.

Production dependency audit from the same run: root runtime graph 3 moderate packages (`expo`, `@expo/fingerprint`, `minimatch`), no high/critical; Functions runtime graph 9 moderate packages in the Firebase Admin / Google Cloud / `uuid <11.1.1` chain (GHSA-w5hq-g745-h8pq), no high/critical. Full root audit: 4 high / 20 moderate, with high findings limited to dev/test `jsdom` / `parse5` packages.

A candidate SDK upgrade (`firebase-admin@14.7.0`, `firebase-functions@7.4.0`) passed build, tests and emulator integration in run #51411392326 and produced zero Functions advisories. It was not adopted because the generated matching Functions lockfile was not committed. Current branch remains on Admin 13.6 / Functions 6.4 with 9 moderate runtime advisories; do not describe these as fixed.

Next steps:

1. Open PR #11 from `milestone/08-integration-hardening` to `main`; wait for its checks and merge only if green.
2. Check whether the Functions emulator's Node 22 runtime and transitive Firebase package engine warnings are acceptable; do not silently change the deployed runtime.
3. Add production-only npm audit reports for root and Functions dependencies and assess remaining advisories.
4. Continue Product Spec audit for accessibility, offline/error handling, export completeness, and account deletion recovery.
5. Open PR only after the full M8 workflow is green.

Latest M7 validation: [PR run #51407515755](https://github.com/davyuu/cyclesync/actions/runs/51407515755), [main run #51408191405](https://github.com/davyuu/cyclesync/actions/runs/51408191405).

## Latest handoff checkpoint — Milestone 9 UX resilience (2026-12-23)

Current branch: `milestone/09-ux-resilience`
Base/main checkpoint: `92a1b23fc2a54a1268f910bdc1457086db8eeb8f` (M8 merge from PR #11). M9 is an accessibility and UX resilience pass.

M9 implementation includes WCAG AA theme text contrast tests and adjusted colors; keyboard-focus and 320px responsive sign-in E2E checks; accessible headings, labels, tabs and improved touch targets; retryable profile/calendar/tracking load errors; asynchronous data loading effects with cleanup; scrollable Settings; and improved calendar day labels/selection semantics.

Last full green workflow: [#51421187867](https://github.com/davyuu/cyclesync/actions/runs/51421187867) on `395b606c1fd295721f65dffb9391c90a98ea2bf0`:

- 26 Jest suites / 146 tests.
- 20 Firestore Emulator rules tests.
- One Auth + Functions + Firestore Emulator lifecycle integration suite.
- 8 Playwright Chromium tests.
- Cloud Functions install/audit/build/tests; Expo compatibility/config/native prebuild; Prettier, ESLint, TypeScript and web export all passed.
- Production audit: root runtime 3 moderate packages; Functions runtime 9 moderate packages; no production high/critical findings. Full root audit: 4 high / 20 moderate / 0 critical.

CI nuance: run #51421187867 had a temporary Prettier diagnostic step that formatted files in the ephemeral runner before checking. The diagnostic is not retained. The formatting deltas for `app/(tabs)/_layout.tsx` and `app/(tabs)/calendar.tsx` have since been committed, and the diagnostic was removed from the workflow. The latest branch head has not yet received a clean full CI run in this session. Do not merge until PR checks pass without formatting bootstrap.

Next actions:

1. Re-read current M9 files and confirm the branch diff against `main`.
2. Open PR #12 from `milestone/09-ux-resilience` to `main`.
3. Wait for PR checks; repair failures and merge only when all required checks are green.
4. Continue authenticated browser E2E coverage for onboarding, period CRUD, daily tracking and partner sharing.
5. Reassess moderate production dependency advisories; current runtime advisories remain unresolved.
6. Keep live Google OAuth, deployed Firebase, native simulator/device launch, manual screen-reader/visual QA, backup-retention setup and production deployment marked as not performed.

No production infrastructure has been deployed and no paid resources have been created.

## Latest handoff checkpoint — Milestone 9 merged; Milestone 10 started (2026-12-23)

M9 PR #12 merged to `main` at `41c3d9e5cd46c6b0fe0d31231191117d01aac7c8`. The clean final-head PR workflow [#51428101296](https://github.com/davyuu/cyclesync/actions/runs/51428101296) passed on `ee1f043808f5b79086cc613617a065273a2db166`: 26 Jest suites / 146 tests, 20 Firestore rules tests, one Auth/Functions/Firestore Emulator lifecycle suite, 8 Playwright Chromium tests, Functions build/tests, Expo config/prebuild, format, lint, typecheck and web export. It passed without the temporary formatter diagnostic. Post-merge main workflow [#51430002814](https://github.com/davyuu/cyclesync/actions/runs/51430002814) was in progress at the time this checkpoint was written.

M10 branch: `milestone/10-dependency-security`, based on M9 merge commit above.

M10 status and constraints:

- Existing CI already reports root and Functions production advisory graphs by filtering lockfile production flags; critical audit gate is not equivalent to a clean audit.
- Baseline from D-016: 3 moderate root runtime packages and 9 moderate Functions runtime packages; full root audit 4 high / 20 moderate / 0 critical. Functions advisories include the transitive `uuid` GHSA-w5hq-g745-h8pq chain.
- Prior ephemeral candidate `firebase-admin@14.7.0` + `firebase-functions@7.4.0` passed build and emulator integration and showed zero Functions advisories, but no matching lockfile was committed. The repo must not be described as fixed.
- The connected GitHub file-editing path cannot generate an exact npm lockfile. CI is deliberately read-only and `npm ci` based (D-017); do not weaken this design to let CI push lockfiles. Candidate remediation needs a real Node/npm lockfile generation environment, followed by a clean committed-lockfile CI run.

Next actions:

1. Finish checking the M9 post-merge main CI run #51430002814.
2. Obtain exact lockfile generation for the Admin 14.7 / Functions 7.4 candidate in a Node/npm environment; check SDK breaking changes and Node 22 engine warnings.
3. Commit the Functions manifest and lockfile together; run clean install, build, domain tests and Auth/Functions/Firestore emulator lifecycle tests.
4. Re-run root/Functions production audits and full CI; patch root Expo advisories separately only with compatible SDK-supported versions.
5. If the candidate cannot be adopted safely, document the residual risk and mitigation rather than forcing dependency upgrades.

Not performed: live Google OAuth, deployed Firebase, manual screen-reader/visual QA, native simulator/device launch, production deployment or app-store submission. No paid infrastructure has been created.

## Latest handoff checkpoint — M10 dependency remediation validated (2026-12-23)

Branch: `milestone/10-dependency-security`
Latest validated head: `eb3f1b099cecc3c7db428c3059e4e202a250a1d5`
Clean full CI: [#51441386079](https://github.com/davyuu/cyclesync/actions/runs/51441386079) — passed.

M10 implementation:

- `functions/package.json` now declares `firebase-admin@^14.7.0` and `firebase-functions@^7.4.0`; the committed exact lockfile resolves Admin 14.7.0 and Functions 7.4.1.
- Functions production audit reports 0 vulnerabilities. Clean Functions `npm ci`, build/domain tests and Auth + Functions + Firestore Emulator lifecycle integration pass.
- `.github/workflows/quality.yml` now gates high/critical advisories in both root and Functions production dependency graphs. The final clean CI run passed root and Functions install, audit gates, Expo config/prebuild, Prettier, lint, typecheck, 26 Jest suites / 146 tests, 20 Firestore rules tests, Functions emulator integration, web export and 8 Playwright Chromium tests.
- Root production graph still has 3 moderate advisories (Expo / @expo/fingerprint / minimatch). Full root audit reports 4 high / 20 moderate / 0 critical across all dependencies. High findings are in development/test packages. Do not say the repository is vulnerability-free.
- Functions install on Node 22 still emits EBADENGINE warnings for `@firebase/component@0.7.6`, `@firebase/database@1.1.8`, `@firebase/database-compat@2.1.10` and `@firebase/util@1.15.4` (each requires Node >=24.12.0). Firebase Admin 14.7 docs state Node 22+ support; Firebase Functions' runtime guide currently lists Node 22/20. Emulator lifecycle tests pass on Node 22. Keep this warning visible and do not change the configured runtime without explicit official Firebase runtime support confirmation.
- Temporary M10 lockfile-generation and formatting diagnostic workflows have been deleted. CI remains read-only; the exact generated lockfile was committed through the normal GitHub contents path.

Next:

1. Open PR #13 from this branch to main and merge only after PR checks are green.
2. Start M11 authenticated browser E2E: onboarding, period CRUD, daily tracking and partner invite/accept/revoke with emulator-backed auth. Current Playwright suite remains signed-out only (8 tests).
3. Keep root moderate advisories and Node 22 transitive engine mismatch as explicit release risks; do not deploy or upgrade runtime.

Not performed: live Google OAuth, deployed Firebase, manual screen-reader/visual QA, native simulator/device launch, production deployment or app-store submission. No paid infrastructure has been created.

## Latest handoff checkpoint — M10 merged; M11 authenticated E2E underway (2026-12-23)

M10 PR #13 merged to main at `04d56e3c06d160777ef61b111b53bfc5d212ecaf`. PR CI [#51442486071](https://github.com/davyuu/cyclesync/actions/runs/51442486071) and post-merge main CI [#51443445577](https://github.com/davyuu/cyclesync/actions/runs/51443445577) passed. Functions production audit now reports 0 vulnerabilities with Admin 14.7.0 / Functions 7.4.1 and a committed exact lockfile. Root production graph retains 3 moderate advisories; full root audit is 4 high / 20 moderate / 0 critical, with no high/critical production findings. CI gates high/critical production advisories. Four transitive Firebase packages still declare Node >=24.12.0 while configured Functions runtime is Node 22; emulator integration passed on Node 22, but do not change runtime or deploy without confirming Firebase support.

Active M11 branch: `milestone/11-authenticated-e2e-v2`, branched from current main. Do not use the earlier `milestone/11-authenticated-e2e` branch for a PR; it was stacked on the pre-squash M10 branch. M11 implementation includes:

- `src/firebase/firestore.ts`: central Firestore client, connecting to Firestore Emulator only in development when `EXPO_PUBLIC_FIREBASE_EMULATOR_HOST` is set. Profile, tracking, partner-sharing and privacy services now use it.
- `AuthProvider`: test-only browser sign-in hook exposed only when `__DEV__` and `EXPO_PUBLIC_E2E_AUTH=true`; uses Auth Emulator email/password sign-in. Production Google sign-in remains unchanged.
- Dedicated `playwright.auth.config.ts` and `tests/e2e-auth/owner-workflows.spec.ts`: creates a disposable Auth Emulator user, completes onboarding, creates/edits/deletes a period, saves/deletes a daily log. Runs against Auth + Firestore emulators.
- Root package script `test:e2e:auth`, Jest excludes `tests/e2e-auth`, and CI has an authenticated web E2E step after existing signed-out Playwright tests.

Current latest M11 CI run is being validated after one Prettier-only correction to `src/firebase/firestore.ts`. The previous run failed formatting only; the new run has not yet reported a result. Inspect run #51444035954 and its job before proceeding. If formatting passes, check typecheck/unit tests and especially the new Auth/Firestore emulator browser scenario. Likely fragile points: Auth Emulator REST sign-up endpoint, Playwright Expo dev server environment injection, Firestore emulator connection, and accessible tab labels.

Next: finish M11 CI, fix any failing authenticated browser assertions or emulator wiring, then add partner invitation/acceptance/revocation browser coverage with Functions Emulator. No live Google OAuth, deployed Firebase, native simulator/device QA, screen-reader visual QA, production deployment or app-store submission has been performed. No paid infrastructure was created.

## Latest handoff checkpoint — M11 merged; M12 cycle reminder timing in progress (2026-12-24)

**Default branch:** `main`
**Latest merged commit:** `da3360e778d9bdd8268258fece0d2a2800146a2a`
**Latest green main CI:** [#51481430684](https://github.com/davyuu/cyclesync/actions/runs/51481430684).

Milestone 11 is merged via PR #14. It adds authenticated emulator-backed Playwright coverage for owner onboarding/period/daily tracking and partner invitation/acceptance/shared-profile/revocation. The clean PR workflow passed 27 Jest suites / 149 unit tests, 20 Firestore rules tests, Auth + Functions + Firestore Emulator lifecycle integration, 8 signed-out and 2 authenticated browser workflows, Functions build/audit, Expo config/prebuild, formatting, lint, typecheck and web export. No live OAuth, deployed Firebase, native-device launch or manual screen-reader QA is claimed.

**Current branch:** `milestone/12-cycle-reminder-timing`.

M12 closes a Product Spec gap: cycle-related reminders were fixed at 09:00 while daily reminders had a user-selected time. The branch adds `cycleReminderHour` / `cycleReminderMinute` (default 09:00), settings controls, local scheduling at that time, client validation, Firestore validation, and tests. Existing preference documents missing the new fields normalize to defaults on read and gain the fields on the next save. Review the branch's latest CI before opening/merging the PR; do not report the milestone as merged until then.

No production infrastructure or paid resources have been created. Remaining external checks include live Google OAuth, manual browser/screen-reader/responsive review, iOS/Android simulator or physical-device launch and notification delivery, Firebase retention configuration, and production deployment authorization.

## Latest handoff checkpoint — M12 account deletion merged; cycle reminders in final validation (2026-12-24)

**Default branch:** main
**Latest merged commit:** fd60d253bcb0448c2d0ec6eb405f42ec1b03a8bc (PR #16)
**Current feature branch:** milestone/12-cycle-reminder-timing
**Current feature head before sync:** 221c955bb323755dc65333278d99a6766507225d

M12 account-deletion recovery hardening is merged via PR #16. The server-only accountDeletionJobs/{uid} marker remains until Firebase Auth deletion succeeds (or the Auth identity is already absent); transient Auth deletion failures leave the marker fail-closed so the caller can retry. The Functions emulator lifecycle suite verifies successful partner and owner deletion removes the marker only after Auth deletion. PR CI #51673443562 passed on the final PR head; merge commit is fd60d253bcb0448c2d0ec6eb405f42ec1b03a8bc.

M12 configurable cycle reminder timing is open in PR #15. It adds owner-only cycleReminderHour / cycleReminderMinute preferences (default 09:00 local device time), keeps daily check-in timing independent, schedules predicted-period and fertile-window reminders at the selected time, normalizes older settings documents on read, and validates 0–23 hours / 0–59 minutes in client code and Firestore rules. Local notifications remain iOS/Android only; web does not claim support. Before syncing with PR #16, push CI #51673547047 and PR CI #51673557033 both passed on the previous PR head. The branch has been synced with the merged PR #16 commit. Fresh push and PR-triggered CI are running on the final merged head; inspect the latest workflow runs before merging.

Decision records D-022 and D-023 cover deletion-lock sequencing and deletion-aware share listing. D-024 records separate daily and cycle reminder timing. docs/RELEASE_READINESS.md separates automated evidence from production operations and manual device validation.

Next actions:

1. Finish syncing PR #15 with the PR #16 merge while preserving both feature sets and the decision numbering.
2. Wait for fresh full push and PR workflows on the synced PR #15 head; fix any failures and merge only when both pass.
3. Continue the product-spec audit with historical cycle summaries: typical cycle length, period duration, and recent cycle-to-cycle comparisons, with recorded data clearly distinguished from estimates.
4. Complete external release checks only when credentials/devices are available: live Google OAuth, production Firebase setup/deployment approval, backup retention, native iOS/Android launch, and manual VoiceOver/TalkBack and responsive QA.
5. Do not deploy, upgrade the Functions runtime, or create paid infrastructure without explicit user authorization.

No live OAuth, production Firebase deployment, native-device launch, manual screen-reader QA or notification delivery test has been performed.

## Latest handoff checkpoint — M12 merged; M13 historical cycle insights in progress (2026-12-24)

**Default branch:** main
**Latest merged commit:** 4dc5df404ca6c0d8c264e5a6a6fee1bad5badc1e (PR #15)
**M13 branch:** milestone/13-cycle-history-insights

M12 is complete on main. PR #16 merged account-deletion recovery hardening at fd60d253bcb0448c2d0ec6eb405f42ec1b03a8bc. PR #15 merged configurable cycle reminder timing at 4dc5df404ca6c0d8c264e5a6a6fee1bad5badc1e. Final push CI [#51675486753](https://github.com/davyuu/cyclesync/actions/runs/51675486753) and final PR CI [#51675494147](https://github.com/davyuu/cyclesync/actions/runs/51675494147) both passed.

M13 adds date-associated observed cycle intervals and completed-period durations to the cycle engine without changing the existing observed length arrays or prediction calculations. The calendar now has a Recorded cycle history card with typical observed cycle and period lengths, recent recorded cycle intervals, completed period durations, and a recent observed cycle-length range. It does not include future predictions in historical summaries. Empty states distinguish insufficient cycle history from missing completed-period end dates.

The branch was created from the final M12 feature head and synced with the M12 squash merge using a merge commit. Engine tests cover empty history, normal intervals/durations, and invalid short gaps. The first CI run on the pre-sync head is not the final evidence; inspect fresh branch CI after the documentation updates in this checkpoint. The latest branch head can be read directly from GitHub.

Next actions:

1. Wait for the fresh full CI run on milestone/13-cycle-history-insights; fix formatting, type, unit, emulator, export or E2E failures rather than weakening checks.
2. Expand tests for sparse and irregular history, outlier handling, and ongoing periods if coverage review finds gaps.
3. Review the calendar history card for responsive layout, accessible labels, and clear recorded-versus-estimated language.
4. Open the M13 pull request only after push CI is green; wait for PR CI and merge when it passes.
5. Continue the product-spec audit for remaining usability, localization, native configuration and release-readiness gaps.

No manual browser visual QA, native device launch, screen-reader test, live OAuth or notification delivery test has been performed.

## Latest checkpoint — 2026-12-25

M13 historical cycle insights is merged to `main` via PR #17 at
`8e471120012c0cb5e38a7e6f6b1e1d246111f4ae`. Push CI #51677370048 and PR validation CI
#51710891691 passed. The calendar history card separates recorded intervals and completed-period
durations from predictions.

M14 is underway on `milestone/14-daily-log-edit-flow`, based on that merge commit. The daily
check-in form now has explicit edit mode, an Update action, and Cancel edit. The date is locked
while editing because the Firestore document ID is derived from owner and date; changing it in
place would otherwise create a second record and leave the original. Authenticated E2E now
verifies editing the mood and private note, persistence after reload, cancel behavior, and deletion.

Next actions:

1. Inspect the branch diff and run full push CI; fix all failures.
2. Open PR #18 after push CI passes; wait for PR validation and merge only when green.
3. Continue with the next product-spec gap after M14, keeping release blockers and manual checks
   explicit.

Outstanding release checks remain live Google OAuth, production Firebase configuration/deployment,
backup retention, native-device launch, manual responsive/accessibility QA, notification
delivery/time-zone behavior, and the documented root moderate dependency advisories / Node engine
mismatch. Do not deploy or incur paid infrastructure without explicit authorization.

## Latest checkpoint — 2026-12-28

M14 merged via PR #18 at `44a48e2cf78eadf3469f9fd1eeb926fba0b7a613`. Push CI [#52039859252](https://github.com/davyuu/cyclesync/actions/runs/52039859252), PR CI [#52040694403](https://github.com/davyuu/cyclesync/actions/runs/52040694403), and main CI [#52041932412](https://github.com/davyuu/cyclesync/actions/runs/52041932412) passed.

Next: audit remaining release gates and product gaps. Native-device QA, live OAuth, production operations and runtime compatibility remain unverified. Do not deploy or incur costs without approval.

## Latest checkpoint — M16 dependency security hotfix (2026-12-28)

M15 release-evidence PR #19 merged at `9d6263376b90f557c01f1597196d724d7ed44ddc`.
[Post-merge main CI #52423485566](https://github.com/davyuu/cyclesync/actions/runs/52423485566)
failed at the mandatory high-severity production audit due to new node-forge advisories.

Branch: `milestone/16-node-forge-security`. Patched node-forge from 1.4.5 to 1.6.0 with an
npm-generated lockfile, preserving the existing manifest and quality workflow. Local lockfile
high-severity audit returned exit 0. Check full push and PR workflows on the exact final head,
fix any failures, then merge only if both are green. Confirm main CI after merge. Do not claim
production readiness; remaining moderate advisories, runtime engine compatibility, live OAuth,
production operations, native-device QA and manual accessibility verification remain outstanding.

## Latest checkpoint — M17 Functions Node 22 compatibility (2026-12-28)

M16 [PR #20](https://github.com/davyuu/cyclesync/pull/20) merged at
`a6fa3d26f15c455b3c45ab7af86d8adb446d8e3c`. Push CI [#52433181807](https://github.com/davyuu/cyclesync/actions/runs/52433181807)
and PR CI [#52433242961](https://github.com/davyuu/cyclesync/actions/runs/52433242961) passed.
Post-merge [main CI #52433837730](https://github.com/davyuu/cyclesync/actions/runs/52433837730)
passed all checks, including the original failing security gate.

Branch: `milestone/17-functions-node22-compatibility`. Node 22-compatible Firebase Admin transitive
pin: database-compat 2.1.7; all four formerly incompatible Firebase packages now have Node engines
compatible with Node 22. Local Node 22.24.0 strict clean install, zero-vulnerability production
Functions audit, TypeScript build and 7/7 Functions domain tests passed. CI now enforces engine
compatibility on Functions install. This does not change the production runtime. Verify full push
and PR CI on the exact final head before merge and confirm main CI. Remaining root moderate
advisories, live OAuth, native-device QA, legal/privacy review and deployment authorization remain.
