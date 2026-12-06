import { runRoute } from "./helpers/route";
import { describe, expect, it } from 'vitest';
import { loader } from '../app/routes/api.health';

describe('GET /api/health resource route', () => {
  it('returns an ordinary JSON HTTP response for external health probes', async () => {
    const result = await runRoute(loader, {
      request: new Request('http://app.test/api/health'),
      params: {},
      context: {},
    });

    expect(result).toBeInstanceOf(Response);
    if (!(result instanceof Response)) {
      throw new TypeError('Health resource loader must return a native Response');
    }

    expect(result.status).toBe(200);
    expect(result.headers.get('Content-Type')).toContain('application/json');

    const body: unknown = await result.json();
    expect(body).toMatchObject({ status: 'ok' });
    expect(body).toHaveProperty('timestamp');
    const timestamp = (body as { timestamp?: unknown }).timestamp;
    expect(typeof timestamp).toBe('string');
    expect(Number.isNaN(Date.parse(timestamp as string))).toBe(false);
  });
});
