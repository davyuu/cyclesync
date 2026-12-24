import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { expect, test, type Browser, type Page } from '@playwright/test';

const execFileAsync = promisify(execFile);
const password = 'CycleSync-E2E-Password-2026!';

async function createVerifiedUser(label: string) {
  const email = `cyclesync-${label}-${Date.now()}-${Math.random().toString(36).slice(2)}@example.com`;
  const { stdout } = await execFileAsync(process.execPath, [
    'tests/e2e-auth/create-emulator-user.cjs',
    email,
    password,
  ]);
  const user = JSON.parse(stdout.toString()) as { email: string; emailVerified: boolean };
  expect(user.email).toBe(email);
  expect(user.emailVerified).toBe(true);
  return { email, password };
}

async function signIn(page: Page, credentials: { email: string; password: string }) {
  await page.goto('/sign-in');
  await page.waitForFunction(
    () =>
      typeof (
        window as unknown as {
          __CYCLESYNC_E2E_SIGN_IN__?: (email: string, password: string) => Promise<void>;
        }
      ).__CYCLESYNC_E2E_SIGN_IN__ === 'function',
  );
  await page.evaluate(async ({ email, password: userPassword }) => {
    const signIn = (
      window as unknown as {
        __CYCLESYNC_E2E_SIGN_IN__: (email: string, password: string) => Promise<void>;
      }
    ).__CYCLESYNC_E2E_SIGN_IN__;
    await signIn(email, userPassword);
  }, credentials);
}

async function completeOnboarding(page: Page, displayName: string) {
  await expect(page.getByText('Your cycle, your settings.')).toBeVisible();
  await page.getByLabel('Display name').fill(displayName);
  await page.getByLabel('Typical cycle length in days').fill('28');
  await page.getByLabel('Typical period duration in days').fill('5');
  await page.getByLabel('Last period start date').fill('2026-12-01');
  await page.getByRole('button', { name: 'Save and continue' }).click();
  await expect(page.getByRole('tab', { name: /partner/i })).toBeVisible();
}

async function signInAndOnboard(
  browser: Browser,
  credentials: { email: string; password: string },
  displayName: string,
) {
  const context = await browser.newContext({ baseURL: 'http://127.0.0.1:4174' });
  const page = await context.newPage();
  await signIn(page, credentials);
  await completeOnboarding(page, displayName);
  return { context, page };
}

test('verified owner can invite a partner, share a profile and revoke access', async ({
  browser,
  page,
}) => {
  test.setTimeout(180_000);
  const owner = await createVerifiedUser('owner');
  const partner = await createVerifiedUser('partner');

  await signIn(page, owner);
  await completeOnboarding(page, 'CycleSync Owner');
  await page.getByRole('tab', { name: /partner/i }).click();
  await expect(page.getByRole('heading', { name: 'Partner sharing' })).toBeVisible({
    timeout: 15_000,
  });
  await page.getByLabel('Partner email address').fill(partner.email);
  await page.getByRole('radio').nth(1).click();
  await page.getByRole('button', { name: 'Create invitation' }).click();
  await expect(page.getByText('Private invitation link')).toBeVisible();

  const invitationLink = await page.getByText(/token=/).textContent();
  expect(invitationLink).toBeTruthy();
  const token = new URL(invitationLink as string).searchParams.get('token');
  expect(token).toBeTruthy();

  const partnerSession = await signInAndOnboard(browser, partner, 'CycleSync Partner');
  try {
    await partnerSession.page.goto(`/invite?token=${encodeURIComponent(token as string)}`);
    await expect(partnerSession.page.getByText('A profile was shared with you')).toBeVisible();
    await expect(partnerSession.page.getByText('CycleSync Owner')).toBeVisible();
    await partnerSession.page.getByRole('button', { name: 'Accept invitation' }).click();
    await expect(
      partnerSession.page.getByRole('heading', { name: 'Partner sharing' }),
    ).toBeVisible();
    await expect(
      partnerSession.page.getByRole('button', { name: 'View shared profile' }),
    ).toBeVisible({ timeout: 15_000 });
    await partnerSession.page.getByRole('button', { name: 'View shared profile' }).click();
    await expect(partnerSession.page.getByText('Your access: CALENDAR')).toBeVisible();

    await page.getByRole('button', { name: 'Refresh sharing status' }).click();
    await expect(page.getByText(partner.email)).toBeVisible();
    await page.getByRole('button', { name: 'Revoke partner access' }).click();
    await page.getByRole('button', { name: 'Confirm revoke partner access' }).click();
    await expect(page.getByText('Your sharing settings were updated.')).toBeVisible();

    await partnerSession.page.goto('/partner');
    await partnerSession.page.getByRole('button', { name: 'Refresh sharing status' }).click();
    await expect(partnerSession.page.getByText('No shared profiles yet.')).toBeVisible();
  } finally {
    await partnerSession.context.close();
  }
});
