import { Injectable } from '@nestjs/common';
import { IPaymentProvider } from '../interfaces/payment-provider.interface';
import * as crypto from 'node:crypto';

function secureHexMatch(expected: string, received: string): boolean {
  if (!/^[a-f0-9]{64}$/i.test(received)) return false;
  const expectedBytes = Buffer.from(expected, 'hex');
  const receivedBytes = Buffer.from(received, 'hex');
  return (
    expectedBytes.length === receivedBytes.length &&
    crypto.timingSafeEqual(expectedBytes, receivedBytes)
  );
}

/**
 * Mock MercadoPago implementation for testing
 * In production, replace with official MercadoPago SDK
 */
@Injectable()
export class MercadoPagoProviderService implements IPaymentProvider {
  private readonly accessToken: string;
  private readonly publicKey: string;
  private readonly webhookToken: string;

  constructor() {
    this.accessToken = process.env.MERCADOPAGO_ACCESS_TOKEN || 'APP_USR_test_mock';
    this.publicKey = process.env.MERCADOPAGO_PUBLIC_KEY || 'APP_USR_test_public';
    // No default: without MERCADOPAGO_WEBHOOK_TOKEN every webhook fails verification.
    this.webhookToken = process.env.MERCADOPAGO_WEBHOOK_TOKEN ?? '';
  }

  async createPaymentIntent(monto: number, moneda: string, metadata: any) {
    // Mock: Generate client secret and payment preference ID
    const clientSecret = `mp_test_${crypto.randomBytes(16).toString('hex')}_secret`;
    const preferenceId = `mp_pref_${crypto.randomBytes(16).toString('hex')}`;

    console.log(
      `[MercadoPago] Creating payment preference: ${preferenceId} for ${monto} ${moneda}`,
    );

    return {
      id: preferenceId,
      clientSecret,
      providerIntentId: preferenceId,
      monto,
      moneda,
      estado: 'pending',
    };
  }

  async confirmPayment(intentId: string, paymentMethod?: string) {
    // Mock: Confirm payment in MercadoPago
    console.log(`[MercadoPago] Confirming payment: ${intentId}`);

    return {
      paymentId: intentId,
      providerPaymentId: `mp_pay_${crypto.randomBytes(16).toString('hex')}`,
      estado: 'approved',
      monto: 100,
      ultimos4Digitos: '1111',
    };
  }

  async getPaymentStatus(paymentId: string) {
    // Mock: Get payment status
    console.log(`[MercadoPago] Getting payment status: ${paymentId}`);

    return {
      estado: 'approved',
      monto: 100,
      moneda: 'ARS',
      metodo: 'credit_card',
      ultimos4Digitos: '1111',
      providerPaymentId: paymentId,
    };
  }

  async refundPayment(paymentId: string, monto: number, razon: string) {
    // Mock: Process refund in MercadoPago
    console.log(`[MercadoPago] Refunding ${monto} from ${paymentId} (reason: ${razon})`);

    return {
      refundId: paymentId,
      providerRefundId: `mp_refund_${crypto.randomBytes(16).toString('hex')}`,
      monto,
      estado: 'refunded',
    };
  }

  /**
   * Mercado Pago's documented manifest:
   * id:<data.id>;request-id:<x-request-id>;ts:<ts>;
   * data.id comes from the query string, not an untrusted body fallback.
   */
  async verifyWebhookSignature(
    signature: string,
    dataId: any,
    requestId?: string,
  ) {
    if (!this.webhookToken || !signature || !dataId || !requestId) {
      return { valid: false, payload: null };
    }

    const parts = signature.split(',').map((part) => part.trim().split('=', 2));
    const timestamp = parts.find(([key]) => key === 'ts')?.[1];
    const receivedHash = parts.find(([key]) => key === 'v1')?.[1];
    if (!timestamp || !/^\\d+$/.test(timestamp) || !receivedHash) {
      return { valid: false, payload: null };
    }

    const normalizedId = dataId.toLowerCase();
    const manifest = `id:${normalizedId};request-id:${requestId};ts:${timestamp};`;
    const expected = crypto
      .createHmac('sha256', this.webhookToken)
      .update(manifest)
      .digest('hex');
    return { valid: secureHexMatch(expected, receivedHash), payload: null };
  }
}
