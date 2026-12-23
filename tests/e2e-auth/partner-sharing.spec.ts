import { expect, test, type APIRequestContext, type Browser, type Page } from '@playwright/test';

const apiKey = 'e2e-placeholder-api-key';
const password = 'CycleSync-E2E-Password-2026!';

async function createVerifiedUser(request: APIRequestContext, label: string) {
  const email = `cyclesync-${label}-${Date.now()}-${Math.random().toString(36).slice(2)}@example.com`;
  const signUp = await request.post(
    `http://127.0.0.1:9099/identitytoolkit.googleapis.com/v1/accounts:signUp?key=${apiKey}`,
    { data: { email, password, returnSecureToken: true } },
  );
  expect(signUp.ok()).toBeTruthy();
  const { idToken } = (await signUp.json()) as { idToken: string };
  const verify = await request.post(
    `http://127.0.0.1:9099/identitytoolkit.googleapis.com/v1/accounts:update?key=${apiKey}`,
    { data: { idToken, emailVerified: true, returnSecureToken: true } },
  );
  expect(verify.ok()).toBeTruthy();
  const verifiedSession = (await verify.json()) as { emailVerified: boolean };
  expect(verifiedSession.emailVerified).toBe(true);
  const lookup = await request.post(
    `http://127.0.0.1:9099/identitytoolkit.googleapis.com/v1/accounts:lookup?key=${apiKey}`,
    { data: { idToken } },
  );
  expect(lookup.ok()).toBeTruthy();
  const lookupData = (await lookup.json()) as { users: Array<{ emailVerified: boolean }> };
  expect(lookupData.users[0]?.emailVerified).toBe(true);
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
  request,
}) => {
  test.setTimeout(180_000);
  const owner = await createVerifiedUser(request, 'owner');
  const partner = await createVerifiedUser(request, 'partner');

  await signIn(page, owner);
  await completeOnboarding(page, 'CycleSync Owner');
  await page.goto('/partner');
  await expect(page.getByRole('heading', { name: 'Partner sharing' })).toBeVisible();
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
    await expect(partnerSession.page.getByText('CycleSync Owner')).toBeVisible();
    await partnerSession.page.getByRole('button', { name: 'View shared profile' }).click();
    await expect(partnerSession.page.getByText('Your access: CALENDAR')).toBeVisible();
    await expect(
      partnerSession.page.getByRole('heading', { name: 'CycleSync Owner' }),
    ).toBeVisible();

    await page.goto('/partner');
    await expect(page.getByText(partner.email)).toBeVisible();
    page.on('dialog', async (dialog) => dialog.accept());
    await page.getByRole('button', { name: 'Revoke partner access' }).click();
    await expect(page.getByText('Your sharing settings were updated.')).toBeVisible();

    await partnerSession.page.goto('/partner');
    await partnerSession.page.getByRole('button', { name: 'Refresh sharing status' }).click();
    await expect(partnerSession.page.getByText('No shared profiles yet.')).toBeVisible();
  } finally {
    await partnerSession.context.close();
  }
});
