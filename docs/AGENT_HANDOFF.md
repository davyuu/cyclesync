# CycleSync — Agent Handoff (Read This First)

This document is the durable handoff for any new ChatGPT/Codex agent. It is intended to make work continue without access to the original planning conversation.

## Your role

Act as technical lead and implementation agent for CycleSync. Work directly in this GitHub repository. Treat committed docs and code as the source of truth, not assumptions from chat. Preserve user data privacy and work incrementally.

## First action in a new session

1. Inspect repository status, default branch, recent commits, open PRs, workflow runs, and all project docs.
2. Read, in order: README.md, this file, PRODUCT_SPEC.md, PRIVACY_AND_SECURITY.md, TECHNICAL_ARCHITECTURE.md, IMPLEMENTATION_PLAN.md, PROGRESS.md, DECISIONS.md.
3. Compare the actual codebase and tests with the progress log. If they disagree, actual repository evidence wins; reconcile the docs.
4. Identify the first incomplete milestone in PROGRESS.md.
5. Do not start multiple milestones in one session. Ask for confirmation only if a material product decision is genuinely blocking; otherwise use documented decisions and record assumptions.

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

The foundation targets Expo SDK 58 / React Native 0.88, React 19.3, React Native Web 0.21, TypeScript, Expo Router and the Firebase JavaScript SDK. Dependency versions must match the exact versions reported by `npx expo install --check`; do not hand-wave compatibility. The broader backend plan remains Firebase Auth, Firestore, Cloud Functions and Security Rules.

## How to work

- One milestone per Codex session.
- Branch from latest accepted main using the branch names in IMPLEMENTATION_PLAN.md.
- Inspect existing work before editing; never replace existing implementation wholesale.
- Keep changes scoped, typed, accessible, and testable.
- Prefer pure functions for cycle logic and explicit service boundaries for data access.
- Add tests for new behavior and security boundaries.
- Run tests, fix failures, rerun, and report exact commands/results.
- Do not claim iOS/Android device testing unless it actually happened.
- Update PROGRESS.md and DECISIONS.md before finishing.
- Commit and push work; open a PR. Do not merge without the repository owner's acceptance.
- Never deploy production, publish builds, or incur paid cloud resources without explicit approval.

## Current checkpoint

Milestone 0 implementation is on branch `milestone/00-foundation`; PR #1 is open and draft. Latest code/config/CI cleanup commits are recorded in `docs/PROGRESS.md`. Do not merge without owner approval.

**Automated validation passed** on commit `71b929a4aba1b58a54a7c2d7c042e7597a67dce4` in push run #171 and pull-request run #172:

- `npm ci`
- Full dependency audit report and critical-audit gate
- `npx expo install --check`
- `npx expo config --type public`
- `npx expo prebuild --no-install --platform all --clean`
- Prettier, ESLint and TypeScript checks
- Jest: 5 suites / 13 tests, with 96.29% statements, 100% branches, 85.71% functions and 96.15% lines. Coverage thresholds are enforced.
- Expo web static export: 12 routes, including the five tab destinations.

The prebuild run identified obsolete app config settings. `android.edgeToEdgeEnabled` was removed because edge-to-edge is mandatory on Android 16; `userInterfaceStyle` was removed because this placeholder foundation does not require locking native system appearance or adding `expo-system-ui`. GitHub Actions were upgraded to v5 to use Node 24 runtimes. These final cleanup commits have new CI runs pending; verify the latest runs in GitHub before treating the current head as green.

Security review:

- Firebase JS SDK is 13.5.1; lockfile resolves Firestore 4.21.0 and gRPC JS 1.14.7, replacing vulnerable gRPC JS 1.9.16.
- Full npm audit reports 15 high and 19 moderate findings, zero critical. Remaining high findings are in Expo SDK 58 config/prebuild tooling and jsdom test tooling. A forced automatic fix downgrades Expo to 52.0.49 and is not acceptable. D-016 records this as a pre-production review item; do not describe the dependency tree as vulnerability-free.
- Firestore rules remain deny-all. No auth, cycle tracking persistence or partner sharing is implemented.

The app has a five-tab route configuration test and web static route export. Expo iOS/Android prebuild passed, but no native build, simulator/device launch or manual browser tapping test was performed. These distinctions must remain explicit.

**Next step:** verify the latest CI runs for the final cleanup commit, then owner review and acceptance of Milestone 0. If requested, perform manual browser or native smoke testing and update PROGRESS.md. Do not start Milestone 1 until Milestone 0 is explicitly accepted. Keep the PR draft; do not merge it yourself.

## Required final report after each session

Include:

- Milestone and branch.
- Commit SHA and PR URL.
- Files changed.
- Features implemented.
- Exact checks run and pass/fail results.
- Checks not run and why.
- Security implications and verification.
- Known issues and follow-ups.
- Updated next milestone.
