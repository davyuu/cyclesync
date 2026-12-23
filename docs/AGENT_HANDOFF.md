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

Implementation and automated validation are complete on `milestone/06-notifications`. Final implementation CI run [#51264077716](https://github.com/davyuu/cyclesync/actions/runs/51264077716) passed on code commit `b883e0511ef6b5fea6bf95bd2f1378bd5604cd62`:

- 25 Jest suites / 136 tests; 96.91% statements, 91.65% branches, 98.43% functions, 98.67% lines.
- 20 Firestore Emulator security rules tests.
- Cloud Functions build/domain tests, Expo dependency compatibility/config/native prebuild, Prettier, ESLint, TypeScript and Expo web export.
- CI workflow restored to read-only `contents: read`, Node 22, and no self-formatting or self-pushing steps (workflow cleanup commit `bdb8c32215cd9f045172ddce176bfa7fa4449334`).

Implementation includes:

- Owner-only privacy settings and opt-in daily, predicted-period and estimated fertile-window reminders, disabled by default.
- Neutral notification content by default; optional explicit cycle wording; local iOS/Android scheduling, Android channel, permission handling and cancellation scoped to CycleSync notifications. Web reports local notification support as unavailable.
- Settings reloads and restores saved reminders without prompting for permission; saving enabled reminders may request permission.
- Authenticated owner-scoped data export including private owner records but excluding invitation token hashes.
- Account deletion requires recent authentication, writes a server-only deletion-job marker, and removes projections before share documents so cleanup can be retried. Firestore rules immediately block share/projection reads while a deletion marker exists. Deleting a partner account does not delete another owner's source profile.
- Tests cover reminder preferences, permissions, platform behavior, privacy persistence, owner/partner rules and deletion access boundaries.

Remaining external checks: no manual browser interaction, iOS/Android simulator or physical-device launch, live OAuth, deployed Firebase project or callable Functions lifecycle integration test against Firebase emulators has been performed. Backup retention and production data-retention policy remain to be configured before production.

Next: open PR #9 against `main`, verify PR-triggered CI, merge after checks pass, then proceed to Milestone 7 full QA and hardening. Do not deploy Firebase or incur paid resources without explicit authorization.
