# CycleSync

A privacy-first menstrual cycle tracking and partner-sharing app for iOS, Android, and web.

> **Project status:** Milestones 7–11 are merged to `main`; Milestone 11 merged via PR #14 at `da3360e778d9bdd8268258fece0d2a2800146a2a`. Post-merge CI [#51481430684](https://github.com/davyuu/cyclesync/actions/runs/51481430684) passed with 27 Jest suites / 149 tests, 20 Firestore rules tests, Auth/Functions/Firestore Emulator lifecycle integration, 8 signed-out and 2 authenticated Playwright workflows, Functions audit/build, Expo compatibility/config/native prebuild, formatting, lint, typecheck and web export. Functions production dependencies audit clean; root production retains 3 moderate advisories and four transitive Firebase packages declare Node 24.12+ while Functions targets Node 22. Milestone 12 adds configurable local timing for period/fertile-window reminders. Live OAuth, native device launch, manual screen-reader/visual QA and production deployment remain unverified.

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
- [x] Milestone 4 — Calendar and daily tracking (merged; manual UX checks remain external)
- [x] Milestone 5 — Partner sharing
- [x] Milestone 6 — Notifications and privacy lifecycle
- [x] Milestone 7 — Full QA and CI hardening (merged)
- [x] Milestone 8 — Sharing lifecycle integration hardening (merged)
- [x] Milestone 9 — UX resilience and accessibility (merged via PR #12)
- [x] Milestone 10 — Dependency security remediation (merged via PR #13; residual root moderate advisories and Node engine warnings tracked)
- [x] Milestone 11 — Authenticated browser E2E (merged via PR #14)
- [ ] Milestone 12 — Cycle reminder timing (in progress)

M9 is merged via PR #12. Clean final-head CI passed with 26 Jest suites / 146 tests, 20 Firestore rules tests, one Auth/Functions/Firestore emulator lifecycle suite, 8 Playwright Chromium tests, Functions build, Expo prebuild, lint/typecheck/format and web export. M10 is merged via PR #13. Functions production audit is clean; root moderate advisories and Node 22 transitive engine warnings remain tracked in D-016. M11 added authenticated emulator-backed owner onboarding/tracking and partner invitation/acceptance/revocation browser coverage. M12 is adding configurable local timing for cycle reminders. See [Progress](docs/PROGRESS.md) and [Agent handoff](docs/AGENT_HANDOFF.md). Live OAuth, manual visual QA, native device launch and production deployment remain outstanding.
