# CycleSync — Decision Log

## D-001 — Privacy-first architecture

Keep owner source records private. Partner access must use per-share, server-generated projections rather than direct reads from owner collections.

## D-002 — Firebase platform

Use Firebase Authentication, Cloud Firestore, Cloud Functions and Security Rules for the first implementation. Validate every permission on the backend.

## D-003 — Date-only cycle values

Represent period dates and daily-log dates as ISO calendar-date strings (`YYYY-MM-DD`), not UTC timestamps, to avoid timezone shifts.

## D-004 — Predictions are estimates

Use deterministic, documented calculations and confidence metadata. Never present fertile-window estimates as contraception or medical advice.

## D-005 — Milestone checkpoints are reporting units

Milestones organize work and give the owner durable progress visibility; they are not approval gates. Continue implementation autonomously unless a genuine technical/security blocker or an externally consequential action requiring authorization is encountered.

## D-006 — Authentication rollout order

Implement Firebase Google popup authentication on web first using the already-installed Firebase JS SDK. Native Google OAuth requires an Expo-compatible auth-session/browser integration and platform OAuth client IDs; do not emulate native auth or claim cross-platform completion until native callbacks, secure token exchange and platform session persistence are implemented and tested.
