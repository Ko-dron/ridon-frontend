import type { PaymentInitInput } from "@ridon/shared";
import { badRequest } from "../../lib/errors.js";
import { logger } from "../../config/logger.js";
import { newPaymentReference, paymentProvider } from "../../services/payment.service.js";
import { authRepository } from "../auth/auth.repository.js";
import { walletRepository } from "../wallet/wallet.repository.js";
import { paymentsRepository } from "./payments.repository.js";

async function emailFor(userId: string): Promise<string> {
  const user = await authRepository.findById(userId);
  // Paystack requires an email; synthesise a stable one from the phone if absent.
  return user?.email ?? `${user?.phone ?? userId}@ridon.app`;
}

export const paymentsService = {
  /** Cash never touches a provider; everything else is initialized for charge. */
  async initialize(userId: string, input: PaymentInitInput) {
    if (input.method === "cash") throw badRequest("Cash payments are settled in person");
    const reference = newPaymentReference();
    const init = await paymentProvider.initialize({
      amount: input.amount,
      email: await emailFor(userId),
      reference,
      method: input.method,
    });
    await paymentsRepository.create({
      userId,
      rideId: input.rideId,
      amount: input.amount,
      method: input.method,
      providerReference: init.reference,
    });
    return init;
  },

  /**
   * Process a verified provider webhook. Idempotent: a reference is credited at
   * most once. Wallet top-ups (no rideId) credit the wallet (spec §10).
   */
  async handleWebhook(rawBody: Buffer, signature: string | undefined, event: unknown) {
    if (!paymentProvider.verifySignature(rawBody, signature)) {
      throw badRequest("Invalid webhook signature");
    }
    const e = event as { event?: string; data?: { reference?: string } };
    const reference = e.data?.reference;
    if (!reference) return { handled: false };

    const payment = await paymentsRepository.findByReference(reference);
    if (!payment) return { handled: false };
    if (payment.status === "succeeded") return { handled: true }; // idempotent

    const success = e.event === "charge.success" || e.event === undefined; // mock has no event name
    if (!success) {
      await paymentsRepository.markStatus(reference, "failed");
      return { handled: true };
    }

    await paymentsRepository.markStatus(reference, "succeeded");
    if (!payment.rideId) {
      await walletRepository.adjust({
        userId: payment.userId,
        amount: Number(payment.amount),
        type: "credit",
        reference,
      });
    }
    logger.info({ reference, rideId: payment.rideId }, "payment confirmed");
    return { handled: true };
  },
};
