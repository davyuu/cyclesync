import { expect, test, type APIRequestContext, type Page } from '@playwright/test';

const apiKey = 'e2e-placeholder-api-key';
const password = ['CycleSync', 'E2E', 'Password', '2026!'].join('-');

async function createEmulatorUser(request: APIRequestContext) {
  const email = `cyclesync-e2e-${Date.now()}-${Math.random().toString(36).slice(2)}@example.com`;
  const response = await request.post(
    `http://127.0.0.1:9099/identitytoolkit.googleapis.com/v1/accounts:signUp?key=${apiKey}`,
    {
      data: { email, password, returnSecureToken: true },
    },
  );
  expect(response.ok()).toBeTruthy();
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

async function completeOnboarding(page: Page) {
  await expect(page.getByText('Your cycle, your settings.')).toBeVisible();
  await page.getByLabel('Display name').fill('CycleSync Test Owner');
  await page.getByLabel('Typical cycle length in days').fill('29');
  await page.getByLabel('Typical period duration in days').fill('5');
  await page.getByLabel('Last period start date').fill('2026-12-01');
  await page.getByRole('button', { name: 'Save and continue' }).click();
  await expect(page.getByRole('tab', { name: /calendar/i })).toBeVisible();
}

test('authenticated owner can onboard, manage period history and save a daily check-in', async ({
  page,
  request,
}) => {
  test.setTimeout(90_000);
  const credentials = await createEmulatorUser(request);
  await signIn(page, credentials);
  await completeOnboarding(page);

  await page.goto('/calendar');
  await expect(page.getByRole('heading', { name: 'Calendar' })).toBeVisible();
  await page.getByRole('button', { name: 'Add period' }).click();
  await page.getByLabel('Period start date').fill('2026-12-01');
  await page.getByLabel('Period end date').fill('2026-12-05');
  await page.getByRole('button', { name: 'Save period' }).click();
  await expect(page.getByText('Through Dec 5, 2026')).toHaveCount(2);
  await expect(page.getByText('Record two period start dates to see cycle length.')).toBeVisible();

  await page.getByRole('button', { name: 'Edit period starting Dec 1, 2026' }).click();
  await page.getByLabel('Period end date').fill('2026-12-06');
  await page.getByRole('button', { name: 'Save period' }).click();
  await expect(page.getByText('Through Dec 6, 2026')).toHaveCount(2);

  await page.getByRole('button', { name: 'Delete period starting Dec 1, 2026' }).click();
  await expect(
    page.getByText('No recorded periods yet. Add your first period to build your history.'),
  ).toBeVisible();

  await page.goto('/tracking');
  await expect(page.getByText('How are you today?')).toBeVisible();
  await page.getByLabel('Daily log date').fill('2026-12-15');
  await page.getByRole('button', { name: 'Light' }).click();
  await page.getByRole('button', { name: 'Happy' }).click();
  await page.getByRole('button', { name: 'Save check-in' }).click();
  await expect(page.getByText('Your daily check-in was saved.')).toBeVisible();
  await expect(page.getByText('2026-12-15')).toBeVisible();
  await expect(page.getByText('light · happy')).toBeVisible();

  await page.getByRole('button', { name: 'Edit check-in for 2026-12-15' }).click();
  await expect(page.getByRole('button', { name: 'Update check-in' })).toBeVisible();
  await expect(page.getByLabel('Daily log date')).not.toBeEditable();
  await page.getByRole('button', { name: 'Calm' }).click();
  await page.getByLabel('Private notes').fill('Updated private note');
  await page.getByRole('button', { name: 'Update check-in' }).click();
  await expect(page.getByText('Your daily check-in was updated.')).toBeVisible();
  await expect(page.getByText('light · calm')).toBeVisible();

  await page.reload();
  await page.getByRole('button', { name: 'Edit check-in for 2026-12-15' }).click();
  await expect(page.getByLabel('Private notes')).toHaveValue('Updated private note');
  await page.getByLabel('Private notes').fill('Unsaved private note');
  await page.getByRole('button', { name: 'Cancel edit' }).click();
  await expect(page.getByRole('button', { name: 'Save check-in' })).toBeVisible();
  await page.getByRole('button', { name: 'Edit check-in for 2026-12-15' }).click();
  await expect(page.getByLabel('Private notes')).toHaveValue('Updated private note');
  await page.getByRole('button', { name: 'Cancel edit' }).click();

  await page.getByRole('button', { name: 'Delete check-in for 2026-12-15' }).click();
  await expect(page.getByText('No check-ins for this month yet.')).toBeVisible();
});
