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

Milestone 2 implementation and push CI are complete on `milestone/02-onboarding-mainline`, commit `d430b8ac200f7ff3c70e9dbdf75aaa955ac3680f`; PR #5 is open. Final push workflow passed unit tests (14 suites / 61 tests), Firestore Emulator security tests (9/9), format, lint, typecheck, Expo compatibility/config/prebuild and web export. The PR-triggered workflow is pending. M2 includes:

- Separate owner account and cycle profile documents.
- Onboarding for display name, cycle length, period duration and optional last-period date.
- Returning-user routing based on persisted onboarding completion.
- Editable cycle preferences in Settings.
- Firestore owner-only rules; all other collections remain denied.
- Unit/component/service tests and Firestore Emulator security tests.
- CI and emulator validation are still being iterated; do not mark M2 complete until all checks pass.

## Required final report after each checkpoint

Include milestone and branch, commit SHA and PR URL, files changed, implemented features, exact checks/results, checks not run and why, security implications, known issues, and next work. Keep progress updates durable in docs/PROGRESS.md so a new session can resume without repeating discovery.
