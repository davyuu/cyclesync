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
