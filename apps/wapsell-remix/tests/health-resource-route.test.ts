import { describe, expect, it } from 'vitest';
import { loader } from '../app/routes/api.health';

describe('GET /api/health resource route', () => {
  it('returns an ordinary JSON HTTP response for external health probes', async () => {
    const response = await loader({
      request: new Request('http://app.test/api/health'),
      params: {},
      context: {},
    });

    expect(response).toBeInstanceOf(Response);
    expect(response.status).toBe(200);
    expect(response.headers.get('Content-Type')).toMatch(/^application\/json(?:;|$)/);

    const body = await response.json();
    expect(body.status).toBe('ok');
    expect(Number.isNaN(Date.parse(body.timestamp))).toBe(false);
  });
});
