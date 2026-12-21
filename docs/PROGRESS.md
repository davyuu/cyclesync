# CycleSync — Progress and Checkpoint Status

**Last updated:** 2026-12-21  
**Current phase:** Milestone 0 foundation implementation; committed lockfile and CI cleanup are in place. CI run #72 passed install, Expo compatibility, formatting and lint, then exposed a TypeScript 6 config error. A first attempt to remove `baseUrl` broke ESLint path alias resolution (runs #73/#74). Restored `baseUrl` with `ignoreDeprecations: "6.0"`; lint then passed in run #84. Typecheck exposed missing Jest globals in the TS project; added `types: ["jest"]` in commit `c3ec2d3`, with fresh CI pending.

## Accepted checkpoints

### Planning checkpoint

- [x] Product specification, privacy/security, architecture, milestones, handoff and decision log.
- [x] Planning documents committed to GitHub.
- **Planning checkpoint commit:** `c4950f3a52abcadc61de2c03b1d764eab65200d`

## Implementation milestones

| Milestone                               | Status                                         | Branch                       | Evidence                                                                                                    |
| --------------------------------------- | ---------------------------------------------- | ---------------------------- | ----------------------------------------------------------------------------------------------------------- |
| 0 — Foundation                          | In progress; typecheck rerun required          | milestone/00-foundation      | Draft PR #1; CI #72 passed through lint, failed on deprecated TypeScript `baseUrl`; fix in commit `f3e3ab2` |
| 1 — Authentication                      | Not started; blocked on Milestone 0 acceptance | milestone/01-authentication  | —                                                                                                           |
| 2 — Onboarding                          | Not started                                    | milestone/02-onboarding      | —                                                                                                           |
| 3 — Cycle engine                        | Not started                                    | milestone/03-cycle-engine    | —                                                                                                           |
| 4 — Calendar and tracking               | Not started                                    | milestone/04-calendar        | —                                                                                                           |
| 5 — Partner sharing                     | Not started                                    | milestone/05-partner-sharing | —                                                                                                           |
| 6 — Notifications and privacy lifecycle | Not started                                    | milestone/06-notifications   | —                                                                                                           |
| 7 — Final QA and deployment readiness   | Not started                                    | milestone/07-final-qa        | —                                                                                                           |

## Milestone 0 work added

- Expo Router app entry and five tab destinations with responsive-width placeholder screens and dashboard.
- Shared theme tokens and reusable page/card/placeholder components.
- Firebase client initialization scaffold and fail-closed environment validation; no authentication or data access.
- Explicit development-only mock mode, which bypasses Firebase configuration only when selected.
- Deny-all Firestore rules and local Auth/Firestore emulator configuration.
- Jest tests for runtime configuration and theme tokens.
- ESLint, Prettier, TypeScript, web export scripts and GitHub Actions quality workflow.
- Setup documentation and environment template.
- Updated Expo SDK 58 dependency versions based on the exact compatibility report from CI run #47.

## Validation evidence

### GitHub Actions run #47

- Dependency installation: **passed** using `npm install` (1402 packages installed).
- Expo compatibility check: **failed** because Expo SDK 58 expected newer dependency versions.
- Remaining checks: **skipped** after the compatibility failure.

### GitHub Actions runs #55 and #57

- Dependency installation: **passed**.
- Expo compatibility check: **passed**; run #57 reported "Dependencies are up to date".
- Formatting check: **failed**. Prettier identified 11 files needing formatting: six docs, three shared components, and the theme token file.
- Lint, typecheck, unit tests and web export: **skipped** because formatting failed.
- Run #57 successfully uploaded a generated `package-lock.json` as artifact `cyclesync-package-lock` (artifact ID `17477953428`). The committed branch now contains `package-lock.json` (771,755 bytes), and CI has been changed to use `npm ci`.
- npm audit reported 24 vulnerabilities (20 moderate, 4 high) during dependency installation; this still needs review.

### GitHub Actions run #72

- `npm ci`: **passed** (reproducible install from committed lockfile).
- Expo dependency compatibility: **passed**.
- Formatting: **passed**.
- Lint: **passed**.
- Typecheck: **failed** because TypeScript 6 deprecates `baseUrl` and treats it as an error ahead of TypeScript 7.
- Unit tests and web export: **skipped** after typecheck failure.
- Dependency audit during install reported 34 vulnerabilities (19 moderate, 15 high), compared with the earlier 24; needs a current audit breakdown and dependency-level review.

### GitHub Actions runs #73 and #74

- `npm ci`, Expo compatibility and formatting: **passed**.
- Lint: **failed** because removing `baseUrl` made ESLint's TypeScript import resolver unable to resolve the `@/*` aliases.
- Typecheck, tests and web export: **skipped** after lint failure.
- Corrected by restoring `baseUrl` and setting TypeScript 6's explicit `ignoreDeprecations: "6.0"`; this keeps the existing alias resolver working while silencing the TS6 deprecation. This is a temporary compatibility measure to revisit before TypeScript 7.

### GitHub Actions run #84

- `npm ci`, Expo compatibility, formatting and lint: **passed**.
- Typecheck: **failed** because Jest globals (`describe`, `it`, `expect`) were not included in the TypeScript project types.
- Unit tests and web export: **skipped** after typecheck failure.
- Added `types: ["jest"]` to `tsconfig.json` in commit `c3ec2d374da63ce92cfb2539d13f58909c4aeb42`; latest CI rerun is pending.

### Current branch state

- Corrected package versions have been pushed in commit `46d90081c84b1697193a15377e05649cf96df1a5`.
- CI runs #55 and #57 confirmed dependency installation and Expo compatibility, but both stopped at the formatting check. Lint, typecheck, tests and web export have not run yet.
- A one-time formatting/lockfile CI checkpoint was attempted in run #63. Prettier completed and created a local commit, but its push was rejected because the branch advanced concurrently. The lockfile was subsequently confirmed present on the branch. The temporary auto-commit and artifact-upload steps have now been removed; workflow permissions are read-only and dependency installation uses `npm ci`.
- The committed npm lockfile is now present; acceptance still requires a clean `npm ci` run.
- Commit `f3e3ab2` removed `baseUrl` but exposed an ESLint resolver limitation; commit `08b8be9` restores it with `ignoreDeprecations: "6.0"`. Run #84 confirms lint passes with this configuration. Commit `c3ec2d3` adds Jest globals to the TypeScript types; validate with the newest CI run.
- No local npm commands or simulator/device tests have been run in this environment.

## Security status

- Firestore rules deny all reads and writes at this foundation stage.
- Mock mode is rejected unless explicitly enabled in development; when enabled, Firebase is not initialized.
- No auth flow, user data model, analytics, secrets, production Firebase project or deployed resources were added.
- Firebase initialization does not create an authentication session.

## Next action

1. Confirm TypeScript passes with Jest globals and ESLint aliases intact.
2. Run unit tests and web export; fix failures and rerun the full CI suite.
3. Obtain a current npm audit report; fix safe, non-breaking vulnerabilities and document residual risks.
4. Review Expo iOS/Android config and run config/prebuild validation without claiming device tests.
5. Update this file with exact evidence before requesting Milestone 0 acceptance.

Do not start Milestone 1 until every Milestone 0 acceptance criterion has evidence.
