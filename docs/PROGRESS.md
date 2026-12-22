# CycleSync — Progress and Checkpoint Status

**Last updated:** 2026-12-21  
**Current phase:** Milestone 1 cross-platform Google authentication is implemented in source on `milestone/01-authentication`. Expo-compatible dependencies are locked; CI validation is running. Milestones are progress reports, not approval gates.

## Milestone status

- **Milestone 0 — Foundation:** Automated checks pass on `milestone/00-foundation`, commit `5f56cfd320f9ffa3390f56e2b6f56aec0dbc62bd`. PR #1 remains open/draft and does not block implementation.
- **Milestone 1 — Authentication:** Google sign-in implemented for web and native using Firebase Auth; web popup, native AuthSession ID-token exchange, web and native persistence, auth-state restoration, sign-out, protected routes and tests. CI validation is running; real OAuth needs Firebase/Google development client configuration and platform smoke tests.
- **Milestone 2 — User profile and onboarding:** Not started.
- **Milestone 3 — Cycle calculation engine:** Not started.
- **Milestone 4 — Calendar and daily tracking:** Not started.
- **Milestone 5 — Partner sharing:** Not started.
- **Milestone 6 — Notifications and privacy lifecycle:** Not started.
- **Milestone 7 — Full QA and deployment readiness:** Not started.

## Milestone 0 validation

- Expo SDK 58 foundation, five tabs, theme tokens, reusable components, Firebase configuration guard, explicit development-only mock mode, deny-all Firestore rules.
- Automated checks passed: clean `npm ci`, Expo compatibility/config/prebuild, format, lint, typecheck, 5 Jest suites / 13 tests, and web export.
- Coverage: 96.29% statements, 100% branches, 85.71% functions, 96.15% lines.
- Full npm audit: 15 high, 19 moderate, zero critical. Remaining findings are documented in D-016; do not describe the dependency tree as vulnerability-free.
- No native build, simulator/device launch or manual browser tapping was performed.

## Milestone 1 implementation

- Firebase Auth initializes browser persistence on web and AsyncStorage-backed persistence on native.
- Web Google sign-in uses Firebase `GoogleAuthProvider` and `signInWithPopup`.
- Native Google sign-in uses Expo AuthSession's Google ID-token flow, then exchanges the ID token for a Firebase credential.
- Expo AuthSession, Expo WebBrowser and AsyncStorage dependencies are pinned to SDK-compatible versions in package.json and package-lock.json.
- Google OAuth client IDs are supplied through public environment variables per platform; no credentials or secrets are committed.
- Auth state is observed centrally, routes are guarded, and settings exposes account identity and sign-out.
- Auth Emulator connection is available in development.
- Firestore remains deny-all; profile creation and cycle data writes are not part of this milestone.

## Current testing status

- Milestone 0 CI passed on final foundation commit.
- Milestone 1 code, native/web auth adapter tests and provider tests are committed; automated validation is running.
- Live Google OAuth has not been tested because this repository does not contain a Firebase development project or Google OAuth client IDs.
- iOS/Android native builds and device sign-in have not been run; prebuild validation is not a substitute for device OAuth testing.

## Next implementation work

1. Validate dependency alignment, formatting, lint, typecheck, Jest and web export; fix any failures.
2. Verify Firebase Auth emulator sign-in, session restore, sign-out and route protection.
3. Complete manual native OAuth verification when platform OAuth client IDs and a development build are configured.
4. Continue into profile/onboarding after the auth implementation is stable.
