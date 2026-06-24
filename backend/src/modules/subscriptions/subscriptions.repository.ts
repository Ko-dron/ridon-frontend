import { and, desc, eq, gt } from "drizzle-orm";
import { db, subscriptions } from "@ridon/db";

export type SubscriptionRow = typeof subscriptions.$inferSelect;

export const subscriptionsRepository = {
  /** The driver's current non-expired, active subscription (if any). */
  findActive(driverId: string) {
    return db.query.subscriptions.findFirst({
      where: and(
        eq(subscriptions.driverId, driverId),
        eq(subscriptions.status, "active"),
        gt(subscriptions.endDate, new Date()),
      ),
      orderBy: desc(subscriptions.startDate),
    });
  },

  listForDriver(driverId: string) {
    return db.query.subscriptions.findMany({
      where: eq(subscriptions.driverId, driverId),
      orderBy: desc(subscriptions.startDate),
    });
  },

  async create(input: { driverId: string; plan: string; endDate: Date }) {
    const [row] = await db
      .insert(subscriptions)
      .values({ driverId: input.driverId, plan: input.plan, endDate: input.endDate })
      .returning();
    return row!;
  },

  async cancel(id: string, driverId: string) {
    const [row] = await db
      .update(subscriptions)
      .set({ status: "cancelled" })
      .where(
        and(
          eq(subscriptions.id, id),
          eq(subscriptions.driverId, driverId),
          eq(subscriptions.status, "active"),
        ),
      )
      .returning();
    return row ?? null;
  },
};
