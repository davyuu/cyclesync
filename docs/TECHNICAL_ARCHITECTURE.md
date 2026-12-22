# CycleSync — Technical Architecture

**Status:** Proposed baseline; validate versions and library compatibility during Milestone 0.

## 1. Architecture overview

One TypeScript application targets iOS, Android, and web.

- **Client:** Expo, React Native, React Native Web, TypeScript, Expo Router.
- **Authentication:** Firebase Authentication; Google sign-in first.
- **Database:** Cloud Firestore.
- **Trusted backend:** Firebase Cloud Functions for invitations, projection generation, privileged lifecycle operations, and notification scheduling.
- **Authorization:** Firestore Security Rules plus server-side checks.
- **Web hosting:** Firebase Hosting with SPA/deep-link fallback configured for Expo web output.
- **Native delivery:** Expo EAS build/submit workflows.
- **Tests:** Jest or Vitest for pure TypeScript (choose one), React Native Testing Library, Firebase Emulator Suite, and Playwright for web E2E.

Use current stable, mutually compatible versions at implementation time. Record chosen versions and rationale in the repo.

## 2. Client structure (suggested)

```text
app/
  (auth)/
  (onboarding)/
  (tabs)/
  partner/
  settings/
src/
  components/
  features/
    auth/
    onboarding/
    cycles/
    calendar/
    daily-logs/
    partner-sharing/
  contexts/
  hooks/
  services/
  firebase/
  models/
  utils/
  constants/
  theme/
functions/
  src/
firebase/
  firestore.rules
  firestore.indexes.json
tests/
```

Keep business logic out of screens. Use typed domain models and repository/service boundaries so Firebase can be mocked in unit/integration tests.

## 3. Proposed Firestore model

The exact schema may evolve, but all ownership and access boundaries in the privacy document are mandatory.

- `users/{uid}`: displayName, email, photoURL (minimum account profile), createdAt, updatedAt. Owner-only; exact-document reads, no collection listing.
- `cycleProfiles/{profileId}`: ownerId, cycleLengthPreference, periodLengthPreference, optional lastPeriodStartDate, onboardingCompleted, createdAt, updatedAt. Initial MVP uses the Firebase UID as profileId and allows only that owner to access it.
- `periods/{periodId}`: ownerId, profileId, startDate (date-only string), endDate (nullable date-only string), status, createdAt, updatedAt. Owner-only.
- `dailyLogs/{logId}`: ownerId, profileId, date (date-only string), flow, mood, symptoms, energy, sleep, exercise, createdAt, updatedAt. Owner-only.
- `privateDailyDetails/{logId}`: ownerId, profileId, privateNotes, sexualActivity, updatedAt. Owner-only; separate from any shareable record.
- `shareInvites/{inviteId}`: ownerId, profileId, tokenHash, permissionLevel, expiresAt, usedAt, revokedAt, status, createdAt. Never expose tokenHash to clients.
- `shares/{shareId}`: ownerId, profileId, partnerId, permissionLevel, status, createdAt, updatedAt, revokedAt.
- `sharedProfiles/{shareId}/days/{date}`: per-share server-generated projection with only fields permitted for that specific share. Avoid profile-wide projection if different partners have different permission levels.
- Optional `sharedProfiles/{shareId}/summary/current`: BASIC-safe current phase/day/status summary.
- Optional server-only idempotency/operation records for invitation acceptance and cleanup.

### Schema constraints

- Use date-only ISO strings (`YYYY-MM-DD`) for cycle calendar dates. Treat them as calendar dates, not timestamps.
- Store server timestamps separately for audit/ordering.
- Enforce ownerId/profileId consistency in trusted code and rules.
- Do not store sensitive fields together in a document readable by partners.
- Never allow clients to write shared projections.
- Do not expose invitation token hashes.
- Consider composite indexes for owner/profile/date and share/status queries; commit index definitions.

## 4. Cycle calculation module

Implement as pure TypeScript functions with explicit inputs and no direct Firebase/UI dependency. Inject a reference date for deterministic tests.

Responsibilities:

- Normalize/validate date-only values.
- Derive observed cycle lengths from consecutive period starts.
- Summarize history and irregularity.
- Estimate next period using documented history strategy and a fallback configured cycle length.
- Estimate ovulation ~14 days before predicted next period and fertile window -5 through +1 days.
- Derive phase and cycle day where data supports it.
- Return confidence/quality metadata and reasons for limited confidence.
- Handle incomplete/ongoing periods, missing history, outliers, irregular cycles, leap days, year boundaries, and time zones.
- Never treat predictions as actual recorded events.

Avoid silently changing historical records when predictions are recalculated.

## 5. Authentication design

- Firebase Auth is the source of identity.
- Web and native OAuth flows may differ; implement platform-specific redirect/popup/deep-link handling as required by the chosen Expo-compatible library.
- Configure Google OAuth clients, bundle IDs/package names, URL schemes, authorized domains, and redirect URIs outside source control.
- Native OAuth may require an Expo development build; do not claim Expo Go validation is equivalent.
- Persist sessions using platform-appropriate Firebase Auth persistence.
- Route guards improve UX but are not authorization.
- Support explicit development/mock mode only when clearly enabled; production must fail closed if Firebase configuration is missing. Never silently fake login.

## 6. Environment and secrets

- Commit `.env.example` with variable names and safe placeholders only.
- Never commit service account JSON, private keys, OAuth client secrets, production tokens, or real user data.
- Public Firebase client configuration is not a substitute for Security Rules.
- Keep privileged credentials in managed server environment/secrets.
- Document setup steps for a fresh developer and another Codex agent.

## 7. Testing strategy

- Unit: pure cycle calculations, validation, date handling, permission projection shaping.
- Component: forms, calendar states, settings, accessibility semantics.
- Integration: repositories and Cloud Functions against Firebase Emulator Suite.
- Security: explicit allow/deny tests for all data paths and share levels.
- E2E: Playwright for web onboarding, tracking, calendar, sharing flows where feasible.
- Build: Expo web export and EAS iOS/Android configuration/build checks.
- Report actual-device testing separately from build validation.

## 8. Deployment model

- Local development uses Firebase emulators and documented environment configuration.
- Preview environments must be separate from production Firebase projects.
- Firebase Hosting deployment and EAS submission require explicit user authorization.
- Never deploy, publish, or incur paid cloud resources without approval.
- Include CI checks for formatting, lint, typecheck, unit tests, and build/export validation as the project matures.
