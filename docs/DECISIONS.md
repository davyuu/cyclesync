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
- **Decision:** Store period and daily-log calendar dates as ISO date-only values (`YYYY-MM-DD`); store audit timestamps separately.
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
- **Decision:** One milestone per Codex session; main contains accepted checkpoints; use milestone branches and PRs.
- **Reason:** Keeps work reviewable and limits context/session size.
