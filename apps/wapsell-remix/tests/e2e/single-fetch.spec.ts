import { expect, test } from '@playwright/test';

test.describe('Single Fetch', () => {
  test('loads route loader data through one client-side .data request', async ({ page }) => {
    await page.goto('/es/auth/login');
    await expect(page.getByRole('heading', { name: /Ingresá a Wapsell/i })).toBeVisible();

    const dataRequestPromise = page.waitForRequest((request) => {
      const url = new URL(request.url());
      return request.method() === 'GET' && url.pathname.endsWith('.data');
    });

    // Use a real same-origin anchor so Remix's document click handler performs a client navigation.
    await page.evaluate(() => {
      const link = document.createElement('a');
      link.href = '/es/auth/activar?token=single-fetch-probe';
      link.textContent = 'Abrir activación de prueba';
      link.id = 'single-fetch-probe';
      document.body.append(link);
    });
    await page.getByRole('link', { name: 'Abrir activación de prueba' }).click();

    const dataRequest = await dataRequestPromise;
    expect(new URL(dataRequest.url()).pathname).toMatch(/\/es\/auth\/activar\.data$/);

    await expect(page).toHaveURL(/\/es\/auth\/activar\?token=single-fetch-probe$/);
    await expect(page.locator('input[name="token"]')).toHaveValue('single-fetch-probe');
  });
});
