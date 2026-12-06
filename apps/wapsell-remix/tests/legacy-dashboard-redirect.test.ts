import { runRoute } from "./helpers/route";
import type { LoaderFunctionArgs } from 'react-router';
import { describe, expect, it } from 'vitest';
import { loader } from '../app/routes/$lang.dashboard.$';

function redirectFrom(path: string, splat: string) {
  return runRoute(loader, {
    request: new Request(`http://app.test${path}`),
    params: { '*': splat },
    context: {},
  } as LoaderFunctionArgs);
}

describe('legacy localized dashboard splat redirect', () => {
  it.each([
    {
      name: 'redirects the legacy dashboard root to the canonical panel',
      path: '/es/dashboard',
      splat: '',
      location: '/panel',
    },
    {
      name: 'preserves nested paths when redirecting to the canonical panel',
      path: '/es/dashboard/ventas/123',
      splat: 'ventas/123',
      location: '/panel/ventas/123',
    },
    {
      name: 'preserves the original query string for nested legacy URLs',
      path: '/es/dashboard/ventas?estado=pendiente&pagina=2',
      splat: 'ventas',
      location: '/panel/ventas?estado=pendiente&pagina=2',
    },
  ])('$name', ({ path, splat, location }) => {
    const response = redirectFrom(path, splat);

    expect(response.status).toBe(301);
    expect(response.headers.get('Location')).toBe(location);
  });
});
