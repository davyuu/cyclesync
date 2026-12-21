# CycleSync — Local Development Setup

## Runtime baseline

Milestone 0 targets **Expo SDK 58**, React Native 0.88, React 19.3 and React Native Web 0.21. Expo SDK 59 entered beta on December 16, 2026, so it is deliberately not used as the stable baseline. Revisit versions only through a deliberate dependency update. Use Node.js 22.13 or newer and npm.

```sh
npm install
cp .env.example .env
# UI-only development without Firebase: set EXPO_PUBLIC_USE_MOCKS=true in .env
npm start
```

> **Install note:** A committed lockfile is still being prepared as part of Milestone 0. Once `package-lock.json` is committed, use `npm ci` for clean, reproducible installs. Until then, use `npm install`.

Mock mode is accepted only when NODE_ENV=development and explicitly enabled. It does not authenticate users or persist data. A production build with missing Firebase configuration fails closed.

## Run platforms

```sh
npm run web
npm run ios
npm run android
```

Native commands require the relevant simulator/device tooling. Expo Go can preview the placeholder UI where supported; it does not validate native OAuth or production builds.

## Firebase emulator setup

1. Create a dedicated development Firebase project and register a web app.
2. Copy its client configuration to .env. These values are public client config, not privileged service-account credentials.
3. Install Firebase CLI: npm install --global firebase-tools.
4. Run firebase login and firebase use --add. Do not commit a project-specific .firebaserc.
5. Start local Auth and Firestore emulators with npm run firebase:emulators.

Firestore rules intentionally deny all reads and writes in Milestone 0. No app data can be accessed until owner-scoped rules and emulator tests are added. On a physical device, 127.0.0.1 points to the device; configure the machine's LAN address when emulator networking is implemented.

## Checks

```sh
npx expo install --check
npm run format:check
npm run lint
npm run typecheck
npm test -- --coverage
npm run export:web
```

GitHub Actions runs these checks plus Expo dependency compatibility. Record actual run results in docs/PROGRESS.md; workflow configuration alone is not evidence of passing checks.

## Secrets and data

Never commit .env, service-account files, OAuth secrets, signing keys, or real cycle/health data. No analytics SDK is included. Production deployment, paid cloud resources, EAS submission and app-store release require explicit owner approval.
