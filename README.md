# CycleSync

A privacy-first menstrual cycle tracking and partner-sharing app for iOS, Android, and web.

> **Project status:** Product definition and technical planning checkpoint. No application code has been implemented yet. The next agent should begin with Milestone 0 (foundation), not assume features exist.

## Start here (especially for a new agent)

1. Read [Agent handoff](docs/AGENT_HANDOFF.md) first.
2. Read [Product specification](docs/PRODUCT_SPEC.md) for scope and acceptance requirements.
3. Read [Privacy and security](docs/PRIVACY_AND_SECURITY.md) before designing data access.
4. Read [Technical architecture](docs/TECHNICAL_ARCHITECTURE.md).
5. Follow [Implementation plan](docs/IMPLEMENTATION_PLAN.md) one milestone at a time.
6. Check [Progress](docs/PROGRESS.md) and [Decision log](docs/DECISIONS.md) before making changes.

## Product principles

- Private by default; explicit, revocable partner sharing.
- Accurate recording first; predictions are estimates, not medical advice.
- Shared calendar data is a controlled projection, never unrestricted access to private source records.
- One TypeScript codebase for iOS, Android, and web.
- Test each milestone, fix failures, and preserve a working checkpoint.

## Planned stack

Expo + React Native + React Native Web + TypeScript + Expo Router; Firebase Authentication, Firestore, Cloud Functions, and Security Rules; Firebase Hosting for web; EAS for native builds. See the architecture document for constraints and alternatives.

## Development status

- [x] Product requirements documented
- [x] Privacy and security requirements documented
- [x] Architecture and data model proposed
- [x] Milestones and acceptance gates defined
- [ ] Milestone 0 — Foundation (not started)
- [ ] Milestones 1–7 — not started

## Scope boundary

This repository currently contains planning artifacts only. Do not claim that the app, authentication, backend, security rules, or tests are implemented until code exists and evidence is recorded in `docs/PROGRESS.md`.
