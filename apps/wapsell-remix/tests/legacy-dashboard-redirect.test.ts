import type { LoaderFunctionArgs } from '@remix-run/node';
import { describe, expect, it } from 'vitest';
import { loader } from '../app/routes/$lang.dashboard.$';

function redirectFrom(path: string, splat: string) {
  return loader({
    request: new Request(`http://app.test${path}`),
    params: { '*': splat },
    context: {},
  } as LoaderFunctionArgs);
}

describe('legacy localized dashboard splat redirect', () => {
  it('redirects the legacy dashboard root to the canonical panel', () => {
    const response = redirectFrom('/es/dashboard', '');

    expect(response.status).toBe(301);
    expect(response.headers.get('Location')).toBe('/panel');
  });

  it('preserves nested paths when redirecting to the canonical panel', () => {
    const response = redirectFrom('/es/dashboard/ventas/123', 'ventas/123');

    expect(response.status).toBe(301);
    expect(response.headers.get('Location')).toBe('/panel/ventas/123');
  });

  it('preserves the original query string for nested legacy URLs', () => {
    const response = redirectFrom('/es/dashboard/ventas?estado=pendiente&pagina=2', 'ventas');

    expect(response.status).toBe(301);
    expect(response.headers.get('Location')).toBe('/panel/ventas?estado=pendiente&pagina=2');
  });
});
