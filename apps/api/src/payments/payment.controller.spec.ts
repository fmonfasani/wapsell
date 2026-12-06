import 'reflect-metadata';
import { BadRequestException } from '@nestjs/common';
import { PaymentController } from './payment.controller';
import { IS_PUBLIC_KEY } from '../auth/decorators/public.decorator';
import {
  CANONICAL_PERMISSION_KEY,
  PROVIDER_WEBHOOK,
} from '../authorization/canonical-permission.decorator';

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
    expect(Reflect.getMetadata(IS_PUBLIC_KEY, prototype.createPaymentIntent)).not.toBe(true);
  });
});

describe('PaymentController provider webhook dispatch', () => {
  const buildController = (stripeResult: any = { valid: true }, mpResult: any = { valid: true }) => {
    const paymentService = {
      resolveWebhookBusiness: jest.fn().mockResolvedValue('company-1'),
      handleWebhook: jest.fn().mockResolvedValue({ success: true }),
    };
    const stripeProvider = { verifyWebhookSignature: jest.fn().mockResolvedValue(stripeResult) };
    const mercadoPagoCheckout = { handleNotification: jest.fn().mockResolvedValue(mpResult) };
    const controller = new PaymentController(
      paymentService as any,
      {} as any,
      stripeProvider as any,
      mercadoPagoCheckout as any,
    );
    return { controller, paymentService, stripeProvider, mercadoPagoCheckout };
  };

  it('maps Stripe signed payment intent events to domain events and uses the intent id', async () => {
    const event = {
      id: 'evt_123',
      type: 'payment_intent.succeeded',
      data: { object: { id: 'pi_123' } },
    };
    const { controller, paymentService } = buildController({ valid: true, payload: event });

    await controller.handleStripeWebhook('t=1,v1=signature', {
      rawBody: Buffer.from(JSON.stringify(event)),
    } as any);

    expect(paymentService.resolveWebhookBusiness).toHaveBeenCalledWith('payment.success', {
      id: 'evt_123',
      paymentId: 'pi_123',
      providerEvent: event,
    });
    expect(paymentService.handleWebhook).toHaveBeenCalledWith(
      'company-1',
      'payment.success',
      expect.objectContaining({ paymentId: 'pi_123' }),
    );
  });

  it('rejects Stripe events without the signed payment intent identifier', async () => {
    const { controller, paymentService } = buildController({
      valid: true,
      payload: { id: 'evt_1', type: 'payment_intent.succeeded', data: { object: {} } },
    });

    await expect(
      controller.handleStripeWebhook('signature', { rawBody: Buffer.from('{}') } as any),
    ).rejects.toBeInstanceOf(BadRequestException);
    expect(paymentService.handleWebhook).not.toHaveBeenCalled();
  });

  it('does not mutate financial state from Mercado Pago notification body fields', async () => {
    const { controller, paymentService, mercadoPagoCheckout } = buildController();
    const payload = { action: 'payment.updated', data: { id: 'mp-123' } };

    await expect(
      controller.handleMercadoPagoWebhook('ts=1,v1=signature', 'request-1', { 'data.id': 'mp-123', type: 'payment' }, payload),
    ).resolves.toEqual({ success: true });

    expect(mercadoPagoCheckout.handleNotification).toHaveBeenCalledWith({
      signature: 'ts=1,v1=signature',
      requestId: 'request-1',
      query: { 'data.id': 'mp-123', type: 'payment' },
      body: payload,
    });
    expect(paymentService.resolveWebhookBusiness).not.toHaveBeenCalled();
    expect(paymentService.handleWebhook).not.toHaveBeenCalled();
  });

  it('rejects a Mercado Pago body id that differs from the signed query id', async () => {
    const { controller, paymentService } = buildController();

    const { controller, mercadoPagoCheckout } = buildController();
    const payload = { action: 'payment.updated', data: { id: 'other-id' } };
    await controller.handleMercadoPagoWebhook(
      'ts=1,v1=signature',
      'request-1',
      { 'data.id': 'signed-id', type: 'payment' },
      payload,
    );

    expect(mercadoPagoCheckout.handleNotification).toHaveBeenCalledWith({
      signature: 'ts=1,v1=signature',
      requestId: 'request-1',
      query: { 'data.id': 'signed-id', type: 'payment' },
      body: payload,
    });
  });
});
