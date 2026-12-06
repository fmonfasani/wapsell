import { vi } from 'vitest';
import type { ActionFunctionArgs } from 'react-router';
import { commitSession, getSession } from '../../app/services/auth.server';

export const ok = (body: unknown) => new Response(JSON.stringify(body), { status: 200 });

export async function sessionCookie() {
  const session = await getSession();
  session.set('jwt', 'jwt-token');
  return (await commitSession(session)).split(';')[0];
}

export function formBody(pairs: Array<[string, string]>) {
  const body = new URLSearchParams();
  for (const [key, value] of pairs) body.append(key, value);
  return body;
}

type Handler = (args: ActionFunctionArgs) => unknown;

export type RouteResponse = Response;

export async function runRoute(handler: Handler, args: { request: Request; params: Record<string, string>; context: Record<string, never> }): Promise<Response> {
  const url = new URL(args.request.url);
  const value: unknown = await handler({ ...args, url, pattern: url.pathname } as ActionFunctionArgs);
  if (value && typeof value === 'object' && 'type' in value && value.type === 'DataWithResponseInit' && 'data' in value) {
    const wrapped = value as unknown as { data: unknown; init: ResponseInit | null };
    const init = wrapped.init ?? undefined;
    const status = init?.status ?? 200;
    if (status === 204 || status === 205 || status === 304) return new Response(null, init);
    return Response.json(wrapped.data, init);
  }
  if (value instanceof Response) return value;
  throw new TypeError('Route handler returned an unsupported value.');
}

export async function postTo(handler: Handler, path: string, pairs: Array<[string, string]>) {
  const request = new Request(`http://app.test/panel/${path}`, {
    method: 'POST',
    body: formBody(pairs),
    headers: { Cookie: await sessionCookie() },
  });
  return runRoute(handler, { request, params: { lang: 'es' }, context: {} }) as Promise<Response>;
}

export function stubApi(role = 'OWNER') {
  process.env.API_BASE_URL = 'http://api.test';
  const api = vi.fn<(input: string, init?: RequestInit) => Promise<Response>>();
  vi.stubGlobal('fetch', vi.fn(async (input: RequestInfo | URL, init?: RequestInit) =>
    String(input).endsWith('/auth/me') ? ok({ id: 'u-1', rol: role }) : api(String(input), init),
  ));
  return api;
}
