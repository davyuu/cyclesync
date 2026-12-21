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

Milestone 0 is being implemented on branch `milestone/00-foundation`. The branch contains the Expo Router placeholder shell, design tokens/base components, Firebase client configuration guard, development-only mock-mode gate, deny-all Firestore rules, emulator configuration, initial unit tests and CI workflow.

The last observed CI run (#47) installed dependencies but failed the Expo compatibility check. The package versions were updated in commit `46d90081c84b1697193a15377e05649cf96df1a5` based on the exact Expo-reported expected versions. The rerun has not yet been confirmed. There is no committed npm lockfile yet.

**Current task: finish Milestone 0 validation and review.** First inspect the latest PR head and CI status, then generate/commit the npm lockfile and use `npm ci`, fix all remaining Expo compatibility, formatting, lint, typecheck, test and web-export failures. Do not implement authentication, onboarding, cycle calculations, tracking persistence or partner sharing until all Milestone 0 acceptance criteria pass.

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
