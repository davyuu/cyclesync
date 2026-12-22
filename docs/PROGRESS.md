# CycleSync — Progress and Checkpoint Status

**Last updated:** 2026-12-21  
**Current phase:** Milestone 2 profile and onboarding implementation is underway on `milestone/02-onboarding`. Milestone 1 automated CI is green; live OAuth/device verification remains external configuration work. Milestones are progress reports, not approval gates.

## Milestone status

- **Milestone 0 — Foundation:** Automated checks pass on `milestone/00-foundation`, commit `5f56cfd320f9ffa3390f56e2b6f56aec0dbc62bd`. PR #1 remains open/draft and does not block implementation.
- **Milestone 1 — Authentication:** Web/native Google sign-in, persistent sessions, sign-out, protected routes, emulator wiring and tests are implemented. Final CI passed on `milestone/01-authentication`; PR #2 remains open/draft. Live OAuth, Auth Emulator smoke test and native device verification remain unperformed because no development Firebase project/OAuth client IDs or device environment are configured.
- **Milestone 2 — User profile and onboarding:** In progress on `milestone/02-onboarding`. Account/cycle profile services, onboarding/settings UI, owner-scoped Firestore rules and unit/emulator tests have been added. Automated validation is being iterated.
- **Milestone 3 — Cycle calculation engine:** Not started.
- **Milestone 4 — Calendar and daily tracking:** Not started.
- **Milestone 5 — Partner sharing:** Not started.
- **Milestone 6 — Notifications and privacy lifecycle:** Not started.
- **Milestone 7 — Full QA and deployment readiness:** Not started.

## Milestone 1 automated validation

Final authentication validation passed on commit `a58a71b3fb02b35bc1ed20450f8ef0dbd317e1a0`:

- `npm ci`, Expo compatibility/config/prebuild, Prettier, ESLint, TypeScript
- Jest: 10 suites / 29 tests
- Coverage: 96.92% statements, 93.05% branches, 95.45% functions, 99.2% lines
- Expo web static export succeeds, including sign-in route.
- Full npm audit reports 15 high, 19 moderate, zero critical; residual findings are documented in D-016.

## Milestone 2 implementation

- Account data is stored separately at `users/{uid}`; cycle preferences are stored at `cycleProfiles/{uid}`.
- New users enter onboarding; users with a completed cycle profile return to the dashboard.
- Onboarding collects display name, typical cycle length (default 28 days), period duration (default 5 days), and an optional last-period date.
- Settings reuses the same validated form to edit preferences.
- Firestore rules allow only the authenticated owner to read/write their account and cycle profile. The owner ID and creation timestamps are immutable.
- All period, daily log, private detail, invite and shared projection collections remain denied.
- The profile write uses one Firestore transaction to create/update both documents.
- Firestore rules emulator tests are being wired into CI using `@firebase/rules-unit-testing`.

## Security and testing status

- M1 automated CI is green; live OAuth and device checks are pending external development setup.
- M2 validation tests cover date-only input, leap days, cycle/period ranges, profile writes, provider loading and form behavior.
- Firestore rules tests assert owner access, cross-user denial, owner spoofing denial, invalid values and deny-by-default behavior for future collections.
- M2 CI has not yet completed; do not claim rules or profile behavior is verified until the emulator and full quality workflow pass.
- No production Firebase project, real health data, paid resources or deployment are used.

## Next implementation work

1. Format and type-check M2 code; resolve any test and emulator failures.
2. Verify Firestore rules in the emulator and ensure the profile service matches the rules.
3. Verify onboarding routing and settings behavior in web export; document native device checks separately.
4. Continue into Milestone 3 cycle calculation engine without waiting for milestone sign-off.
