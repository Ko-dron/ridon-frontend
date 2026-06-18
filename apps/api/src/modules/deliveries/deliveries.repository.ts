import { and, desc, eq, or } from "drizzle-orm";
import { db, deliveries } from "@ridon/db";
import type { DeliveryCategory, DeliveryStatus } from "@ridon/shared";

export type DeliveryRow = typeof deliveries.$inferSelect;

const money = (n: number) => n.toFixed(2);

export const deliveriesRepository = {
  async create(input: {
    senderId: string;
    category: DeliveryCategory;
    pickup: { lat: number; lng: number; address: string };
    dropoff: { lat: number; lng: number; address: string };
    receiverName?: string;
    receiverPhone?: string;
    confirmationCode: string;
    fare: number;
  }) {
    const [row] = await db
      .insert(deliveries)
      .values({
        senderId: input.senderId,
        category: input.category,
        pickupLat: input.pickup.lat,
        pickupLng: input.pickup.lng,
        pickupAddress: input.pickup.address,
        dropoffLat: input.dropoff.lat,
        dropoffLng: input.dropoff.lng,
        dropoffAddress: input.dropoff.address,
        receiverName: input.receiverName ?? null,
        receiverPhone: input.receiverPhone ?? null,
        confirmationCode: input.confirmationCode,
        fare: money(input.fare),
      })
      .returning();
    return row!;
  },

  findByIdRaw(id: string) {
    return db.query.deliveries.findFirst({ where: eq(deliveries.id, id) });
  },

  findById(id: string) {
    return db.query.deliveries.findFirst({
      where: eq(deliveries.id, id),
      with: {
        sender: { columns: { id: true, fullName: true, phone: true } },
        driver: { columns: { id: true, fullName: true, phone: true, profilePhotoUrl: true } },
      },
    });
  },

  listForUser(userId: string, opts: { page: number; limit: number }) {
    return db.query.deliveries.findMany({
      where: or(eq(deliveries.senderId, userId), eq(deliveries.driverId, userId)),
      orderBy: desc(deliveries.createdAt),
      limit: opts.limit,
      offset: (opts.page - 1) * opts.limit,
    });
  },

  /** Assign a courier only if the delivery is still unclaimed (optimistic guard). */
  async assignDriver(id: string, driverId: string) {
    const [row] = await db
      .update(deliveries)
      .set({ driverId, status: "accepted" })
      .where(and(eq(deliveries.id, id), eq(deliveries.status, "requested")))
      .returning();
    return row ?? null;
  },

  async updateStatus(id: string, status: DeliveryStatus) {
    const [row] = await db
      .update(deliveries)
      .set({ status })
      .where(eq(deliveries.id, id))
      .returning();
    return row!;
  },
};
