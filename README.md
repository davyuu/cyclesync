# CycleSync

A privacy-first menstrual cycle tracking and partner-sharing app for iOS, Android, and web.

> **Project status:** M10 is merged via PR #13; M11 authenticated browser E2E is merged via [PR #14](https://github.com/davyuu/cyclesync/pull/14) at `da3360e778d9bdd8268258fece0d2a2800146a2a`. Clean PR CI [#51480260049](https://github.com/davyuu/cyclesync/actions/runs/51480260049) passed: 27 Jest suites / 149 tests, 20 Firestore rules tests, Functions emulator lifecycle integration, 8 signed-out Playwright tests and 2 authenticated owner/partner workflows. M12 production-readiness hardening is underway on `milestone/12-production-readiness-final`; the account-deletion lock sequencing fix and release-readiness checklist are being revalidated on top of M11. The isolated M12 candidate passed CI [#51480050571](https://github.com/davyuu/cyclesync/actions/runs/51480050571), but the combined branch CI is still pending. Functions production audit is clean; root production retains 3 moderate advisories and four Firebase transitive packages declare Node 24.12+ while Functions targets Node 22. Live OAuth, native device launch, manual screen-reader/visual QA, backup-retention configuration and production deployment remain unverified.

## Start here

1. Read [Agent handoff](docs/AGENT_HANDOFF.md).
2. Read [Product specification](docs/PRODUCT_SPEC.md) and [Privacy and security](docs/PRIVACY_AND_SECURITY.md).
3. Review the [Release-readiness checklist](docs/RELEASE_READINESS.md).
4. Read [Technical architecture](docs/TECHNICAL_ARCHITECTURE.md) and [Implementation plan](docs/IMPLEMENTATION_PLAN.md).
5. Check [Progress](docs/PROGRESS.md) and [Decision log](docs/DECISIONS.md).
6. Follow [Local development setup](docs/DEVELOPMENT_SETUP.md).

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
- [x] Milestone 5 — Partner sharing
- [x] Milestone 6 — Notifications and privacy lifecycle
- [x] Milestone 7 — Full QA and CI hardening (merged)
- [x] Milestone 8 — Sharing lifecycle integration hardening (merged)
- [x] Milestone 9 — UX resilience and accessibility (merged via PR #12)
- [x] Milestone 10 — Dependency security remediation (merged via PR #13; residual root moderate advisories and Node engine warnings tracked)
- [x] Milestone 11 — Authenticated browser E2E (merged via PR #14; owner and partner workflows pass)
- [ ] Milestone 12 — Production-readiness hardening and release checklist (in progress)

M9 is merged via PR #12. Clean final-head CI passed with 26 Jest suites / 146 tests, 20 Firestore rules tests, one Auth/Functions/Firestore emulator lifecycle suite, 8 Playwright Chromium tests, Functions build, Expo prebuild, lint/typecheck/format and web export. M10 is merged via PR #13. Functions production audit is clean; root moderate advisories and Node 22 transitive engine warnings remain tracked in D-016. M11 is merged via PR #14. Authenticated emulator-backed browser coverage passes for onboarding, period CRUD, daily tracking and partner invitation/acceptance/shared-profile/revocation. The share-listing callable enforces deletion markers server-side; revocation uses an accessible inline confirmation. M12 is hardening account-deletion failure behavior and assembling the production release checklist. See [Progress](docs/PROGRESS.md) and [Agent handoff](docs/AGENT_HANDOFF.md). Live OAuth, manual visual QA, native device launch and production deployment remain outstanding.
