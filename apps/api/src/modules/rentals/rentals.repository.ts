import { and, desc, eq } from "drizzle-orm";
import { db, rentalVehicles, rentals } from "@ridon/db";

export type RentalRow = typeof rentals.$inferSelect;
export type RentalVehicleRow = typeof rentalVehicles.$inferSelect;

const money = (n: number) => n.toFixed(2);

export const rentalsRepository = {
  listAvailable() {
    return db.query.rentalVehicles.findMany({
      where: eq(rentalVehicles.status, "available"),
    });
  },

  findVehicleByCode(code: string) {
    return db.query.rentalVehicles.findFirst({ where: eq(rentalVehicles.code, code) });
  },

  findActiveForUser(userId: string) {
    return db.query.rentals.findFirst({
      where: and(eq(rentals.userId, userId), eq(rentals.status, "active")),
      with: { vehicle: true },
    });
  },

  findById(id: string) {
    return db.query.rentals.findFirst({ where: eq(rentals.id, id), with: { vehicle: true } });
  },

  listForUser(userId: string, opts: { page: number; limit: number }) {
    return db.query.rentals.findMany({
      where: eq(rentals.userId, userId),
      orderBy: desc(rentals.startedAt),
      limit: opts.limit,
      offset: (opts.page - 1) * opts.limit,
      with: { vehicle: true },
    });
  },

  /** Atomically claim an available vehicle and open a rental session. */
  async startRental(input: {
    userId: string;
    vehicleId: string;
    ratePerMinute: number;
    lat?: number;
    lng?: number;
  }) {
    return db.transaction(async (tx) => {
      const [claimed] = await tx
        .update(rentalVehicles)
        .set({ status: "in_use" })
        .where(and(eq(rentalVehicles.id, input.vehicleId), eq(rentalVehicles.status, "available")))
        .returning();
      if (!claimed) return null; // someone else grabbed it first

      const [rental] = await tx
        .insert(rentals)
        .values({
          userId: input.userId,
          vehicleId: input.vehicleId,
          ratePerMinute: money(input.ratePerMinute),
          startLat: input.lat ?? null,
          startLng: input.lng ?? null,
        })
        .returning();
      return rental!;
    });
  },

  /** Close a rental session and return the vehicle to the pool. */
  async completeRental(input: {
    rentalId: string;
    vehicleId: string;
    minutes: number;
    cost: number;
    lat?: number;
    lng?: number;
  }) {
    return db.transaction(async (tx) => {
      const [rental] = await tx
        .update(rentals)
        .set({
          status: "completed",
          minutes: input.minutes,
          cost: money(input.cost),
          endedAt: new Date(),
          endLat: input.lat ?? null,
          endLng: input.lng ?? null,
        })
        .where(eq(rentals.id, input.rentalId))
        .returning();

      await tx
        .update(rentalVehicles)
        .set({
          status: "available",
          lat: input.lat ?? null,
          lng: input.lng ?? null,
        })
        .where(eq(rentalVehicles.id, input.vehicleId));

      return rental!;
    });
  },
};
