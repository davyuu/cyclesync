# CycleSync — Progress and Checkpoint Status

**Last updated:** 2026-12-21  
**Current phase:** Milestone 0 automated validation passed on both push and pull-request CI (runs #171/#172). A final native-config warning cleanup and GitHub Actions runtime update are committed; rerun #173/#174 is pending. Owner review and any manual browser/device smoke testing remain; no iOS/Android simulator or physical-device build was run.

## Accepted checkpoints

### Planning checkpoint

- [x] Product specification, privacy/security, architecture, milestones, handoff and decision log.
- [x] Planning documents committed to GitHub.
- **Planning checkpoint commit:** `c4950f3a52abcadc61de2c03b1bd764eab65200d`

## Implementation milestones

- **Milestone 0 — Foundation:** Automated checks complete; awaiting owner review. Branch: `milestone/00-foundation`. Draft PR #1.
- **Milestone 1 — Authentication:** Not started; blocked on Milestone 0 acceptance.
- **Milestone 2 — Onboarding:** Not started.
- **Milestone 3 — Cycle engine:** Not started.
- **Milestone 4 — Calendar and tracking:** Not started.
- **Milestone 5 — Partner sharing:** Not started.
- **Milestone 6 — Notifications and privacy lifecycle:** Not started.
- **Milestone 7 — Final QA and deployment readiness:** Not started.

## Milestone 0 implementation

- Expo Router app entry and five tab destinations with a responsive placeholder dashboard.
- Shared theme tokens and reusable page/card/placeholder components.
- Firebase client initialization scaffold and fail-closed environment validation; no authentication or data access.
- Explicit development-only mock mode, which bypasses Firebase configuration only when selected.
- Deny-all Firestore rules and local Auth/Firestore emulator configuration.
- Jest tests for Firebase config/client behavior, five tab registrations, placeholder rendering and theme tokens.
- ESLint, Prettier, TypeScript, coverage thresholds, web export and GitHub Actions quality workflow.
- Setup documentation, environment template and committed npm lockfile.
- Expo SDK 58 dependencies aligned with `npx expo install --check`.
- Firebase JS SDK upgraded to 13.5.1; Firestore resolves to 4.21.0 and gRPC JS to 1.14.7, removing the previously flagged vulnerable gRPC 1.9.16.

## Final automated validation evidence

### GitHub Actions runs #158 (push) and #159 (pull request)

Both runs passed on head commit `71b929a4aba1b58a54a7c2d7c042e7597a67dce4` (push run #171 and pull-request run #172). The immediately preceding implementation commit `52204b519b7dd4b3aac886ccf201620fcc1a7b23` also passed runs #158/#159.

- `npm ci`: passed.
- Full dependency audit report: completed and retained in CI logs.
- Critical dependency audit gate: passed (no critical findings).
- `npx expo install --check`: passed.
- `npx expo config --type public`: passed.
- `npx expo prebuild --no-install --platform all --clean`: passed for iOS and Android project generation. It surfaced two config warnings: `android.edgeToEdgeEnabled` is obsolete because Android 16 enforces edge-to-edge, and `userInterfaceStyle` needs `expo-system-ui` to have native effect. Since Milestone 0 does not require a locked system appearance, both config flags were removed rather than adding an otherwise unused native dependency.
- `npm run format:check`: passed.
- `npm run lint`: passed.
- `npm run typecheck`: passed.
- `npm test -- --coverage`: passed — 5 suites, 13 tests.
- `npm run export:web`: passed — Expo generated 12 static routes, including Home, Calendar, Tracking, Partner and Settings route entries.

### Test coverage

- Statements: 96.29%.
- Branches: 100%.
- Functions: 85.71%.
- Lines: 96.15%.
- Jest enforces minimum global thresholds: 90% statements, 90% branches, 80% functions and 90% lines.
- Firebase client module coverage is 100%; tests cover mock-mode bypass, first initialization, existing-app reuse and fail-closed configuration.

### Dependency audit and residual risk

- The full audit reports 34 findings: 19 moderate and 15 high; zero critical.
- Firebase 12.19.0 pinned vulnerable `@grpc/grpc-js@1.9.16`. Firebase 13.5.1 resolves this to `@grpc/grpc-js@1.14.7`.
- Remaining high findings are in the Expo SDK 58 config/prebuild dependency tree (including xcode/plist) and jsdom test tooling. npm's suggested forced fix downgrades Expo to 52.0.49, so it is not an acceptable automatic remediation for this SDK 58 foundation.
- The `npm audit --omit=dev` report still includes transitive toolchain findings and is not treated as a reliable runtime-only classification. CI reports the full audit and blocks critical findings. High findings remain a pre-production security review item.
- See D-015 and D-016 in `docs/DECISIONS.md` for the Firebase upgrade and residual-risk policy. Do not call the dependency tree vulnerability-free.

## Current branch and scope

- Branch: `milestone/00-foundation`.
- PR #1 remains a draft; do not merge without owner acceptance.
- Temporary CI lockfile-refresh and formatting steps have been removed. Workflow permissions are read-only and CI uses `npm ci`.
- Final cleanup commit `60a86f91a7b21d08858526f50a944fadfa367b7d` removes the obsolete `edgeToEdgeEnabled` and unsupported `userInterfaceStyle` config flags. Commit `cec1f6b2f4470f0b0231601f6b246911b07dcd2e` updates `actions/checkout` and `actions/setup-node` to v5 to avoid the Node 20 deprecation warning. Fresh validation is pending in runs #173/#174.
- `ios/` and `android/` generated native projects are ignored; prebuild validation does not mean an iOS/Android native build or simulator/device test was run.
- Tab registration is unit-tested and web static export includes the five destinations. Manual tapping/browser interaction and native runtime testing were not performed.
- Firestore rules remain deny-all; no authentication, cycle data persistence or partner sharing is implemented.
- No production Firebase project, secrets, deployment or paid resources were added.

## Next actions

1. Confirm fresh CI runs #173/#174 pass on the final cleanup commit.
2. Owner reviews the draft PR and accepts Milestone 0 or requests changes.
3. If desired, perform a manual browser smoke test and iOS/Android simulator/device launch; record results separately from CI prebuild.
4. Do not start Milestone 1 until Milestone 0 is explicitly accepted.
