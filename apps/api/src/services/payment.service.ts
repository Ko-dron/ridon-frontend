import { createHmac } from "node:crypto";
import { nanoid } from "nanoid";
import type { PayMethod } from "@ridon/shared";
import { env } from "../env.js";
import { logger } from "../config/logger.js";

export interface InitResult {
  reference: string;
  /** Hosted checkout URL (Paystack) or a mock URL in dev. */
  authorizationUrl: string;
  provider: "paystack" | "mock";
}

/**
 * Payment abstraction (spec §10). Build to an interface so Flutterwave can be
 * swapped in. Paystack handles Ghana MoMo + cards; a mock provider keeps the
 * app runnable without keys (dev/test) and auto-confirms via a synthetic event.
 */
export interface PaymentProvider {
  readonly name: "paystack" | "mock";
  initialize(input: {
    amount: number;
    email: string;
    reference: string;
    method: PayMethod;
  }): Promise<InitResult>;
  /** Verify a webhook signature against the raw request body. */
  verifySignature(rawBody: Buffer, signature: string | undefined): boolean;
}

export class PaystackProvider implements PaymentProvider {
  readonly name = "paystack" as const;
  constructor(
    private readonly secretKey: string,
    private readonly webhookSecret: string,
  ) {}

  async initialize(input: {
    amount: number;
    email: string;
    reference: string;
    method: PayMethod;
  }): Promise<InitResult> {
    // Paystack amounts are in the minor unit (pesewas).
    const res = await fetch("https://api.paystack.co/transaction/initialize", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${this.secretKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        email: input.email,
        amount: Math.round(input.amount * 100),
        reference: input.reference,
        currency: "GHS",
        channels: input.method === "card" ? ["card"] : ["mobile_money", "card"],
      }),
    });
    const json = (await res.json()) as {
      status: boolean;
      data?: { authorization_url: string; reference: string };
    };
    if (!res.ok || !json.status || !json.data) {
      throw new Error("Paystack initialization failed");
    }
    return {
      reference: json.data.reference,
      authorizationUrl: json.data.authorization_url,
      provider: "paystack",
    };
  }

  verifySignature(rawBody: Buffer, signature: string | undefined): boolean {
    if (!signature) return false;
    const expected = createHmac("sha512", this.webhookSecret).update(rawBody).digest("hex");
    return expected === signature;
  }
}

class MockProvider implements PaymentProvider {
  readonly name = "mock" as const;

  async initialize(input: { reference: string }): Promise<InitResult> {
    logger.warn("Using MOCK payment provider — set PAYSTACK_SECRET_KEY for real charges");
    return {
      reference: input.reference,
      authorizationUrl: `${env.CORS_ORIGIN.split(",")[0]}/wallet/mock-pay?ref=${input.reference}`,
      provider: "mock",
    };
  }

  // No real signature in mock mode; callers gate this behind NODE_ENV !== production.
  verifySignature(): boolean {
    return env.NODE_ENV !== "production";
  }
}

export const paymentProvider: PaymentProvider =
  env.PAYSTACK_SECRET_KEY && env.PAYSTACK_WEBHOOK_SECRET
    ? new PaystackProvider(env.PAYSTACK_SECRET_KEY, env.PAYSTACK_WEBHOOK_SECRET)
    : new MockProvider();

export const newPaymentReference = () => `ridon_${nanoid(18)}`;
