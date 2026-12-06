import { expect, test } from '@playwright/test';

test.describe('Single Fetch', () => {
  test('loads route loader data through one client-side .data request', async ({ page }) => {
    await page.goto('/es/auth/login');
    await expect(page.getByRole('heading', { name: /Ingresá a Wapsell/i })).toBeVisible();

    const dataRequestPromise = page.waitForRequest((request) => {
      const url = new URL(request.url());
      return request.method() === 'GET' && url.pathname.endsWith('.data');
    });

    // This is the real React Router Link rendered by LoginForm, not a document navigation.
    await page.getByRole('link', { name: 'Registrate' }).click();

    const dataRequest = await dataRequestPromise;
    expect(new URL(dataRequest.url()).pathname).toBe('/registro.data');

    await expect(page).toHaveURL(/\/registro$/);
    await expect(page.getByRole('heading', { name: /Comprá en tu negocio más cercano/i })).toBeVisible();
    await expect(page.locator('input[name="nombre"]')).toBeVisible();
  });

  test('preserves a parent loader cache policy in a nested Single Fetch data response', async ({ page }) => {
    // The parent /explorar loader returns private, max-age=30. The child suggestions loader
    // intentionally returns no Cache-Control header when the API is unavailable.
    await page.goto('/explorar');

    const result = await page.evaluate(async () => {
      const response = await fetch('/explorar/sugerencias.data?q=mate');
      return {
        status: response.status,
        cacheControl: response.headers.get('Cache-Control'),
        contentType: response.headers.get('Content-Type'),
      };
    });

    expect(result.status).toBe(200);
    expect(result.cacheControl).toBe('private, max-age=30');
    expect(result.contentType).toContain('turbo-stream');
  });
});
