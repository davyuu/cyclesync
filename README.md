# CycleSync

A privacy-first menstrual cycle tracking and partner-sharing app for iOS, Android, and web.

> **Project status:** M11 authenticated browser E2E is merged via [PR #14](https://github.com/davyuu/cyclesync/pull/14). M12 account-deletion recovery hardening and configurable cycle reminder timing are merged via [PR #16](https://github.com/davyuu/cyclesync/pull/16) and [PR #15](https://github.com/davyuu/cyclesync/pull/15), with M12 reminder merge commit `4dc5df404ca6c0d8c264e5a6a6fee1bad5badc1e`. M12 full push CI [#51675486753](https://github.com/davyuu/cyclesync/actions/runs/51675486753) and PR CI [#51675494147](https://github.com/davyuu/cyclesync/actions/runs/51675494147) passed. M13 historical cycle insights merged via [PR #17](https://github.com/davyuu/cyclesync/pull/17) at `8e471120012c0cb5e38a7e6f6b1e1d246111f4ae`. M14 daily check-in edit-flow hardening is in progress on `milestone/14-daily-log-edit-flow`. Functions production audit is clean; root production retains 3 moderate advisories and four Firebase transitive packages declare Node 24.12+ while Functions targets Node 22. Live OAuth, native device launch, manual screen-reader/visual QA, backup-retention configuration and production deployment remain unverified.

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
- [x] Milestone 4 — Calendar and daily tracking (merged; manual UX checks remain external)
- [x] Milestone 5 — Partner sharing
- [x] Milestone 6 — Notifications and privacy lifecycle
- [x] Milestone 7 — Full QA and CI hardening (merged)
- [x] Milestone 8 — Sharing lifecycle integration hardening (merged)
- [x] Milestone 9 — UX resilience and accessibility (merged via PR #12)
- [x] Milestone 10 — Dependency security remediation (merged via PR #13; residual root moderate advisories and Node engine warnings tracked)
- [x] Milestone 11 — Authenticated browser E2E (merged via PR #14)
- [x] Milestone 12 — Production readiness and configurable cycle reminders (merged via PR #15; includes PR #16 deletion hardening)
- [x] Milestone 13 — Historical cycle insights (merged via PR #17)
- [ ] Milestone 14 — Daily check-in edit-flow hardening (in progress)

M9 is merged via PR #12; M10 dependency security remediation is merged via PR #13; M11 authenticated browser E2E is merged via PR #14. M12a account-deletion recovery hardening is merged via PR #16, with clean PR CI [#51673443562](https://github.com/davyuu/cyclesync/actions/runs/51673443562). M12b adds separate owner-configurable daily and cycle reminder times, with local cycle reminders defaulting to 09:00; PR #15 is merged and final CI passed. Root production moderate advisories and Node 22 transitive Firebase engine warnings remain tracked. Live OAuth, manual visual QA, native-device launch, backup retention and production deployment remain outstanding.
