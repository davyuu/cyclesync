# CycleSync — Decision Log

Record meaningful product and technical decisions here. Add date, context, decision, alternatives considered, and consequences. Do not silently reverse a decision; document the change.

## Baseline decisions

### D-001 — Cross-platform single codebase

- **Status:** Accepted
- **Decision:** Use Expo, React Native, React Native Web, TypeScript, and Expo Router for iOS, Android, and web.
- **Reason:** Shared UI and business logic reduce duplicated work while supporting mobile-first use and a web experience.
- **Consequence:** Dependencies must be checked for web compatibility; native OAuth and notifications may need platform-specific implementations.

### D-002 — Firebase backend

- **Status:** Proposed baseline; validate during foundation
- **Decision:** Firebase Authentication, Firestore, Cloud Functions, Security Rules, and Firebase Hosting.
- **Reason:** Managed authentication, document database, server-side operations, and deployment fit a small cross-platform product.
- **Consequence:** Security Rules and emulator tests are mandatory. Firebase costs and project configuration require owner review.

### D-003 — Google sign-in first

- **Status:** Accepted for initial authentication milestone
- **Decision:** Google sign-in via Firebase Authentication is the first provider.
- **Reason:** Keeps initial auth scope focused.
- **Consequence:** Apple Sign-In and email/password are deferred; platform OAuth configuration is required.

### D-004 — CycleSync-native partner calendar

- **Status:** Accepted
- **Decision:** Partner sharing happens within CycleSync. Google Calendar integration is not part of MVP.
- **Reason:** A controlled in-app projection is easier to permission and revoke safely.

### D-005 — Three cumulative share levels

- **Status:** Accepted
- **Decision:** BASIC, CALENDAR, and DETAILED permissions, as defined in PRODUCT_SPEC.md.
- **Reason:** Makes the sharing contract understandable and limits disclosure.
- **Consequence:** Projections must be per-share because different partners may have different permission levels.

### D-006 — Sensitive fields physically separated

- **Status:** Accepted
- **Decision:** Store private notes and sexual activity separately from shareable daily-log fields.
- **Reason:** Firestore document reads do not provide reliable field-level redaction.
- **Consequence:** Owner-only rules and server validation are required for private detail paths.

### D-007 — Date-only cycle dates

- **Status:** Accepted
- **Decision:** Store period and daily-log calendar dates as ISO date-only values (YYYY-MM-DD); store audit timestamps separately.
- **Reason:** Avoid UTC/local-time off-by-one errors in menstrual calendar data.

### D-008 — Predictions are estimates

- **Status:** Accepted
- **Decision:** Clearly label cycle phase, ovulation, fertile window, and next period as estimates, with confidence/quality metadata where possible.
- **Reason:** Cycle patterns vary and sparse history cannot support certainty. Predictions must not be used as contraception.

### D-009 — GitHub as source of truth

- **Status:** Accepted
- **Decision:** Keep specifications, implementation status, decisions, and code in this repository. A new agent must read docs before acting.
- **Reason:** Enables continuity across separate GPT/Codex accounts and sessions.

### D-010 — Milestone delivery

- **Status:** Accepted
- **Decision:** One milestone per Codex session; main contains accepted, known-good checkpoints; use milestone branches and PRs.
- **Reason:** Keeps work reviewable and limits context/session size.

### D-011 — Stable Expo SDK baseline for foundation

- **Date:** 2026-12-21
- **Status:** Accepted for Milestone 0; revisit only through a deliberate dependency update.
- **Decision:** Start on Expo SDK 58 / React Native 0.88 rather than the SDK 59 beta.
- **Reason:** SDK 58 is the current stable release; SDK 59 entered beta on December 16, 2026 and is not yet the stable default. See https://expo.dev/sdk and https://expo.dev/changelog/sdk-59-beta.
- **Consequence:** The dependency set must pass Expo's compatibility check in CI before Milestone 0 is accepted.

