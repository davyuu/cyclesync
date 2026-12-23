# CycleSync

A privacy-first menstrual cycle tracking and partner-sharing app for iOS, Android, and web.

> **Project status:** Milestones 0–7 are merged. Milestone 8 integration hardening is underway. The current branch adds Firebase Auth/Functions/Firestore emulator lifecycle tests for invite acceptance, partner projection privacy, permission downgrade/revocation, export completeness and account deletion. CI covers 136 Jest tests, 20 Firestore Emulator rules tests, Cloud Functions build/tests, Expo prebuild, web export and 6 Playwright Chromium smoke tests. Live OAuth, native device launch, callable lifecycle integration and production deployment remain unverified.

## Start here

1. Read [Agent handoff](docs/AGENT_HANDOFF.md).
2. Read [Product specification](docs/PRODUCT_SPEC.md) and [Privacy and security](docs/PRIVACY_AND_SECURITY.md).
3. Read [Technical architecture](docs/TECHNICAL_ARCHITECTURE.md) and [Implementation plan](docs/IMPLEMENTATION_PLAN.md).
4. Check [Progress](docs/PROGRESS.md) and [Decision log](docs/DECISIONS.md).
5. Follow [Local development setup](docs/DEVELOPMENT_SETUP.md).

## Principles

- Private by default; explicit, revocable partner sharing.
- Predictions are estimates, not medical advice or contraception.
- Shared calendar data is a controlled projection, never unrestricted access to private source records.
- One TypeScript codebase for iOS, Android and web.
- One milestone at a time, with automated tests and reviewable checkpoints.

## Foundation stack

Expo SDK 58, React Native 0.88, React 19.3, React Native Web 0.21, TypeScript, Expo Router and Firebase JavaScript SDK. Expo AuthSession and AsyncStorage provide native Google OAuth and persistent Firebase sessions. Exact package versions are maintained in package.json and must pass Expo's dependency compatibility check.

## Development status

- [x] Product, privacy/security, architecture and milestone plans
- [x] Milestone 0 source skeleton, navigation and automated validation
- [x] Milestone 1 Google sign-in flow for web and native
- [x] Firebase auth-state restoration, sign-out and protected routes
- [ ] Milestone 1 live OAuth and iOS/Android device verification
- [x] Milestone 2 — User profile and onboarding (merged; Firestore rules emulator tests pass)
- [x] Milestone 3 — Cycle calculation engine (merged; deterministic unit tests pass)
- [x] Milestone 4 — Calendar and daily tracking (automated validation green; PR/merge and manual UX checks pending)
- [ ] Milestone 5 — Partner sharing
- [ ] Milestone 6 — Notifications and privacy lifecycle
- [ ] Milestone 7 — Full QA and deployment readiness

Cycle calculations, owner-only period/daily-log persistence, partner sharing, local reminders, owner-scoped export and account deletion are implemented. Milestone 7 branch run [#51406817223](https://github.com/davyuu/cyclesync/actions/runs/51406817223) passed all CI jobs, including 25 Jest suites / 136 tests, 20 Firestore rules tests and 6 Playwright browser tests. A subsequent CI refinement aligns the app's Node 24.12 requirement with the Node 22 Cloud Functions runtime. Production deployment and external live OAuth/device/callable integration verification remain outstanding. The latest full npm audit reports 4 high and 20 moderate advisories (zero critical); see D-016.
