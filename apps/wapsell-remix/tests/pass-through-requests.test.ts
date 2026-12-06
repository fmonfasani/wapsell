import { RouterContextProvider, type LoaderFunctionArgs } from 'react-router';
import { describe, expect, it } from 'vitest';
import { loader as legacyBusinessSignupLoader } from '../app/routes/$lang.auth.register';
import { loader as legacyDashboardIndexLoader } from '../app/routes/$lang.dashboard._index';
import { loader as legacyDashboardSectionLoader } from '../app/routes/$lang.dashboard.$';
import { loader as legacyProductsLoader } from '../app/routes/_business.panel.productos';

type Loader = (args: LoaderFunctionArgs<Readonly<RouterContextProvider>>) => Response;

function requestArgs(path: string, normalizedPath: string, params: Record<string, string> = {}) {
  const request = new Request('http://app.test' + path);
  const url = new URL('http://app.test' + normalizedPath);
  return { request, url, pattern: url.pathname, params, context: new RouterContextProvider() };
}

describe('v8 pass-through request compatibility', () => {
  it('preserves application query parameters but drops React Router transport parameters', () => {
    const cases = [
      [legacyBusinessSignupLoader, '/es/auth/register?google=1&_routes=auth', '/vender?google=1', { lang: 'es' }],
      [legacyDashboardIndexLoader, '/es/dashboard?tab=orders&index&_routes=dashboard', '/panel?tab=orders', { lang: 'es' }],
      [legacyDashboardSectionLoader, '/es/dashboard/orders?status=open&_routes=orders', '/panel/orders?status=open', { lang: 'es', '*': 'orders' }],
      [legacyProductsLoader, '/panel/productos?stock=low&_routes=products', '/panel/mercaderia?stock=low', {}],
    ] as const;

    for (const [loader, requestPath, normalizedPath, params] of cases) {
      const response = (loader as unknown as Loader)(requestArgs(requestPath, normalizedPath, params));
      expect(response.status).toBe(301);
      expect(response.headers.get('Location')).toBe(normalizedPath);
    }
  });
});
