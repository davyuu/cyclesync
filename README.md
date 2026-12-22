# CycleSync

A privacy-first menstrual cycle tracking and partner-sharing app for iOS, Android, and web.

> **Project status:** Milestone 0 foundation is automated-test complete. Milestone 1 Google authentication is implemented in source for web and native; Firebase/Google development OAuth configuration and real platform sign-in checks remain. Milestone 2 profile and onboarding implementation is underway, including owner-scoped Firestore rules and emulator tests. Cycle tracking, daily logs and partner sharing are not implemented yet.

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
- [ ] Milestone 2 — User profile and onboarding (implementation underway; CI pending)
- [ ] Milestone 3 — Cycle calculation engine
- [ ] Milestone 4 — Calendar and daily tracking
- [ ] Milestone 5 — Partner sharing
- [ ] Milestone 6 — Notifications and privacy lifecycle
- [ ] Milestone 7 — Full QA and deployment readiness

No cycle calculations, tracking data persistence, partner sharing, notifications, export/deletion, or production backend access is implemented yet. Do not describe placeholders as working product features.
