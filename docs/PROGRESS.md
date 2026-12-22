# CycleSync — Progress and Checkpoint Status

**Last updated:** 2026-12-22  
**Current phase:** Milestone 4 calendar and daily tracking is being implemented on `milestone/04-calendar`. Milestones are progress reports, not approval gates.

## Milestone status

- **Milestone 0 — Foundation:** Merged to `main` via PR #1. Foundation head: `5f56cfd320f9ffa3390f56e2b6f56aec0dbc62bd`; squash merge: `159698404f9713073ad2a3ff5911edbb9cf71e3d`.
- **Milestone 1 — Authentication:** Merged to `main` via PR #4 at merge commit `5fe5c02cc4b8fb376026738d9a63a83261959414`. Web/native Google sign-in, persistent sessions, sign-out, protected routes, Auth Emulator wiring and tests are implemented. Live Google OAuth, Auth Emulator smoke test and native device verification remain unperformed because no development Firebase project/OAuth client IDs or device environment are configured.
- **Milestone 2 — User profile and onboarding:** Merged to `main` via PR #5 at merge commit `947f52578135f1be64679c13157efad48899e65d`. Owner-scoped profile persistence, onboarding/settings UI, routing, validation and Firestore rules emulator tests are included.
- **Milestone 3 — Cycle calculation engine:** Merged to `main` via PR #6 at merge commit `682993ca3d1411a58b4c0253f7c6c0c971f52ad3`. Final push and PR workflows passed: 16 Jest suites / 80 tests, 97.5% statements, 95.23% branches, 98.43% functions, 98.83% lines, plus 9/9 Firestore rules tests, Expo prebuild, lint, format, typecheck and web export.
- **Milestone 4 — Calendar and daily tracking:** In progress on `milestone/04-calendar`; owner-only period and daily-log schemas/services, calendar utilities and initial UI are committed. Full validation is pending.
- **Milestone 5 — Partner sharing:** Planned.
- **Milestone 6 — Notifications and privacy lifecycle:** Planned.
- **Milestone 7 — Full QA and deployment readiness:** Planned.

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
- M2 final push and PR workflows passed, including the Firestore Emulator suite (9/9 rules tests) and web export. PR #5 was merged to `main`.
- No production Firebase project, real health data, paid resources or deployment are used.

## Next implementation work

1. Confirm PR #5's PR-triggered workflow is green, then merge Milestone 2.
2. Perform manual browser interaction and, when a development Firebase project/OAuth client IDs are available, live OAuth and iOS/Android device checks.
3. Complete Milestone 4 period CRUD, daily log CRUD, calendar/dashboard integration and security tests.

## Milestone 3 — Cycle calculation engine (in progress)

- Added pure date-only calendar arithmetic using UTC calendar-day operations, avoiding local timezone shifts.
- Added deterministic insight calculation for recent observed cycle intervals, median cycle/period lengths, preference fallback, next-period estimate/range, estimated ovulation, fertile window, cycle day, phase and confidence reasons.
- Invalid dates and period ranges are excluded; duplicate period start dates are de-duplicated; implausible 15–60-day cycle intervals are excluded from cycle-length estimates.
- Uses up to six recent intervals, a median estimator and a conservative outlier filter. Predictions are separate from the actual period records returned by the engine.
- No period history is persisted yet; M4 owns period CRUD. M3 can consume period records when supplied and uses the optional onboarding last-period date only as a low-confidence anchor.
- Tests cover leap days, year boundaries, date-only arithmetic, missing history, preference fallback, ongoing/completed periods, duplicate/invalid records, outliers, irregularity, phase, and input validation.
- Implementation branch: `milestone/03-cycle-engine`; merged via PR #6. Final PR and push workflows passed.


## Milestone 4 — Calendar and daily tracking (in progress)

- Added owner-scoped period CRUD service with overlap and date-range validation.
- Added daily log CRUD service. Flow, mood, symptoms, energy, sleep and exercise are stored in `dailyLogs`; private notes and sexual activity are stored separately in `privateDailyDetails`.
- Added strict owner/profile-scoped Firestore rules for periods, daily logs and private details. Optional daily-detail documents can be checked only through owner-prefixed IDs; partners cannot read source records.
- Added explicit composite indexes for owner/profile/date queries.
- Added month-grid and marker utilities for actual periods, predicted periods, fertile-window estimates, ovulation and daily logs.
- Replaced Calendar and Tracking placeholders with initial calendar/period-management and daily check-in experiences; dashboard now surfaces cycle estimates and quick actions.
- Unit, service and emulator security validation are still in progress. No manual browser/device interaction has been performed.
