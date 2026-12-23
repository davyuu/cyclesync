import { defineConfig, devices } from '@playwright/test';

export default defineConfig({
  testDir: './tests/e2e',
  fullyParallel: true,
  forbidOnly: Boolean(process.env.CI),
  retries: process.env.CI ? 1 : 0,
  reporter: 'list',
  use: {
    baseURL: 'http://127.0.0.1:4173',
    trace: 'retain-on-failure',
  },
  projects: [
    {
      name: 'chromium',
      use: { ...devices['Desktop Chrome'] },
    },
  ],
  webServer: {
    command: 'npm run export:web && node scripts/serve-static.mjs',
    url: 'http://127.0.0.1:4173',
    reuseExistingServer: !process.env.CI,
    timeout: 120_000,
    env: {
      EXPO_PUBLIC_FIREBASE_API_KEY: 'e2e-placeholder-api-key',
      EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN: 'cyclesync-e2e.firebaseapp.com',
      EXPO_PUBLIC_FIREBASE_PROJECT_ID: 'cyclesync-e2e',
      EXPO_PUBLIC_FIREBASE_STORAGE_BUCKET: 'cyclesync-e2e.appspot.com',
      EXPO_PUBLIC_FIREBASE_MESSAGING_SENDER_ID: '000000000000',
      EXPO_PUBLIC_FIREBASE_APP_ID: '1:000000000000:web:cyclesync-e2e',
    },
  },
});
