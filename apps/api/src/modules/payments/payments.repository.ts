import { eq } from "drizzle-orm";
import { db, payments } from "@ridon/db";
import type { PayMethod, PayStatus } from "@ridon/shared";

export const paymentsRepository = {
  async create(input: {
    userId: string;
    rideId?: string;
    amount: number;
    method: PayMethod;
    providerReference: string;
  }) {
    const [row] = await db
      .insert(payments)
      .values({
        userId: input.userId,
        rideId: input.rideId ?? null,
        amount: input.amount.toFixed(2),
        method: input.method,
        providerReference: input.providerReference,
      })
      .returning();
    return row!;
  },

  findByReference(reference: string) {
    return db.query.payments.findFirst({ where: eq(payments.providerReference, reference) });
  },

  async markStatus(reference: string, status: PayStatus) {
    const [row] = await db
      .update(payments)
      .set({ status })
      .where(eq(payments.providerReference, reference))
      .returning();
    return row;
  },
};
