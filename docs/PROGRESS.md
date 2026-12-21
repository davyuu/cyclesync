# CycleSync — Progress and Checkpoint Status

**Last updated:** 2026-12-21  
**Current phase:** Milestone 0 foundation validation. The core quality suite passed before the Firebase security upgrade; Firebase 13.5.1, a component test, dependency audit reporting, Expo config validation and native prebuild are now in place. The latest run passed through native prebuild and failed only because Prettier included generated native files and this document needed formatting. A rerun is pending.

## Accepted checkpoints

### Planning checkpoint

- [x] Product specification, privacy/security, architecture, milestones, handoff and decision log.
- [x] Planning documents committed to GitHub.
- **Planning checkpoint commit:** `c4950f3a52abcadc61de2c03b1bd764eab65200d`

## Implementation milestones

| Milestone                               | Status                                         | Branch                         | Evidence                                                                                                        |
| --------------------------------------- | ---------------------------------------------- | ------------------------------ | --------------------------------------------------------------------------------------------------------------- |
| 0 — Foundation                          | In progress; final CI rerun required           | `milestone/00-foundation`      | Draft PR #1; basic suite passed in runs #91/#93; Firebase 13.5.1 and native prebuild checks are being validated |
| 1 — Authentication                      | Not started; blocked on Milestone 0 acceptance | `milestone/01-authentication`  | —                                                                                                               |
| 2 — Onboarding                          | Not started                                    | `milestone/02-onboarding`      | —                                                                                                               |
| 3 — Cycle engine                        | Not started                                    | `milestone/03-cycle-engine`    | —                                                                                                               |
| 4 — Calendar and tracking               | Not started                                    | `milestone/04-calendar`        | —                                                                                                               |
| 5 — Partner sharing                     | Not started                                    | `milestone/05-partner-sharing` | —                                                                                                               |
| 6 — Notifications and privacy lifecycle | Not started                                    | `milestone/06-notifications`   | —                                                                                                               |
| 7 — Final QA and deployment readiness   | Not started                                    | `milestone/07-final-qa`        | —                                                                                                               |

## Milestone 0 implementation

- Expo Router app entry and five tab destinations with responsive-width placeholder screens and dashboard.
- Shared theme tokens and reusable page/card/placeholder components.
- Firebase client initialization scaffold and fail-closed environment validation; no authentication or data access.
- Explicit development-only mock mode, which bypasses Firebase configuration only when selected.
- Deny-all Firestore rules and local Auth/Firestore emulator configuration.
- Jest tests for runtime configuration, theme tokens and placeholder-screen rendering.
- ESLint, Prettier, TypeScript, web export scripts and GitHub Actions quality workflow.
- Setup documentation, environment template and committed npm lockfile.
- Expo SDK 58 dependency versions aligned with `npx expo install --check`.
- Firebase JS SDK upgraded to 13.5.1 to remove the vulnerable gRPC JS 1.9.16 dependency; lockfile now resolves Firestore 4.21.0 and gRPC JS 1.14.7.

## Validation evidence

### Early dependency and formatting checks

- Run #47 installed dependencies but failed Expo compatibility because package versions did not match SDK 58.
- Runs #55/#57 passed dependency installation and Expo compatibility but failed formatting.
- A generated npm lockfile was committed; CI was changed to use `npm ci`.

### TypeScript and lint fixes

- Run #72 passed `npm ci`, Expo compatibility, formatting and lint; typecheck exposed TypeScript 6's `baseUrl` deprecation.
- Removing `baseUrl` broke ESLint's TypeScript path-alias resolver in runs #73/#74. Restored `baseUrl` with `ignoreDeprecations: "6.0"` in commit `08b8be9`.
- Run #84 passed through lint but exposed missing Jest globals in the TypeScript project. Added `types: ["jest"]` in commit `c3ec2d3`.

### Green baseline — runs #91 and #93

Both the push and pull-request runs passed:

- `npm ci`
- `npx expo install --check`
- `npm run format:check`
- `npm run lint`
- `npm run typecheck`
- `npm test -- --coverage`
- `npm run export:web`

These runs validated the TypeScript/Jest configuration before the later component test, Firebase 13.5.1 upgrade and native prebuild/audit additions.

### Dependency audit and security review

- The initial detailed audit reported 38 findings (19 moderate, 19 high).
- After `npm audit fix` and the Firebase upgrade, the full audit reported 34 findings (19 moderate, 15 high).
- Firebase 12.19.0 pinned vulnerable `@grpc/grpc-js@1.9.16`. Firebase 13.5.1 resolves this to `@grpc/grpc-js@1.14.7`.
- Remaining high findings are in the Expo SDK 58 config/prebuild dependency tree (including xcode/plist) and jsdom test tooling. npm's suggested forced fix downgrades Expo to 52.0.49, so it is not an acceptable automatic remediation for this SDK 58 foundation.
- The `npm audit --omit=dev` report still includes transitive toolchain findings; it is not treated as a reliable runtime-only classification. CI emits the full audit report and blocks critical findings. High findings remain a documented pre-production security review item.
- See D-015 and D-016 in `docs/DECISIONS.md` for the Firebase upgrade and residual-risk policy.

### Expo config and native prebuild — latest observed run #124

- `npm ci`: **passed**.
- Full dependency audit report: **passed** (report-only).
- Critical vulnerability gate: **passed**.
- Expo dependency compatibility: **passed**.
- `npx expo config --type public`: **passed**.
- `npx expo prebuild --no-install --platform all --clean`: **passed**.
- Formatting: **failed** because Prettier included generated `ios/` app-icon JSON files and this progress document was not formatted.
- Lint, typecheck, tests and web export: **skipped** after formatting failure.
- Added `ios/` and `android/` to `.gitignore` and `.prettierignore` because these directories are generated by Expo prebuild in the managed workflow. The latest rerun must confirm formatting and the remaining checks.

## Current branch state

- Branch: `milestone/00-foundation`.
- PR #1 remains a draft; do not merge until all Milestone 0 acceptance criteria have evidence.
- Firebase package update: commit `ef50b8c`; lockfile refresh: commit `4794489`.
- Temporary CI lockfile-refresh and formatting steps have been removed. Workflow permissions are read-only and CI uses `npm ci`.
- Generated native projects are ignored; prebuild validation does not mean an iOS/Android native build or simulator/device test was run.
- Firestore rules remain deny-all; no authentication, cycle data persistence or partner sharing is implemented.
- No production Firebase project, secrets, deployment or paid resources were added.

## Next actions

1. Confirm the latest CI rerun passes formatting, lint, typecheck, unit tests and web export with Firebase 13.5.1.
2. Verify the critical-audit gate, Expo config and native prebuild remain green on the latest commit.
3. Keep the 15 high / 19 moderate full-tree audit findings visible and document focused pre-production remediation; do not call the dependency tree vulnerability-free.
4. Review generated native configuration. Do not claim actual simulator/device build or runtime testing.
5. Update this file with final run IDs and exact evidence before requesting Milestone 0 acceptance.

Do not start Milestone 1 until every Milestone 0 acceptance criterion has evidence.