### D-012 — Firebase JavaScript SDK for universal foundation

- **Date:** 2026-12-21
- **Status:** Accepted for foundation; re-evaluate only if a later feature requires native-only Firebase capabilities.
- **Decision:** Use Firebase JS SDK for the universal app scaffold.
- **Reason:** Expo's Firebase guide supports the JS SDK for iOS, Android and web, and requires Firebase 12.0.0 or later for current Expo SDKs. See https://docs.expo.dev/guides/using-firebase/.
- **Consequence:** Auth and persistence behavior must be tested on each platform in the authentication milestone; native-only SDK features are not assumed available.

### D-013 — Expo SDK dependency compatibility is CI-gated

- **Date:** 2026-12-21
- **Status:** Accepted
- **Decision:** Use the exact compatible dependency versions reported by `npx expo install --check` for the selected Expo SDK, and require the check to pass in CI.
- **Reason:** The first foundation CI run successfully installed packages but failed compatibility validation. The report identified newer expected versions for Expo, React Native, safe-area-context, screens, eslint-config-expo and TypeScript.
- **Consequence:** Dependency updates must be verified against the selected SDK; do not suppress or bypass the compatibility check. A committed lockfile and `npm ci` are required before Milestone 0 acceptance.

### D-014 — Keep TS path aliases compatible with Expo and ESLint

- **Date:** 2026-12-21
- **Status:** Accepted for the current TypeScript 6 baseline; revisit before TypeScript 7.
- **Decision:** Retain `baseUrl: "."` for the current ESLint TypeScript import resolver and set `ignoreDeprecations: "6.0"` while using TypeScript 6.
- **Reason:** Removing `baseUrl` silenced the TypeScript deprecation but caused ESLint's import resolver to reject all `@/*` aliases. The compatibility opt-out preserves the working alias resolution without hiding unrelated diagnostics.
- **Consequence:** Before upgrading to TypeScript 7, migrate ESLint alias resolution to a resolver that supports paths without `baseUrl`, remove the deprecated option, and rerun typecheck/lint.

### D-015 — Upgrade Firebase JS SDK to remediate gRPC advisory

- **Date:** 2026-12-21
- **Status:** Accepted
- **Decision:** Use Firebase JS SDK `^13.5.1` rather than `^12.0.0`.
- **Reason:** The locked Firebase 12.19.0 tree pinned `@grpc/grpc-js@1.9.16`, which npm audit flagged high. Firebase 13.5.1 updates Firestore's gRPC dependency to 1.14.7. Expo's current Firebase guide supports Firebase JS SDK 12.0.0 and above, so 13.5.1 remains within the documented SDK compatibility floor.
- **Consequence:** Revalidate Expo compatibility, typecheck, tests, web export and native prebuild after the major SDK update. Review Firebase release notes before later upgrades.

### D-016 — Treat unresolved Expo build-tool advisories as an explicit foundation risk

- **Date:** 2026-12-21
- **Status:** Accepted for Milestone 0 only; re-review before production release.
- **Decision:** Do not force-downgrade Expo SDK 58 to Expo 52 merely to clear npm audit. Keep a non-blocking full dependency audit report and fail CI on critical findings; manually review and document high findings.
- **Reason:** After Firebase 13.5.1 removed the high gRPC advisory, 34 findings remained (19 moderate, 15 high). High findings include transitive Expo config/prebuild dependencies (including xcode/plist) and jsdom test tooling. npm audit's suggested automatic fix downgrades the direct Expo package to 52.0.49, which is incompatible with the selected SDK 58 foundation. The `--omit=dev` audit still reported transitive toolchain findings, so it is not treated as a reliable runtime-only classification.
- **Consequence:** Record full audit totals and affected dependency paths in PROGRESS.md. Reassess on the next supported Expo SDK patch/upgrade and before any production deployment; do not ship while critical findings exist, and obtain a focused security review of remaining high findings before release.
