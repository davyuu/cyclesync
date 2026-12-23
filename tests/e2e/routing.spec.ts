import { expect, test } from '@playwright/test';

test.describe('signed-out web experience', () => {
  test('redirects the dashboard to the public sign-in screen', async ({ page }) => {
    await page.goto('/');

    await expect(page.getByText('A little more in tune with you.')).toBeVisible();
    await expect(page.getByRole('button', { name: 'Continue with Google' })).toBeVisible();
    await expect(
      page.getByText(
        'Your information belongs to you. Partner sharing is always optional and controlled by you.',
      ),
    ).toBeVisible();
  });

  test('protects the calendar route from signed-out visitors', async ({ page }) => {
    await page.goto('/calendar');

    await expect(page.getByText('A little more in tune with you.')).toBeVisible();
    await expect(page.getByRole('button', { name: 'Continue with Google' })).toBeVisible();
    await expect(page.getByText('Your cycle, at a glance')).toHaveCount(0);
  });

  test('protects the daily tracking route from signed-out visitors', async ({ page }) => {
    await page.goto('/tracking');

    await expect(page.getByText('A little more in tune with you.')).toBeVisible();
    await expect(page.getByRole('button', { name: 'Continue with Google' })).toBeVisible();
    await expect(page.getByText('How are you today?')).toHaveCount(0);
  });
});
