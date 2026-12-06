import { RouterContextProvider, type LoaderFunctionArgs } from 'react-router';
import { describe, expect, it } from 'vitest';
import { loader as oldSection } from '../app/routes/$lang.dashboard.$';
import { loader as oldHome } from '../app/routes/$lang.dashboard._index';

type Loader = (args: LoaderFunctionArgs<Readonly<RouterContextProvider>>) => Response;

describe('old /:lang/dashboard links (ADR-IDN-010)', () => {
  it('preserves application query parameters without leaking Single Fetch transport parameters', () => {
    const request = new Request('http://app.test/es/dashboard?bienvenida=1&_routes=dashboard');
    const url = new URL('http://app.test/es/dashboard?bienvenida=1');
    const response = (oldHome as unknown as Loader)({
      request, params: { lang: 'es' }, context: new RouterContextProvider(), url, pattern: url.pathname,
    });
    expect(response.status).toBe(301);
    expect(response.headers.get('Location')).toBe('/panel?bienvenida=1');
  });

  it('preserves section path and application query parameters', () => {
    const request = new Request('http://app.test/es/dashboard/pedidos/abc?estado=RECIBIDO&_routes=dashboard');
    const url = new URL('http://app.test/es/dashboard/pedidos/abc?estado=RECIBIDO');
    const response = (oldSection as unknown as Loader)({
      request, params: { lang: 'es', '*': 'pedidos/abc' }, context: new RouterContextProvider(), url, pattern: url.pathname,
    });
    expect(response.status).toBe(301);
    expect(response.headers.get('Location')).toBe('/panel/pedidos/abc?estado=RECIBIDO');
  });
});
