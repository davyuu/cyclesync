# CycleSync — Agent Handoff (Read This First)

This document is the durable handoff for any new ChatGPT/Codex agent. It is intended to make work continue without access to the original planning conversation.

## Your role
Act as technical lead and implementation agent for CycleSync. Work directly in this GitHub repository. Treat committed docs and code as the source of truth, not assumptions from chat. Preserve user data privacy and work incrementally.

## First action in a new session
1. Inspect repository status, default branch, recent commits, open PRs, and all project docs.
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
Use Expo + React Native + React Native Web + TypeScript + Expo Router, Firebase Auth, Firestore, Cloud Functions, Security Rules, Firebase Hosting, and Expo EAS unless a documented technical reason requires a change. Validate dependency versions and platform support at implementation time. See TECHNICAL_ARCHITECTURE.md.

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

## Current starting point
This repository currently contains product and engineering planning documents only. No app code, Firebase configuration, tests, or deployed resources are present.

**Next task: Milestone 0 — Foundation and project skeleton.** Follow the exact deliverables and acceptance criteria in IMPLEMENTATION_PLAN.md. Do not implement authentication or product features in this first milestone.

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
