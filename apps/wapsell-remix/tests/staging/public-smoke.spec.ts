import { expect, test } from '@playwright/test';

test.describe('staging public browser smoke (read-only)', () => {
  test('serves the login page with server-rendered content', async ({ page }) => {
    const response = await page.goto('/es/auth/login');

    expect(response?.status()).toBe(200);
    await expect(
      page.getByRole('heading', { name: /Ingresá a Wapsell/i }),
    ).toBeVisible();
  });

  test('serves and reloads the password recovery deep link', async ({ page }) => {
    const response = await page.goto('/es/auth/recuperar');

    expect(response?.status()).toBe(200);
    await expect(
      page.getByRole('heading', { name: /Recupera\s+tu acceso/i }),
    ).toBeVisible();

    await page.reload();

    await expect(
      page.getByRole('heading', { name: /Recupera\s+tu acceso/i }),
    ).toBeVisible();
  });

  test('navigates between login, recovery and registration without a mock API', async ({
    page,
  }) => {
    await page.goto('/es/auth/login');

    await page.getByRole('link', { name: 'Olvidé mi contraseña' }).click();
    await expect(page).toHaveURL(/\/es\/auth\/recuperar$/);
    await expect(
      page.getByRole('heading', { name: /Recupera\s+tu acceso/i }),
    ).toBeVisible();

    await page.locator('a.ws-return[href="/es/auth/login"]').click();
    await expect(page).toHaveURL(/\/es\/auth\/login$/);

    await page.getByRole('link', { name: 'Registrate' }).click();
    await expect(page).toHaveURL(/\/registro$/);
    await expect(
      page.getByRole('heading', { name: /Comprá en tu negocio más cercano/i }),
    ).toBeVisible();
  });
});
