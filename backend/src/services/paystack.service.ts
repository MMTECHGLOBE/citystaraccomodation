import crypto from 'crypto';
import { env } from '../config/env';

const PAYSTACK_BASE_URL = 'https://api.paystack.co';

export interface PaystackInitResult {
  authorizationUrl: string;
  accessCode: string;
  reference: string;
  simulated?: boolean;
}

export interface PaystackVerifyResult {
  verified: boolean;
  status: string;
  amountNaira: number;
  reference: string;
  gatewayResponse?: string;
  paidAt?: string;
}

export function isPaystackConfigured(): boolean {
  return Boolean(env.PAYSTACK_SECRET_KEY && !env.PAYSTACK_SECRET_KEY.includes('xxx'));
}

export async function initializePaystackPayment(params: {
  email: string;
  amountNaira: number;
  reference: string;
  callbackUrl: string;
  metadata?: Record<string, unknown>;
}): Promise<PaystackInitResult> {
  if (!isPaystackConfigured()) {
    // Graceful sandbox simulation link when live Paystack key isn't configured yet
    return {
      authorizationUrl: `${params.callbackUrl}?reference=${encodeURIComponent(params.reference)}&simulated=true`,
      accessCode: `SIM_${params.reference}`,
      reference: params.reference,
      simulated: true,
    };
  }

  const response = await fetch(`${PAYSTACK_BASE_URL}/transaction/initialize`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${env.PAYSTACK_SECRET_KEY}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      email: params.email,
      amount: Math.round(params.amountNaira * 100), // kobo
      currency: 'NGN',
      reference: params.reference,
      callback_url: params.callbackUrl,
      metadata: params.metadata ?? {},
    }),
  });

  const json = (await response.json()) as {
    status: boolean;
    message?: string;
    data?: { authorization_url: string; access_code: string; reference: string };
  };

  if (!response.ok || !json.status || !json.data) {
    throw new Error(json.message || 'Failed to initialize Paystack transaction.');
  }

  return {
    authorizationUrl: json.data.authorization_url,
    accessCode: json.data.access_code,
    reference: json.data.reference,
  };
}

export async function verifyPaystackTransaction(reference: string): Promise<PaystackVerifyResult> {
  if (!isPaystackConfigured()) {
    return {
      verified: true,
      status: 'success',
      amountNaira: 0,
      reference,
      gatewayResponse: 'Simulated local Paystack verification (configure PAYSTACK_SECRET_KEY for live)',
      paidAt: new Date().toISOString(),
    };
  }

  const response = await fetch(
    `${PAYSTACK_BASE_URL}/transaction/verify/${encodeURIComponent(reference)}`,
    {
      method: 'GET',
      headers: {
        Authorization: `Bearer ${env.PAYSTACK_SECRET_KEY}`,
      },
    }
  );

  const json = (await response.json()) as {
    status: boolean;
    message?: string;
    data?: {
      status: string;
      amount: number;
      reference: string;
      gateway_response?: string;
      paid_at?: string;
    };
  };

  if (!response.ok || !json.status || !json.data) {
    return {
      verified: false,
      status: 'failed',
      amountNaira: 0,
      reference,
      gatewayResponse: json.message || 'Paystack verification failed',
    };
  }

  return {
    verified: json.data.status === 'success',
    status: json.data.status,
    amountNaira: json.data.amount / 100,
    reference: json.data.reference,
    gatewayResponse: json.data.gateway_response,
    paidAt: json.data.paid_at,
  };
}

export function verifyPaystackWebhookSignature(rawBody: Buffer | string, signature?: string): boolean {
  if (!signature || !env.PAYSTACK_SECRET_KEY) return false;
  const expected = crypto
    .createHmac('sha512', env.PAYSTACK_SECRET_KEY)
    .update(rawBody)
    .digest('hex');

  const sigBuf = Buffer.from(signature, 'utf8');
  const expBuf = Buffer.from(expected, 'utf8');
  if (sigBuf.length !== expBuf.length) return false;
  return crypto.timingSafeEqual(sigBuf, expBuf);
}
