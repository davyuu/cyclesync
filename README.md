# CycleSync

A privacy-first menstrual cycle tracking and partner-sharing app for iOS, Android, and web.

> **Project status:** Milestones 0–8 are merged. Milestone 9 (`milestone/09-ux-resilience`) adds accessibility and UX resilience improvements: WCAG AA text-contrast tests, keyboard and narrow-screen sign-in checks, accessible labels/touch targets, retryable loading states, and asynchronous data loading. The latest full green CI evidence is [run #51421187867](https://github.com/davyuu/cyclesync/actions/runs/51421187867) (26 Jest suites / 146 tests, 20 Firestore rules tests, one Functions emulator lifecycle suite, 8 Playwright Chromium tests, Functions build, Expo prebuild, lint/typecheck/format and web export). That run used a temporary runner-only formatter diagnostic; the diagnostic has been removed and its source formatting changes are committed. A clean final-head CI run is still required. Live OAuth, native device launch, manual visual QA and production deployment remain unverified.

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
- [x] Milestone 5 — Partner sharing
- [x] Milestone 6 — Notifications and privacy lifecycle
- [x] Milestone 7 — Full QA and CI hardening (merged)

M8 is merged via PR #11 and adds Auth + Functions + Firestore Emulator lifecycle integration coverage. M9 is in progress on `milestone/09-ux-resilience`; see [Progress](docs/PROGRESS.md) for exact validation and outstanding work. Production dependency audit currently reports 3 moderate root runtime packages and 9 moderate Functions runtime packages, with no production high/critical findings; the full root audit reports 4 high / 20 moderate (zero critical), primarily dev/test high findings. See D-016. Live OAuth, manual visual QA, native device launch and production deployment remain outstanding.
