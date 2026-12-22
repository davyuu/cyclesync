# CycleSync — Product Specification

**Status:** Planning baseline  
**Product:** CycleSync  
**Platforms:** iOS, Android, responsive web  
**Primary users:** Individuals tracking menstrual cycles; optionally, a trusted partner with explicitly granted read-only access.

## 1. Product goal

Build a straightforward, reliable, privacy-first cycle tracker that lets a person record periods and daily wellbeing, understand their cycle history, and optionally share a carefully limited calendar view with a partner. The tracking owner retains control of their information and can revoke access at any time.

## 2. Product principles

1. **Privacy first:** intimate data is private unless a user deliberately shares an allowed category.
2. **Owner control:** sharing is opt-in, granular, visible, and revocable.
3. **Clarity over false precision:** all future dates and cycle phases are estimates.
4. **Low-friction tracking:** common daily entries should be quick; optional fields remain optional.
5. **Cross-platform consistency:** core workflows behave consistently on iOS, Android, and web.
6. **No monetization through sensitive data:** no ads, sale of personal data, or third-party behavioural analytics.
7. **Accessible and inclusive language:** avoid assumptions about gender, relationships, fertility goals, or sexual activity.

## 3. Personas and roles

### Tracker / profile owner

- Creates an account and their own cycle profile.
- Records and edits their cycle and daily logs.
- Chooses whether to share a profile and the permission level.
- Can change permissions or revoke a partner immediately.
- Can export/delete their account data.

### Partner / viewer

- Uses their own account; credentials are never shared.
- Accepts a valid invitation.
- Can view only the shared projection allowed by the owner's current permission.
- Cannot create, edit, or delete the owner's tracking data.
- Loses access immediately when a share is revoked or downgraded.

A user may own a profile and also be a partner on another profile. The data model should allow multiple profiles and multiple shares, even if the first release UI is optimized for one owner profile and one partner.

## 4. MVP feature requirements

### 4.1 Account and onboarding

- Sign in with Google using Firebase Authentication.
- Support persistent sessions and sign-out.
- Route new users through onboarding and returning users to their dashboard.
- Capture display name and initial cycle settings:
  - Last known period start date (optional; allow skipping).
  - Typical cycle length (default 28 days; configurable).
  - Typical period duration (default 5 days; configurable).
  - Optional historical period dates if the user has them.
- Explain why each optional question is asked.
- Allow users to edit cycle settings later.
- Do not require sexual activity, fertility intent, or symptom data during onboarding.
- Account identity and cycle profile must be separate concepts.

### 4.2 Period tracking

- Add a period with a start date and optional end date.
- Support an ongoing period with no end date.
- Edit and delete period records.
- Prevent or clearly resolve invalid date ranges and overlapping periods.
- Display actual recorded periods distinctly from predictions.
- Preserve history and recalculate estimates after changes.
- Use date-only semantics for cycle dates; avoid accidental date shifts caused by UTC/local-time conversion.

### 4.3 Daily tracking

A user can create, edit, and delete a daily log. All fields are optional unless necessary to save a date-only entry.

- **Flow:** none, spotting, light, medium, heavy.
- **Mood:** happy, calm, energetic, sad, anxious, irritable; support an extensible/custom option without making the UI overwhelming.
- **Symptoms:** cramps, bloating, headache, acne, fatigue, breast tenderness, back pain, cravings, nausea, mood changes; allow custom symptoms.
- **Energy:** simple consistent scale (define in UI; e.g. 1–5).
- **Sleep:** duration and/or a simple quality rating; finalize one coherent MVP representation during implementation.
- **Exercise:** optional activity note or lightweight selection.
- **Private notes:** free text, owner-only.
- **Sexual activity:** optional and private by default; never included in partner projections in the MVP.
- Show a visual indicator on calendar dates with a daily log.
- Avoid making a user enter data every day; missing data is not interpreted as a symptom or a negative result.

### 4.4 Cycle calculations and insights

Show:

- Current cycle day when it can be estimated.
- Current phase: menstrual, follicular, ovulation (estimated), or luteal.
- Predicted next period date or range.
- Estimated ovulation date.
- Estimated fertile window.
- Cycle length and period duration summaries from recorded history.
- Historical cycle list and simple trends.

Calculation rules:

- Prefer actual recorded period starts and durations.
- Use a documented, deterministic algorithm based on available history; avoid silently treating the default 28-day setting as measured history.
- Initial fallback may use the user's configured cycle length and period duration.
- Estimate ovulation approximately 14 days before the next predicted period.
- Estimate fertile window as five days before estimated ovulation through one day after.
- Menstrual phase follows the recorded/estimated period duration; follicular phase follows menstruation until the estimated ovulation window; luteal phase follows estimated ovulation until the next period.
- Use conservative confidence/quality indicators when history is sparse or irregular.
- Do not imply that the model can identify ovulation or pregnancy with certainty.

