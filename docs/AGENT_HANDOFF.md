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

Milestone 0 is being implemented on branch `milestone/00-foundation`; PR #1 is a draft and must not be merged without owner approval. The branch contains the Expo Router placeholder shell, design tokens/base components, Firebase client configuration guard, development-only mock-mode gate, deny-all Firestore rules, emulator configuration, initial unit tests, CI workflow, and committed npm lockfile.

Latest confirmed validation:

- CI run #72: `npm ci`, Expo compatibility, formatting and lint passed; typecheck failed on TypeScript 6's deprecated `baseUrl`.
- Runs #73/#74: removing `baseUrl` broke ESLint's TypeScript path-alias resolver. Restored it with `ignoreDeprecations: "6.0"` in commit `08b8be9`; run #84 confirmed lint passes.
- Run #84 typecheck then exposed missing Jest globals. Added `types: ["jest"]` in commit `c3ec2d3`; fresh CI is pending.
- Unit tests and web export have not yet completed in a successful run.
- Dependency installation reported 34 audit vulnerabilities (19 moderate, 15 high); a current detailed audit and dependency-level review are still required.
- CI uses `npm ci`, read-only workflow permissions, and no temporary self-committing steps. A one-time documentation formatting step was removed after the formatting commit was created.

**Current task: complete Milestone 0 validation.** Inspect the latest PR head and Actions runs; fix remaining typecheck, test, export, Expo config, or security findings; rerun the full suite. Review iOS/Android Expo configuration and distinguish config validation from device/simulator testing. Update PROGRESS.md, DECISIONS.md, and this handoff with exact evidence. Do not implement authentication, onboarding, cycle calculations, tracking persistence, or partner sharing until every Milestone 0 acceptance criterion has evidence.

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
