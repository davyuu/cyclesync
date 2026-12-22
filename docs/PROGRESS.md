# CycleSync — Progress and Checkpoint Status

**Last updated:** 2026-12-22  
**Current phase:** Milestone 2 implementation and automated validation are complete on `milestone/02-onboarding-mainline` at `d430b8ac200f7ff3c70e9dbdf75aaa955ac3680f`; PR #5 is open. Milestones are progress reports, not approval gates.

## Milestone status

- **Milestone 0 — Foundation:** Merged to `main` via PR #1. Foundation head: `5f56cfd320f9ffa3390f56e2b6f56aec0dbc62bd`; squash merge: `159698404f9713073ad2a3ff5911edbb9cf71e3d`.
- **Milestone 1 — Authentication:** Merged to `main` via PR #4 at merge commit `5fe5c02cc4b8fb376026738d9a63a83261959414`. Web/native Google sign-in, persistent sessions, sign-out, protected routes, Auth Emulator wiring and tests are implemented. Live Google OAuth, Auth Emulator smoke test and native device verification remain unperformed because no development Firebase project/OAuth client IDs or device environment are configured.
- **Milestone 2 — User profile and onboarding:** Implementation and automated CI complete on `milestone/02-onboarding-mainline`, commit `d430b8ac200f7ff3c70e9dbdf75aaa955ac3680f`; PR #5 is open. Owner-scoped profile persistence, onboarding/settings UI, routing, validation and Firestore rules emulator tests are included.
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
- M2 final push workflow run #50995426016 passed all steps, including the Firestore Emulator suite (9/9 rules tests) and web export. The PR-triggered workflow is still pending at the time of this update.
- No production Firebase project, real health data, paid resources or deployment are used.

## Next implementation work

1. Confirm PR #5's PR-triggered workflow is green, then merge Milestone 2.
2. Perform manual browser interaction and, when a development Firebase project/OAuth client IDs are available, live OAuth and iOS/Android device checks.
3. Continue into Milestone 3 cycle calculation engine.
