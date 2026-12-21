# CycleSync — Implementation Plan

Work in small, independently reviewable milestones. Each milestone is a separate Codex task/session against this repository. Never begin a later milestone while the current milestone's acceptance criteria are failing.

## Workflow for every milestone

1. Read README, product spec, architecture, privacy/security, progress, and decision log.
2. Inspect the actual repository and current branch/commit. Never assume the plan describes implemented code.
3. Create a milestone branch from the latest accepted main checkpoint.
4. Implement only the milestone scope; avoid unrelated refactors.
5. Add tests alongside implementation.
6. Run checks, fix failures, and rerun affected and regression suites.
7. Update docs/PROGRESS.md, docs/DECISIONS.md, and any relevant architecture notes.
8. Commit and push the branch. Report branch, commit SHA, changed files, tests run/results, unrun tests, known issues, and next step.
9. Open a PR to main. Merge only after acceptance criteria are reviewed and pass.

## Milestone 0 — Foundation and project skeleton

**Branch:** `milestone/00-foundation`  
**Current state:** Automated checks passed on commit `71b929a4aba1b58a54a7c2d7c042e7597a67dce4` (push run #171 and PR run #172): clean `npm ci`, Expo compatibility, config, iOS/Android prebuild, format, lint, typecheck, 13 tests with coverage thresholds, and web export. A follow-up removed two obsolete/no-op app config flags and upgraded GitHub Actions to v5; fresh validation on the final cleanup commit is pending. The full audit reports 15 high / 19 moderate findings and zero critical; residual high findings are documented in D-016 for pre-production review. PR #1 remains a draft pending owner acceptance. No simulator/device build or manual browser interaction was performed.

Deliver:

- Expo + React Native + React Native Web + TypeScript + Expo Router app skeleton.
- Responsive navigation and placeholder screens for dashboard, calendar, tracking, partner, settings.
- Design tokens/theme and reusable base components.
- Lint, format, typecheck, unit-test infrastructure.
- Firebase client scaffolding and documented emulator setup, but no production auth flow.
- Explicit dev/mock mode that cannot silently activate in production.
- `.env.example`, safe configuration validation, README setup instructions.
- A committed npm lockfile and clean reproducible install via `npm ci`.
- Web export works; iOS/Android project configuration is valid.

Acceptance:

- Fresh install from a clean checkout succeeds with `npm ci`.
- `npx expo install --check` passes without dependency warnings.
- `npm run format:check`, `npm run lint`, `npm run typecheck`, and `npm test -- --coverage` pass.
- `npm run export:web` completes.
- App launches into a coherent placeholder experience and all five destinations navigate.
- Firebase config fails closed; mock mode is explicit and development-only; Firestore rules deny all access.
- No secrets or personal data in repository.
- iOS/Android configuration review and actual device/simulator testing are clearly distinguished.
- Docs accurately describe what was and was not tested.

## Milestone 1 — Authentication

**Branch:** `milestone/01-authentication`

Deliver Google sign-in with Firebase Auth on web and native, persistent session, logout, protected routes, new-vs-returning user routing, and useful failure states.

Acceptance:

- Auth emulator or documented test setup covers create/sign-in/sign-out/session restore.
- Unauthenticated protected routes redirect correctly.
- New and returning user routes work.
- Web OAuth flow is validated; native config/build path is validated and device testing status is explicit.
- Missing production config fails closed; mock mode requires explicit development configuration.
- No tokens or secrets logged.

## Milestone 2 — User profile and onboarding

**Branch:** `milestone/02-onboarding`

Deliver identity/profile separation, onboarding, cycle preferences, optional last period start and optional history, profile edit/read persistence.

Acceptance:

- Skippable optional questions and validation work.
- Defaults are 28-day cycle and 5-day period, editable.
- User cannot read or update another user's profile.
- Data persists after app restart.
- Incomplete onboarding has a clear resume path.

## Milestone 3 — Cycle calculation engine

**Branch:** `milestone/03-cycle-engine`

Deliver pure TypeScript calculation utilities, history summaries, phase/day, next-period estimate, ovulation and fertile-window estimate, quality/confidence metadata.

Acceptance:

- Fixed-date deterministic unit tests.
- Cover leap years, month/year boundaries, date-only/time-zone handling, missing history, ongoing/incomplete periods, short/long/irregular cycles, outliers, and no-history fallback.
- Actual and predicted events remain distinct.
- Safety language is present; no contraceptive claims.
- Tests pass before UI integration.

## Milestone 4 — Calendar and daily tracking

**Branch:** `milestone/04-calendar`

Deliver monthly calendar, actual/predicted period visualization, fertile window and estimated ovulation, daily log markers, month navigation, period CRUD, daily log CRUD, dashboard summaries and quick logging.

Daily fields: flow, mood, symptoms/custom symptoms, energy, sleep, exercise, private notes, optional sexual activity (private-only). Keep private details in separately protected storage.

Acceptance:

- CRUD and validation tests for period/log data.
- Calendar distinguishes actual vs predicted with accessible non-colour cues.
- Mobile and web responsive behavior checked.
- Empty/loading/error/incomplete-data states covered.
- Private details remain owner-only in schema and rules.

## Milestone 5 — Partner sharing (security gate)

**Branch:** `milestone/05-partner-sharing`

Deliver invitations, acceptance, read-only partner view, per-share projections, BASIC/CALENDAR/DETAILED permission levels, permission changes, revocation, pending invite management, and multiple profile/share schema support.

Acceptance:

- 7-day expiry, secure random token, stored hash only, single use.
- Atomic acceptance prevents replay/concurrent acceptance.
- Backend validates all ownership, identity, expiry and permission state.
- Per-share projection exposes exactly allowed fields.
- Private notes and sexual activity never shared.
- Emulator tests prove direct source reads/writes are denied and revocation/downgrade blocks future reads.
- **Any failed security test blocks milestone completion.**

## Milestone 6 — Notifications and privacy lifecycle

**Branch:** `milestone/06-notifications`

Deliver opt-in reminders, privacy settings, data export, account deletion and relationship cleanup.

Acceptance:

- Neutral lock-screen copy by default.
- Notification preferences and platform support documented and tested.
- Export is owner-scoped.
- Deletion is authenticated, idempotent and tested.
- Deleting a partner account never deletes another owner's profile.
- Revocation and cleanup remain safe under partial failures.

## Milestone 7 — Full QA, hardening and deployment readiness

**Branch:** `milestone/07-final-qa`

Audit the complete product spec; do not assume previous work is correct.

Acceptance:

- Full unit, component, integration, security, and web E2E suites pass.
- Lint, format, typecheck, web export, and iOS/Android build checks pass.
- Security review confirms deny-by-default rules and projection boundaries.
- Accessibility and responsive behavior reviewed.
- Bugs fixed and regression tests added.
- Final report separates tested, untested, and unavailable device/platform checks.
- Deployment configuration documented; production deploy or app-store submission only with explicit authorization.

## Checkpoint policy

- `main` contains accepted, known-good milestones only.
- Use milestone branches and pull requests; do not force-push or overwrite other work.
- Tag accepted checkpoints if useful (e.g. `checkpoint/00-foundation`).
- Keep PROGRESS.md as the canonical status record.
- A generated implementation is not “done” until acceptance criteria and tests have evidence.
