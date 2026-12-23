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

  test('exposes a heading and keyboard-focusable sign-in action', async ({ page }) => {
    await page.goto('/');

    const heading = page.getByRole('heading', { name: 'A little more in tune with you.' });
    const signInButton = page.getByRole('button', { name: 'Continue with Google' });
    await expect(heading).toBeVisible();
    await page.keyboard.press('Tab');
    await expect(signInButton).toBeFocused();
  });

  test('keeps the sign-in screen usable at narrow mobile widths', async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 700 });
    await page.goto('/');

    await expect(
      page.getByRole('heading', { name: 'A little more in tune with you.' }),
    ).toBeVisible();
    await expect(page.getByRole('button', { name: 'Continue with Google' })).toBeVisible();
    const dimensions = await page.evaluate(() => ({
      documentWidth: document.documentElement.scrollWidth,
      viewportWidth: document.documentElement.clientWidth,
    }));
    expect(dimensions.documentWidth).toBeLessThanOrEqual(dimensions.viewportWidth);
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

  test('protects partner sharing and settings routes from signed-out visitors', async ({
    page,
  }) => {
    for (const route of ['/partner', '/settings']) {
      await page.goto(route);
      await expect(page.getByText('A little more in tune with you.')).toBeVisible();
      await expect(page.getByRole('button', { name: 'Continue with Google' })).toBeVisible();
    }
  });

  test('prompts signed-out visitors to sign in before viewing a shared profile', async ({
    page,
  }) => {
    await page.goto('/shared/example-share-id');

    await expect(page.getByText('Sign in to view this profile')).toBeVisible();
    await expect(page.getByRole('link', { name: 'Continue to sign in' })).toBeVisible();
  });

  test('does not emit Expo Router missing-screen warnings on the sign-in route', async ({
    page,
  }) => {
    const warnings: string[] = [];
    page.on('console', (message) => {
      if (message.type() === 'warning' && message.text().includes('No route named')) {
        warnings.push(message.text());
      }
    });

    await page.goto('/sign-in');
    await expect(page.getByText('A little more in tune with you.')).toBeVisible();
    expect(warnings).toEqual([]);
  });
});
