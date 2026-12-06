import { Injectable } from '@nestjs/common';
import { IPaymentProvider } from '../interfaces/payment-provider.interface';
import * as crypto from 'node:crypto';

const DEFAULT_TOLERANCE_SECONDS = 300;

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
 * Mock Stripe implementation for testing
 * In production, replace with official Stripe SDK
 */
@Injectable()
export class StripeProviderService implements IPaymentProvider {
  private secretKey: string;
  private webhookSecret: string;

  constructor() {
    this.secretKey = process.env.STRIPE_SECRET_KEY || 'sk_test_mock';
    // No default: without STRIPE_WEBHOOK_SECRET every webhook fails verification.
    this.webhookSecret = process.env.STRIPE_WEBHOOK_SECRET ?? '';
  }

  async createPaymentIntent(monto: number, moneda: string, metadata: any) {
    // Mock: Generate client secret and payment intent ID
    const clientSecret = `pi_test_${crypto.randomBytes(16).toString('hex')}_secret_${crypto.randomBytes(8).toString('hex')}`;
    const providerIntentId = `pi_test_${crypto.randomBytes(16).toString('hex')}`;

    console.log(`[Stripe] Creating payment intent: ${providerIntentId} for ${monto} ${moneda}`);

    return {
      id: providerIntentId,
      clientSecret,
      providerIntentId,
      monto,
      moneda,
      estado: 'requires_payment_method',
    };
  }

  async confirmPayment(intentId: string, paymentMethod?: string) {
    // Mock: Confirm payment
    console.log(`[Stripe] Confirming payment: ${intentId}`);

    return {
      paymentId: intentId,
      providerPaymentId: `ch_test_${crypto.randomBytes(16).toString('hex')}`,
      estado: 'succeeded',
      monto: 100,
      ultimos4Digitos: '4242',
    };
  }

  async getPaymentStatus(paymentId: string) {
    // Mock: Get payment status
    console.log(`[Stripe] Getting payment status: ${paymentId}`);

    return {
      estado: 'succeeded',
      monto: 100,
      moneda: 'ARS',
      metodo: 'card',
      ultimos4Digitos: '4242',
      providerPaymentId: paymentId,
    };
  }

  async refundPayment(paymentId: string, monto: number, razon: string) {
    // Mock: Process refund
    console.log(`[Stripe] Refunding ${monto} from ${paymentId} (reason: ${razon})`);

    return {
      refundId: paymentId,
      providerRefundId: `re_test_${crypto.randomBytes(16).toString('hex')}`,
      monto,
      estado: 'succeeded',
    };
  }

  /**
   * Stripe-Signature verification per Stripe's signed payload format:
   * HMAC-SHA256(secret, `${timestamp}.${rawBody}`) and a bounded timestamp tolerance.
   * The raw request bytes are mandatory; parsed JSON must never be re-serialized for verification.
   */
  async verifyWebhookSignature(signature: string, rawBody: any) {
    if (!this.webhookSecret || !signature || !Buffer.isBuffer(rawBody)) {
      return { valid: false, payload: null };
    }

    const fields = signature.split(',').map((part) => part.trim().split('=', 2));
    const timestampValue = fields.find(([key]) => key === 't')?.[1];
    const signatures = fields.filter(([key]) => key === 'v1').map(([, value]) => value);
    if (!timestampValue || !/^\\d+$/.test(timestampValue) || signatures.length === 0) {
      return { valid: false, payload: null };
    }

    const timestamp = Number(timestampValue);
    const tolerance = Number(
      process.env.STRIPE_WEBHOOK_TOLERANCE_SECONDS ?? DEFAULT_TOLERANCE_SECONDS,
    );
    if (!Number.isSafeInteger(timestamp) || !Number.isFinite(tolerance) || tolerance <= 0) {
      return { valid: false, payload: null };
    }
    if (Math.abs(Math.floor(Date.now() / 1000) - timestamp) > tolerance) {
      return { valid: false, payload: null };
    }

    const signedPayload = Buffer.concat([Buffer.from(`${timestampValue}.`, 'utf8'), rawBody]);
    const expected = crypto
      .createHmac('sha256', this.webhookSecret)
      .update(signedPayload)
      .digest('hex');
    const valid = signatures.some((candidate) => secureHexMatch(expected, candidate));
    if (!valid) return { valid: false, payload: null };

    try {
      return { valid: true, payload: JSON.parse(rawBody.toString('utf8')) };
    } catch {
      return { valid: false, payload: null };
    }
  }
}
