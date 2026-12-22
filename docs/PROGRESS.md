# CycleSync — Progress and Checkpoint Status

**Last updated:** 2026-12-21  
**Current phase:** Milestone 0 automated validation is green. Milestone 1 web authentication is now in implementation on `milestone/01-authentication`. Milestone checkpoints are progress reports, not approval gates; work continues automatically through the plan.

## Milestone status

- **Milestone 0 — Foundation:** Automated checks complete on `milestone/00-foundation`, commit `5f56cfd320f9ffa3390f56e2b6f56aec0dbc62bd`. PR #1 remains open/draft; it is not blocking further implementation.
- **Milestone 1 — Authentication:** Web Google sign-in, Firebase auth-state restoration, web session persistence via Firebase's browser default, sign-out and protected tab routes implemented on `milestone/01-authentication`. Native iOS/Android OAuth and native persistence remain outstanding. CI validation is pending.
- **Milestone 2 — User profile and onboarding:** Not started.
- **Milestone 3 — Cycle calculation engine:** Not started.
- **Milestone 4 — Calendar and daily tracking:** Not started.
- **Milestone 5 — Partner sharing:** Not started.
- **Milestone 6 — Notifications and privacy lifecycle:** Not started.
- **Milestone 7 — Full QA and deployment readiness:** Not started.

## Milestone 0 implementation and validation

- Expo Router app entry and five tab destinations with a responsive placeholder dashboard.
- Shared theme tokens and reusable page/card/placeholder components.
- Firebase client initialization scaffold and fail-closed environment validation; no data access.
- Explicit development-only mock mode and deny-all Firestore rules.
- Jest tests, ESLint, Prettier, TypeScript, coverage thresholds, web export and GitHub Actions quality workflow.
- Automated checks passed on final foundation commit: `npm ci`, Expo compatibility/config/prebuild, format, lint, typecheck, 5 Jest suites / 13 tests, and web export.
- Coverage: 96.29% statements, 100% branches, 85.71% functions, 96.15% lines.
- Full npm audit: 15 high, 19 moderate, zero critical. Remaining findings are documented in D-016; do not describe the dependency tree as vulnerability-free.
- No simulator/device launch or manual browser tapping was performed.

## Milestone 1 implementation details

- Firebase Auth web client wrapper with optional Auth Emulator connection in development.
- Google popup authentication using Firebase Auth's `GoogleAuthProvider` and `signInWithPopup`.
- Auth provider subscribes to `onAuthStateChanged`, restores the Firebase browser session, exposes sign-in/sign-out and user-readable errors.
- Root route selects sign-in or app tabs based on session state.
- Tab layout guards deep-linked protected routes and redirects unauthenticated visitors to sign-in.
- Settings screen displays the signed-in email and offers sign-out.
- Native sign-in is intentionally not faked: iOS/Android currently display a clear not-yet-supported message until native OAuth and secure persistence dependencies are added.
- No Firebase project credentials, OAuth secrets, or user data are committed.
- Firestore rules remain deny-all; this milestone does not yet create user profiles or write data.

## Current testing status

- Milestone 0 CI evidence is recorded above.
- Milestone 1 code and provider tests have been added to the branch.
- **Milestone 1 CI has not yet run** at the time of this checkpoint. Formatting, lint, typecheck, Jest, web export and Expo prebuild must pass before the web-auth slice is considered validated.
- No live Google OAuth client has been configured, so a real browser sign-in against a Firebase project remains an environment-dependent manual check.
- No native OAuth or device sign-in test has been performed.

## Next implementation work

1. Run and fix CI for the web-auth slice.
2. Add native Google OAuth with platform OAuth client IDs, secure callback handling and platform-appropriate persistence.
3. Validate emulator sign-in, session restoration, sign-out and route protection.
4. Continue with profile/onboarding after the complete cross-platform authentication implementation is stable.
