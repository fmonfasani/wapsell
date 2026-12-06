import { createHmac } from 'node:crypto';
import { StripeProviderService } from './stripe-provider.service';
import { MercadoPagoProviderService } from './mercadopago-provider.service';

describe('payment webhook signature verification', () => {
  const withEnv = <T>(vars: Record<string, string | undefined>, build: () => T): T => {
    const previous = Object.fromEntries(Object.keys(vars).map((key) => [key, process.env[key]]));
    for (const [key, value] of Object.entries(vars)) {
      if (value === undefined) delete process.env[key];
      else process.env[key] = value;
    }
    try {
      return build();
    } finally {
      for (const [key, value] of Object.entries(previous)) {
        if (value === undefined) delete process.env[key];
        else process.env[key] = value;
      }
    }
  };

  describe('Stripe', () => {
    const rawBody = Buffer.from('{"id":"evt_1","type":"payment_intent.succeeded"}', 'utf8');
    const secret = 'whsec_configured';
    const signedHeader = (timestamp: number, body = rawBody) => {
      const digest = createHmac('sha256', secret)
        .update(Buffer.concat([Buffer.from(`${timestamp}.`), body]))
        .digest('hex');
      return `t=${timestamp},v1=${digest}`;
    };

    it('rejects signatures when the webhook secret is missing', async () => {
      const provider = withEnv({ STRIPE_WEBHOOK_SECRET: undefined }, () => new StripeProviderService());
      await expect(provider.verifyWebhookSignature(signedHeader(Math.floor(Date.now() / 1000)), rawBody))
        .resolves.toMatchObject({ valid: false });
    });

    it('verifies the raw payload using Stripe timestamped v1 signatures', async () => {
      const provider = withEnv({ STRIPE_WEBHOOK_SECRET: secret }, () => new StripeProviderService());
      const timestamp = Math.floor(Date.now() / 1000);
      await expect(provider.verifyWebhookSignature(signedHeader(timestamp), rawBody))
        .resolves.toEqual({
          valid: true,
          payload: { id: 'evt_1', type: 'payment_intent.succeeded' },
        });
    });

    it('rejects modified payloads, invalid signatures, and stale timestamps', async () => {
      const provider = withEnv({ STRIPE_WEBHOOK_SECRET: secret }, () => new StripeProviderService());
      const timestamp = Math.floor(Date.now() / 1000);
      await expect(provider.verifyWebhookSignature(signedHeader(timestamp), Buffer.from('{}')))
        .resolves.toMatchObject({ valid: false });
      await expect(provider.verifyWebhookSignature('t=1,v1=deadbeef', rawBody))
        .resolves.toMatchObject({ valid: false });
      await expect(provider.verifyWebhookSignature(signedHeader(timestamp - 600), rawBody))
        .resolves.toMatchObject({ valid: false });
      await expect(provider.verifyWebhookSignature(signedHeader(timestamp), undefined))
        .resolves.toMatchObject({ valid: false });
    });
  });

  describe('Mercado Pago', () => {
    const secret = 'mp_webhook_secret';
    const dataId = 'ABC123';
    const requestId = 'request-123';
    const timestamp = '1742505638683';
    const manifest = `id:${dataId.toLowerCase()};request-id:${requestId};ts:${timestamp};`;
    const digest = createHmac('sha256', secret).update(manifest).digest('hex');
    const signature = `ts=${timestamp},v1=${digest}`;

    it('rejects signatures when the webhook secret or required headers are missing', async () => {
      const provider = withEnv(
        { MERCADOPAGO_WEBHOOK_TOKEN: undefined },
        () => new MercadoPagoProviderService(),
      );
      await expect(provider.verifyWebhookSignature(signature, dataId, requestId))
        .resolves.toMatchObject({ valid: false });
      const configured = withEnv(
        { MERCADOPAGO_WEBHOOK_TOKEN: secret },
        () => new MercadoPagoProviderService(),
      );
      await expect(configured.verifyWebhookSignature(signature, undefined, requestId))
        .resolves.toMatchObject({ valid: false });
    });

    it('verifies the documented manifest with data.id, x-request-id and ts', async () => {
      const provider = withEnv(
        { MERCADOPAGO_WEBHOOK_TOKEN: secret },
        () => new MercadoPagoProviderService(),
      );
      await expect(provider.verifyWebhookSignature(signature, dataId, requestId))
        .resolves.toEqual({ valid: true, payload: null });
    });

    it('rejects a changed data id, request id, timestamp, or digest', async () => {
      const provider = withEnv(
        { MERCADOPAGO_WEBHOOK_TOKEN: secret },
        () => new MercadoPagoProviderService(),
      );
      await expect(provider.verifyWebhookSignature(signature, 'different-id', requestId))
        .resolves.toMatchObject({ valid: false });
      await expect(provider.verifyWebhookSignature(signature, dataId, 'different-request'))
        .resolves.toMatchObject({ valid: false });
      await expect(provider.verifyWebhookSignature('ts=1,v1=deadbeef', dataId, requestId))
        .resolves.toMatchObject({ valid: false });
      await expect(provider.verifyWebhookSignature(`junk${signature}`, dataId, requestId))
        .resolves.toMatchObject({ valid: false });
    });
  });
});
