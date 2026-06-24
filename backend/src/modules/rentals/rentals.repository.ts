import { and, desc, eq, sql } from "drizzle-orm";
import { db, rentalVehicles, rentals } from "@ridon/db";
import type { RentalVehicleType } from "@ridon/shared";

export type RentalRow = typeof rentals.$inferSelect;
export type RentalVehicleRow = typeof rentalVehicles.$inferSelect;

export interface NearbyVehicleRow {
  id: string;
  type: RentalVehicleType;
  code: string;
  lat: number;
  lng: number;
  batteryLevel: number | null;
  pricePerMinute: string;
  distanceKm: number;
}

const money = (n: number) => n.toFixed(2);

export const rentalsRepository = {
  listAvailable() {
    return db.query.rentalVehicles.findMany({
      where: eq(rentalVehicles.status, "available"),
    });
  },

  /** Available vehicles within `radiusKm`, nearest first — PostGIS ST_DWithin. */
  async findAvailableNear(lat: number, lng: number, radiusKm: number) {
    const point = sql`ST_SetSRID(ST_MakePoint(${lng}, ${lat}), 4326)::geography`;
    const res = await db.execute(sql`
      SELECT id, type, code, lat, lng,
             battery_level AS "batteryLevel",
             price_per_minute AS "pricePerMinute",
             ST_Distance(geog, ${point}) / 1000 AS "distanceKm"
      FROM rental_vehicles
      WHERE status = 'available' AND geog IS NOT NULL
        AND ST_DWithin(geog, ${point}, ${radiusKm * 1000})
      ORDER BY "distanceKm" ASC
    `);
    return (res.rows as unknown as NearbyVehicleRow[]) ?? [];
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
