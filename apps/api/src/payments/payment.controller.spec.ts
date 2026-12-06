import 'reflect-metadata';
import { PaymentController } from './payment.controller';
import { IS_PUBLIC_KEY } from '../auth/decorators/public.decorator';
import { CANONICAL_PERMISSION_KEY, PROVIDER_WEBHOOK } from '../authorization/canonical-permission.decorator';

describe('PaymentController webhook access metadata', () => {
  const prototype = PaymentController.prototype;

  it.each(['handleStripeWebhook', 'handleMercadoPagoWebhook'])(
    '%s is public to JWT authentication but retains provider-webhook policy',
    (handlerName) => {
      const handler = prototype[handlerName as keyof PaymentController] as unknown as Function;

      expect(Reflect.getMetadata(IS_PUBLIC_KEY, handler)).toBe(true);
      expect(Reflect.getMetadata(CANONICAL_PERMISSION_KEY, handler)).toBe(PROVIDER_WEBHOOK);
    },
  );

  it('does not make payment operations public', () => {
    const createPaymentIntent = prototype.createPaymentIntent;

    expect(Reflect.getMetadata(IS_PUBLIC_KEY, createPaymentIntent)).not.toBe(true);
  });
});
