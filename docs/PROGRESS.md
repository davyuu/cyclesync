# CycleSync — Progress and Checkpoint Status

**Last updated:** 2026-12-21  
**Current phase:** Milestone 1 Google authentication implementation is committed and all automated CI checks pass on `milestone/01-authentication`, commit `a58a71b3fb02b35bc1ed20450f8ef0dbd317e1a0`. Live OAuth/device verification remains an external configuration task. Milestones are progress reports, not approval gates.

## Milestone status

- **Milestone 0 — Foundation:** Automated checks pass on `milestone/00-foundation`, commit `5f56cfd320f9ffa3390f56e2b6f56aec0dbc62bd`. PR #1 remains open/draft and does not block implementation.
- **Milestone 1 — Authentication:** Web and native Google sign-in source is implemented; browser/native persistence, auth-state restoration, sign-out, protected routes, emulator wiring and tests are in place. Final automated CI is green. Live OAuth and real device sign-in remain unverified because no Firebase development project or Google OAuth client IDs are configured.
- **Milestone 2 — User profile and onboarding:** Next implementation branch.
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
- Platform-specific Firebase and Google sign-in adapters keep browser-only popup APIs out of native bundles.
- Expo AuthSession, Expo WebBrowser and AsyncStorage dependencies are pinned to SDK-compatible versions in package.json and package-lock.json.
- Google OAuth client IDs are supplied through public environment variables per platform; no credentials or secrets are committed.
- Auth state is observed centrally, routes are guarded, and settings exposes account identity and sign-out.
- Auth Emulator connection is available in development; a manual emulator smoke-test procedure is documented.
- Firestore remains deny-all; profile creation and cycle data writes are not part of this milestone.

## Milestone 1 automated validation

Final validation passed on commit `a58a71b3fb02b35bc1ed20450f8ef0dbd317e1a0`:

- `npm ci`
- `npx expo install --check`
- `npx expo config --type public`
- `npx expo prebuild --no-install --platform all --clean`
- Prettier, ESLint and TypeScript
- Jest: 10 suites / 29 tests
- Coverage: 96.92% statements, 93.05% branches, 95.45% functions, 99.2% lines
- Expo web static export succeeds, including the sign-in route.

Full npm audit reports 15 high, 19 moderate, zero critical. The critical-advisory gate passes. Remaining findings are documented in D-016; do not force a downgrade to Expo 52 to silence the audit.

## Manual / external validation still needed

- Live web Google OAuth against a configured Firebase development project.
- Auth Emulator sign-in/session-restore/sign-out smoke test (procedure documented, not executed).
- iOS/Android development builds and real device OAuth callback verification.
- No production Firebase project or OAuth client IDs are configured in the repository.
- No cycle/profile persistence, partner sharing or production deployment is included yet.

## Next implementation work

1. Start Milestone 2 profile and onboarding on a branch based on the current authentication checkpoint.
2. Add owner-scoped profile persistence and Firestore rules/tests; keep profile data separate from cycle event data.
3. Route first-time/incomplete users to onboarding and returning users to the dashboard.
4. Keep the live OAuth/device checklist visible while progressing with independent milestones.
