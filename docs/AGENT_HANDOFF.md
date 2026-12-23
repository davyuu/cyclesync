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

## Current Milestone 3 work

Branch: `milestone/03-cycle-engine`, based on main commit `947f52578135f1be64679c13157efad48899e65d`.

Added `src/features/cycles/dateOnly.ts` and `cycleEngine.ts` with tests. The engine accepts actual period records, cycle/period preferences, an optional last-period anchor, and an explicit date-only reference date. It returns actual periods separately from predicted next period/range, estimated ovulation, fertile window, cycle day, phase, observed summaries and confidence reasons. Date arithmetic uses UTC calendar days. It does not persist period history; that is M4.

The M3 implementation and CI are in progress. Review the cycle algorithm and test output before merging. Continue automatically into M4 after M3 is validated.

## Current Milestone 3 and 4 checkpoint

Milestone 3 is merged via PR #6 at merge commit `682993ca3d1411a58b4c0253f7c6c0c971f52ad3`. The cycle engine uses strict date-only UTC arithmetic, up to six recent plausible intervals, median estimates, conservative outlier handling, a preference fallback, phase/day estimates, ovulation/fertile window estimates, uncertainty ranges and confidence metadata. CI passed 16 suites / 80 tests; 97.5% statements, 95.23% branches, 98.43% functions and 98.83% lines.

Milestone 4 branch: `milestone/04-calendar`, based on main commit `682993ca3d1411a58b4c0253f7c6c0c971f52ad3`. Current changes add:

- `src/features/tracking/validation.ts` for period overlap/date validation and daily log validation.
- `src/features/tracking/trackingService.ts` for owner-scoped period and daily-log CRUD.
- Separate `dailyLogs` and `privateDailyDetails` documents. Private notes and sexual activity must never be put in `dailyLogs`.
- Firestore owner-only rules and indexes for period/log reads; partner sharing and invite collections remain denied.
- Calendar grid/day markers and initial Calendar, Tracking and dashboard screens.
- Tests for date grid, marker logic, validation, service behavior and Firestore security.

M4 automated validation passed on commit `a8f39ba08fa6de8000bd574bb6e9833e4a13c045`: 19 Jest suites / 105 tests, 97.22% statements, 93.2% branches, 97.82% functions, 98.52% lines; 15 Firestore Emulator rules tests; Expo compatibility/config/prebuild, Prettier, ESLint, TypeScript and web export all passed. Optional missing-document reads are restricted to owner-prefixed deterministic IDs; existing documents require owner/profile matches. Full npm audit still reports 15 high / 19 moderate / zero critical advisories (D-016). No manual browser/device verification has been done. Open the M4 PR, wait for PR CI, merge if green, then continue to M5.


## 2026-12-23 — Milestone 5 checkpoint

Milestone 5 implementation is on `milestone/05-partner-sharing`. Full CI run #51216377547 passed: Cloud Functions build/domain tests; Expo SDK compatibility/config/iOS+Android prebuild; formatting, lint and typecheck; 21 Jest suites / 114 tests; 18 Firestore Emulator rules tests; and web export.

Implementation includes secure hashed single-use seven-day invitations, transactional creation and acceptance, permission levels and per-share projections, revocation/leave, projection refresh triggers, invitation preview/accept/decline screens and read-only shared profile UI. Private notes, sexual activity, sleep and exercise are excluded from partner projections.

Remaining before merge: open PR against main and confirm PR-triggered CI. Remaining manual/external checks: live Firebase callable flows, real Google OAuth, browser interaction, native simulator/device launch and production configuration. Full npm audit continues to report 15 high / 19 moderate / zero critical advisories (D-016).
