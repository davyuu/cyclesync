# CycleSync

A privacy-first menstrual cycle tracking and partner-sharing app for iOS, Android, and web.

> **Project status:** Milestone 0 foundation is under review. The app is a navigable placeholder shell; cycle tracking, accounts, persistence and partner sharing are not implemented.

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

Expo SDK 58, React Native 0.88, React 19.3, React Native Web 0.21, TypeScript, Expo Router and Firebase JavaScript SDK. Exact package versions are maintained in package.json and must pass Expo's dependency compatibility check.

## Development status

- [x] Product, privacy/security, architecture and milestone plans
- [x] Milestone 0 source skeleton and placeholder navigation added
- [x] Milestone 0 dependency alignment and reproducible `npm ci` install
- [x] Milestone 0 automated validation (CI, tests, Expo config/prebuild, web export)
- [ ] Milestone 0 owner acceptance and any requested manual browser/device smoke test
- [ ] Milestones 1–7 — not started

No authentication, cycle calculations, tracking persistence, partner sharing, notifications, export/deletion, or production backend access is implemented yet. Do not describe placeholders as working product features.
