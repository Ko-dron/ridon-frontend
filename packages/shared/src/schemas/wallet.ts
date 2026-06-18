import { z } from "zod";
import { PAY_METHODS } from "../enums";

/** POST /wallet/topup — start a wallet top-up via a payment method. */
export const walletTopupSchema = z.object({
  amount: z
    .number()
    .positive()
    .max(1_000_000)
    .refine((n) => Math.round(n * 100) === n * 100, {
      message: "Amount can have at most 2 decimal places",
    }),
  method: z.enum(PAY_METHODS).default("momo"),
});
export type WalletTopupInput = z.infer<typeof walletTopupSchema>;

/** POST /payments/initialize — generic charge initialization (Paystack). */
export const paymentInitSchema = z.object({
  rideId: z.string().uuid().optional(),
  amount: z.number().positive().max(1_000_000),
  method: z.enum(PAY_METHODS),
});
export type PaymentInitInput = z.infer<typeof paymentInitSchema>;