**Safety copy:** cycle and fertile-window estimates are not a diagnosis and must not be used as contraception. CycleSync is not a medical device and does not replace professional care.

### 4.5 Calendar and dashboard

- Monthly calendar with previous/next month navigation and a clear today state.
- Distinguish actual period days from predicted period days using more than colour alone (e.g. solid vs dotted/outlined treatment and accessible labels).
- Mark estimated fertile window and ovulation separately from actual period entries.
- Show daily-log indicators without exposing private log content in shared views.
- Dashboard summarizes current cycle day/phase, next expected period, and quick actions to log today or add/edit a period.
- Include loading, empty, error, and incomplete-history states.
- Calendar must remain usable on small mobile screens and desktop web.

### 4.6 Partner sharing

The owner sends an invitation to a partner who signs in with their own Google account and accepts it. The shared experience is inside CycleSync; Google Calendar integration is not required for MVP.

Permission levels are cumulative:

| Level    | Shared information                                                                                         |
| -------- | ---------------------------------------------------------------------------------------------------------- |
| BASIC    | Current phase, cycle day, and a coarse general status. Do not reveal detailed daily logs or private notes. |
| CALENDAR | BASIC plus actual period dates, predictions, estimated ovulation/fertile window, and calendar history.     |
| DETAILED | CALENDAR plus explicitly shareable mood, symptoms, and energy fields.                                      |

Never share:

- Private notes.
- Sexual activity.
- Credentials, authentication tokens, or private account details.
- Any field not explicitly listed for the active permission level.

Owner controls:

- View active and pending shares.
- Choose permission level before sending an invitation.
- Change permission level after acceptance.
- Revoke a share.
- Revoke pending invitations.
- See clear confirmation of what each permission level exposes.

Partner controls:

- Accept or decline invitation.
- View shared profile as read-only.
- See which categories are shared.
- Leave/remove the shared profile from their own account without deleting the owner's profile.

Invitation requirements:

- Secure, high-entropy, cryptographically random token.
- Store only a token hash server-side; never store raw token in readable database fields.
- Expire after 7 days.
- Single-use; reject replay and concurrent duplicate acceptance.
- Validate inviter ownership, invite status, expiry, recipient identity, and permissions on the server.
- Avoid putting sensitive information in invitation URLs or notification text.

### 4.7 Settings and lifecycle

- Edit profile and cycle settings.
- Manage partner shares and invitations.
- Configure reminders and notification privacy.
- Export personal data in a documented, usable format (at minimum JSON; CSV may be added).
- Delete account and associated personal data with clear confirmation.
- Account deletion must not delete another user's profile when the deleting account is only a partner/viewer.
- Provide privacy and safety explanations in plain language.

## 5. Notifications (post-core MVP milestone)

- Optional reminders for expected period, estimated ovulation/fertile window, and daily logging.
- User-configurable enablement and timing.
- Never expose sensitive health details in lock-screen text by default. Use neutral copy such as “You have a CycleSync reminder.”
- Native push, web push, and local notification capabilities differ; document unsupported combinations honestly.
- Notifications are informational estimates, not medical alerts.

## 6. Explicitly out of scope for initial MVP

- Google Calendar sync.
- Social/community features or public profiles.
- AI diagnosis, medical recommendations, pregnancy detection, or fertility treatment advice.
- Contraception guarantees.
- Health-provider integrations.
- Ads, sponsored content, data brokerage, or third-party behavioural analytics.
- Complex fertility planning or pregnancy tracking unless separately scoped.
- Apple Sign-In and email/password can be considered after Google sign-in is stable.

## 7. UX and accessibility requirements

- Calm, welcoming, non-clinical visual design; avoid infantilizing or overly decorative UI.
- Mobile-first with responsive web layouts.
- Accessible labels and screen-reader semantics for calendar states and controls.
- Do not rely on colour alone to communicate period/prediction/phase.
- Support dynamic text sizes and sufficient contrast.
- Use clear date formats and respect locale/time zone.
- Avoid shame-inducing language for missed logs or irregular cycles.
- Confirm destructive actions and make undo/recovery possible where practical.

## 8. Acceptance criteria summary

The product is not MVP-complete until:

- A user can authenticate, onboard, record/edit/delete periods and daily logs, and use the calendar/dashboard.
- Calculations are deterministic and covered by edge-case tests.
- Sharing permissions are enforced by backend rules/functions and verified with emulator security tests, not only hidden in UI.
- Private notes and sexual activity cannot be accessed by a partner, including through direct database/API access.
- Revocation/downgrade immediately blocks future partner reads.
- Core workflows work on web and have validated iOS/Android build paths; actual device testing is reported separately.
- Account deletion, data export, error states, and privacy settings are implemented and tested.
- Documentation accurately distinguishes implemented, tested, and unverified capabilities.
