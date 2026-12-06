import { expect, test } from '@playwright/test';

test.describe('lazy route discovery', () => {
  test('discovers a route during client navigation and returns to the initial route', async ({ page }) => {
    await page.goto('/es/auth/login');
    await expect(page.getByRole('heading', { name: /Ingresá a Wapsell/i })).toBeVisible();

    await page.getByRole('link', { name: 'Olvidé mi contraseña' }).click();
    await expect(page).toHaveURL(/\/es\/auth\/recuperar$/);
    await expect(page.getByRole('heading', { name: /Recupera\s+tu acceso/i })).toBeVisible();

    const returnToLogin = page.locator('a.ws-return[href="/es/auth/login"]');
    await expect(returnToLogin).toHaveCount(1);
    const loginDataRequest = page.waitForRequest((request) =>
      new URL(request.url()).pathname === '/es/auth/login.data',
    );
    await returnToLogin.click();
    await loginDataRequest;
    await page.waitForURL('**/es/auth/login');
    await expect(page).toHaveURL(/\/es\/auth\/login$/);
    await expect(page.getByRole('heading', { name: /Ingresá a Wapsell/i })).toBeVisible();
  });

  test('serves a deep link directly and after a document reload', async ({ page }) => {
    const response = await page.goto('/es/auth/recuperar');
    expect(response?.status()).toBe(200);
    await expect(page.getByRole('heading', { name: /Recupera\s+tu acceso/i })).toBeVisible();

    await page.reload();
    await expect(page.getByRole('heading', { name: /Recupera\s+tu acceso/i })).toBeVisible();
  });
});
