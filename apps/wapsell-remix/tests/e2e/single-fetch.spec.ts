import { expect, test } from '@playwright/test';
import { commitSession, getSession } from '../../app/services/auth.server';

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

  test('merges child loader headers into a nested Single Fetch response', async ({ page }) => {
    await page.goto('/es/auth/login');

    const session = await getSession();
    session.set('jwt', 'staff-jwt');
    const serializedCookie = (await commitSession(session)).split(';')[0];
    const separator = serializedCookie.indexOf('=');
    await page.context().addCookies([{
      name: serializedCookie.slice(0, separator),
      value: serializedCookie.slice(separator + 1),
      url: 'http://localhost:3000',
      httpOnly: true,
      sameSite: 'Lax',
    }]);

    const result = await page.evaluate(async () => {
      const response = await fetch('/panel/mensajes/anteriores.data?c=conv-1&antes=10');
      return {
        status: response.status,
        cacheControl: response.headers.get('Cache-Control'),
        body: await response.text(),
      };
    });

    // /_business is the parent loader; /_business.panel.mensajes_.anteriores is the child.
    expect(result.status).toBe(200);
    expect(result.cacheControl).toBe('no-store');
    expect(result.body).toContain('Wapsell QA');
    expect(result.body).toContain('messages');
  });
});
