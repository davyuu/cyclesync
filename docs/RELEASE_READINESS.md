# CycleSync release-readiness checklist

This checklist separates automated evidence from production operations and manual device validation. A green emulator suite is not evidence that live OAuth, production Firebase, backup retention, or native-device behavior is ready.

**Current state (2026-12-28):** M11 and M12 are merged. M13 historical cycle insights is merged via PR #17 at `8e471120012c0cb5e38a7e6f6b1e1d246111f4ae`; push CI [#51677370048](https://github.com/davyuu/cyclesync/actions/runs/51677370048) and PR validation CI [#51710891691](https://github.com/davyuu/cyclesync/actions/runs/51710891691) passed. M14 daily check-in edit-flow hardening merged via PR #18 at `44a48e2cf78eadf3469f9fd1eeb926fba0b7a613`. Push CI [#52039859252](https://github.com/davyuu/cyclesync/actions/runs/52039859252), PR CI [#52040694403](https://github.com/davyuu/cyclesync/actions/runs/52040694403), and main CI [#52041932412](https://github.com/davyuu/cyclesync/actions/runs/52041932412) passed. No production Firebase deployment, paid infrastructure, app-store submission, or live OAuth verification has been performed.

## Automated evidence

| Area                    | Current evidence                                                                                                                                                           | Release status                                                                          |
| ----------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------- |
| Core app                | Unit tests, TypeScript, ESLint, Prettier, Expo config and iOS/Android prebuild run in CI.                                                                                  | Automated checks have passed on recent mainline milestones; rerun on release candidate. |
| Firestore authorization | Firestore Emulator rules suite covers owner isolation, partner projections, restricted fields, revocation and deletion locks.                                              | Automated only; production rules deployment and live-project verification remain.       |
| Cloud Functions         | Functions build and Auth/Firestore/Functions Emulator lifecycle tests cover invitation, projection updates, permission downgrade, export, revocation and account deletion. | Automated only; production function deployment and live runtime verification remain.    |
| Browser                 | Signed-out Playwright smoke tests pass. M11 authenticated owner and partner workflows pass in CI (8 signed-out and 2 authenticated Playwright tests).                      | Emulator-backed browser coverage is green; live OAuth and native-device testing remain. |
| Dependencies            | Functions production audit has 0 vulnerabilities. Root production graph has 3 moderate advisories; no high/critical production findings.                                   | Document residual advisories and decide whether they are acceptable before release.     |
| Runtime                 | Functions target Node 22. M17 pins compatible transitive dependencies and enforces strict Node 22 installation in CI.                                                      | Verify live runtime before deployment.                                                  |

## Privacy and account lifecycle

- [ ] Review deployed Firestore rules and indexes against the exact release commit.
- [ ] Verify that each share permission level exposes only its documented fields, including private notes and sexual-activity data never appearing in partner projections.
- [ ] Verify invite expiry, single-use behavior, replay/concurrent acceptance rejection, permission downgrade, revoke and leave flows against the production Firebase project.
- [ ] Confirm account deletion removes owned records, private details, invitations, shares and projections, and does not delete another person's profile.
- [ ] Confirm deletion remains fail-closed if cleanup or Firebase Auth deletion fails; test retry/recovery and have an operator procedure for stale deletion-job markers.

Stale-marker recovery procedure (requires approved, audited Firebase Admin access): if the Auth identity still exists, do not clear the marker; have the user reauthenticate and retry account deletion. If the Auth identity is absent, verify the user's owned source records, shares, invitations and projections have been cleaned up before clearing the marker. If any cleanup remains incomplete, complete it idempotently before removing the marker. Never clear a marker solely to restore app access.

- [ ] Confirm data export is owner-scoped, includes the user's own private data, excludes invite token hashes, and includes only shared projections the caller is allowed to see.
- [ ] Define and publish data retention, deletion timelines, backup retention and backup restore/purge behavior. Firebase-managed backups are not yet configured/documented for this project.
- [ ] Verify privacy policy, terms, data controller/contact details, account deletion instructions and applicable app-store disclosures.

## Authentication and Firebase production

- [ ] Configure production Firebase project, Authentication providers, authorized domains, OAuth client IDs, redirect URIs and platform bundle/package identifiers.
- [ ] Verify Google sign-in and session restoration on real iOS and Android devices, plus supported web browsers.
- [ ] Deploy reviewed Firestore rules, indexes and Cloud Functions to the intended project only after a release approval.
- [ ] Verify Functions runtime in the approved production project; M17 resolves the declared dependency engine mismatch.
- [ ] Decide and configure production abuse controls (for example App Check, rate limits and invitation throttling) where appropriate.
- [ ] Verify secrets/configuration are not committed, emulator-only auth hooks are absent from production bundles, and production environment variables point only to the intended project.
- [ ] Verify monitoring, alerting, error reporting, quota/billing alerts and an incident/rollback procedure.

## Native app and accessibility QA

- [ ] Install and launch release builds on supported iOS and Android devices.
- [ ] Test Google login, onboarding, calendar, period history, daily tracking, partner sharing, notification settings, export and account deletion on-device.
- [ ] Test notification permission denied/granted, scheduling, cancellation, time-zone and daylight-saving transitions; verify web does not claim unsupported local reminders.
- [ ] Test offline/poor-network behavior, app background/foreground transitions, session expiry and retry after interrupted writes.
- [ ] Complete VoiceOver and TalkBack review, keyboard navigation on web, 320px/narrow layouts, contrast, touch targets and dynamic text sizing.
- [ ] Verify date entry, calendar labels, time-zone boundaries and actual-versus-predicted event distinctions.

## Release decision

Do not mark CycleSync production-ready until all blocking items above have an owner and evidence. The remaining work is not authorized by a successful CI run: live OAuth, Firebase deployment, backup retention, native-device QA and production operations require separate verification. Do not deploy or create paid infrastructure without explicit user approval.

## Dependency security checkpoint — 2026-12-28

M15 post-merge [main CI #52423485566](https://github.com/davyuu/cyclesync/actions/runs/52423485566)
failed because a newly disclosed high-severity node-forge advisory affects the root production
lockfile. The M16 hotfix branch updates 1.4.5 to 1.6.0 with npm; local lockfile audit passes the
high-severity threshold. The dependency row above describes the prior green baseline, not
current main. Require full clean-install push and PR CI before merging, then verify main again.
At that checkpoint, the three moderate production package paths and Node runtime mismatch remained open. M17 subsequently resolved the runtime mismatch.

## Functions runtime checkpoint — 2026-12-28

M16 PR #20 has merged with full push, PR and post-merge main CI green, including the original
failing security gate.
M17 was the candidate fix for the documented Node 22 engine mismatch: the Firebase Admin transitive
`@firebase/database-compat` version is pinned within its supported range to 2.1.7. Node 22.24.0
strict dependency installation, zero-vulnerability Functions audit, build and seven domain tests
passed locally. Full CI and emulator integration must pass before merge; no live deployment or
production runtime verification is claimed. Keep the runtime at Node 22.

## M17 merged checkpoint — 2026-12-30

PR #21 merged at `27e3d88ec083e12013fc186abde23f3af156250d`. [Post-merge main CI #52435047938](https://github.com/davyuu/cyclesync/actions/runs/52435047938) reports success. The declared Node 22 dependency engine mismatch is resolved in the committed configuration; live runtime verification remains outstanding. Root moderate advisories and all external release gates remain open.
